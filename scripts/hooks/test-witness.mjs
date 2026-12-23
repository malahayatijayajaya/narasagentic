#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { isMutatingCommand } from './write-guard.mjs';

const NON_VERIFY_PREFIX_RE = /^(?:echo|write-output|write-host|printf|cat|type|get-content|ls|dir|get-childitem|git\s+(?:status|log|diff|show|branch)|rem|#)\b/i;
const REAL_TEST_SEG_RE = /^(?:(?:npm|pnpm|yarn|bun)(?:\.cmd)?\s+(?:run\s+)?(?:test|vitest|jest)\b|npx(?:\.cmd)?\s+(?:vitest|jest|playwright|mocha|ava)\b|node(?:\.exe)?\s+--test\b|(?:vitest|jest|pytest|mocha|ava|cargo\s+test|go\s+test|dotnet\s+test|mvn\s+test|gradle\s+test)\b)/i;
const HOME_VALIDATE_SEG_RE = /^node(?:\.exe)?\s+[^\n]*?(?:validate-memory(?:\.mjs)?|self-eval(?:\.mjs)?|ei[/\\]cli\.mjs\s+validate|build-indexes(?:\.mjs)?\s+[^\r\n;|&]*--check)\b/i;
const EXPLICIT_TEST_FILE_RE = /(?:^|\s)(?:"([^"]+)"|'([^']+)'|([^\s;|&"']+\.(?:test|spec)\.[a-z0-9]+|[^\s;|&"']*test[_-][^\s;|&"']*\.(?:mjs|cjs|js|ts|tsx|py)))(?=\s|$)/gi;

const CODE_EXT_RE = /\.(?:mjs|cjs|js|ts|tsx|jsx|ps1|psm1|py|sh|cs|go|rs|java|sql)$/i;

function isHomeOrDocsOnly(files) {
  return (
    Array.isArray(files) &&
    files.length > 0 &&
    files.every((f) => {
      const norm = String(f || '').replace(/\\/g, '/').toLowerCase();
      if (norm.startsWith('<run_command:')) return false;
      if (/\/scripts\//.test(norm) || CODE_EXT_RE.test(norm)) return false;
      return (
        norm.startsWith('c:/engineering-intelligence-home/') ||
        norm.includes('/.ei/') ||
        /\/docs\/ontology\//.test(norm) ||
        norm.endsWith('.md')
      );
    })
  );
}

export function extractTargetedTestFiles(seg) {
  const files = [];
  let m;
  EXPLICIT_TEST_FILE_RE.lastIndex = 0;
  while ((m = EXPLICIT_TEST_FILE_RE.exec(seg)) !== null) {
    const raw = m[1] || m[2] || m[3] || '';
    if (raw && !raw.startsWith('-')) files.push(raw.replace(/\\/g, '/').toLowerCase());
  }
  return files;
}

function stemMatches(dirtyFile, testFile) {
  const dNorm = String(dirtyFile || '').replace(/\\/g, '/').toLowerCase();
  if (dNorm.startsWith('<run_command:')) return false;
  if (dNorm.endsWith(testFile) || testFile.endsWith(path.posix.basename(dNorm))) return true;
  const dBase = path.posix.basename(dNorm).replace(/\.[^.]+$/, '');
  const tBase = path.posix.basename(testFile).replace(/\.(?:test|spec)\.[^.]+$/, '').replace(/\.[^.]+$/, '');
  if (!dBase || !tBase) return false;
  if (dBase === tBase) return true;
  // Match canonical Home Repo suite names (test-home-system / test-ei-system / test-qa-system)
  if (tBase === 'test-ei-system' && /\/scripts\/ei\//.test(dNorm)) return true;
  if (tBase === 'test-qa-system' && /\/scripts\/qa\//.test(dNorm)) return true;
  if (tBase === 'test-home-system' && dNorm.startsWith('c:/engineering-intelligence-home/')) return true;
  return false;
}

const FILTERED_TEST_RE = /(?:--test-name-pattern|--grep|--filter|\s-t\s|\s-g\s)/i;

export function evaluateVerificationCommand(cmd, dirtyFiles = []) {
  const segments = String(cmd || '').split(/[;\r\n]+|\|\||&&/);
  const onlyHomeOrDocsDirty = isHomeOrDocsOnly(dirtyFiles);
  let matchedFull = false;
  const targetedFiles = [];
  let hasNameFilter = false;

  for (const rawSeg of segments) {
    const seg = rawSeg.trim();
    if (!seg || NON_VERIFY_PREFIX_RE.test(seg)) continue;

    if (HOME_VALIDATE_SEG_RE.test(seg) && (dirtyFiles.length === 0 || onlyHomeOrDocsDirty)) {
      matchedFull = true;
      continue;
    }

    if (REAL_TEST_SEG_RE.test(seg)) {
      if (FILTERED_TEST_RE.test(seg)) hasNameFilter = true;
      const explicit = extractTargetedTestFiles(seg);
      if (explicit.length > 0) {
        targetedFiles.push(...explicit);
      } else if (!hasNameFilter) {
        matchedFull = true;
      }
    }
  }

  if (hasNameFilter) return { valid: false, scope: 'filtered', targetedFiles };
  if (matchedFull) return { valid: true, scope: 'full', targetedFiles: [] };
  if (targetedFiles.length > 0) return { valid: true, scope: 'targeted', targetedFiles };
  return { valid: false, scope: 'none', targetedFiles: [] };
}

export function isRealVerificationCommand(cmd, dirtyFiles = []) {
  return evaluateVerificationCommand(cmd, dirtyFiles).valid;
}

function commandFailed(input) {
  if (input?.error && String(input.error).trim()) return true;
  const exitCandidates = [input?.exitCode, input?.result?.exitCode, input?.toolResult?.exitCode];
  for (const code of exitCandidates) {
    if (typeof code === 'number' && code !== 0) return true;
  }
  const out = String(input?.result?.stdout || input?.result?.output || input?.output || '');
  if (/Command exited with code [1-9]\d*/i.test(out)) return true;
  if (/^exit status [1-9]\d*/im.test(out)) return true;
  return false;
}

function hasWeakTestReceipt(input) {
  const out = String(input?.result?.stdout || input?.result?.output || input?.output || '');
  if (!out) return null;
  if (
    /(?:^|\n)\s*(?:ℹ|#)?\s*skipped\s+[1-9]\d*/im.test(out) ||
    /\b[1-9]\d*\s+skipped\b/i.test(out) ||
    /\bskipped:\s*[1-9]\d*/i.test(out)
  ) {
    return 'skipped_tests';
  }
  if (
    /\btests?\s+0\b/i.test(out) ||
    /total tests:\s*0\b/i.test(out) ||
    /collected\s+0\s+items/i.test(out) ||
    /no tests?\s+(?:found|ran)/i.test(out) ||
    /\b0\s+passed\b/i.test(out)
  ) {
    return 'zero_tests';
  }
  return null;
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
  const state = readJsonSafe(stateFile, { dirty: false, dirtyFiles: [], lastWitness: null });

  if (commandFailed(input)) {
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
    const evalRes = evaluateVerificationCommand(cmd, state.dirtyFiles || []);

    if (evalRes.valid) {
      const weakReason = hasWeakTestReceipt(input);
      if (weakReason) {
        state.lastWitness = {
          timestamp: new Date().toISOString(),
          stepIdx: input.stepIdx ?? null,
          command: cmd.slice(0, 160),
          scope: evalRes.scope,
          status: `weak:${weakReason}`,
        };
        writeJsonSafe(stateFile, state);
        return {};
      }

      if (evalRes.scope === 'full') {
        state.dirty = false;
        state.dirtyFiles = [];
      } else {
        const remaining = (state.dirtyFiles || []).filter(
          (df) => !evalRes.targetedFiles.some((tf) => stemMatches(df, tf))
        );
        state.dirtyFiles = remaining;
        state.dirty = remaining.length > 0;
      }

      state.lastWitness = {
        timestamp: new Date().toISOString(),
        stepIdx: input.stepIdx ?? null,
        command: cmd.slice(0, 160),
        scope: evalRes.scope,
        status: 'verified',
      };
      writeJsonSafe(stateFile, state);
      return {};
    }

    // Track file-mutating shell commands unless ALL referenced file paths stay inside scratch/brain/proposals
    const cmdNorm = cmd.replace(/\\/g, '/').toLowerCase();
    const mentionsIgnored = /\/scratch\/|\/\.gemini\/antigravity\/brain\/|\/11-change-management\/proposals\//.test(cmdNorm);
    const strippedIgnored = cmdNorm
      .replace(/(?:[a-z]:)?[^\s'"`;|&]*(?:\/scratch\/|\/\.gemini\/antigravity\/brain\/|\/11-change-management\/proposals\/)[^\s'"`;|&]*/gi, '');
    const touchesOutsideIgnored =
      /[a-z]:\/|\.[a-z0-9]{1,5}(?=$|[\s'"`;|&])|\/(?:src|app|lib|scripts|db|tests?)\//i.test(strippedIgnored);
    const targetsIgnoredOnly = mentionsIgnored && !touchesOutsideIgnored;
    if (isMutatingCommand(cmd) && !targetsIgnoredOnly && !/^git\s+(?:add|commit|push|tag)\b/i.test(cmd)) {
      const marker = `<run_command:${cmd.slice(0, 60)}>`;
      state.dirty = true;
      if (!state.dirtyFiles.includes(marker)) {
        state.dirtyFiles = [...state.dirtyFiles.slice(-19), marker];
      }
      writeJsonSafe(stateFile, state);
    }
  }

  return {};
}

export function handleStop(input, stateFile, artifactDir = '') {
  const reason = String(input.terminationReason || '');
  const continuationActive = Boolean(input.continuationActive);
  if (reason && reason !== 'NO_TOOL_CALL') {
    return {};
  }

  const state = readJsonSafe(stateFile, { dirty: false, dirtyFiles: [], lastWitness: null });
  if (!state.dirty || state.dirtyFiles.length === 0) {
    return {};
  }

  if (continuationActive) {
    // Prevent infinite Stop loops, but record an auditable UNVERIFIED_STOP receipt
    if (artifactDir) {
      try {
        const scratchDir = path.join(artifactDir, 'scratch');
        fs.mkdirSync(scratchDir, { recursive: true });
        fs.appendFileSync(
          path.join(scratchDir, 'unverified_stops.jsonl'),
          JSON.stringify({
            timestamp: new Date().toISOString(),
            dirtyFiles: state.dirtyFiles,
            lastWitness: state.lastWitness,
          }) + '\n',
          'utf8'
        );
      } catch {
        // Never crash hook
      }
    }
    return {};
  }

  const sample = state.dirtyFiles.slice(0, 5).join(', ');
  const weakNote =
    state.lastWitness?.status?.startsWith('weak:')
      ? ` Last run flagged '${state.lastWitness.status}'.`
      : '';
  return {
    decision: 'continue',
    reason: `[Test-Witness Gate] Modified file(s) lack a verified test/validation receipt since last edit (${sample}).${weakNote} Run the relevant full/matching check (0 failed, 0 skipped, exit code 0) or state INCONCLUSIVE with explicit missing evidence before concluding.`,
  };
}

export function processTestWitnessEvent(input) {
  const artifactDir = input?.artifactDirectoryPath ? String(input.artifactDirectoryPath) : '';
  if (!artifactDir) return {};
  const stateFile = path.join(artifactDir, 'scratch', 'test_witness_state.json');
  const event = String(input.hookEventName || '');
  if (event === 'PostToolUse') return handlePostToolUse(input, stateFile, artifactDir);
  if (event === 'Stop') return handleStop(input, stateFile, artifactDir);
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
