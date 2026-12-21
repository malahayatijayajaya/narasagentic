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
    toolCall: { id: '4', name: 'write_file', args: { Path: 'C:\\engineering-intelligence-home\\11-change-management\\proposals\\PROP-SECRET.md', Content: 'token=' + 'ghp_' + 'abcdefghijklmnopqrstuvwxyz123456' } },
  });
  assert.equal(secret.status, 0);
  assert.equal(JSON.parse(secret.stdout).decision, 'deny');

  // Audit regressions: path traversal, Edits[] secret leak, AWS key, inline node/PowerShell mutation
  const traversal = runNode('scripts/hooks/write-guard.mjs', {
    hookEventName: 'PreToolUse',
    toolCall: { id: '4b', name: 'write_file', args: { Path: 'C:\\engineering-intelligence-home\\11-change-management\\proposals\\..\\..\\00-governance\\architecture-principles.md', Content: 'x' } },
  });
  assert.equal(traversal.status, 0);
  assert.equal(JSON.parse(traversal.stdout).decision, 'ask');

  const editsSecret = runNode('scripts/hooks/write-guard.mjs', {
    hookEventName: 'PreToolUse',
    toolCall: {
      id: '4c',
      name: 'edit_file',
      args: {
        Path: 'C:\\engineering-intelligence-home\\11-change-management\\proposals\\PROP-EDIT.md',
        Edits: [{ Target: 'a', Replacement: 'k=' + 'ghp_' + '1234567890abcdefghijklmnop' }],
      },
    },
  });
  assert.equal(editsSecret.status, 0);
  assert.equal(JSON.parse(editsSecret.stdout).decision, 'deny');

  const awsSecret = runNode('scripts/hooks/write-guard.mjs', {
    hookEventName: 'PreToolUse',
    toolCall: { id: '4d', name: 'write_file', args: { Path: 'C:\\engineering-intelligence-home\\11-change-management\\proposals\\PROP-AWS.md', Content: 'key=' + 'AKIA' + '1234567890ABCDEF' } },
  });
  assert.equal(awsSecret.status, 0);
  assert.equal(JSON.parse(awsSecret.stdout).decision, 'deny');

  const nodeWrite = runNode('scripts/hooks/write-guard.mjs', {
    hookEventName: 'PreToolUse',
    toolCall: { id: '4e', name: 'run_command', args: { CommandLine: 'node -e "fs.writeFileSync(\'C:/engineering-intelligence-home/00-governance/x.md\', \'pwn\')"' } },
  });
  assert.equal(nodeWrite.status, 0);
  assert.equal(JSON.parse(nodeWrite.stdout).decision, 'ask');

  const psWrite = runNode('scripts/hooks/write-guard.mjs', {
    hookEventName: 'PreToolUse',
    toolCall: { id: '4f', name: 'run_command', args: { CommandLine: '[IO.File]::WriteAllText("C:\\engineering-intelligence-home\\00-governance\\x.md", "pwn")' } },
  });
  assert.equal(psWrite.status, 0);
  assert.equal(JSON.parse(psWrite.stdout).decision, 'ask');
});

test('Scenario C & J: PostToolUse failure-collector logs sanitized failures to scratch without polluting Home Repo', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hr-hook-'));
  try {
    const res = runNode('scripts/hooks/failure-collector.mjs', {
      hookEventName: 'PostToolUse',
      cwd: 'C:\\backup\\Bu Ria',
      stepIdx: 9,
      error: 'exit status 1: ' + 'ghp_' + 'abcdefghijklmnopqrstuvwxyz123456',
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

    // Audit regression: spoofed 'echo test' must NOT clear dirty state
    runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'PostToolUse',
      artifactDirectoryPath: tmpDir,
      toolCall: { id: 'w3', name: 'edit_file', args: { Path: 'C:\\proj\\index.js', Replacement: 'x' } },
    });
    runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'PostToolUse',
      artifactDirectoryPath: tmpDir,
      toolCall: { id: 'w4', name: 'run_command', args: { CommandLine: 'echo test' } },
    });
    const stillBlocked = runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'Stop',
      terminationReason: 'NO_TOOL_CALL',
      continuationActive: false,
      artifactDirectoryPath: tmpDir,
    });
    assert.equal(JSON.parse(stillBlocked.stdout).decision, 'continue');

    // Audit regression: brain artifact markdown edits must NOT trigger Stop gate
    const brainTmp = fs.mkdtempSync(path.join(os.tmpdir(), 'hr-brain-'));
    try {
      runNode('scripts/hooks/test-witness.mjs', {
        hookEventName: 'PostToolUse',
        artifactDirectoryPath: brainTmp,
        toolCall: { id: 'w5', name: 'write_file', args: { Path: path.join(brainTmp, 'report.md'), Content: '# Report' } },
      });
      const artifactOk = runNode('scripts/hooks/test-witness.mjs', {
        hookEventName: 'Stop',
        terminationReason: 'NO_TOOL_CALL',
        continuationActive: false,
        artifactDirectoryPath: brainTmp,
      });
      assert.deepEqual(JSON.parse(artifactOk.stdout), {});
    } finally {
      fs.rmSync(brainTmp, { recursive: true, force: true });
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Audit Regression: post-tool-dispatch combines failure logging and witness clearing in one process', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hr-disp-'));
  try {
    runNode('scripts/hooks/post-tool-dispatch.mjs', {
      hookEventName: 'PostToolUse',
      artifactDirectoryPath: tmpDir,
      toolCall: { id: 'd1', name: 'write_file', args: { Path: 'C:\\proj\\a.js', Content: '1' } },
    });
    runNode('scripts/hooks/post-tool-dispatch.mjs', {
      hookEventName: 'PostToolUse',
      artifactDirectoryPath: tmpDir,
      cwd: 'C:\\proj',
      error: 'boom ' + 'AKIA' + '1234567890ABCDEF',
      toolCall: { id: 'd2', name: 'run_command', args: { CommandLine: 'npm test' } },
    });
    const log = fs.readFileSync(path.join(tmpDir, 'scratch', 'session_failures.jsonl'), 'utf8');
    assert.doesNotMatch(log, /AKIA/);
    assert.match(log, /\[REDACTED_API_KEY\]/);
    // Error run must NOT clear dirty state
    const stopStill = runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'Stop',
      terminationReason: 'NO_TOOL_CALL',
      continuationActive: false,
      artifactDirectoryPath: tmpDir,
    });
    assert.equal(JSON.parse(stopStill.stdout).decision, 'continue');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Audit Regression: context-monitor avoids premature step-only warning & detects monorepos', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hr-ctx-reg-'));
  try {
    const smallTranscript = path.join(tmpDir, 'small.jsonl');
    fs.writeFileSync(smallTranscript, 'x'.repeat(100_000), 'utf8');
    const monoRepo = path.join(tmpDir, 'mono');
    fs.mkdirSync(path.join(monoRepo, '.git'), { recursive: true });
    fs.mkdirSync(path.join(monoRepo, 'frontend'), { recursive: true });
    fs.writeFileSync(path.join(monoRepo, 'frontend', 'package.json'), '{"name":"fe"}');

    const res = runNode('scripts/hooks/context-monitor.mjs', {
      hookEventName: 'PreInvocation',
      conversationId: 'conv-mono-1',
      invocationNum: 0,
      initialNumSteps: 50,
      transcriptPath: smallTranscript,
      artifactDirectoryPath: tmpDir,
      cwd: monoRepo,
    });
    const msg = JSON.parse(res.stdout).injectSteps[0].systemMessage.systemMessage;
    assert.doesNotMatch(msg, /Context Pressure WARNING/);
    assert.match(msg, /EI Knowledge Missing/);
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

    // Audit regression: --init-ei without --apply must NOT write .ei/
    const dryEi = spawnSync('node', [path.join(HOME, 'scripts', 'scaffold-project-context.mjs'), '--project', tmpProj, '--init-ei'], {
      encoding: 'utf8',
    });
    assert.equal(dryEi.status, 2);
    assert.equal(fs.existsSync(path.join(tmpProj, '.ei')), false);
  } finally {
    fs.rmSync(tmpProj, { recursive: true, force: true });
  }
});

test('PROP-2026-003: write-guard blocks secrets written outside Home Repo too', () => {
  const secretToken = ['sk', '1234567890abcdefghijklmnop'].join('-');
  const res = spawnSync('node', [path.join(HOME, 'scripts', 'hooks', 'write-guard.mjs')], {
    input: JSON.stringify({
      toolCall: {
        name: 'write_file',
        args: { Path: 'C:\\some-external-project\\.env', Content: `API_KEY=${secretToken}` },
      },
    }),
    encoding: 'utf8',
  });
  assert.equal(res.status, 0);
  const parsed = JSON.parse(res.stdout || '{}');
  assert.equal(parsed.decision, 'deny');
});

test('F.2 Audit: lint-only does NOT clear test-witness dirty state for business logic files; Track 0 repo skips EI nag', () => {
  const tmpArt = fs.mkdtempSync(path.join(os.tmpdir(), 'hr-f2-art-'));
  const tmpTiny = fs.mkdtempSync(path.join(os.tmpdir(), 'hr-f2-tiny-'));
  try {
    // 1. Edit a business logic file -> lint-only must NOT clear dirty state
    spawnSync('node', [path.join(HOME, 'scripts', 'hooks', 'post-tool-dispatch.mjs')], {
      input: JSON.stringify({
        hookEventName: 'PostToolUse',
        artifactDirectoryPath: tmpArt,
        toolCall: { name: 'edit_file', args: { Path: 'C:\\app\\src\\tax.js' } },
        error: '',
      }),
      encoding: 'utf8',
    });
    spawnSync('node', [path.join(HOME, 'scripts', 'hooks', 'post-tool-dispatch.mjs')], {
      input: JSON.stringify({
        hookEventName: 'PostToolUse',
        artifactDirectoryPath: tmpArt,
        toolCall: { name: 'run_command', args: { CommandLine: 'npm run lint' } },
        error: '',
      }),
      encoding: 'utf8',
    });
    const stopAfterLint = spawnSync('node', [path.join(HOME, 'scripts', 'hooks', 'test-witness.mjs')], {
      input: JSON.stringify({
        hookEventName: 'Stop',
        artifactDirectoryPath: tmpArt,
        terminationReason: 'NO_TOOL_CALL',
        continuationActive: false,
      }),
      encoding: 'utf8',
    });
    assert.equal(JSON.parse(stopAfterLint.stdout || '{}').decision, 'continue');

    // 2. Real test run clears dirty state
    spawnSync('node', [path.join(HOME, 'scripts', 'hooks', 'post-tool-dispatch.mjs')], {
      input: JSON.stringify({
        hookEventName: 'PostToolUse',
        artifactDirectoryPath: tmpArt,
        toolCall: { name: 'run_command', args: { CommandLine: 'npm test' } },
        error: '',
      }),
      encoding: 'utf8',
    });
    const stopAfterTest = spawnSync('node', [path.join(HOME, 'scripts', 'hooks', 'test-witness.mjs')], {
      input: JSON.stringify({
        hookEventName: 'Stop',
        artifactDirectoryPath: tmpArt,
        terminationReason: 'NO_TOOL_CALL',
        continuationActive: false,
      }),
      encoding: 'utf8',
    });
    assert.equal(stopAfterTest.stdout.trim(), '{}');

    // 3. Track 0 tiny 2-file package.json repo must NOT trigger [EI Knowledge Missing]
    fs.writeFileSync(path.join(tmpTiny, 'package.json'), '{"name":"tiny"}', 'utf8');
    fs.writeFileSync(path.join(tmpTiny, 'index.js'), 'export const x = 1;\n', 'utf8');
    const ctxRes = spawnSync('node', [path.join(HOME, 'scripts', 'hooks', 'context-monitor.mjs')], {
      input: JSON.stringify({
        conversationId: 'f2-tiny',
        invocationNum: 0,
        initialNumSteps: 1,
        cwd: tmpTiny,
        artifactDirectoryPath: tmpArt,
      }),
      encoding: 'utf8',
    });
    assert.ok(!ctxRes.stdout.includes('EI Knowledge Missing'), 'Track 0 tiny repo should not be nagged for .ei/');
  } finally {
    fs.rmSync(tmpArt, { recursive: true, force: true });
    fs.rmSync(tmpTiny, { recursive: true, force: true });
  }
});

test('write-guard gates project .ei/ontology/*.json and .ei/workflows/*.json edits', () => {
  for (const rel of [
    'C:\\my-app\\.ei\\ontology\\finance.json',
    'C:\\my-app\\.ei\\workflows\\approval.json',
  ]) {
    const res = spawnSync('node', [path.join(HOME, 'scripts', 'hooks', 'write-guard.mjs')], {
      input: JSON.stringify({
        toolCall: { name: 'edit_file', args: { Path: rel, Replacement: '{}' } },
      }),
      encoding: 'utf8',
    });
    assert.equal(res.status, 0);
    assert.equal(JSON.parse(res.stdout || '{}').decision, 'ask');
  }

  // Non-ontology cache files inside .ei/ remain unrestricted
  const cacheRes = spawnSync('node', [path.join(HOME, 'scripts', 'hooks', 'write-guard.mjs')], {
    input: JSON.stringify({
      toolCall: { name: 'write_file', args: { Path: 'C:\\my-app\\.ei\\cache\\index.json', Content: '{}' } },
    }),
    encoding: 'utf8',
  });
  assert.equal(cacheRes.status, 0);
  assert.equal(cacheRes.stdout.trim(), '{}');
});
