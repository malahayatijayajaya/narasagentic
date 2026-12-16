#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const VERIFY_CMD_RE = /\b(test|vitest|jest|pytest|mocha|ava|node\s+--test|validate-memory|build-indexes|self-eval|lint|typecheck|tsc|build|check)\b/i;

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

function handlePostToolUse(input, stateFile) {
  const tool = input.toolCall || {};
  const name = tool.name || '';
  const args = tool.args || {};
  const err = input.error ? String(input.error).trim() : '';
  const state = readJsonSafe(stateFile, { dirty: false, dirtyFiles: [], lastWitness: null });

  if (err) {
    process.stdout.write('{}');
    return;
  }

  if (name === 'write_file' || name === 'edit_file') {
    const target = String(args.Path || '').trim();
    const isScratch = /[/\\]scratch[/\\]/i.test(target) || /[/\\]11-change-management[/\\]proposals[/\\]/i.test(target);
    if (target && !isScratch) {
      state.dirty = true;
      if (!state.dirtyFiles.includes(target)) {
        state.dirtyFiles = [...state.dirtyFiles.slice(-19), target];
      }
      writeJsonSafe(stateFile, state);
    }
    process.stdout.write('{}');
    return;
  }

  if (name === 'run_command') {
    const cmd = String(args.CommandLine || '').trim();
    if (VERIFY_CMD_RE.test(cmd)) {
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

  process.stdout.write('{}');
}

function handleStop(input, stateFile) {
  const reason = String(input.terminationReason || '');
  const continuationActive = Boolean(input.continuationActive);
  if (continuationActive || (reason && reason !== 'NO_TOOL_CALL')) {
    process.stdout.write('{}');
    return;
  }

  const state = readJsonSafe(stateFile, { dirty: false, dirtyFiles: [], lastWitness: null });
  if (!state.dirty || state.dirtyFiles.length === 0) {
    process.stdout.write('{}');
    return;
  }

  const sample = state.dirtyFiles.slice(0, 5).join(', ');
  process.stdout.write(
    JSON.stringify({
      decision: 'continue',
      reason: `[Test-Witness Gate] Modified file(s) lack a verified test/validation receipt since last edit (${sample}). Run the relevant check/test (exit code 0) or explicitly verify why no runnable check applies before concluding.`,
    })
  );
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
  if (!artifactDir) {
    process.stdout.write('{}');
    return;
  }

  const stateFile = path.join(artifactDir, 'scratch', 'test_witness_state.json');
  const event = String(input.hookEventName || '');

  if (event === 'PostToolUse') {
    handlePostToolUse(input, stateFile);
    return;
  }
  if (event === 'Stop') {
    handleStop(input, stateFile);
    return;
  }

  process.stdout.write('{}');
}

try {
  main();
} catch {
  process.stdout.write('{}');
}
