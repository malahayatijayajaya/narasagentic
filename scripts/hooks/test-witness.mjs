#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const NON_VERIFY_PREFIX_RE = /^(?:echo|write-output|write-host|printf|cat|type|get-content|ls|dir|get-childitem|git\s+(?:status|log|diff|show|branch)|rem|#)\b/i;
const REAL_TEST_SEG_RE = /^(?:(?:npm|pnpm|yarn|bun)(?:\.cmd)?\s+(?:run\s+)?(?:test|vitest|jest)\b|npx(?:\.cmd)?\s+(?:vitest|jest|playwright|mocha|ava)\b|node(?:\.exe)?\s+--test\b|(?:vitest|jest|pytest|mocha|ava|cargo\s+test|go\s+test|dotnet\s+test|mvn\s+test|gradle\s+test)\b)/i;
const HOME_VALIDATE_SEG_RE = /^node(?:\.exe)?\s+[^\n]*?(?:validate-memory|build-indexes|self-eval|ei[/\\]cli\.mjs\s+validate)(?:\.mjs)?\b/i;

export function isRealVerificationCommand(cmd, dirtyFiles = []) {
  const segments = String(cmd || '').split(/[;\r\n]+|\|\||&&/);
  const onlyHomeOrDocsDirty =
    Array.isArray(dirtyFiles) &&
    dirtyFiles.length > 0 &&
    dirtyFiles.every((f) => {
      const norm = String(f || '').replace(/\\/g, '/').toLowerCase();
      return (
        norm.startsWith('c:/engineering-intelligence-home/') ||
        norm.includes('/.ei/') ||
        /\/docs\/ontology\//.test(norm) ||
        norm.endsWith('.md')
      );
    });

  for (const rawSeg of segments) {
    const seg = rawSeg.trim();
    if (!seg || NON_VERIFY_PREFIX_RE.test(seg)) continue;
    if (REAL_TEST_SEG_RE.test(seg)) return true;
    if (HOME_VALIDATE_SEG_RE.test(seg) && (dirtyFiles.length === 0 || onlyHomeOrDocsDirty)) return true;
  }
  return false;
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

function isIgnoredTarget(target, artifactDir) {
  const norm = String(target || '').replace(/\\/g, '/').toLowerCase();
  if (!norm) return true;
  if (/\/scratch\//.test(norm)) return true;
  if (/\/11-change-management\/proposals\//.test(norm)) return true;
  if (/\/\.gemini\/antigravity\/brain\//.test(norm)) return true;
  if (artifactDir) {
    const artNorm = path.resolve(artifactDir).replace(/\\/g, '/').toLowerCase();
    if (norm === artNorm || norm.startsWith(`${artNorm}/`)) return true;
  }
  return false;
}

export function handlePostToolUse(input, stateFile, artifactDir = '') {
  const tool = input.toolCall || {};
  const name = tool.name || '';
  const args = tool.args || {};
  const err = input.error ? String(input.error).trim() : '';
  const state = readJsonSafe(stateFile, { dirty: false, dirtyFiles: [], lastWitness: null });

  if (err) {
    return {};
  }

  if (name === 'write_file' || name === 'edit_file') {
    const target = String(args.Path || '').trim();
    if (target && !isIgnoredTarget(target, artifactDir)) {
      state.dirty = true;
      if (!state.dirtyFiles.includes(target)) {
        state.dirtyFiles = [...state.dirtyFiles.slice(-19), target];
      }
      writeJsonSafe(stateFile, state);
    }
    return {};
  }

  if (name === 'run_command') {
    const cmd = String(args.CommandLine || '').trim();
    if (isRealVerificationCommand(cmd, state.dirtyFiles || [])) {
      state.dirty = false;
      state.dirtyFiles = [];
      state.lastWitness = {
        timestamp: new Date().toISOString(),
        stepIdx: input.stepIdx ?? null,
        command: cmd.slice(0, 160),
      };
      writeJsonSafe(stateFile, state);
    }
  }

  return {};
}

export function handleStop(input, stateFile) {
  const reason = String(input.terminationReason || '');
  const continuationActive = Boolean(input.continuationActive);
  if (continuationActive || (reason && reason !== 'NO_TOOL_CALL')) {
    return {};
  }

  const state = readJsonSafe(stateFile, { dirty: false, dirtyFiles: [], lastWitness: null });
  if (!state.dirty || state.dirtyFiles.length === 0) {
    return {};
  }

  const sample = state.dirtyFiles.slice(0, 5).join(', ');
  return {
    decision: 'continue',
    reason: `[Test-Witness Gate] Modified file(s) lack a verified test/validation receipt since last edit (${sample}). Run the relevant check/test (exit code 0) or explicitly verify why no runnable check applies before concluding.`,
  };
}

export function processTestWitnessEvent(input) {
  const artifactDir = input?.artifactDirectoryPath ? String(input.artifactDirectoryPath) : '';
  if (!artifactDir) return {};
  const stateFile = path.join(artifactDir, 'scratch', 'test_witness_state.json');
  const event = String(input.hookEventName || '');
  if (event === 'PostToolUse') return handlePostToolUse(input, stateFile, artifactDir);
  if (event === 'Stop') return handleStop(input, stateFile);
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

  process.stdout.write(JSON.stringify(processTestWitnessEvent(input)));
}

const isEntry = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntry) {
  try {
    main();
  } catch {
    process.stdout.write('{}');
  }
}
