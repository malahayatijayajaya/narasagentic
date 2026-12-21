#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { parseFrontmatter } from './frontmatter.mjs';

const HOME_REPO = 'C:\\engineering-intelligence-home';
const RULES_DIR = path.join(process.env.USERPROFILE || 'C:\\Users\\USER', '.gemini', 'config', 'rules');
const RECORD_DIRS = [
  '02-engineering-standards',
  '03-knowledge-base',
  '04-memory',
  '05-error-intelligence',
  '11-change-management/proposals',
  '11-change-management/archive',
];
const LINK_SCAN_DIRS = [
  '00-governance',
  '01-agent-instructions',
  '02-engineering-standards',
  '03-knowledge-base',
  '04-memory',
  '05-error-intelligence',
  '08-project-registry',
  '09-context-engine',
  '10-evaluation',
  '11-change-management',
];
const LINK_SCAN_FILES = [
  'README.md',
  'AGENTS.md',
  '06-skills/engineering-standards/SKILL.md',
];
const SECRET_SCAN_DIRS = ['scripts', '06-skills'];
const TEXT_SCAN_EXTS = new Set(['.md', '.mjs', '.js', '.cjs', '.ts', '.tsx', '.json', '.yaml', '.yml', '.ps1', '.sh', '.py']);
const VALID_STATUSES = new Set(['proposed', 'validated', 'deprecated', 'rejected', 'archived']);
const VALID_TRIGGERS = new Set(['always_on', 'model_decision', 'glob', 'manual']);
const SECRET_PATTERNS = [
  /-----BEGIN [A-Z0-9 ]+ PRIVATE KEY-----/,
  /\b(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/,
  /\bsk-[A-Za-z0-9_-]{20,}\b/,
  /\btvly-[A-Za-z0-9_-]{16,}\b/,
  /\bAIza[A-Za-z0-9_-]{20,}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\bsbp_[A-Za-z0-9]{20,}\b/,
  /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/,
  /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/,
  /\b(?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^:\s'"`]+:[^@\s'"`]+@/i,
];

function walkMarkdown(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walkMarkdown(full));
    else if (entry.isFile() && entry.name.endsWith('.md')) results.push(full);
  }
  return results;
}

function walkTextFiles(dir) {
  if (!fs.existsSync(dir)) return [];
  const results = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'node_modules' || entry.name === '.git') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) results.push(...walkTextFiles(full));
    else if (entry.isFile() && TEXT_SCAN_EXTS.has(path.extname(entry.name).toLowerCase())) results.push(full);
  }
  return results;
}

function findBrokenRelativeLinks(filePath, text) {
  const broken = [];
  const dir = path.dirname(filePath);
  const relSource = path.relative(HOME_REPO, filePath);
  let fence = null;
  for (const rawLine of text.replace(/\r\n/g, '\n').split('\n')) {
    const trimmed = rawLine.trimStart();
    if (trimmed.startsWith('```') || trimmed.startsWith('~~~')) {
      const mark = trimmed.slice(0, 3);
      fence = fence === mark ? null : fence || mark;
      continue;
    }
    if (fence !== null) continue;
    const lineNoInlineCode = rawLine.replace(/`[^`]*`/g, '');
    const linkRe = /!?\[[^\]]*\]\((<[^>]+>|[^)\s]+)\)/g;
    let m;
    while ((m = linkRe.exec(lineNoInlineCode)) !== null) {
      let target = m[1];
      if (target.startsWith('<') && target.endsWith('>')) target = target.slice(1, -1);
      if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(target) || target.startsWith('#') || target.includes('{')) continue;
      const targetPath = target.split('#')[0];
      if (!targetPath) continue;
      let decoded = targetPath;
      try {
        decoded = decodeURIComponent(targetPath);
      } catch {
        // Keep raw target if percent-encoding is malformed
      }
      const resolved = path.resolve(dir, decoded);
      if (!fs.existsSync(resolved)) {
        broken.push(`Broken relative link in ${relSource}: ${target}`);
      }
    }
  }
  return broken;
}

const errors = [];
const ids = new Map();
const records = [];
let checkedLinks = 0;

for (const relDir of RECORD_DIRS) {
  const absDir = path.join(HOME_REPO, relDir);
  for (const file of walkMarkdown(absDir)) {
    const base = path.basename(file);
    if (base === 'INDEX.md' || base === 'README.md' || base === 'changelog.md') continue;

    const text = fs.readFileSync(file, 'utf8');
    const relPath = path.relative(HOME_REPO, file);

    for (const pat of SECRET_PATTERNS) {
      if (pat.test(text)) errors.push(`Secret pattern detected in ${relPath}`);
    }

    const meta = parseFrontmatter(text);
    if (!meta) {
      errors.push(`Missing YAML frontmatter: ${relPath}`);
      continue;
    }

    for (const reqKey of ['id', 'title', 'type', 'status', 'created_at']) {
      if (!meta[reqKey]) errors.push(`Missing required field '${reqKey}' in ${relPath}`);
    }

    if (meta.status && !VALID_STATUSES.has(meta.status)) {
      errors.push(`Invalid status '${meta.status}' in ${relPath}`);
    }

    const isProposalDir = relDir === '11-change-management/proposals';
    const isArchiveDir = relDir === '11-change-management/archive';
    if (isProposalDir && meta.status === 'validated') {
      errors.push(`Governance violation: proposal file marked 'validated' in ${relPath}`);
    }
    if (isProposalDir && meta.status === 'archived') {
      errors.push(`Governance violation: archived proposal still in proposals/ (${relPath})`);
    }
    if (!isProposalDir && !isArchiveDir && meta.status === 'proposed') {
      errors.push(`Governance violation: canonical file still marked 'proposed' in ${relPath}`);
    }

    if (meta.id) {
      if (ids.has(meta.id)) {
        errors.push(`Duplicate ID '${meta.id}' in ${relPath} (already in ${ids.get(meta.id)})`);
      } else {
        ids.set(meta.id, relPath);
      }
    }

    records.push({ relPath, meta });
  }
}

for (const rec of records) {
  const related = Array.isArray(rec.meta.related) ? rec.meta.related : [];
  for (const targetId of related) {
    if (!ids.has(targetId)) {
      errors.push(`Broken related ID '${targetId}' in ${rec.relPath}`);
    }
  }
}

for (const relDir of LINK_SCAN_DIRS) {
  const absDir = path.join(HOME_REPO, relDir);
  for (const file of walkMarkdown(absDir)) {
    const text = fs.readFileSync(file, 'utf8');
    const broken = findBrokenRelativeLinks(file, text);
    checkedLinks += 1;
    errors.push(...broken);
  }
}

for (const relFile of LINK_SCAN_FILES) {
  const absFile = path.join(HOME_REPO, relFile);
  if (!fs.existsSync(absFile)) continue;
  const text = fs.readFileSync(absFile, 'utf8');
  const broken = findBrokenRelativeLinks(absFile, text);
  checkedLinks += 1;
  errors.push(...broken);
}

const warnings = [];
const registryPath = path.join(HOME_REPO, '08-project-registry', 'projects.yaml');
if (fs.existsSync(registryPath)) {
  const regText = fs.readFileSync(registryPath, 'utf8');
  const regMatches = regText.matchAll(/^\s*repository_path:\s*(.+)$/gm);
  for (const m of regMatches) {
    const rawPath = m[1].trim().replace(/^['"]|['"]$/g, '');
    if (rawPath && !fs.existsSync(rawPath)) {
      warnings.push(`Registry path missing or moved: ${rawPath}`);
    }
  }
}

for (const relDir of SECRET_SCAN_DIRS) {
  const absDir = path.join(HOME_REPO, relDir);
  for (const file of walkTextFiles(absDir)) {
    const text = fs.readFileSync(file, 'utf8');
    const relPath = path.relative(HOME_REPO, file);
    for (const pat of SECRET_PATTERNS) {
      if (pat.test(text)) {
        errors.push(`Secret pattern detected in ${relPath}`);
        break;
      }
    }
  }
}

if (fs.existsSync(RULES_DIR)) {
  for (const entry of fs.readdirSync(RULES_DIR, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
    const ruleFile = path.join(RULES_DIR, entry.name);
    const meta = parseFrontmatter(fs.readFileSync(ruleFile, 'utf8'));
    if (!meta || !VALID_TRIGGERS.has(meta.trigger)) {
      errors.push(`Antigravity rule missing valid 'trigger' frontmatter: ${ruleFile}`);
    }
  }
}

if (errors.length > 0) {
  console.error(`VALIDATION FAILED (${errors.length} errors):`);
  for (const e of errors) console.error(` - ${e}`);
  process.exit(1);
}

if (warnings.length > 0) {
  for (const w of warnings) console.warn(`WARNING: ${w}`);
}

console.log(`VALIDATION PASSED: ${records.length} governed records verified, ${checkedLinks} docs link-checked, ${warnings.length} warning(s), 0 secret leaks, 0 broken links.`);
