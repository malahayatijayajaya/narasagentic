#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const HOME_REPO = path.resolve(import.meta.dirname, '..', '..');
const HOME_NORM = HOME_REPO.replace(/\\/g, '/').toLowerCase();
const PROPOSALS_NORM = `${HOME_NORM}/11-change-management/proposals/`;
const SECRET_PATTERNS = [
  /-----BEGIN [A-Z0-9 ]+ PRIVATE KEY-----/,
  /\bghp_[A-Za-z0-9]{20,}\b/,
  /\bsk-[A-Za-z0-9]{20,}\b/,
  /\btvly-[A-Za-z0-9]{16,}\b/,
  /\bAIza[A-Za-z0-9_-]{20,}\b/,
];

function normalizePath(p) {
  if (!p || typeof p !== 'string') return '';
  let decoded = p;
  try {
    decoded = decodeURIComponent(p);
  } catch {
    // Keep raw string if malformed percent sequence
  }
  return decoded.replace(/\\/g, '/').toLowerCase();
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
    const body = String(args.Content || '') + '\n' + String(args.Replacement || '');

    if (target.startsWith(HOME_NORM)) {
      for (const pat of SECRET_PATTERNS) {
        if (pat.test(body)) {
          process.stdout.write(JSON.stringify({
            decision: 'deny',
            reason: 'Blocked: potential secret/token pattern detected inside Home Repository write.',
          }));
          return;
        }
      }
      if (!target.startsWith(PROPOSALS_NORM)) {
        process.stdout.write(JSON.stringify({
          decision: 'ask',
          reason: 'Canonical Home Repository files require explicit human approval. Draft proposals in 11-change-management/proposals/ instead.',
        }));
        return;
      }
    }
  }

  if (name === 'run_command') {
    const cmd = normalizePath(args.CommandLine);
    const repoName = path.basename(HOME_REPO).toLowerCase();
    const writesHome = cmd.includes(repoName) &&
      /(>|set-content|add-content|out-file|copy-item|move-item|remove-item|del\s|rm\s|mkdir|rmdir|git\s+(commit|reset|checkout|clean))/.test(cmd);
    if (writesHome) {
      process.stdout.write(JSON.stringify({
        decision: 'ask',
        reason: `Shell command targets ${HOME_REPO}; explicit confirmation required.`,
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
