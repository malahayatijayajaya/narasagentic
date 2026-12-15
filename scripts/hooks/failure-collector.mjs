#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

function redact(str) {
  return String(str || '')
    .replace(/-----BEGIN [A-Z0-9 ]+ PRIVATE KEY-----[\s\S]*?-----END [A-Z0-9 ]+ PRIVATE KEY-----/g, '[REDACTED_KEY]')
    .replace(/\b(ghp_[A-Za-z0-9_]{16,}|(sk|tvly)-[A-Za-z0-9_-]{12,})\b/g, '[REDACTED_TOKEN]')
    .replace(/\bAIza[A-Za-z0-9_-]{20,}\b/g, '[REDACTED_API_KEY]')
    .slice(0, 400);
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

  const err = input.error ? String(input.error).trim() : '';
  const artifactDir = input.artifactDirectoryPath ? String(input.artifactDirectoryPath) : '';

  if (err && artifactDir) {
    const scratchDir = path.join(artifactDir, 'scratch');
    fs.mkdirSync(scratchDir, { recursive: true });
    const tool = input.toolCall || {};
    const cmd = tool.args && tool.args.CommandLine ? tool.args.CommandLine : '';
    const record = {
      timestamp: new Date().toISOString(),
      cwd: input.cwd || '',
      stepIdx: input.stepIdx ?? null,
      command: redact(cmd),
      error: redact(err),
    };
    fs.appendFileSync(path.join(scratchDir, 'session_failures.jsonl'), JSON.stringify(record) + '\n', 'utf8');
  }

  process.stdout.write('{}');
}

try {
  main();
} catch {
  process.stdout.write('{}');
}
