#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const HOME_REPO = path.resolve(import.meta.dirname, '..');
const RULES_DIR = path.join(os.homedir(), '.gemini', 'config', 'rules');
const ADAPTER_RULES_DIR = path.join(HOME_REPO, 'adapter', 'antigravity', 'rules');
const RECORD_DIRS = [
  '02-engineering-standards',
  '03-knowledge-base',
  '04-memory',
  '05-error-intelligence',
  '11-change-management/proposals',
];
const LINK_SCAN_DIRS = [
  '00-governance',
  '01-agent-instructions',
  '02-engineering-standards',
  '03-knowledge-base',
  '04-memory',
  '05-error-intelligence',
  '09-context-engine',
  '10-evaluation',
  '11-change-management',
];
const VALID_STATUSES = new Set(['proposed', 'validated', 'deprecated', 'rejected', 'archived']);
const VALID_TRIGGERS = new Set(['always_on', 'model_decision', 'glob', 'manual']);
const SECRET_PATTERNS = [
  /-----BEGIN [A-Z0-9 ]+ PRIVATE KEY-----/,
  /\bghp_[A-Za-z0-9]{20,}\b/,
  /\bsk-[A-Za-z0-9]{20,}\b/,
  /\btvly-[A-Za-z0-9]{16,}\b/,
  /\bAIza[A-Za-z0-9_-]{20,}\b/,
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

function parseFrontmatter(content) {
  const normalized = content.replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) return null;
  const end = normalized.indexOf('\n---\n', 4);
  if (end === -1) return null;
  const block = normalized.slice(4, end);
  const meta = {};
  let currentListKey = null;
  for (const rawLine of block.split('\n')) {
    const line = rawLine.trimEnd();
    if (!line || line.trimStart().startsWith('#')) continue;
    const listMatch = line.match(/^\s+-\s+(.*)$/);
    if (listMatch && currentListKey) {
      meta[currentListKey].push(listMatch[1].trim().replace(/^["']|["']$/g, ''));
      continue;
    }
    const kvMatch = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (!kvMatch) continue;
    const [, key, rawVal] = kvMatch;
    const val = rawVal.trim();
    currentListKey = null;
    if (val === '' || val === '[]') {
      meta[key] = [];
      if (val === '') currentListKey = key;
    } else if (val.startsWith('[') && val.endsWith(']')) {
      meta[key] = val.slice(1, -1).split(',').map((s) => s.trim().replace(/^["']|["']$/g, '')).filter(Boolean);
    } else {
      meta[key] = val.replace(/^["']|["']$/g, '');
    }
  }
  return meta;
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

function checkRulesDir(dir, errors) {
  if (!fs.existsSync(dir)) return;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
    const ruleFile = path.join(dir, entry.name);
    const meta = parseFrontmatter(fs.readFileSync(ruleFile, 'utf8'));
    if (!meta || !VALID_TRIGGERS.has(meta.trigger)) {
      errors.push(`Antigravity rule missing valid 'trigger' frontmatter: ${ruleFile}`);
    }
  }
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

    const isProposalDir = relDir.startsWith('11-change-management');
    if (isProposalDir && meta.status === 'validated') {
      errors.push(`Governance violation: proposal file marked 'validated' in ${relPath}`);
    }
    if (!isProposalDir && meta.status === 'proposed') {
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

checkRulesDir(ADAPTER_RULES_DIR, errors);
checkRulesDir(RULES_DIR, errors);

if (errors.length > 0) {
  console.error(`VALIDATION FAILED (${errors.length} errors):`);
  for (const e of errors) console.error(` - ${e}`);
  process.exit(1);
}

console.log(`VALIDATION PASSED: ${records.length} governed records verified, ${checkedLinks} docs link-checked, 0 secret leaks, 0 broken links.`);
