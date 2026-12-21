#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const HOME_NORM = 'c:/engineering-intelligence-home';
const DEFAULT_WARN_BYTES = Number(process.env.HOME_CTX_WARN_BYTES || 320_000);
const DEFAULT_CRITICAL_BYTES = Number(process.env.HOME_CTX_CRITICAL_BYTES || 480_000);
const DEFAULT_WARN_STEPS = Number(process.env.HOME_CTX_WARN_STEPS || 45);

function norm(p) {
  return String(p || '').replace(/\\/g, '/').toLowerCase();
}

function readJsonSafe(file, fallback) {
  try {
    return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : fallback;
  } catch {
    return fallback;
  }
}

function writeJsonSafe(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
}

function hasProjectMarker(dir) {
  const markers = ['package.json', 'pyproject.toml', 'requirements.txt', 'go.mod', 'Cargo.toml', 'pom.xml', 'composer.json'];
  if (markers.some((m) => fs.existsSync(path.join(dir, m)))) return true;
  try {
    return fs.readdirSync(dir).some((name) => /\.(csproj|sln)$/i.test(name));
  } catch {
    return false;
  }
}

function isSoftwareRepo(dir) {
  if (hasProjectMarker(dir)) return true;
  // Detect monorepos (e.g. frontend/, backend/, apps/*, services/*)
  let entries = [];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return false;
  }
  // If root has no .git, treat top-level container folders like C:\projects as non-repo containers
  if (!fs.existsSync(path.join(dir, '.git'))) return false;
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    if (hasProjectMarker(path.join(dir, entry.name))) return true;
  }
  return false;
}

function isMonorepo(dir) {
  if (!fs.existsSync(path.join(dir, '.git'))) return false;
  let entries = [];
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return false;
  }
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith('.') || entry.name === 'node_modules') continue;
    if (hasProjectMarker(path.join(dir, entry.name))) return true;
  }
  return false;
}

function looksLikeNonTrivialRepo(dir) {
  if (isMonorepo(dir)) return true;
  if (['docs', 'prisma', 'migrations', 'db'].some((d) => fs.existsSync(path.join(dir, d)))) return true;
  const codeExts = new Set(['.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.py', '.cs', '.go', '.java', '.sql']);
  let count = 0;
  const skip = new Set(['.git', 'node_modules', '.next', 'dist', 'build', 'coverage', '.cache']);
  const walk = (d, depth) => {
    if (depth > 3 || count >= 10) return;
    let entries;
    try {
      entries = fs.readdirSync(d, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      if (count >= 10) return;
      if (e.isDirectory()) {
        if (!skip.has(e.name)) walk(path.join(d, e.name), depth + 1);
      } else if (e.isFile() && codeExts.has(path.extname(e.name).toLowerCase())) {
        count++;
      }
    }
  };
  walk(dir, 0);
  return count >= 10;
}

function isContainerRoot(dir) {
  if (fs.existsSync(path.join(dir, '.git')) || hasProjectMarker(dir)) return false;
  if (fs.existsSync(path.join(dir, '.ei', 'config.json'))) return false;
  try {
    const subdirs = fs.readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory());
    return subdirs.some((s) => fs.existsSync(path.join(dir, s.name, '.git')));
  } catch {
    return false;
  }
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

  const artifactDir = input.artifactDirectoryPath ? String(input.artifactDirectoryPath) : '';
  const convId = String(input.conversationId || 'default');
  const invocationNum = Number(input.invocationNum ?? 0);
  const steps = Number(input.initialNumSteps ?? 0);
  const transcriptPath = input.transcriptPath ? String(input.transcriptPath) : '';
  const cwd = input.cwd ? String(input.cwd) : '';

  const stateFile = artifactDir ? path.join(artifactDir, 'scratch', '.hook_state.json') : '';
  const state = stateFile ? readJsonSafe(stateFile, {}) : {};
  const convState = state[convId] || { warnedLevel: null, checkedRouter: false };

  const notices = [];
  const userLines = [];

  // 1. Check project context router once per conversation on first invocation
  if (invocationNum === 0 && !convState.checkedRouter && cwd) {
    convState.checkedRouter = true;
    const cwdNorm = norm(cwd);
    const isRealProject =
      cwdNorm &&
      !cwdNorm.startsWith(HOME_NORM) &&
      !cwdNorm.endsWith('/.gemini/antigravity/scratch') &&
      !isContainerRoot(cwd);
    if (isRealProject && fs.existsSync(cwd)) {
      const hasAgents = fs.existsSync(path.join(cwd, 'AGENTS.md'));
      const hasDotAgents = fs.existsSync(path.join(cwd, '.agents'));
      if (!hasAgents && !hasDotAgents) {
        notices.push(
          `[Workspace Router Missing] '${cwd}' has no AGENTS.md or .agents/. Triage Track 0/1/2; for Track 1-2 projects you may run 'node C:/engineering-intelligence-home/scripts/scaffold-project-context.mjs --project "${cwd}" --apply' (with user approval if Track 2).`
        );
      }
      const hasEi = fs.existsSync(path.join(cwd, '.ei', 'config.json'));
      if (isSoftwareRepo(cwd) && looksLikeNonTrivialRepo(cwd) && !hasEi) {
        notices.push(
          `[EI Knowledge Missing] Software repo '${cwd}' has no .ei/config.json. For Track 1-2 feature/audit work, run 'node C:/engineering-intelligence-home/scripts/ei/cli.mjs init --project "${cwd}"' to map ontology, graph & human docs/ontology/.`
        );
      }
    }
  }

  // 2. Measure context pressure with verifiable on-disk evidence
  let bytes = 0;
  if (transcriptPath && fs.existsSync(transcriptPath)) {
    try {
      bytes = fs.statSync(transcriptPath).size;
    } catch {
      bytes = 0;
    }
  }
  const estTokens = Math.round(bytes / 4);
  let level = null;
  if (bytes >= DEFAULT_CRITICAL_BYTES) level = 'critical';
  else if (bytes >= DEFAULT_WARN_BYTES || (steps >= DEFAULT_WARN_STEPS && bytes >= DEFAULT_WARN_BYTES * 0.6)) {
    level = 'warning';
  }

  if (level && convState.warnedLevel !== level && !(convState.warnedLevel === 'critical' && level === 'warning')) {
    convState.warnedLevel = level;
    const kb = (bytes / 1024).toFixed(1);
    const proof = `transcript=${transcriptPath || 'n/a'} (${kb} KB, ~${estTokens} est. tokens, steps=${steps})`;
    const action =
      level === 'critical'
        ? 'Context CRITICAL: immediately inform the user with these exact metrics, save a milestone checkpoint to scratch/ or LOG.md, and recommend running /compact.'
        : 'Context WARNING: inform the user with these exact metrics, avoid loading unnecessary files (use CONTEXT.md / Do NOT load), and suggest /compact soon.';
    notices.push(`[Context Pressure ${level.toUpperCase()}] ${proof}. ${action}`);
    userLines.push(
      `> **Context Pressure (${level.toUpperCase()}):** \`${kb} KB\` (\`~${estTokens}\` est. tokens, \`${steps}\` steps) at \`${transcriptPath || 'unknown'}\`. Pertimbangkan \`/compact\` atau checkpoint agar kualitas terjaga.`
    );
  }

  if (stateFile) {
    state[convId] = convState;
    writeJsonSafe(stateFile, state);
  }

  if (notices.length === 0) {
    process.stdout.write('{}');
    return;
  }

  const stepPayload = {
    systemMessage: {
      systemMessage: notices.join('\n'),
    },
  };
  if (userLines.length > 0) {
    stepPayload.systemMessage.metadata = { user_markdown: userLines.join('\n') };
  }

  process.stdout.write(
    JSON.stringify({
      injectSteps: [stepPayload],
      terminationBehavior: '',
    })
  );
}

try {
  main();
} catch {
  process.stdout.write('{}');
}
