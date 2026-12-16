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

test('Scenario D & H (PROP-2026-001): Cross-session failure aggregator flags recurring errors >= threshold', () => {
  const tmpBrain = fs.mkdtempSync(path.join(os.tmpdir(), 'hr-agg-'));
  try {
    const s1 = path.join(tmpBrain, 'sess-1', 'scratch');
    const s2 = path.join(tmpBrain, 'sess-2', 'scratch');
    fs.mkdirSync(s1, { recursive: true });
    fs.mkdirSync(s2, { recursive: true });
    fs.writeFileSync(
      path.join(s1, 'session_failures.jsonl'),
      JSON.stringify({ timestamp: '2026-12-16T01:00:00Z', cwd: 'C:\\projA', command: 'npm test', error: 'ENOENT missing .env' }) + '\n'
    );
    fs.writeFileSync(
      path.join(s2, 'session_failures.jsonl'),
      JSON.stringify({ timestamp: '2026-12-16T02:00:00Z', cwd: 'C:\\projB', command: 'npm test', error: 'ENOENT missing .env' }) + '\n'
    );
    const out = execFileSync(
      'node',
      [path.join(HOME, 'scripts', 'aggregate-failures.mjs'), '--brain-dir', tmpBrain, '--threshold', '2', '--json'],
      { encoding: 'utf8' }
    );
    const parsed = JSON.parse(out);
    assert.equal(parsed.sessionsScanned, 2);
    assert.equal(parsed.totalEvents, 2);
    assert.equal(parsed.candidates.length, 1);
    assert.equal(parsed.candidates[0].sessionCount, 2);
  } finally {
    fs.rmSync(tmpBrain, { recursive: true, force: true });
  }
});

test('Gap-2 (Context Pressure Proof): PreInvocation context-monitor warns with byte/token/step proof and debounces', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hr-ctx-'));
  try {
    const transcript = path.join(tmpDir, 'transcript.jsonl');
    fs.writeFileSync(transcript, 'x'.repeat(400_000), 'utf8');
    const projDir = path.join(tmpDir, 'my-proj');
    fs.mkdirSync(projDir, { recursive: true });

    const payload = {
      hookEventName: 'PreInvocation',
      conversationId: 'conv-ctx-1',
      invocationNum: 0,
      initialNumSteps: 12,
      transcriptPath: transcript,
      artifactDirectoryPath: tmpDir,
      cwd: projDir,
    };
    const res1 = runNode('scripts/hooks/context-monitor.mjs', payload);
    assert.equal(res1.status, 0);
    const out1 = JSON.parse(res1.stdout);
    const sysMsg = out1.injectSteps[0].systemMessage.systemMessage;
    assert.match(sysMsg, /Context Pressure WARNING/);
    assert.match(sysMsg, /390\.6 KB/);
    assert.match(sysMsg, /~100000 est\. tokens/);
    assert.match(sysMsg, /Workspace Router Missing/);

    // Same warning bucket must debounce on next invocation
    const res2 = runNode('scripts/hooks/context-monitor.mjs', { ...payload, invocationNum: 1 });
    assert.equal(res2.status, 0);
    assert.deepEqual(JSON.parse(res2.stdout), {});
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Gap-2 (Test-Witness Stop Gate): Blocks premature Stop after dirty edit, clears after verification, never loops', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hr-wit-'));
  try {
    runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'PostToolUse',
      artifactDirectoryPath: tmpDir,
      toolCall: { id: 'w1', name: 'write_file', args: { Path: 'C:\\proj\\index.js', Content: 'code' } },
    });
    const stopBlocked = runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'Stop',
      terminationReason: 'NO_TOOL_CALL',
      continuationActive: false,
      artifactDirectoryPath: tmpDir,
    });
    assert.equal(JSON.parse(stopBlocked.stdout).decision, 'continue');

    // continuationActive: true prevents infinite Stop loop
    const stopLoopSafe = runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'Stop',
      terminationReason: 'NO_TOOL_CALL',
      continuationActive: true,
      artifactDirectoryPath: tmpDir,
    });
    assert.deepEqual(JSON.parse(stopLoopSafe.stdout), {});

    // Running a test clears dirty state so Stop passes cleanly
    runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'PostToolUse',
      artifactDirectoryPath: tmpDir,
      stepIdx: 10,
      toolCall: { id: 'w2', name: 'run_command', args: { CommandLine: 'npm test' } },
    });
    const stopClear = runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'Stop',
      terminationReason: 'NO_TOOL_CALL',
      continuationActive: false,
      artifactDirectoryPath: tmpDir,
    });
    assert.deepEqual(JSON.parse(stopClear.stdout), {});
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Gap-3 (Project Onboarding): scaffold-project-context detects stack and scaffolds slim AGENTS.md router', () => {
  const tmpProj = fs.mkdtempSync(path.join(os.tmpdir(), 'hr-proj-'));
  try {
    fs.writeFileSync(path.join(tmpProj, 'package.json'), JSON.stringify({ name: 'demo', dependencies: { next: '15.0.0' } }));
    const res = spawnSync('node', [path.join(HOME, 'scripts', 'scaffold-project-context.mjs'), '--project', tmpProj, '--apply'], {
      encoding: 'utf8',
    });
    assert.equal(res.status, 0);
    const router = fs.readFileSync(path.join(tmpProj, 'AGENTS.md'), 'utf8');
    assert.match(router, /Conditional Context Routing/);
    assert.match(router, /Node\.js \/ TypeScript/);
    assert.ok(router.split('\n').length < 60);
  } finally {
    fs.rmSync(tmpProj, { recursive: true, force: true });
  }
});
