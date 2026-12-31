#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SECRET_PATTERNS } from '../hooks/write-guard.mjs';

const ZERO_SHA = '0000000000000000000000000000000000000000';
const SAFE_ENV_RE = /(?:^|\/)\.env\.(?:example|sample|template|dist)$/i;
const SECRET_FILE_RE = [
  /(?:^|\/)\.env(?:\..+)?$/i,
  /\.(?:pem|key|p12|pfx|jks|keystore)$/i,
  /(?:^|\/)(?:id_rsa|id_ed25519)(?:\..+)?$/i,
  /(?:^|\/)(?:credentials|service-account[^/]*)\.json$/i,
  /(?:^|\/)(?:\.npmrc|\.pypirc|\.netrc|\.htpasswd.*)$/i,
];

function git(args, cwd) {
  return spawnSync('git', ['-c', 'core.quotepath=false', ...args], { cwd, encoding: 'utf8', maxBuffer: 20 * 1024 * 1024 });
}

export function isSecretFilename(filePath) {
  const norm = String(filePath || '').replace(/\\/g, '/').trim();
  if (!norm || SAFE_ENV_RE.test(norm)) return false;
  return SECRET_FILE_RE.some((re) => re.test(norm));
}

export function checkPreCommit(cwd = process.cwd()) {
  const findings = [];
  const filesRes = git(['diff', '--cached', '--name-only', '--diff-filter=ACMR'], cwd);
  if (filesRes.status !== 0) {
    return { ok: false, findings: ['git diff --cached --name-only failed (fail-closed)'] };
  }
  const files = filesRes.stdout.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
  for (const file of files) {
    if (isSecretFilename(file)) {
      findings.push(`secret-filename: ${file}`);
    }
  }

  const diffRes = git(['diff', '--cached', '-U0', '--no-color'], cwd);
  if (diffRes.status !== 0) {
    return { ok: false, findings: ['git diff --cached failed (fail-closed)'] };
  }
  let currentFile = '(unknown)';
  for (const line of diffRes.stdout.split(/\r?\n/)) {
    if (line.startsWith('+++ b/')) {
      currentFile = line.slice(6);
      continue;
    }
    if (!line.startsWith('+') || line.startsWith('+++')) continue;
    const added = line.slice(1);
    if (SECRET_PATTERNS.some((re) => re.test(added))) {
      findings.push(`secret-pattern in ${currentFile} (value redacted)`);
    }
  }
  return { ok: findings.length === 0, findings };
}

function getProtectedBranches(cwd) {
  const set = new Set(['main', 'master']);
  const cfgPath = path.join(cwd, 'scripts', 'git-hooks', 'default-branch');
  if (fs.existsSync(cfgPath)) {
    const extra = fs.readFileSync(cfgPath, 'utf8').trim().split(/\s+/)[0];
    if (extra) set.add(extra);
  }
  return set;
}

export function checkPrePush(stdinText, cwd = process.cwd()) {
  const findings = [];
  const protectedBranches = getProtectedBranches(cwd);
  const lines = String(stdinText || '').split(/\r?\n/).map((s) => s.trim()).filter(Boolean);

  for (const line of lines) {
    const [localRef, localSha, remoteRef, remoteSha] = line.split(/\s+/);
    if (!remoteRef) continue;
    const branch = remoteRef.startsWith('refs/heads/') ? remoteRef.slice('refs/heads/'.length) : remoteRef;

    if (localSha === ZERO_SHA) {
      findings.push(`blocked remote branch deletion: ${branch}`);
      continue;
    }
    if (protectedBranches.has(branch)) {
      findings.push(`blocked direct push to protected branch: ${branch} (use a PR branch)`);
      continue;
    }
    if (remoteSha && remoteSha !== ZERO_SHA) {
      const exists = git(['cat-file', '-e', `${remoteSha}^{commit}`], cwd);
      if (exists.status !== 0) {
        findings.push(`blocked push: remote commit ${remoteSha.slice(0, 12)} missing locally (run git fetch)`);
        continue;
      }
      const anc = git(['merge-base', '--is-ancestor', remoteSha, localSha], cwd);
      if (anc.status !== 0) {
        findings.push(`blocked non-fast-forward force push to ${branch}`);
      }
    }
    void localRef;
  }
  return { ok: findings.length === 0, findings };
}

function main() {
  const mode = process.argv[2] || '';
  const rootRes = git(['rev-parse', '--show-toplevel'], process.cwd());
  if (rootRes.status !== 0) {
    process.stderr.write('git-hooks error: not inside a git repository\n');
    process.exit(1);
  }
  const cwd = rootRes.stdout.trim();

  if (mode === '--staged') {
    const res = checkPreCommit(cwd);
    if (!res.ok) {
      process.stderr.write(`pre-commit BLOCKED:\n - ${res.findings.join('\n - ')}\n`);
      process.exit(1);
    }
    process.exit(0);
  }

  if (mode === '--pre-push') {
    let stdin = '';
    try {
      stdin = fs.readFileSync(0, 'utf8');
    } catch (err) {
      process.stderr.write(`pre-push BLOCKED (stdin read error, fail-closed): ${err.message}\n`);
      process.exit(1);
    }
    const res = checkPrePush(stdin, cwd);
    if (!res.ok) {
      process.stderr.write(`pre-push BLOCKED:\n - ${res.findings.join('\n - ')}\n`);
      process.exit(1);
    }
    process.exit(0);
  }

  process.stderr.write('Usage: node check-git-hooks.mjs <--staged|--pre-push>\n');
  process.exit(2);
}

const isEntry = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntry) {
  try {
    main();
  } catch (err) {
    process.stderr.write(`git-hooks error (fail-closed): ${err.message}\n`);
    process.exit(1);
  }
}
