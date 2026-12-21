#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const HOME_NORM = 'c:/engineering-intelligence-home';
const PROPOSALS_NORM = 'c:/engineering-intelligence-home/11-change-management/proposals/';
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

function decodeSafe(p) {
  let decoded = String(p || '');
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    // Keep raw string if malformed percent sequence
  }
  return decoded;
}

function normalizePath(p) {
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
  return /\/\.ei\/(?:ontology|workflows)\/[^/]+\.json$/.test(normPath);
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
  if (cmdLower.includes('engineering-intelligence-home')) return true;
  if (cwdRaw && isUnderHome(normalizePath(cwdRaw))) return true;
  return false;
}

function isMutatingCommand(cmdRaw) {
  const cmd = decodeSafe(cmdRaw).toLowerCase();
  const shellMutate =
    /(?:^|[\s;|&])(?:set-content|add-content|out-file|copy-item|move-item|remove-item|new-item|rename-item|del|erase|rm|ren|mv|cp|mkdir|md|rmdir|rd)\b|(?:\s|^)>>?\s*[^\s]|\bgit\s+(?:commit|reset|checkout|clean|push|rebase|merge|cherry-pick|revert)\b/.test(cmd);
  const psDotnetMutate =
    /\[(?:system\.)?io\.(?:file|directory)\]::(?:write|append|create|delete|copy|move)|\b(?:writealltext|writealllines|writeallbytes|appendalltext)\b/.test(cmd);
  const inlineCodeMutate =
    /\b(?:node|python3?|pwsh|powershell)(?:\.exe)?\b[\s\S]*?(?:writefilesync|appendfilesync|writefile|appendfile|unlink(?:sync)?|rmsync|rmdir(?:sync)?|mkdir(?:sync)?|rename(?:sync)?|copyfile(?:sync)?|writealltext|writealllines|writeallbytes|appendalltext|\[(?:system\.)?io\.file\]|\[(?:system\.)?io\.directory\]|open\([^)]*['"][wax])/.test(cmd);
  return shellMutate || psDotnetMutate || inlineCodeMutate;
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

  const tool = input.toolCall || {};
  const name = tool.name || '';
  const args = tool.args || {};

  if (name === 'write_file' || name === 'edit_file') {
    const target = normalizePath(args.Path);
    const body = collectWriteText(args);

    for (const pat of SECRET_PATTERNS) {
      if (pat.test(body)) {
        process.stdout.write(JSON.stringify({
          decision: 'deny',
          reason: 'Blocked: potential secret/token pattern detected in file write.',
        }));
        return;
      }
    }

    if (isProtectedProjectEiFile(target)) {
      process.stdout.write(JSON.stringify({
        decision: 'ask',
        reason: 'Project ontology/workflow definitions (.ei/ontology/*.json, .ei/workflows/*.json) require explicit human confirmation before editing.',
      }));
      return;
    }

    if (isUnderHome(target) && !isUnderProposals(target)) {
      process.stdout.write(JSON.stringify({
        decision: 'ask',
        reason: 'Canonical Home Repository files require explicit human approval. Draft proposals in 11-change-management/proposals/ instead.',
      }));
      return;
    }
  }

  if (name === 'run_command') {
    const cmdLine = String(args.CommandLine || '');
    if (commandTargetsHome(cmdLine, input.cwd) && isMutatingCommand(cmdLine)) {
      process.stdout.write(JSON.stringify({
        decision: 'ask',
        reason: 'Shell command targets C:\\engineering-intelligence-home; explicit confirmation required.',
      }));
      return;
    }
  }

  process.stdout.write('{}');
}

try {
  main();
} catch {
  process.stdout.write('{}');
}
