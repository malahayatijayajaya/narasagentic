import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

export const SCHEMA_VERSION = '1.0.0';
export const HOME_REPO = path.resolve(import.meta.dirname, '..', '..');

export const NODE_TYPES = new Set([
  'business_entity',
  'derived_metric',
  'business_rule',
  'workflow',
  'workflow_step',
  'db_table',
  'db_column',
  'api_endpoint',
  'service',
  'ui_component',
  'feature',
  'permission',
  'test',
  'adr',
  'migration',
  'external_integration',
]);

export const EDGE_TYPES = new Set([
  'IMPLEMENTS',
  'REFERENCES',
  'DEPENDS_ON',
  'DERIVED_FROM',
  'CALCULATED_FROM',
  'READS_FROM',
  'WRITES_TO',
  'PERSISTS_TO',
  'CONSUMES',
  'PRODUCES',
  'PRECEDES',
  'FOLLOWED_BY',
  'REQUIRES',
  'AFFECTS',
  'VALIDATES',
  'CONTRADICTS',
]);

export const KNOWLEDGE_STATUSES = new Set([
  'confirmed',
  'inferred',
  'proposed',
  'unknown',
  'deprecated',
]);

export const VERIFICATION_STATUSES = new Set([
  'verified',
  'unverified',
  'stale',
  'conflicted',
]);

export const DEFAULT_EXCLUDE_DIRS = new Set([
  '.git',
  'node_modules',
  '.next',
  'dist',
  'build',
  'coverage',
  '.turbo',
  '.cache',
  'scratch',
  '__pycache__',
]);

export const INDEXABLE_EXTS = new Set([
  '.js', '.mjs', '.cjs', '.jsx',
  '.ts', '.tsx', '.cs', '.py', '.go',
  '.java', '.kt', '.rs', '.rb', '.php',
  '.sql', '.prisma', '.graphql', '.gql', '.proto',
  '.md', '.mdx', '.json', '.yaml', '.yml', '.toml',
]);

const SKIP_FILE_SUFFIXES = [
  '.map', '.tsbuildinfo', '.min.js', '.min.css', '.d.ts.map', '.env.local',
];

const SKIP_FILENAMES = new Set([
  'package-lock.json', 'pnpm-lock.yaml', 'yarn.lock', 'composer.lock', 'cargo.lock',
]);

export function isIndexableFile(fileName, ext) {
  const lower = String(fileName || '').toLowerCase();
  if (SKIP_FILENAMES.has(lower)) return false;
  if (SKIP_FILE_SUFFIXES.some((sfx) => lower.endsWith(sfx))) return false;
  return INDEXABLE_EXTS.has(ext);
}

export const DEFAULT_CONFIG = {
  schema_version: SCHEMA_VERSION,
  project_id: '',
  project_name: '',
  description: '',
  ontology_dir: '.ei/ontology',
  workflows_dir: '.ei/workflows',
  graph_dir: '.ei/graph',
  baseline_file: '.ei/baseline/snapshot.json',
  cache_dir: '.ei/cache',
  human_ontology_docs_dir: 'docs/ontology',
  sdlc_docs_dir: 'docs',
  token_budget_default: 4000,
  token_budget_max: 8000,
  strict_defaults: {
    fail_on_hard_errors: true,
    fail_on_warnings: false,
    check_docs_drift: true,
  },
  exclude_dirs: Array.from(DEFAULT_EXCLUDE_DIRS),
};

export function decodeSafePath(p) {
  let decoded = String(p || '');
  try {
    decoded = decodeURIComponent(decoded);
  } catch {
    // Keep original if malformed percent-encoding
  }
  return decoded;
}

export function toPosixRel(rootDir, absPath) {
  return path.relative(rootDir, absPath).replace(/\\/g, '/');
}

export function sha256Text(text) {
  return crypto.createHash('sha256').update(String(text ?? ''), 'utf8').digest('hex');
}

export function sha256File(absPath) {
  return sha256Text(fs.readFileSync(absPath, 'utf8'));
}

export function estimateTokens(text) {
  return Math.max(1, Math.ceil(Buffer.byteLength(String(text ?? ''), 'utf8') / 4));
}

export function todayIso() {
  return new Date().toISOString().slice(0, 10);
}

export function slugify(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'item';
}

export function normalizeTerm(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[_\-./:]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

export function readJson(filePath, fallback = null) {
  if (!fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

export function writeJson(filePath, data) {
  ensureDir(path.dirname(filePath));
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + '\n', 'utf8');
}

export function readJsonl(filePath) {
  if (!fs.existsSync(filePath)) return [];
  const raw = fs.readFileSync(filePath, 'utf8');
  const out = [];
  for (const line of raw.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    out.push(JSON.parse(trimmed));
  }
  return out;
}

export function writeJsonl(filePath, items) {
  ensureDir(path.dirname(filePath));
  const body = items.map((item) => JSON.stringify(item)).join('\n');
  fs.writeFileSync(filePath, body ? body + '\n' : '', 'utf8');
}

export function getProjectEiDir(projectDir) {
  return path.join(decodeSafePath(projectDir), '.ei');
}

export function loadConfig(projectDir) {
  const root = path.resolve(decodeSafePath(projectDir));
  const cfgPath = path.join(root, '.ei', 'config.json');
  const stored = readJson(cfgPath, null);
  if (!stored) return null;
  return { ...DEFAULT_CONFIG, ...stored };
}

export function walkProjectFiles(projectDir, excludeDirs = DEFAULT_EXCLUDE_DIRS, { filterIndexable = false } = {}) {
  const root = path.resolve(decodeSafePath(projectDir));
  const excludes = new Set(excludeDirs);
  const files = [];

  function walk(dir) {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const full = path.join(dir, entry.name);
      const rel = toPosixRel(root, full);
      if (entry.isDirectory()) {
        if (excludes.has(entry.name) || excludes.has(rel)) continue;
        if (rel === '.ei' || rel.startsWith('.ei/')) continue;
        walk(full);
      } else if (entry.isFile()) {
        const ext = path.extname(entry.name).toLowerCase();
        if (filterIndexable && !isIndexableFile(entry.name, ext)) continue;
        files.push({ abs: full, rel, ext });
      }
    }
  }

  walk(root);
  return files.sort((a, b) => a.rel.localeCompare(b.rel));
}

export function tokenize(text) {
  const raw = String(text || '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/[^a-zA-Z0-9_]+/g, ' ')
    .toLowerCase();
  const parts = raw.split(/\s+/).filter((t) => t.length >= 2);
  const expanded = [];
  for (const p of parts) {
    expanded.push(p);
    if (p.includes('_')) {
      for (const sub of p.split('_')) {
        if (sub.length >= 2) expanded.push(sub);
      }
    }
  }
  return expanded;
}

export function loadOntologyFiles(projectDir, cfg) {
  const dir = path.join(projectDir, cfg.ontology_dir);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => ({
      file: f,
      abs: path.join(dir, f),
      rel: `${cfg.ontology_dir}/${f}`,
      data: readJson(path.join(dir, f), null),
    }))
    .filter((x) => x.data);
}

export function loadWorkflowFiles(projectDir, cfg) {
  const dir = path.join(projectDir, cfg.workflows_dir);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith('.json'))
    .sort()
    .map((f) => ({
      file: f,
      abs: path.join(dir, f),
      rel: `${cfg.workflows_dir}/${f}`,
      data: readJson(path.join(dir, f), null),
    }))
    .filter((x) => x.data);
}
