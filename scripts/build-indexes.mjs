#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { parseFrontmatter } from './frontmatter.mjs';

const HOME_REPO = 'C:\\engineering-intelligence-home';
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

function collectRecords(subDir) {
  const base = path.join(HOME_REPO, subDir);
  return walkMarkdown(base)
    .filter((f) => !['INDEX.md', 'README.md'].includes(path.basename(f)))
    .map((f) => ({
      rel: path.relative(base, f).replace(/\\/g, '/'),
      meta: parseFrontmatter(fs.readFileSync(f, 'utf8')) || {},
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

function parseProjectsYaml(yamlText) {
  const projects = [];
  let cur = null;
  let inListKey = null;
  for (const rawLine of yamlText.replace(/\r\n/g, '\n').split('\n')) {
    const trimmed = rawLine.trim();
    if (!trimmed || trimmed.startsWith('#') || trimmed === 'projects:') continue;
    const itemStart = rawLine.match(/^\s{2}-\s+([a-zA-Z0-9_]+):\s*(.*)$/);
    if (itemStart) {
      if (cur) projects.push(cur);
      cur = {};
      inListKey = null;
      cur[itemStart[1]] = itemStart[2].trim();
      continue;
    }
    if (!cur) continue;
    const listItem = rawLine.match(/^\s{6}-\s+(.+)$/);
    if (listItem && inListKey) {
      cur[inListKey].push(listItem[1].trim());
      continue;
    }
    const kv = rawLine.match(/^\s{4}([a-zA-Z0-9_]+):\s*(.*)$/);
    if (kv) {
      const [, k, v] = kv;
      if (v === '') {
        cur[k] = [];
        inListKey = k;
      } else {
        inListKey = null;
        if (v.startsWith('[') && v.endsWith(']')) {
          cur[k] = v.slice(1, -1).split(',').map((s) => s.trim()).filter(Boolean);
        } else {
          cur[k] = v === 'null' ? null : v;
        }
      }
    }
  }
  if (cur) projects.push(cur);
  return projects;
}

const projectsYamlPath = path.join(HOME_REPO, '08-project-registry', 'projects.yaml');
const projects = fs.existsSync(projectsYamlPath)
  ? parseProjectsYaml(fs.readFileSync(projectsYamlPath, 'utf8'))
  : [];

const projIndex = [
  '# Verified Project Registry (`08-project-registry`)',
  '',
  '> **Auto-generated from [projects.yaml](projects.yaml)** via `node scripts/build-indexes.mjs`. Edit `projects.yaml` only — do not edit this index manually.',
  '',
  '| ID | Project Name | Local Path | Track | `.ei/` | Stack | Entrypoint | Notes / Exceptions | Status |',
  '| :--- | :--- | :--- | :---: | :---: | :--- | :--- | :--- | :---: |',
  ...projects.map((p) => {
    const stackStr = Array.isArray(p.stack) ? p.stack.slice(0, 4).join(', ') : (p.stack || '-');
    const eiStr = p.ei_enabled === 'true' || p.ei_enabled === true ? 'Yes' : 'No';
    const wt = Array.isArray(p.worktrees) && p.worktrees.length ? ` (+ \`${p.worktrees.join(', ')}\`)` : '';
    const entry = p.instruction_entrypoint ? `\`${p.instruction_entrypoint}\`` : '-';
    const note = [p.stack_notes, p.notes].filter(Boolean).join(' ') || '-';
    return `| \`${p.project_id}\` | **${p.name}** | \`${p.repository_path}\`${wt} | \`${p.track || '-'}\` | ${eiStr} | ${stackStr} | ${entry} | ${note.replace(/\|/g, '\\|')} | \`${p.status || 'active'}\` |`;
  }),
  '',
  '## Known Workstation Caveats',
  '- `C:\\Engineering%20Academy` is a stray URI-encoded folder from `INC-2026-003` (not a separate project).',
  '- Always verify on-disk existence with `node scripts/validate-memory.mjs` (warns non-blockingly when a registered path is missing or moved).',
  '',
].join('\n');

const targets = [
  { file: path.join(HOME_REPO, '05-error-intelligence', 'INDEX.md'), content: errIndex },
  { file: path.join(HOME_REPO, '04-memory', 'INDEX.md'), content: memIndex },
  { file: path.join(HOME_REPO, '08-project-registry', 'INDEX.md'), content: projIndex },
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
  console.log(`INDEX CHECK PASSED: ${prevs.length} prevention rules, ${incs.length} incidents, ${lessons.length} lessons, ${decMem.length + epiMem.length} memory records, ${projects.length} projects.`);
} else {
  console.log(`INDEX BUILD COMPLETE: ${prevs.length} prevention rules, ${incs.length} incidents, ${lessons.length} lessons, ${decMem.length + epiMem.length} memory records, ${projects.length} projects.`);
}
