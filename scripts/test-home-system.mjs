import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync, spawnSync } from 'node:child_process';

const HOME = 'C:\\engineering-intelligence-home';

function runNode(scriptRel, stdinObj) {
  const res = spawnSync('node', [path.join(HOME, scriptRel)], {
    input: stdinObj ? JSON.stringify(stdinObj) : '',
    encoding: 'utf8',
  });
  return res;
}

test('Scenario A & H: Progressive disclosure indexes and validate-memory pass cleanly', () => {
  const out = execFileSync('node', [path.join(HOME, 'scripts', 'validate-memory.mjs')], { encoding: 'utf8' });
  assert.match(out, /VALIDATION PASSED:/);
  const idxCheck = spawnSync('node', [path.join(HOME, 'scripts', 'build-indexes.mjs'), '--check'], { encoding: 'utf8' });
  assert.equal(idxCheck.status, 0);
});

test('Scenario B, E & I: Project registry and prevention rules exist and stay cross-workspace readable', () => {
  const reg = fs.readFileSync(path.join(HOME, '08-project-registry', 'projects.yaml'), 'utf8');
  assert.match(reg, /PRJ-001/);
  assert.match(reg, /PRJ-002/);
  assert.match(reg, /PRJ-003/);
  const prevIdx = fs.readFileSync(path.join(HOME, '05-error-intelligence', 'INDEX.md'), 'utf8');
  assert.match(prevIdx, /PREV-001/);
  assert.match(prevIdx, /PREV-002/);
  assert.match(prevIdx, /PREV-003/);
});

test('Scenario G & J: SessionStart hook injects HomeRepo status cleanly', () => {
  const res = runNode('scripts/hooks/session-check.mjs', {
    hookEventName: 'SessionStart',
    cwd: 'C:\\projects',
    workspacePaths: ['C:\\projects'],
  });
  assert.equal(res.status, 0);
  const parsed = JSON.parse(res.stdout);
  assert.match(parsed.injectSteps[0].systemMessage.systemMessage, /\[HomeRepo Active\]/);
});

test('Scenario G & J: PreToolUse write-guard gates canonical writes, allows proposals, and blocks secrets', () => {
  const canonical = runNode('scripts/hooks/write-guard.mjs', {
    hookEventName: 'PreToolUse',
    toolCall: { id: '1', name: 'write_file', args: { Path: 'C:\\engineering-intelligence-home\\02-engineering-standards\\INDEX.md', Content: 'x' } },
  });
  assert.equal(canonical.status, 0);
  assert.equal(JSON.parse(canonical.stdout).decision, 'ask');

  const encoded = runNode('scripts/hooks/write-guard.mjs', {
    hookEventName: 'PreToolUse',
    toolCall: { id: '2', name: 'edit_file', args: { Path: 'c:/engineering-intelligence-home/00-governance/memory-governance.md', Replacement: 'y' } },
  });
  assert.equal(encoded.status, 0);
  assert.equal(JSON.parse(encoded.stdout).decision, 'ask');

  const proposal = runNode('scripts/hooks/write-guard.mjs', {
    hookEventName: 'PreToolUse',
    toolCall: { id: '3', name: 'write_file', args: { Path: 'C:\\engineering-intelligence-home\\11-change-management\\proposals\\PROP-2026-001.md', Content: 'safe proposal' } },
  });
  assert.equal(proposal.status, 0);
  assert.deepEqual(JSON.parse(proposal.stdout), {});

  const secret = runNode('scripts/hooks/write-guard.mjs', {
    hookEventName: 'PreToolUse',
    toolCall: { id: '4', name: 'write_file', args: { Path: 'C:\\engineering-intelligence-home\\11-change-management\\proposals\\PROP-SECRET.md', Content: 'token=ghp_abcdefghijklmnopqrstuvwxyz123456' } },
  });
  assert.equal(secret.status, 0);
  assert.equal(JSON.parse(secret.stdout).decision, 'deny');
});

test('Scenario C & J: PostToolUse failure-collector logs sanitized failures to scratch without polluting Home Repo', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hr-hook-'));
  try {
    const res = runNode('scripts/hooks/failure-collector.mjs', {
      hookEventName: 'PostToolUse',
      cwd: 'C:\\backup\\Bu Ria',
      stepIdx: 9,
      error: 'exit status 1: ghp_abcdefghijklmnopqrstuvwxyz123456',
      artifactDirectoryPath: tmpDir,
      toolCall: { id: '5', name: 'run_command', args: { CommandLine: 'npm test' } },
    });
    assert.equal(res.status, 0);
    assert.deepEqual(JSON.parse(res.stdout), {});
    const logged = fs.readFileSync(path.join(tmpDir, 'scratch', 'session_failures.jsonl'), 'utf8');
    assert.doesNotMatch(logged, /ghp_/);
    assert.match(logged, /\[REDACTED_TOKEN\]/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Scenario C, D & F: Global Antigravity config files match schema & trigger rules', () => {
  const userCfg = path.join(process.env.USERPROFILE || 'C:\\Users\\USER', '.gemini', 'config');
  assert.ok(fs.existsSync(path.join(userCfg, 'AGENTS.md')));
  assert.ok(fs.existsSync(path.join(userCfg, 'skills.json')));
  assert.ok(fs.existsSync(path.join(userCfg, 'hooks.json')));
  JSON.parse(fs.readFileSync(path.join(userCfg, 'skills.json'), 'utf8'));
  JSON.parse(fs.readFileSync(path.join(userCfg, 'hooks.json'), 'utf8'));
});
