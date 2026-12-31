#!/usr/bin/env node
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const MARKER = '=== HOME-REGRESSION';
const HEADER_RE = /^=== HOME-REGRESSION 1 id=([0-9a-f]{16}) ===$/;
const START_KEYS = ['command', 'started_at', 'head_before', 'tree_before'];
const END_KEYS = ['head_after', 'tree_after', 'finished_at'];

function gitState(cwd) {
  const headRes = spawnSync('git', ['rev-parse', '--verify', 'HEAD'], { cwd, encoding: 'utf8' });
  const statusRes = spawnSync('git', ['status', '--porcelain', '--untracked-files=normal'], { cwd, encoding: 'utf8' });
  const head = headRes.status === 0 ? headRes.stdout.trim() : 'none';
  const tree = statusRes.status !== 0 ? 'unknown' : statusRes.stdout.trim() ? 'dirty' : 'clean';
  return { head, tree };
}

export function parseReceipt(text) {
  const lines = String(text || '').replace(/\r\n/g, '\n').replace(/\n+$/, '').split('\n');
  if (lines.length < 11) throw new Error('Receipt truncated or too short');
  const hMatch = HEADER_RE.exec(lines[0]);
  if (!hMatch) throw new Error('Missing or invalid HOME-REGRESSION header marker');
  const nonce = hMatch[1];
  if (lines[5] !== `=== OUTPUT id=${nonce} ===`) throw new Error('Output marker missing or nonce mismatch');
  if (lines[lines.length - 5] !== `${MARKER} END id=${nonce} ===`) {
    throw new Error('Footer marker missing or nonce mismatch');
  }
  const fields = { nonce };
  for (let i = 0; i < START_KEYS.length; i += 1) {
    const key = START_KEYS[i];
    const line = lines[1 + i];
    if (!line.startsWith(`${key}: `)) throw new Error(`Missing header field: ${key}`);
    fields[key] = line.slice(key.length + 2);
  }
  for (let i = 0; i < END_KEYS.length; i += 1) {
    const key = END_KEYS[i];
    const line = lines[lines.length - 4 + i];
    if (!line.startsWith(`${key}: `)) throw new Error(`Missing footer field: ${key}`);
    fields[key] = line.slice(key.length + 2);
  }
  const exitMatch = /^\[exit code: (-?\d+)\]$/.exec(lines[lines.length - 1]);
  if (!exitMatch) throw new Error('Last line must be [exit code: N]');
  fields.exitCode = Number(exitMatch[1]);
  fields.output = lines.slice(6, lines.length - 5).join('\n');
  return fields;
}

export function verifyReceipt(text, { requireClean = false, expectedHead = '' } = {}) {
  const r = parseReceipt(text);
  const reasons = [];
  if (r.exitCode !== 0) reasons.push(`non-zero exit code (${r.exitCode})`);
  if (r.head_before === 'none' || r.head_before !== r.head_after) {
    reasons.push(`HEAD changed during run (${r.head_before} -> ${r.head_after})`);
  }
  if (expectedHead && r.head_after !== expectedHead) {
    reasons.push(`receipt HEAD ${r.head_after} does not match expected ${expectedHead}`);
  }
  if (requireClean && (r.tree_before !== 'clean' || r.tree_after !== 'clean')) {
    reasons.push(`working tree not clean (before=${r.tree_before}, after=${r.tree_after})`);
  }
  return { ok: reasons.length === 0, reasons, receipt: r };
}

export function runAndRecord({ cmd, args = [], outFile, cwd = process.cwd() }) {
  const resolvedOut = path.resolve(cwd, outFile);
  const normOut = resolvedOut.replace(/\\/g, '/').toLowerCase();
  if (!/\.(?:log|txt)$/i.test(normOut)) throw new Error('--out must end with .log or .txt');
  if (/\/(?:\.git|\.claude|\.agents)\//.test(normOut)) throw new Error('--out cannot target .git/.claude/.agents');
  if (fs.existsSync(resolvedOut)) {
    const existing = fs.readFileSync(resolvedOut, 'utf8');
    if (existing.trim()) parseReceipt(existing);
  }

  const nonce = crypto.randomBytes(8).toString('hex');
  const before = gitState(cwd);
  const startedAt = new Date().toISOString();
  const proc = spawnSync(cmd, args, { cwd, shell: false, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
  const finishedAt = new Date().toISOString();
  const after = gitState(cwd);
  const exitCode = typeof proc.status === 'number' ? proc.status : 127;
  const rawErr = proc.error ? `\n[spawn error] ${proc.error.message}` : '';
  const combined = `${proc.stdout || ''}${proc.stderr ? `\n[stderr]\n${proc.stderr}` : ''}${rawErr}`
    .replace(/\r\n/g, '\n')
    .replace(/\n+$/, '');
  const cmdDisplay = [cmd, ...args].join(' ');

  const lines = [
    `${MARKER} 1 id=${nonce} ===`,
    `command: ${cmdDisplay}`,
    `started_at: ${startedAt}`,
    `head_before: ${before.head}`,
    `tree_before: ${before.tree}`,
    `=== OUTPUT id=${nonce} ===`,
    combined,
    `${MARKER} END id=${nonce} ===`,
    `head_after: ${after.head}`,
    `tree_after: ${after.tree}`,
    `finished_at: ${finishedAt}`,
    `[exit code: ${exitCode}]`,
    '',
  ];
  fs.mkdirSync(path.dirname(resolvedOut), { recursive: true });
  fs.writeFileSync(resolvedOut, lines.join('\n'), 'utf8');
  return { exitCode, outFile: resolvedOut, nonce, before, after };
}

function main() {
  const argv = process.argv.slice(2);
  if (argv[0] === '--verify') {
    const file = argv[1];
    if (!file) {
      process.stderr.write('Usage: node run-regression.mjs --verify <receipt.log> [--require-clean] [--head <sha>]\n');
      process.exit(2);
    }
    const requireClean = argv.includes('--require-clean');
    const headIdx = argv.indexOf('--head');
    const expectedHead = headIdx >= 0 ? String(argv[headIdx + 1] || '').trim() : '';
    if (headIdx >= 0 && (!expectedHead || expectedHead.startsWith('-'))) {
      process.stderr.write('RECEIPT INVALID: --head requires a non-empty commit SHA\n');
      process.exit(2);
    }
    try {
      const res = verifyReceipt(fs.readFileSync(file, 'utf8'), { requireClean, expectedHead });
      if (!res.ok) {
        process.stderr.write(`RECEIPT INVALID: ${res.reasons.join('; ')}\n`);
        process.exit(1);
      }
      process.stdout.write(`RECEIPT OK: head=${res.receipt.head_after} tree=${res.receipt.tree_after} exit=0\n`);
      process.exit(0);
    } catch (err) {
      process.stderr.write(`RECEIPT INVALID: ${err.message}\n`);
      process.exit(1);
    }
  }

  const sepIdx = argv.indexOf('--');
  const outIdx = argv.indexOf('--out');
  if (outIdx < 0 || sepIdx < 0 || sepIdx <= outIdx + 1 || !argv[sepIdx + 1]) {
    process.stderr.write('Usage: node run-regression.mjs --out <receipt.log> -- <cmd> [args...]\n');
    process.exit(2);
  }
  const outFile = argv[outIdx + 1];
  const cmd = argv[sepIdx + 1];
  const args = argv.slice(sepIdx + 2);
  try {
    const res = runAndRecord({ cmd, args, outFile });
    process.stdout.write(`Saved receipt to ${res.outFile} (exit=${res.exitCode}, head=${res.after.head}, tree=${res.after.tree})\n`);
    process.exit(res.exitCode);
  } catch (err) {
    process.stderr.write(`run-regression error: ${err.message}\n`);
    process.exit(2);
  }
}

const isEntry = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntry) main();
