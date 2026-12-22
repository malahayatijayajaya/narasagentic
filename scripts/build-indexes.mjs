#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const HOME_REPO = path.resolve(import.meta.dirname, '..');
const CHECK_ONLY = process.argv.includes('--check');

function walkMarkdown(dir) {
  if (!fs.existsSync(dir)) return [];
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) out.push(...walkMarkdown(full));
    else if (entry.isFile() && entry.name.endsWith('.md')) out.push(full);
  }
  return out;
}

function extractMeta(file) {
  const raw = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  if (!raw.startsWith('---\n')) return null;
  const end = raw.indexOf('\n---\n', 4);
  if (end === -1) return null;
  const meta = {};
  for (const line of raw.slice(4, end).split('\n')) {
    const idx = line.indexOf(':');
    if (idx === -1) continue;
    const k = line.slice(0, idx).trim();
    const v = line.slice(idx + 1).trim().replace(/^["']|["']$/g, '');
    meta[k] = v;
  }
  return meta;
}

function collectRecords(subDir) {
  const base = path.join(HOME_REPO, subDir);
  return walkMarkdown(base)
    .filter((f) => !['INDEX.md', 'README.md'].includes(path.basename(f)))
    .map((f) => ({
      rel: path.relative(base, f).replace(/\\/g, '/'),
      meta: extractMeta(f) || {},
    }))
    .filter((r) => r.meta.id && r.meta.status !== 'archived' && r.meta.status !== 'rejected')
    .sort((a, b) => String(a.meta.id).localeCompare(String(b.meta.id)));
}

const memRecords = collectRecords('04-memory');
const errRecords = collectRecords('05-error-intelligence');

const prevs = errRecords.filter((r) => String(r.meta.id).startsWith('PREV-'));
const incs = errRecords.filter((r) => String(r.meta.id).startsWith('INC-'));
const lessons = errRecords.filter((r) => String(r.meta.id).startsWith('LESSON-'));

const errIndex = [
  '# Error Intelligence Index (`05-error-intelligence`)',
  '',
  'Check this index **before** creating a new incident or applying risky platform/tooling changes.',
  '',
  '## Active Prevention Rules (`prevention-rules/`)',
  '| ID | Rule | Domain | Applicability | Status |',
  '| :--- | :--- | :--- | :--- | :---: |',
  ...prevs.map((r) => `| \`${r.meta.id}\` | [${r.meta.title}](${r.rel}) | \`${r.meta.domain || '-'}\` | ${r.meta.applicability || '-'} | \`${r.meta.status}\` |`),
  '',
  '## Recorded Incidents (`incidents/`)',
  '| ID | Title | Domain | Source Project | Status |',
  '| :--- | :--- | :--- | :--- | :---: |',
  ...incs.map((r) => `| \`${r.meta.id}\` | [${r.meta.title}](${r.rel}) | \`${r.meta.domain || '-'}\` | \`${r.meta.source_project || '-'}\` | \`${r.meta.status}\` |`),
  '',
  '## Extracted Lessons (`lessons-learned/`)',
  '| ID | Lesson | Domain | Status |',
  '| :--- | :--- | :--- | :---: |',
  ...lessons.map((r) => `| \`${r.meta.id}\` | [${r.meta.title}](${r.rel}) | \`${r.meta.domain || '-'}\` | \`${r.meta.status}\` |`),
  '',
].join('\n');

const decMem = memRecords.filter((r) => r.meta.type === 'declarative');
const epiMem = memRecords.filter((r) => r.meta.type === 'episodic');

const memIndex = [
  '# Persistent Memory Index (`04-memory`)',
  '',
  'Master catalog separating **Declarative**, **Procedural** (`06-skills/`), and **Episodic** memory.',
  '',
  '## 1. Declarative Memory (`declarative/`)',
  '| ID | Title | Domain | Status |',
  '| :--- | :--- | :--- | :---: |',
  ...decMem.map((r) => `| \`${r.meta.id}\` | [${r.meta.title}](${r.rel}) | \`${r.meta.domain || '-'}\` | \`${r.meta.status}\` |`),
  '',
  '## 2. Procedural Memory (`procedural/` -> `06-skills/`)',
  '- Canonical skill catalog: [procedural/README.md](procedural/README.md)',
  '',
  '## 3. Episodic Memory (`episodic/`)',
  '| ID | Title | Source | Status |',
  '| :--- | :--- | :--- | :---: |',
  ...epiMem.map((r) => `| \`${r.meta.id}\` | [${r.meta.title}](${r.rel}) | \`${r.meta.source_project || '-'}\` | \`${r.meta.status}\` |`),
  '',
].join('\n');

const targets = [
  { file: path.join(HOME_REPO, '05-error-intelligence', 'INDEX.md'), content: errIndex },
  { file: path.join(HOME_REPO, '04-memory', 'INDEX.md'), content: memIndex },
];

let outOfSync = 0;
for (const t of targets) {
  const current = fs.existsSync(t.file) ? fs.readFileSync(t.file, 'utf8').replace(/\r\n/g, '\n') : '';
  if (current !== t.content) {
    outOfSync++;
    if (!CHECK_ONLY) fs.writeFileSync(t.file, t.content, 'utf8');
  }
}

if (CHECK_ONLY && outOfSync > 0) {
  console.error(`INDEX CHECK FAILED: ${outOfSync} index file(s) out of date. Run node scripts/build-indexes.mjs`);
  process.exit(1);
}

if (CHECK_ONLY) {
  console.log(`INDEX CHECK PASSED: ${prevs.length} prevention rules, ${incs.length} incidents, ${lessons.length} lessons, ${decMem.length + epiMem.length} memory records.`);
} else {
  console.log(`INDEX BUILD COMPLETE: ${prevs.length} prevention rules, ${incs.length} incidents, ${lessons.length} lessons, ${decMem.length + epiMem.length} memory records.`);
}
