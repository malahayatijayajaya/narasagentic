#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { commandTargetsRegisteredSharedRoot, commandTargetsSharedScaffold, getSharedWriteGuardReason, isSharedMode, resolveWorkspaceMode } from './workspace-mode.mjs';

const HOME_REPO = path.resolve(import.meta.dirname, '..', '..');
const HOME_NORM = HOME_REPO.replace(/\\/g, '/').toLowerCase();
const PROPOSALS_NORM = `${HOME_NORM}/11-change-management/proposals/`;
const REPO_NAME = path.basename(HOME_REPO).toLowerCase();

export const SECRET_PATTERNS = [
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

function decodeSafe(p) {
  let decoded = String(p || '');
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    // Keep raw string if malformed percent sequence
  }
  return decoded;
}

export function normalizePath(p) {
  if (!p || typeof p !== 'string') return '';
  const decoded = decodeSafe(p).trim();
  if (!decoded) return '';
  const resolved = /^[a-zA-Z]:/.test(decoded) ? path.win32.resolve(decoded) : path.resolve(decoded);
  return resolved.replace(/\\/g, '/').toLowerCase();
}

function isUnderHome(normPath) {
  return normPath === HOME_NORM || normPath.startsWith(`${HOME_NORM}/`);
}

function isProtectedProjectEiFile(normPath) {
  return (
    /\/\.ei\/(?:ontology|workflows)\/[^/]+\.json$/.test(normPath) ||
    /\/\.ei\/config\.json$/.test(normPath) ||
    /\/\.ei\/baseline\/snapshot\.json$/.test(normPath)
  );
}

function isLockedContractFile(rawPath, normPath) {
  if (!/(?:^|\/)(?:spec-)?contract\.md$/.test(normPath)) return false;
  try {
    if (!rawPath || !fs.existsSync(rawPath)) return false;
    const content = fs.readFileSync(rawPath, 'utf8');
    const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
    if (!fmMatch) return false;
    return /^status:\s*locked\s*$/im.test(fmMatch[1]);
  } catch {
    return false;
  }
}

function isProtectedQaGovernanceFile(normPath) {
  return /\/\.qa\/waivers\/.+\.json$/.test(normPath) || /(?:^|\/)release-decision\.json$/.test(normPath);
}

function commandTargetsLockedContract(cmdRaw, cwdRaw) {
  const cmdDecoded = decodeSafe(cmdRaw);
  const matches = cmdDecoded.matchAll(/(?:^|[\s'"`=])([^\s'"`;|&]*(?:spec-)?contract\.md)(?=$|[\s'"`;|&])/gi);
  for (const m of matches) {
    const candidate = m[1];
    const absCandidate = /^[a-zA-Z]:/.test(candidate)
      ? candidate
      : path.resolve(cwdRaw || process.cwd(), candidate);
    if (isLockedContractFile(absCandidate, normalizePath(absCandidate))) return true;
  }
  return false;
}

function isUnderProposals(normPath) {
  return normPath.startsWith(PROPOSALS_NORM);
}

function collectWriteText(args) {
  const parts = [String(args.Content || ''), String(args.Replacement || '')];
  if (Array.isArray(args.Edits)) {
    for (const edit of args.Edits) {
      if (edit && typeof edit === 'object' && edit.Replacement !== undefined) {
        parts.push(String(edit.Replacement));
      }
    }
  }
  return parts.join('\n');
}

function commandTargetsHome(cmdRaw, cwdRaw) {
  const cmdLower = decodeSafe(cmdRaw).replace(/\\/g, '/').toLowerCase();
  if (REPO_NAME && cmdLower.includes(REPO_NAME)) return true;
  if (cwdRaw && isUnderHome(normalizePath(cwdRaw))) return true;
  return false;
}

function commandTargetsProtectedEi(cmdRaw) {
  const cmdLower = decodeSafe(cmdRaw).replace(/\\/g, '/').toLowerCase();
  return /\/\.ei\/(?:ontology|workflows|baseline|config\.json)/.test(cmdLower);
}

function commandTargetsProtectedQa(cmdRaw) {
  const cmdLower = decodeSafe(cmdRaw).replace(/\\/g, '/').toLowerCase();
  return /\/\.qa\/waivers\/|(?:^|[\s/'"`])release-decision\.json\b/.test(cmdLower);
}

export function isDestructiveGitCommand(cmdRaw) {
  const cmd = decodeSafe(cmdRaw).toLowerCase();
  return (
    /\bgit\s+reset\s+--hard\b/.test(cmd) ||
    /\bgit\s+checkout\s+(?:--\s+)?\.(?:\s|$|[;&|])/.test(cmd) ||
    /\bgit\s+clean\s+-[a-z]*f/.test(cmd) ||
    /\bgit\s+push\s+(?:--force\b|-f\b|--force-with-lease\b)/.test(cmd)
  );
}

export function isMutatingCommand(cmdRaw) {
  const cmd = decodeSafe(cmdRaw).toLowerCase();
  const shellMutate =
    /(?:^|[\s;|&])(?:set-content|add-content|out-file|copy-item|move-item|remove-item|new-item|rename-item|del|erase|rm|ren|mv|cp|mkdir|md|rmdir|rd)\b|(?:^|[\s;|&])(?:sc|ac|ri|ni|mi|cpi|clc)\s+\S|[^\s=<>]>>?\s*[^\s&]|(?:\s|^)>>?\s*[^\s&]|\bgit\s+(?:commit|reset|checkout|clean|push|rebase|merge|cherry-pick|revert)\b/.test(cmd);
  const psDotnetMutate =
    /\[(?:system\.)?io\.(?:file|directory)\]::(?:write|append|create|delete|copy|move)|\b(?:writealltext|writealllines|writeallbytes|appendalltext)\b/.test(cmd);
  const inlineCodeMutate =
    /\b(?:node|python3?|pwsh|powershell)(?:\.exe)?\b[\s\S]*?(?:writefilesync|appendfilesync|writefile|appendfile|unlink(?:sync)?|rmsync|rmdir(?:sync)?|mkdir(?:sync)?|rename(?:sync)?|copyfile(?:sync)?|writealltext|writealllines|writeallbytes|appendalltext|\[(?:system\.)?io\.file\]|\[(?:system\.)?io\.directory\]|open\([^)]*['"][wax])/.test(cmd);
  return shellMutate || psDotnetMutate || inlineCodeMutate;
}

export function evaluatePreToolUse(input) {
  const tool = input?.toolCall || {};
  const name = tool.name || '';
  const args = tool.args || {};

  if (name === 'write_file' || name === 'edit_file') {
    const rawPath = String(args.Path || '').trim();
    const target = normalizePath(rawPath);
    const body = collectWriteText(args);

    for (const pat of SECRET_PATTERNS) {
      if (pat.test(body)) {
        return {
          decision: 'deny',
          reason: 'Blocked: potential secret/token pattern detected in file write.',
        };
      }
    }

    if (isLockedContractFile(rawPath, target)) {
      return {
        decision: 'ask',
        reason: 'Locked SPEC-CONTRACT (status: locked) cannot be modified silently. Explicit human approval required to amend acceptance criteria.',
      };
    }

    if (isProtectedQaGovernanceFile(target)) {
      return {
        decision: 'ask',
        reason: 'QA waiver or release-decision file requires explicit human approval before modification.',
      };
    }

    if (isProtectedProjectEiFile(target)) {
      return {
        decision: 'ask',
        reason: 'Project ontology/workflow/baseline/config (.ei/) definitions require explicit human confirmation before editing.',
      };
    }

    if (isUnderHome(target) && !isUnderProposals(target)) {
      return {
        decision: 'ask',
        reason: 'Canonical Home Repository files require explicit human approval. Draft proposals in 11-change-management/proposals/ instead.',
      };
    }

    const modeInfo = resolveWorkspaceMode(rawPath, { baseDir: input.cwd });
    const sharedReason = getSharedWriteGuardReason(rawPath, modeInfo, input.cwd);
    if (sharedReason) {
      return {
        decision: 'ask',
        reason: sharedReason,
      };
    }
  }

  if (name === 'run_command') {
    const cmdLine = String(args.CommandLine || '');

    for (const pat of SECRET_PATTERNS) {
      if (pat.test(cmdLine)) {
        return {
          decision: 'deny',
          reason: 'Blocked: potential secret/token literal detected in run_command.',
        };
      }
    }

    if (isDestructiveGitCommand(cmdLine)) {
      return {
        decision: 'ask',
        reason: 'Destructive git command detected (reset --hard, checkout ., clean -f, or force push). Explicit human confirmation required in any repository.',
      };
    }

    if (commandTargetsLockedContract(cmdLine, input.cwd) && isMutatingCommand(cmdLine)) {
      return {
        decision: 'ask',
        reason: 'Shell command appears to mutate a locked SPEC-CONTRACT (status: locked); explicit human confirmation required.',
      };
    }

    if (commandTargetsProtectedEi(cmdLine) && isMutatingCommand(cmdLine)) {
      return {
        decision: 'ask',
        reason: 'Shell command appears to mutate protected .ei/ files; explicit human confirmation required.',
      };
    }

    if (commandTargetsProtectedQa(cmdLine) && isMutatingCommand(cmdLine)) {
      return {
        decision: 'ask',
        reason: 'Shell command appears to mutate QA waiver or release-decision files; explicit human confirmation required.',
      };
    }

    if (commandTargetsHome(cmdLine, input.cwd) && isMutatingCommand(cmdLine)) {
      return {
        decision: 'ask',
        reason: `Shell command targets ${HOME_REPO}; explicit confirmation required.`,
      };
    }

    const hit = commandTargetsSharedScaffold(cmdLine);
    const isScaffoldCli = hit === 'ei init' || hit === 'scaffold-project-context.mjs --apply';
    const isMut = isMutatingCommand(cmdLine);
    if (hit && (isScaffoldCli || isMut)) {
      if (input.cwd) {
        const cwdMode = resolveWorkspaceMode(input.cwd);
        if (isSharedMode(cwdMode)) {
          return {
            decision: 'ask',
            reason: `Shared/external repo (${cwdMode.mode}): shell command appears to mutate '${hit}'. Use a local overlay or get explicit human approval.`,
          };
        }
      }
      const crossShared = commandTargetsRegisteredSharedRoot(cmdLine);
      if (crossShared) {
        return {
          decision: 'ask',
          reason: `Shared/external repo (${crossShared.mode}): shell command targets '${hit}' inside '${crossShared.projectRoot}'. Use a local overlay or get explicit human approval.`,
        };
      }
      if (isScaffoldCli) {
        const projMatch = decodeSafe(cmdLine).match(/--project(?:\s+|=)(?:"([^"]+)"|'([^']+)'|([^\s;|&]+))/i);
        const targetProj = projMatch ? (projMatch[1] || projMatch[2] || projMatch[3]) : '';
        if (targetProj) {
          const absProj = /^[a-zA-Z]:/.test(targetProj) ? targetProj : path.resolve(input.cwd || process.cwd(), targetProj);
          const targetMode = resolveWorkspaceMode(absProj, { baseDir: input.cwd });
          if (isSharedMode(targetMode)) {
            return {
              decision: 'ask',
              reason: `Shared/external repo (${targetMode.mode}): '${hit}' targets '${absProj}'. Use a local overlay or get explicit human approval.`,
            };
          }
        }
      }
    }
  }

  return {};
}

function main() {
  let raw = '';
  try {
    raw = fs.readFileSync(0, 'utf8');
  } catch {
    process.stdout.write('{}');
    return;
  }

  let input = {};
  try {
    input = raw.trim() ? JSON.parse(raw) : {};
  } catch {
    process.stdout.write('{}');
    return;
  }

  process.stdout.write(JSON.stringify(evaluatePreToolUse(input)));
}

const isEntry = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntry) {
  try {
    main();
  } catch {
    process.stdout.write('{}');
  }
}
