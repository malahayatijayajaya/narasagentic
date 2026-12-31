#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

export const HOME_REPO = path.resolve(import.meta.dirname, '..', '..');
export const HOME_NORM = HOME_REPO.replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
export const HOME_REPO_NAME = path.basename(HOME_REPO).toLowerCase();
export const DEFAULT_REGISTRY_PATH = path.join(HOME_REPO, '08-project-registry', 'projects.yaml');
export const VALID_OWNERSHIPS = new Set(['solo', 'shared', 'external']);

const TEAM_MARKERS = [
  'CONTRIBUTING.md',
  'CLAUDE.md',
  'CLAUDE.local.md',
  '.claude',
  '.cursor',
  '.cursorrules',
  '.windsurfrules',
  '.github/CODEOWNERS',
  '.github/PULL_REQUEST_TEMPLATE.md',
];

const FOREIGN_SCAFFOLD_PREFIXES = [
  '.ei',
  '.agents',
  'docs/ontology',
  'docs/01-foundation',
  'docs/02-planning',
  'docs/03-engineering-governance',
  'docs/04-specifications',
  'docs/05-operations',
  'changes',
];

const FOREIGN_SCAFFOLD_ROOT_FILES = new Set([
  'spec-contract.md',
  'contract.md',
  'log.md',
  'context.md',
]);

const TEAM_GOVERNANCE_ROOT_FILES = new Set([
  'agents.md',
  'claude.md',
  'contributing.md',
  '.cursorrules',
  '.windsurfrules',
  '.gitignore',
]);

const TEAM_GOVERNANCE_PREFIXES = [
  '.cursor/rules',
  '.github/codeowners',
];

export function decodeSafe(p) {
  let decoded = String(p || '');
  for (let i = 0; i < 2; i++) {
    try {
      const next = decodeURIComponent(decoded);
      if (next === decoded) break;
      decoded = next;
    } catch {
      break;
    }
  }
  return decoded;
}

export function normalizePath(p, baseDir = '') {
  if (!p || typeof p !== 'string') return '';
  const decoded = decodeSafe(p).trim();
  if (!decoded) return '';
  const isAbs = /^[a-zA-Z]:/.test(decoded) || decoded.startsWith('\\\\') || decoded.startsWith('/');
  const resolved = isAbs
    ? (/^[a-zA-Z]:/.test(decoded) || decoded.startsWith('\\\\') ? path.win32.resolve(decoded) : path.posix.resolve(decoded))
    : path.resolve(baseDir || process.cwd(), decoded);
  return resolved.replace(/\\/g, '/').replace(/\/+$/, '').toLowerCase();
}

export function isSameOrSubpath(childNorm, parentNorm) {
  if (!childNorm || !parentNorm) return false;
  return childNorm === parentNorm || childNorm.startsWith(`${parentNorm}/`);
}

function stripYamlScalar(val) {
  let s = String(val || '').trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1).trim();
  }
  const commentIdx = s.indexOf(' #');
  if (commentIdx !== -1) s = s.slice(0, commentIdx).trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    return s.slice(1, -1).trim();
  }
  return s;
}

export function parseProjectsYaml(yamlText) {
  const projects = [];
  let cur = null;
  let inListKey = null;
  for (const rawLine of String(yamlText || '').replace(/\r\n/g, '\n').split('\n')) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed === 'projects:') continue;
    const itemStart = rawLine.match(/^\s{2}-\s+([a-zA-Z0-9_]+):\s*(.*)$/);
    if (itemStart) {
      if (cur) projects.push(cur);
      cur = {};
      inListKey = null;
      cur[itemStart[1]] = stripYamlScalar(itemStart[2]);
      continue;
    }
    if (!cur) continue;
    const listItem = rawLine.match(/^\s{6}-\s+(.+)$/);
    if (listItem && inListKey) {
      cur[inListKey].push(stripYamlScalar(listItem[1]));
      continue;
    }
    const kv = rawLine.match(/^\s{4}([a-zA-Z0-9_]+):\s*(.*)$/);
    if (kv) {
      const [, k, vRaw] = kv;
      const v = stripYamlScalar(vRaw);
      if (v === '') {
        cur[k] = [];
        inListKey = k;
      } else {
        inListKey = null;
        if (v.startsWith('[') && v.endsWith(']')) {
          cur[k] = v.slice(1, -1).split(',').map((s) => stripYamlScalar(s)).filter(Boolean);
        } else {
          cur[k] = v === 'null' ? null : v;
        }
      }
    }
  }
  if (cur) projects.push(cur);
  return projects;
}

export function extractRemoteOwner(remoteUrl) {
  const url = String(remoteUrl || '').trim();
  if (!url) return null;
  // Support https://host/owner(/subgroup)/repo(.git), ssh://git@host/..., and git@host:owner/...
  const httpsMatch = url.match(/^[a-z]+:\/\/(?:[^@/]+@)?[^/]+\/([^/]+)(?:\/[^/]+)+\/?(?:\.git)?$/i);
  if (httpsMatch) return httpsMatch[1].toLowerCase();
  const scpMatch = url.match(/^[^@]+@[^:]+:([^/]+)(?:\/[^/]+)+\/?(?:\.git)?$/i);
  if (scpMatch) return scpMatch[1].toLowerCase();
  return null;
}

export function extractRemoteSlug(remoteUrl) {
  const url = String(remoteUrl || '').trim();
  if (!url) return null;
  const httpsMatch = url.match(/^[a-z]+:\/\/(?:[^@/]+@)?[^/]+\/(.+?)\/?(?:\.git)?$/i);
  if (httpsMatch) return httpsMatch[1].replace(/\.git$/i, '').toLowerCase();
  const scpMatch = url.match(/^[^@]+@[^:]+:(.+?)\/?(?:\.git)?$/i);
  if (scpMatch) return scpMatch[1].replace(/\.git$/i, '').toLowerCase();
  return null;
}

function resolveGitConfigPath(rootDir) {
  const dotGit = path.join(rootDir, '.git');
  try {
    if (!fs.existsSync(dotGit)) return null;
    if (fs.statSync(dotGit).isDirectory()) return path.join(dotGit, 'config');
    const ptr = fs.readFileSync(dotGit, 'utf8').match(/^gitdir:\s*(.+)$/im);
    if (!ptr) return null;
    const gitDir = path.resolve(rootDir, ptr[1].trim());
    const directCfg = path.join(gitDir, 'config');
    if (fs.existsSync(directCfg)) return directCfg;
    const commondirFile = path.join(gitDir, 'commondir');
    if (fs.existsSync(commondirFile)) {
      const common = path.resolve(gitDir, fs.readFileSync(commondirFile, 'utf8').trim());
      return path.join(common, 'config');
    }
  } catch {
    return null;
  }
  return null;
}

function readGitOriginRemote(rootDir) {
  const gitConfigPath = resolveGitConfigPath(rootDir);
  try {
    if (!gitConfigPath || !fs.existsSync(gitConfigPath)) return null;
    const text = fs.readFileSync(gitConfigPath, 'utf8');
    const secMatch = text.match(/\[remote\s+"origin"\]([\s\S]*?)(?:\r?\n\[|$)/i);
    if (!secMatch) return null;
    const urlMatch = secMatch[1].match(/^\s*url\s*=\s*(.+)$/im);
    return urlMatch ? urlMatch[1].trim() : null;
  } catch {
    return null;
  }
}

function findNearestRepoRoot(targetPath, baseDir = '') {
  if (!targetPath) return null;
  const decoded = decodeSafe(targetPath).trim();
  if (!decoded) return null;
  const isAbs = /^[a-zA-Z]:/.test(decoded) || decoded.startsWith('\\\\') || decoded.startsWith('/');
  let dir = isAbs ? path.resolve(decoded) : path.resolve(baseDir || process.cwd(), decoded);
  try {
    if (fs.existsSync(dir) && fs.statSync(dir).isFile()) {
      dir = path.dirname(dir);
    } else if (!fs.existsSync(dir)) {
      dir = path.dirname(dir);
    }
  } catch {
    dir = path.dirname(dir);
  }
  const projectMarkers = ['.git', 'package.json', 'pyproject.toml', 'go.mod', 'Cargo.toml', 'pom.xml', 'composer.json', 'AGENTS.md', 'CLAUDE.md', 'CONTRIBUTING.md'];
  let firstProjectRoot = null;
  let current = /^[a-zA-Z]:/.test(dir) ? path.win32.resolve(dir) : path.resolve(dir);
  while (current) {
    if (fs.existsSync(path.join(current, '.git'))) return current;
    if (!firstProjectRoot && projectMarkers.slice(1).some((m) => fs.existsSync(path.join(current, m)))) {
      firstProjectRoot = current;
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return firstProjectRoot;
}

function detectTeamMarkers(rootDir) {
  const signals = [];
  for (const rel of TEAM_MARKERS) {
    if (fs.existsSync(path.join(rootDir, rel))) {
      signals.push(`marker:${rel}`);
    }
  }
  const agentsMd = path.join(rootDir, 'AGENTS.md');
  if (fs.existsSync(agentsMd)) {
    try {
      const content = fs.readFileSync(agentsMd, 'utf8').slice(0, 8192).toLowerCase();
      const homeLower = HOME_REPO.replace(/\\/g, '/').toLowerCase();
      const isHomeAuthored =
        content.includes(HOME_REPO_NAME) ||
        content.includes(homeLower) ||
        content.includes('narasagentic') ||
        content.includes('engineering-intelligence-home');
      if (!isHomeAuthored) {
        signals.push('marker:foreign-AGENTS.md');
      }
    } catch {
      // Ignore unreadable file
    }
  }
  return signals;
}

function loadRegistryProjects(registryPath) {
  try {
    if (!registryPath || !fs.existsSync(registryPath)) return [];
    return parseProjectsYaml(fs.readFileSync(registryPath, 'utf8'));
  } catch {
    return [];
  }
}

export function deriveSoloOwners(projects) {
  const owners = new Set();
  for (const p of projects) {
    const ownership = p.ownership ? String(p.ownership).toLowerCase() : 'solo';
    if (ownership !== 'solo') continue;
    const owner = extractRemoteOwner(p.remote);
    if (owner) owners.add(owner);
  }
  return owners;
}

export function resolveWorkspaceMode(targetPath, opts = {}) {
  const targetNorm = normalizePath(targetPath, opts.baseDir);
  if (!targetNorm) {
    return { mode: 'unregistered', source: 'default', projectId: null, projectRoot: null, ownership: null, signals: [] };
  }
  if (isSameOrSubpath(targetNorm, HOME_NORM)) {
    return { mode: 'home', source: 'home-repo', projectId: null, projectRoot: HOME_REPO, ownership: 'solo', signals: [] };
  }

  const registryPath = opts.registryPath || DEFAULT_REGISTRY_PATH;
  const projects = Array.isArray(opts.projects) ? opts.projects : loadRegistryProjects(registryPath);

  // Longest-prefix directory-boundary match (handles nested shared/external repos inside solo containers)
  let bestMatch = null;
  for (const p of projects) {
    const roots = [p.repository_path, ...(Array.isArray(p.worktrees) ? p.worktrees : [])].filter(Boolean);
    for (const root of roots) {
      const rootNorm = normalizePath(root);
      if (isSameOrSubpath(targetNorm, rootNorm)) {
        if (!bestMatch || rootNorm.length > bestMatch.rootNorm.length) {
          const rawOwn = p.ownership ? String(p.ownership).toLowerCase() : 'solo';
          // Fail safe: unknown/typo ownership value defaults to 'shared', never silently 'solo'
          const ownership = VALID_OWNERSHIPS.has(rawOwn) ? rawOwn : 'shared';
          bestMatch = {
            mode: ownership,
            source: 'registry',
            projectId: p.project_id || null,
            projectRoot: root,
            rootNorm,
            ownership,
            signals: [`registry:${p.project_id || 'unknown'}:${ownership}`],
          };
        }
      }
    }
  }
  if (bestMatch) {
    const { rootNorm: _unused, ...result } = bestMatch;
    return result;
  }

  const repoRoot = findNearestRepoRoot(targetPath, opts.baseDir);
  if (repoRoot) {
    const markers = detectTeamMarkers(repoRoot);
    if (markers.length > 0) {
      return {
        mode: 'shared',
        source: 'team-markers',
        projectId: null,
        projectRoot: repoRoot,
        ownership: 'shared',
        signals: markers,
      };
    }

    const originUrl = readGitOriginRemote(repoRoot);
    if (originUrl) {
      const soloOwners = opts.soloOwners
        ? new Set([...opts.soloOwners].map((s) => String(s).toLowerCase()))
        : deriveSoloOwners(projects);
      const originOwner = extractRemoteOwner(originUrl);
      const originSlug = extractRemoteSlug(originUrl) || originUrl;
      if (originOwner && soloOwners.size > 0 && !soloOwners.has(originOwner)) {
        return {
          mode: 'shared',
          source: 'foreign-remote',
          projectId: null,
          projectRoot: repoRoot,
          ownership: 'shared',
          signals: [`origin:${originSlug}`],
        };
      }
    }
  }

  return {
    mode: 'unregistered',
    source: 'default',
    projectId: null,
    projectRoot: repoRoot,
    ownership: null,
    signals: [],
  };
}

export function isSharedMode(modeInfo) {
  return modeInfo && (modeInfo.mode === 'shared' || modeInfo.mode === 'external');
}

function relativeToProjectRoot(absPath, modeInfo, baseDir = '') {
  if (!modeInfo || !modeInfo.projectRoot) return '';
  const targetNorm = normalizePath(absPath, baseDir);
  const rootNorm = normalizePath(modeInfo.projectRoot);
  if (!isSameOrSubpath(targetNorm, rootNorm)) return '';
  return targetNorm === rootNorm ? '' : targetNorm.slice(rootNorm.length + 1);
}

export function getSharedWriteGuardReason(absPath, modeInfo, baseDir = '') {
  if (!isSharedMode(modeInfo)) return null;
  const rel = relativeToProjectRoot(absPath, modeInfo, baseDir);
  if (!rel) return null;

  for (const prefix of FOREIGN_SCAFFOLD_PREFIXES) {
    if (rel === prefix || rel.startsWith(`${prefix}/`)) {
      return `Shared/external repo (${modeInfo.mode}): '${rel}' is a Home Repo scaffold path. Keep personal artifacts in .git/info/exclude or ~/.gemini/agent-overlays/<repo>/ instead, or get explicit approval.`;
    }
  }

  const baseName = path.posix.basename(rel);
  if (FOREIGN_SCAFFOLD_ROOT_FILES.has(rel) || baseName === 'spec-contract.md') {
    return `Shared/external repo (${modeInfo.mode}): '${rel}' is a personal workflow artifact. Store it in a local overlay (~/.gemini/agent-overlays/<repo>/) instead of the team repository unless explicitly approved.`;
  }

  if (TEAM_GOVERNANCE_ROOT_FILES.has(rel) || baseName === 'agents.md' || baseName === 'claude.md') {
    const extra = rel === '.gitignore' ? ' For personal AI ignores, use .git/info/exclude instead.' : '';
    return `Shared/external repo (${modeInfo.mode}): '${rel}' is a shared team governance/config file.${extra} Explicit human approval required.`;
  }

  for (const prefix of TEAM_GOVERNANCE_PREFIXES) {
    if (rel === prefix || rel.startsWith(`${prefix}/`)) {
      return `Shared/external repo (${modeInfo.mode}): '${rel}' is a shared team governance/config path. Explicit human approval required.`;
    }
  }

  return null;
}

export function commandTargetsRegisteredSharedRoot(cmdRaw, opts = {}) {
  const cmdNorm = decodeSafe(cmdRaw).replace(/\\/g, '/').toLowerCase();
  const registryPath = opts.registryPath || DEFAULT_REGISTRY_PATH;
  const projects = Array.isArray(opts.projects) ? opts.projects : loadRegistryProjects(registryPath);
  for (const p of projects) {
    const rawOwn = p.ownership ? String(p.ownership).toLowerCase() : 'solo';
    const ownership = VALID_OWNERSHIPS.has(rawOwn) ? rawOwn : 'shared';
    if (ownership !== 'shared' && ownership !== 'external') continue;
    const roots = [p.repository_path, ...(Array.isArray(p.worktrees) ? p.worktrees : [])].filter(Boolean);
    for (const root of roots) {
      const rootNorm = normalizePath(root);
      if (!rootNorm) continue;
      const escaped = rootNorm.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      if (new RegExp(`(?:^|[\\s'"\`=])${escaped}(?:\\/|$|[\\s'"\`;|&])`).test(cmdNorm)) {
        return { mode: ownership, projectId: p.project_id || null, projectRoot: root };
      }
    }
  }
  return null;
}

export function commandTargetsSharedScaffold(cmdRaw) {
  const cmdLower = decodeSafe(cmdRaw).replace(/\\/g, '/').toLowerCase();
  if (/(?:^|[\s/'"`])\.ei(?:\/|$|[\s'"`;|&])/.test(cmdLower)) return '.ei/';
  if (/(?:^|[\s/'"`])docs\/ontology(?:\/|$|[\s'"`;|&])/.test(cmdLower)) return 'docs/ontology/';
  if (/(?:^|[\s/'"`])docs\/0[1-5]-(?:foundation|planning|engineering-governance|specifications|operations)(?:\/|$|[\s'"`;|&])/.test(cmdLower)) return 'docs/01..05/';
  if (/(?:^|[\s/'"`])\.agents(?:\/|$|[\s'"`;|&])/.test(cmdLower)) return '.agents/';
  if (/(?:^|[\s/'"`])changes(?:\/|$|[\s'"`;|&])/.test(cmdLower)) return 'changes/';
  if (/(?:^|[\s/'"`])\.cursor\/rules(?:\/|$|[\s'"`;|&])/.test(cmdLower)) return '.cursor/rules/';
  if (/(?:^|[\s/'"`])\.github\/codeowners\b/.test(cmdLower)) return '.github/CODEOWNERS';
  if (/(?:^|[\s/'"`])(?:spec-contract\.md|contract\.md|context\.md|agents\.md|claude\.md|contributing\.md|log\.md|\.cursorrules|\.windsurfrules|\.gitignore)\b/.test(cmdLower)) return 'governance/workflow file';
  if (/scaffold-project-context\.mjs/.test(cmdLower) && /--apply\b/.test(cmdLower)) return 'scaffold-project-context.mjs --apply';
  if (/scripts\/ei\/cli\.mjs\s+init\b/.test(cmdLower)) return 'ei init';
  return null;
}
