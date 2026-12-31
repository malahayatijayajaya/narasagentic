#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

function redact(str) {
  return String(str || '')
    .replace(/-----BEGIN [A-Z0-9 ]+ PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]+ PRIVATE KEY-----/g, '[REDACTED_KEY]')
    .replace(/\b(?:gh[pousr]_[A-Za-z0-9_]{16,}|github_pat_[A-Za-z0-9_]{16,}|(?:sk|tvly)-[A-Za-z0-9_-]{12,}|sbp_[A-Za-z0-9]{16,}|xox[baprs]-[A-Za-z0-9-]{10,})\b/g, '[REDACTED_TOKEN]')
    .replace(/\b(?:AIza[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16})\b/g, '[REDACTED_API_KEY]')
    .replace(/\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g, '[REDACTED_JWT]')
    .replace(/\b((?:postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^:\s'"`]+:)[^@\s'"`]+@/gi, '$1[REDACTED]@')
    .slice(0, 400);
}

function extractFailureText(input) {
  const directErr = input?.error ? String(input.error).trim() : '';
  const exitCandidates = [input?.exitCode, input?.result?.exitCode, input?.toolResult?.exitCode];
  const nonZeroExit = exitCandidates.find((code) => typeof code === 'number' && code !== 0);
  const out = String(input?.result?.stdout || input?.result?.output || input?.output || '');
  const exitMatch = out.match(/Command exited with code ([1-9]\d*)/i) || out.match(/^exit status ([1-9]\d*)/im);

  let errText = directErr;
  if (!errText && nonZeroExit !== undefined) {
    const snippet = out.trim().slice(0, 260);
    errText = snippet ? `Exit code ${nonZeroExit}: ${snippet}` : `Exit code ${nonZeroExit}`;
  } else if (!errText && exitMatch) {
    const snippet = out.trim().slice(0, 260);
    errText = snippet ? `Exit code ${exitMatch[1]}: ${snippet}` : `Exit code ${exitMatch[1]}`;
  }
  return errText;
}

export function isExpectedCancellation(cmd, errText) {
  if (/^\s*(?:error:\s*)?task killed\s*$/i.test(errText) || /\btask killed by user\b/i.test(errText)) return true;
  if (/\bcontext canceled\b/i.test(errText) && /\b(?:dev|start|serve|watch|vite|next\s+dev)\b/i.test(cmd)) {
    return true;
  }
  return false;
}

export function processFailureEvent(input) {
  const err = extractFailureText(input);
  const artifactDir = input?.artifactDirectoryPath ? String(input.artifactDirectoryPath) : '';
  const tool = input.toolCall || {};
  const cmd = tool.args && tool.args.CommandLine ? tool.args.CommandLine : '';

  if (err && !isExpectedCancellation(cmd, err) && artifactDir) {
    const scratchDir = path.join(artifactDir, 'scratch');
    fs.mkdirSync(scratchDir, { recursive: true });
    const record = {
      timestamp: new Date().toISOString(),
      cwd: input.cwd || '',
      stepIdx: input.stepIdx ?? null,
      command: redact(cmd),
      error: redact(err),
    };
    fs.appendFileSync(path.join(scratchDir, 'session_failures.jsonl'), JSON.stringify(record) + '\n', 'utf8');
  }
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

  process.stdout.write(JSON.stringify(processFailureEvent(input)));
}

const isEntry = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntry) {
  try {
    main();
  } catch {
    process.stdout.write('{}');
  }
}
