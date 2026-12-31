import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync, spawnSync } from 'node:child_process';

const HOME = path.resolve(import.meta.dirname, '..');

function runNode(scriptRel, stdinObj) {
  return spawnSync('node', [path.join(HOME, scriptRel)], {
    input: stdinObj ? JSON.stringify(stdinObj) : '',
    encoding: 'utf8',
  });
}

test('Scenario A & H: Progressive disclosure indexes and validate-memory pass cleanly', () => {
  const out = execFileSync('node', [path.join(HOME, 'scripts', 'validate-memory.mjs')], { encoding: 'utf8' });
  assert.match(out, /VALIDATION PASSED:/);
  const idxCheck = spawnSync('node', [path.join(HOME, 'scripts', 'build-indexes.mjs'), '--check'], { encoding: 'utf8' });
  assert.equal(idxCheck.status, 0);
});

test('Scenario B, E & I: Project registry and prevention rules exist', () => {
  const reg = fs.readFileSync(path.join(HOME, '08-project-registry', 'projects.yaml'), 'utf8');
  assert.match(reg, /PRJ-001/);
  const prevIdx = fs.readFileSync(path.join(HOME, '05-error-intelligence', 'INDEX.md'), 'utf8');
  assert.match(prevIdx, /PREV-001/);
  assert.match(prevIdx, /PREV-002/);
  assert.match(prevIdx, /PREV-003/);
});

test('Scenario G & J: SessionStart hook injects HomeRepo status cleanly', () => {
  const res = runNode('scripts/hooks/session-check.mjs', {
    hookEventName: 'SessionStart',
    cwd: '/workspace/example',
    workspacePaths: ['/workspace/example'],
  });
  assert.equal(res.status, 0);
  const parsed = JSON.parse(res.stdout);
  assert.match(parsed.injectSteps[0].systemMessage.systemMessage, /\[HomeRepo Active\]/);
});

test('Scenario G & J: PreToolUse write-guard gates canonical writes, allows proposals, and blocks secrets', () => {
  const canonical = runNode('scripts/hooks/write-guard.mjs', {
    hookEventName: 'PreToolUse',
    toolCall: { id: '1', name: 'write_file', args: { Path: path.join(HOME, '02-engineering-standards', 'INDEX.md'), Content: 'x' } },
  });
  assert.equal(canonical.status, 0);
  assert.equal(JSON.parse(canonical.stdout).decision, 'ask');

  const proposal = runNode('scripts/hooks/write-guard.mjs', {
    hookEventName: 'PreToolUse',
    toolCall: { id: '3', name: 'write_file', args: { Path: path.join(HOME, '11-change-management', 'proposals', 'PROP-2026-001.md'), Content: 'safe proposal' } },
  });
  assert.equal(proposal.status, 0);
  assert.deepEqual(JSON.parse(proposal.stdout), {});

  const secret = runNode('scripts/hooks/write-guard.mjs', {
    hookEventName: 'PreToolUse',
    toolCall: { id: '4', name: 'write_file', args: { Path: path.join(HOME, '11-change-management', 'proposals', 'PROP-SECRET.md'), Content: 'token=ghp_' + 'abcdefghijklmnopqrstuvwxyz123456' } },
  });
  assert.equal(secret.status, 0);
  assert.equal(JSON.parse(secret.stdout).decision, 'deny');
});

test('Scenario C & J: PostToolUse failure-collector logs sanitized failures to scratch', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hr-hook-'));
  try {
    const res = runNode('scripts/hooks/failure-collector.mjs', {
      hookEventName: 'PostToolUse',
      cwd: '/workspace/example',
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

test('Portable setup.mjs runs cleanly in --dry-run mode', () => {
  const dry = spawnSync('node', [path.join(HOME, 'scripts', 'setup.mjs'), '--dry-run'], { encoding: 'utf8' });
  assert.equal(dry.status, 0);
  assert.match(dry.stdout, /\[dry-run\] write/);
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
      JSON.stringify({ timestamp: '2026-12-16T01:00:00Z', cwd: '/workspace/projA', command: 'npm test', error: 'ENOENT missing .env' }) + '\n'
    );
    fs.writeFileSync(
      path.join(s2, 'session_failures.jsonl'),
      JSON.stringify({ timestamp: '2026-12-16T02:00:00Z', cwd: '/workspace/projB', command: 'npm test', error: 'ENOENT missing .env' }) + '\n'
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
  const projDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hr-proj-'));
  try {
    runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'PostToolUse',
      artifactDirectoryPath: tmpDir,
      toolCall: { id: 'w1', name: 'write_file', args: { Path: path.join(projDir, 'index.js'), Content: 'code' } },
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
    fs.rmSync(projDir, { recursive: true, force: true });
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

test('write-guard v2: blocks run_command secrets, project destructive git, .ei/config.json, and locked contracts', () => {
  const secretToken = ['sk', 'abcdefghijklmnopqrstuvwxyz123456'].join('-');
  const cmdSecret = runNode('scripts/hooks/write-guard.mjs', {
    hookEventName: 'PreToolUse',
    cwd: os.tmpdir(),
    toolCall: { id: 'wg2-1', name: 'run_command', args: { CommandLine: `echo ${secretToken} >> .env` } },
  });
  assert.equal(cmdSecret.status, 0);
  assert.equal(JSON.parse(cmdSecret.stdout).decision, 'deny');

  for (const gitCmd of ['git reset --hard HEAD~1', 'git checkout .', 'git clean -fd', 'git push --force origin main']) {
    const res = runNode('scripts/hooks/write-guard.mjs', {
      hookEventName: 'PreToolUse',
      cwd: os.tmpdir(),
      toolCall: { id: 'wg2-git', name: 'run_command', args: { CommandLine: gitCmd } },
    });
    assert.equal(res.status, 0);
    assert.equal(JSON.parse(res.stdout).decision, 'ask', `Expected ask for: ${gitCmd}`);
  }

  for (const rel of ['/workspace/my-app/.ei/config.json', '/workspace/my-app/.ei/baseline/snapshot.json']) {
    const res = runNode('scripts/hooks/write-guard.mjs', {
      hookEventName: 'PreToolUse',
      toolCall: { id: 'wg2-ei', name: 'edit_file', args: { Path: rel, Replacement: '{}' } },
    });
    assert.equal(JSON.parse(res.stdout).decision, 'ask');
  }

  const eiShell = runNode('scripts/hooks/write-guard.mjs', {
    hookEventName: 'PreToolUse',
    cwd: '/workspace/my-app',
    toolCall: { id: 'wg2-eish', name: 'run_command', args: { CommandLine: 'sc /workspace/my-app/.ei/ontology/finance.json "{}"' } },
  });
  assert.equal(JSON.parse(eiShell.stdout).decision, 'ask');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hr-lock-'));
  try {
    const lockedPath = path.join(tmpDir, 'changes', 'feat-1', 'contract.md');
    fs.mkdirSync(path.dirname(lockedPath), { recursive: true });
    fs.writeFileSync(lockedPath, '---\nid: SC-01\nstatus: locked\n---\n# Contract\n', 'utf8');
    const lockRes = runNode('scripts/hooks/write-guard.mjs', {
      hookEventName: 'PreToolUse',
      toolCall: { id: 'wg2-lock', name: 'edit_file', args: { Path: lockedPath, Replacement: 'tampered' } },
    });
    assert.equal(JSON.parse(lockRes.stdout).decision, 'ask');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('test-witness v2: rejects build-indexes w/o --check, isolates targeted tests, checks exitCode/skipped, tracks run_command edits, logs UNVERIFIED_STOP', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hr-tw2-'));
  try {
    runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'PostToolUse',
      artifactDirectoryPath: tmpDir,
      toolCall: { id: 't1', name: 'edit_file', args: { Path: '/workspace/repo/02-engineering-standards/INDEX.md', Replacement: 'x' } },
    });
    runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'PostToolUse',
      artifactDirectoryPath: tmpDir,
      toolCall: { id: 't2', name: 'run_command', args: { CommandLine: 'node scripts/build-indexes.mjs' } },
    });
    const stopBuildWrite = runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'Stop',
      artifactDirectoryPath: tmpDir,
      terminationReason: 'NO_TOOL_CALL',
      continuationActive: false,
    });
    assert.equal(JSON.parse(stopBuildWrite.stdout).decision, 'continue');

    runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'PostToolUse',
      artifactDirectoryPath: tmpDir,
      toolCall: { id: 't3', name: 'run_command', args: { CommandLine: 'node scripts/build-indexes.mjs --check' } },
    });
    const stopCheckOk = runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'Stop',
      artifactDirectoryPath: tmpDir,
      terminationReason: 'NO_TOOL_CALL',
      continuationActive: false,
    });
    assert.deepEqual(JSON.parse(stopCheckOk.stdout), {});

    runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'PostToolUse',
      artifactDirectoryPath: tmpDir,
      toolCall: { id: 't4', name: 'edit_file', args: { Path: '/workspace/app/src/auth.ts', Replacement: 'x' } },
    });
    runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'PostToolUse',
      artifactDirectoryPath: tmpDir,
      toolCall: { id: 't5', name: 'edit_file', args: { Path: '/workspace/app/src/tax.ts', Replacement: 'y' } },
    });
    runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'PostToolUse',
      artifactDirectoryPath: tmpDir,
      toolCall: { id: 't6', name: 'run_command', args: { CommandLine: 'node --test test/auth.test.ts' } },
    });
    const stopTaxStillDirty = runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'Stop',
      artifactDirectoryPath: tmpDir,
      terminationReason: 'NO_TOOL_CALL',
      continuationActive: false,
    });
    const stopPayload = JSON.parse(stopTaxStillDirty.stdout);
    assert.equal(stopPayload.decision, 'continue');
    assert.match(stopPayload.reason, /tax\.ts/);
    assert.doesNotMatch(stopPayload.reason, /auth\.ts/);

    runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'PostToolUse',
      artifactDirectoryPath: tmpDir,
      exitCode: 1,
      toolCall: { id: 't7', name: 'run_command', args: { CommandLine: 'npm test' } },
    });
    const stopFailedExit = runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'Stop',
      artifactDirectoryPath: tmpDir,
      terminationReason: 'NO_TOOL_CALL',
      continuationActive: false,
    });
    assert.equal(JSON.parse(stopFailedExit.stdout).decision, 'continue');

    runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'PostToolUse',
      artifactDirectoryPath: tmpDir,
      result: { stdout: 'pass 5\nfail 0\nskipped 2\n' },
      toolCall: { id: 't8', name: 'run_command', args: { CommandLine: 'npm test' } },
    });
    const stopSkipped = runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'Stop',
      artifactDirectoryPath: tmpDir,
      terminationReason: 'NO_TOOL_CALL',
      continuationActive: false,
    });
    assert.match(JSON.parse(stopSkipped.stdout).reason, /skipped_tests/);

    const bounce = runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'Stop',
      artifactDirectoryPath: tmpDir,
      terminationReason: 'NO_TOOL_CALL',
      continuationActive: true,
    });
    assert.deepEqual(JSON.parse(bounce.stdout), {});
    const unverifiedLog = fs.readFileSync(path.join(tmpDir, 'scratch', 'unverified_stops.jsonl'), 'utf8');
    assert.match(unverifiedLog, /tax\.ts/);

    runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'PostToolUse',
      artifactDirectoryPath: tmpDir,
      toolCall: { id: 't9', name: 'run_command', args: { CommandLine: 'npm test' } },
    });
    runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'PostToolUse',
      artifactDirectoryPath: tmpDir,
      toolCall: { id: 't10', name: 'run_command', args: { CommandLine: 'Set-Content /workspace/app/src/calc.js "1"' } },
    });
    const stopShellDirty = runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'Stop',
      artifactDirectoryPath: tmpDir,
      terminationReason: 'NO_TOOL_CALL',
      continuationActive: false,
    });
    assert.equal(JSON.parse(stopShellDirty.stdout).decision, 'continue');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Unit 2 hardening: scripts/ never docs-only, multi-runner weak receipts, SPEC-CONTRACT/waiver guard, failure-collector exitCode & cancel filter, unverified_stops aggregation', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hr-u2-'));
  try {
    // 1. Editing Home Repo script MUST NOT be cleared by validate-memory.mjs alone
    runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'PostToolUse',
      artifactDirectoryPath: tmpDir,
      toolCall: { id: 'u2-1', name: 'edit_file', args: { Path: '/workspace/home/scripts/hooks/write-guard.mjs', Replacement: 'x' } },
    });
    runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'PostToolUse',
      artifactDirectoryPath: tmpDir,
      toolCall: { id: 'u2-2', name: 'run_command', args: { CommandLine: 'node /workspace/home/scripts/validate-memory.mjs' } },
    });
    const stopAfterValidate = runNode('scripts/hooks/test-witness.mjs', {
      hookEventName: 'Stop',
      artifactDirectoryPath: tmpDir,
      terminationReason: 'NO_TOOL_CALL',
      continuationActive: false,
    });
    assert.equal(JSON.parse(stopAfterValidate.stdout).decision, 'continue', 'validate-memory alone must not clear Home scripts/');

    // 2. Multi-runner weak receipts (playwright, dotnet, pytest, node --test)
    for (const sampleOut of [
      '0 passed (1.2s)',
      'Total tests: 0',
      'Passed: 3, Failed: 0, Skipped: 1',
      'collected 0 items / no tests ran',
      'ℹ tests 5\nℹ pass 4\nℹ skipped 1\n',
    ]) {
      const art = fs.mkdtempSync(path.join(os.tmpdir(), 'hr-u2w-'));
      try {
        runNode('scripts/hooks/test-witness.mjs', {
          hookEventName: 'PostToolUse',
          artifactDirectoryPath: art,
          toolCall: { id: 'w1', name: 'edit_file', args: { Path: '/workspace/app/src/a.js', Replacement: '1' } },
        });
        runNode('scripts/hooks/test-witness.mjs', {
          hookEventName: 'PostToolUse',
          artifactDirectoryPath: art,
          result: { stdout: sampleOut },
          toolCall: { id: 'w2', name: 'run_command', args: { CommandLine: 'npm test' } },
        });
        const stopW = runNode('scripts/hooks/test-witness.mjs', {
          hookEventName: 'Stop',
          artifactDirectoryPath: art,
          terminationReason: 'NO_TOOL_CALL',
          continuationActive: false,
        });
        assert.equal(JSON.parse(stopW.stdout).decision, 'continue', `Expected weak receipt block for: ${sampleOut}`);
      } finally {
        fs.rmSync(art, { recursive: true, force: true });
      }
    }

    // 3. SPEC-CONTRACT.md locked vs unlocked + .qa/waivers/ + release-decision.json
    const lockedSpec = path.join(tmpDir, 'docs', 'SPEC-CONTRACT.md');
    const unlockedSpec = path.join(tmpDir, 'draft', 'SPEC-CONTRACT.md');
    fs.mkdirSync(path.dirname(lockedSpec), { recursive: true });
    fs.mkdirSync(path.dirname(unlockedSpec), { recursive: true });
    fs.writeFileSync(lockedSpec, '---\nid: SC-9\nstatus: locked\n---\n', 'utf8');
    fs.writeFileSync(unlockedSpec, '---\nid: SC-10\nstatus: draft\n---\n', 'utf8');

    const lockRes = runNode('scripts/hooks/write-guard.mjs', {
      hookEventName: 'PreToolUse',
      toolCall: { id: 'u2-l', name: 'edit_file', args: { Path: lockedSpec, Replacement: 'x' } },
    });
    assert.equal(JSON.parse(lockRes.stdout).decision, 'ask');

    const unlockRes = runNode('scripts/hooks/write-guard.mjs', {
      hookEventName: 'PreToolUse',
      toolCall: { id: 'u2-u', name: 'edit_file', args: { Path: unlockedSpec, Replacement: 'x' } },
    });
    assert.deepEqual(JSON.parse(unlockRes.stdout), {});

    for (const qaPath of ['/workspace/proj/.qa/waivers/W-001.json', '/workspace/proj/.qa/waivers/2026/W-02.json', '/workspace/proj/.qa/release-decision.json']) {
      const qr = runNode('scripts/hooks/write-guard.mjs', {
        hookEventName: 'PreToolUse',
        toolCall: { id: 'u2-q', name: 'write_file', args: { Path: qaPath, Content: '{}' } },
      });
      assert.equal(JSON.parse(qr.stdout).decision, 'ask', `Expected ask for ${qaPath}`);
    }
    const qaShell = runNode('scripts/hooks/write-guard.mjs', {
      hookEventName: 'PreToolUse',
      toolCall: { id: 'u2-qsh', name: 'run_command', args: { CommandLine: 'Set-Content /workspace/proj/.qa/release-decision.json "ok"' } },
    });
    assert.equal(JSON.parse(qaShell.stdout).decision, 'ask');

    const lockCmdRes = runNode('scripts/hooks/write-guard.mjs', {
      hookEventName: 'PreToolUse',
      toolCall: { id: 'd1-cmd', name: 'run_command', args: { CommandLine: `Set-Content "${lockedSpec}" "status: draft"` } },
    });
    assert.equal(JSON.parse(lockCmdRes.stdout).decision, 'ask');

    const proseDraft = path.join(tmpDir, 'draft', 'contract.md');
    fs.writeFileSync(proseDraft, '---\nid: SC-PROSE\nstatus: draft\n---\nExample:\nstatus: locked\n', 'utf8');
    const proseRes = runNode('scripts/hooks/write-guard.mjs', {
      hookEventName: 'PreToolUse',
      toolCall: { id: 'd1-prose', name: 'edit_file', args: { Path: proseDraft, Replacement: 'ok' } },
    });
    assert.deepEqual(JSON.parse(proseRes.stdout), {});

    // 4. failure-collector captures non-zero exitCode without input.error, skips dev server context canceled
    runNode('scripts/hooks/failure-collector.mjs', {
      hookEventName: 'PostToolUse',
      artifactDirectoryPath: tmpDir,
      exitCode: 2,
      result: { stdout: 'Boom: assertion failed' },
      toolCall: { id: 'f1', name: 'run_command', args: { CommandLine: 'node --test' } },
    });
    runNode('scripts/hooks/failure-collector.mjs', {
      hookEventName: 'PostToolUse',
      artifactDirectoryPath: tmpDir,
      error: 'Error: context canceled while shutting down dev server',
      toolCall: { id: 'f2', name: 'run_command', args: { CommandLine: 'npm run dev' } },
    });
    runNode('scripts/hooks/failure-collector.mjs', {
      hookEventName: 'PostToolUse',
      artifactDirectoryPath: tmpDir,
      error: 'DB timeout: context canceled',
      toolCall: { id: 'f3', name: 'run_command', args: { CommandLine: 'node migrate.js' } },
    });
    const failLog = fs.readFileSync(path.join(tmpDir, 'scratch', 'session_failures.jsonl'), 'utf8').trim().split(/\r?\n/);
    assert.equal(failLog.length, 2);
    assert.match(failLog[0], /Exit code 2/);
    assert.match(failLog[1], /context canceled/);

    // 5. aggregate-failures reports unverified_stops.jsonl counts
    const brainRoot = path.join(tmpDir, 'brain');
    const sessScratch = path.join(brainRoot, 'sess-1', 'scratch');
    fs.mkdirSync(sessScratch, { recursive: true });
    fs.writeFileSync(path.join(sessScratch, 'unverified_stops.jsonl'), '{"dirtyFiles":["a.js"]}\n{"dirtyFiles":["b.js"]}\n', 'utf8');
    const agg = spawnSync('node', [path.join(HOME, 'scripts', 'aggregate-failures.mjs'), '--brain-dir', brainRoot, '--json'], { encoding: 'utf8' });
    assert.equal(agg.status, 0);
    const aggJson = JSON.parse(agg.stdout);
    assert.equal(aggJson.unverifiedStops.totalStops, 2);
    assert.equal(aggJson.unverifiedStops.sessionsWithStops, 1);

    // 6. scratch->app copy sets dirty; filtered test-name-pattern does not clear; prose "skip 1" does not FP
    const artDef = fs.mkdtempSync(path.join(os.tmpdir(), 'hr-def-'));
    try {
      runNode('scripts/hooks/test-witness.mjs', {
        hookEventName: 'PostToolUse',
        artifactDirectoryPath: artDef,
        toolCall: { id: 'd3', name: 'run_command', args: { CommandLine: 'cp scratch/patch.js /workspace/app/src/auth.js' } },
      });
      const stopD3 = runNode('scripts/hooks/test-witness.mjs', {
        hookEventName: 'Stop',
        artifactDirectoryPath: artDef,
        terminationReason: 'NO_TOOL_CALL',
        continuationActive: false,
      });
      assert.equal(JSON.parse(stopD3.stdout).decision, 'continue');

      runNode('scripts/hooks/test-witness.mjs', {
        hookEventName: 'PostToolUse',
        artifactDirectoryPath: artDef,
        toolCall: { id: 'd4a', name: 'edit_file', args: { Path: '/workspace/home/scripts/hooks/write-guard.mjs', Replacement: 'x' } },
      });
      runNode('scripts/hooks/test-witness.mjs', {
        hookEventName: 'PostToolUse',
        artifactDirectoryPath: artDef,
        toolCall: { id: 'd4b', name: 'run_command', args: { CommandLine: 'node --test --test-name-pattern="nonexistent" /workspace/home/scripts/test-home-system.mjs' } },
      });
      const stopD4 = runNode('scripts/hooks/test-witness.mjs', {
        hookEventName: 'Stop',
        artifactDirectoryPath: artDef,
        terminationReason: 'NO_TOOL_CALL',
        continuationActive: false,
      });
      assert.equal(JSON.parse(stopD4.stdout).decision, 'continue');

      runNode('scripts/hooks/test-witness.mjs', {
        hookEventName: 'PostToolUse',
        artifactDirectoryPath: artDef,
        result: { stdout: '✔ should skip 1 invalid row (0.4ms)\nℹ tests 1\nℹ pass 1\nℹ fail 0\nℹ skipped 0\n' },
        toolCall: { id: 'd5', name: 'run_command', args: { CommandLine: 'npm test' } },
      });
      const stopD5 = runNode('scripts/hooks/test-witness.mjs', {
        hookEventName: 'Stop',
        artifactDirectoryPath: artDef,
        terminationReason: 'NO_TOOL_CALL',
        continuationActive: false,
      });
      assert.deepEqual(JSON.parse(stopD5.stdout), {});
    } finally {
      fs.rmSync(artDef, { recursive: true, force: true });
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Shared / Guest Repo Mode: resolver, nested repos, team markers, remote detection, hooks, and scaffold guard', async () => {
  const {
    HOME_REPO,
    resolveWorkspaceMode,
    getSharedWriteGuardReason,
    commandTargetsSharedScaffold,
    extractRemoteOwner,
  } = await import('./hooks/workspace-mode.mjs');

  assert.equal(resolveWorkspaceMode(path.join(HOME_REPO, '02-engineering-standards')).mode, 'home');
  assert.equal(extractRemoteOwner('https://github.com/TeamOrg/app.git'), 'teamorg');
  assert.equal(extractRemoteOwner('git@github.com:FriendUser/repo.git'), 'frienduser');
  assert.equal(extractRemoteOwner('https://gitlab.com/group/subgroup/repo.git'), 'group');

  const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'hr-shared-'));
  try {
    // Nested external repo inside solo container + prefix collision + fail-safe invalid ownership
    const soloContainer = path.join(tmpRoot, 'workspace');
    const nestedExternal = path.join(soloContainer, 'vendor-tool');
    const siblingPrefix = path.join(tmpRoot, 'workspace-other');
    const projects = [
      { project_id: 'P-SOLO', repository_path: soloContainer, ownership: 'solo' },
      { project_id: 'P-EXT', repository_path: nestedExternal, ownership: 'external' },
      { project_id: 'P-BAD', repository_path: path.join(tmpRoot, 'bad-own'), ownership: 'invalid_val' },
    ];
    assert.equal(resolveWorkspaceMode(soloContainer, { projects }).mode, 'solo');
    assert.equal(resolveWorkspaceMode(path.join(nestedExternal, 'src', 'a.js'), { projects }).mode, 'external');
    assert.equal(resolveWorkspaceMode(siblingPrefix, { projects }).mode, 'unregistered');
    assert.equal(resolveWorkspaceMode(path.join(tmpRoot, 'bad-own'), { projects }).mode, 'shared');

    // Team markers trigger shared mode; Home-authored AGENTS.md does NOT
    const teamRepo = path.join(tmpRoot, 'team-repo');
    fs.mkdirSync(path.join(teamRepo, '.git'), { recursive: true });
    fs.mkdirSync(path.join(teamRepo, 'src'), { recursive: true });
    fs.writeFileSync(path.join(teamRepo, 'CLAUDE.md'), '# Team rules\n', 'utf8');
    fs.writeFileSync(path.join(teamRepo, 'package.json'), '{"name":"team-app"}', 'utf8');
    const teamMode = resolveWorkspaceMode(path.join(teamRepo, 'src', 'index.js'));
    assert.equal(teamMode.mode, 'shared');
    assert.equal(teamMode.source, 'team-markers');

    const foreignAgentsRepo = path.join(tmpRoot, 'foreign-agents');
    fs.mkdirSync(foreignAgentsRepo, { recursive: true });
    fs.writeFileSync(path.join(foreignAgentsRepo, 'AGENTS.md'), '# Teammate custom rules\n', 'utf8');
    assert.equal(resolveWorkspaceMode(foreignAgentsRepo).mode, 'shared');

    const homeAgentsRepo = path.join(tmpRoot, 'home-agents');
    fs.mkdirSync(homeAgentsRepo, { recursive: true });
    fs.writeFileSync(path.join(homeAgentsRepo, 'AGENTS.md'), `# Router -> ${HOME_REPO}\n`, 'utf8');
    assert.equal(resolveWorkspaceMode(homeAgentsRepo).mode, 'unregistered');

    // Foreign git origin remote triggers shared mode; solo owner remote stays unregistered
    const foreignRemoteRepo = path.join(tmpRoot, 'foreign-remote');
    fs.mkdirSync(path.join(foreignRemoteRepo, '.git'), { recursive: true });
    fs.writeFileSync(path.join(foreignRemoteRepo, '.git', 'config'), '[remote "origin"]\n\turl = https://github.com/other-org/shared-app.git\n', 'utf8');
    assert.equal(resolveWorkspaceMode(foreignRemoteRepo, { soloOwners: ['my-solo-org'] }).mode, 'shared');

    const soloRemoteRepo = path.join(tmpRoot, 'solo-remote');
    fs.mkdirSync(path.join(soloRemoteRepo, '.git'), { recursive: true });
    fs.writeFileSync(path.join(soloRemoteRepo, '.git', 'config'), '[remote "origin"]\n\turl = https://github.com/my-solo-org/my-app.git\n', 'utf8');
    assert.equal(resolveWorkspaceMode(soloRemoteRepo, { soloOwners: ['my-solo-org'] }).mode, 'unregistered');

    // session-check detects shared on primary & secondary workspace root
    const sessShared = runNode('scripts/hooks/session-check.mjs', {
      hookEventName: 'SessionStart',
      cwd: os.tmpdir(),
      workspacePaths: [os.tmpdir(), teamRepo],
    });
    assert.match(JSON.parse(sessShared.stdout).injectSteps[0].systemMessage.systemMessage, /\[Shared Repo Mode: shared via team-markers/);

    // context-monitor suppresses router/EI nags on shared repos
    const artShared = path.join(tmpRoot, 'art');
    const ctxShared = runNode('scripts/hooks/context-monitor.mjs', {
      hookEventName: 'PreInvocation',
      conversationId: 'conv-shared-pub',
      invocationNum: 0,
      initialNumSteps: 1,
      cwd: teamRepo,
      artifactDirectoryPath: artShared,
    });
    const ctxMsg = JSON.parse(ctxShared.stdout).injectSteps[0].systemMessage.systemMessage;
    assert.match(ctxMsg, /\[Shared Repo Mode Active\]/);
    assert.doesNotMatch(ctxMsg, /Workspace Router Missing/);
    assert.doesNotMatch(ctxMsg, /EI Knowledge Missing/);

    // write-guard gates foreign scaffolds, governance, .gitignore, traversal, relative paths, and mutating shell commands
    for (const blocked of [
      path.join(teamRepo, '.ei', 'config.json'),
      path.join(teamRepo, 'docs', 'ontology', 'README.md'),
      path.join(teamRepo, 'docs', '01-foundation', 'PRD.md'),
      path.join(teamRepo, 'changes', 'feat-1', 'proposal.md'),
      path.join(teamRepo, '.agents', 'rules', 'local.md'),
      path.join(teamRepo, 'LOG.md'),
      path.join(teamRepo, 'SPEC-CONTRACT.md'),
      path.join(teamRepo, 'AGENTS.md'),
      path.join(teamRepo, 'CLAUDE.md'),
      path.join(teamRepo, '.gitignore'),
      path.join(teamRepo, 'src', '..', '.ei', 'ontology', 'a.json'),
    ]) {
      const wg = runNode('scripts/hooks/write-guard.mjs', {
        hookEventName: 'PreToolUse',
        toolCall: { id: 'wg-sh', name: 'write_file', args: { Path: blocked, Content: 'x' } },
      });
      assert.equal(JSON.parse(wg.stdout).decision, 'ask', `Expected ask for shared path: ${blocked}`);
    }

    const relWrite = runNode('scripts/hooks/write-guard.mjs', {
      hookEventName: 'PreToolUse',
      cwd: teamRepo,
      toolCall: { id: 'wg-rel', name: 'write_file', args: { Path: '.gitignore', Content: '.ei/' } },
    });
    assert.equal(JSON.parse(relWrite.stdout).decision, 'ask');

    const normalEdit = runNode('scripts/hooks/write-guard.mjs', {
      hookEventName: 'PreToolUse',
      toolCall: { id: 'wg-ok', name: 'edit_file', args: { Path: path.join(teamRepo, 'src', 'app.js'), Replacement: 'const a = 1;' } },
    });
    assert.deepEqual(JSON.parse(normalEdit.stdout), {});

    for (const badCmd of [
      'mkdir docs/ontology',
      'Set-Content .gitignore ".agents/"',
      'Add-Content CONTRIBUTING.md "x"',
      'Set-Content contract.md "x"',
      'mkdir changes',
      'node scripts/ei/cli.mjs init --project .',
    ]) {
      const rBad = runNode('scripts/hooks/write-guard.mjs', {
        hookEventName: 'PreToolUse',
        cwd: teamRepo,
        toolCall: { id: 'wg-cmd', name: 'run_command', args: { CommandLine: badCmd } },
      });
      assert.equal(JSON.parse(rBad.stdout).decision, 'ask', `Expected ask for command: ${badCmd}`);
    }

    const eqProjCmd = runNode('scripts/hooks/write-guard.mjs', {
      hookEventName: 'PreToolUse',
      toolCall: { id: 'wg-eq', name: 'run_command', args: { CommandLine: `node scripts/ei/cli.mjs init --project="${teamRepo}"` } },
    });
    assert.equal(JSON.parse(eqProjCmd.stdout).decision, 'ask');

    assert.ok(commandTargetsSharedScaffold('node scripts/ei/cli.mjs init --project .'));
    assert.equal(getSharedWriteGuardReason(path.join(teamRepo, 'src', 'index.js'), teamMode), null);

    // scaffold-project-context refuses shared repo unless --allow-shared
    const scRefused = spawnSync('node', [path.join(HOME_REPO, 'scripts', 'scaffold-project-context.mjs'), '--project', teamRepo, '--apply'], {
      encoding: 'utf8',
    });
    assert.equal(scRefused.status, 3);
    assert.match(scRefused.stderr, /REFUSED:/);
    assert.equal(fs.existsSync(path.join(teamRepo, 'AGENTS.md')), false);
  } finally {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  }
});

test('CHG-2026-015: run-regression nonce receipts and git-hooks (secret/branch/force)', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hr-reg-gh-'));
  const regScript = path.join(HOME, 'scripts', 'run-regression.mjs');
  const ghScript = path.join(HOME, 'scripts', 'git-hooks', 'check-git-hooks.mjs');
  try {
    const repo = path.join(tmpDir, 'repo');
    fs.mkdirSync(repo, { recursive: true });
    const gitExec = (args, input) => spawnSync('git', ['-c', 'core.autocrlf=false', ...args], { cwd: repo, encoding: 'utf8', input });
    assert.equal(gitExec(['init', '-b', 'main']).status, 0);
    gitExec(['config', 'user.email', 'test@example.com']);
    gitExec(['config', 'user.name', 'Test User']);
    fs.writeFileSync(path.join(repo, 'ok.txt'), 'hello\n');
    gitExec(['add', 'ok.txt']);
    assert.equal(gitExec(['commit', '-m', 'init']).status, 0);
    const headSha = gitExec(['rev-parse', 'HEAD']).stdout.trim();

    // 1. Clean receipt passes verify
    const receiptPath = path.join(tmpDir, 'receipt.txt');
    const runOk = spawnSync('node', [regScript, '--out', receiptPath, '--', 'node', '-e', 'process.exit(0)'], { cwd: repo, encoding: 'utf8' });
    assert.equal(runOk.status, 0);
    const verOk = spawnSync('node', [regScript, '--verify', receiptPath, '--head', headSha, '--require-clean'], { cwd: repo, encoding: 'utf8' });
    assert.equal(verOk.status, 0);

    // 2. Missing --head exits 2
    const verNoHead = spawnSync('node', [regScript, '--verify', receiptPath, '--head'], { encoding: 'utf8' });
    assert.equal(verNoHead.status, 2);

    // 3. Tampered receipt & corrupted footer nonce fail verify
    const tampered = fs.readFileSync(receiptPath, 'utf8').replace('[exit code: 0]', '[exit code: 1]');
    const tamperedPath = path.join(tmpDir, 'tampered.txt');
    fs.writeFileSync(tamperedPath, tampered);
    const verBad = spawnSync('node', [regScript, '--verify', tamperedPath, '--head', headSha], { encoding: 'utf8' });
    assert.notEqual(verBad.status, 0);

    const badNonce = fs.readFileSync(receiptPath, 'utf8').replace(/END id=[0-9a-f]{16}/, 'END id=0000000000000000');
    const badNoncePath = path.join(tmpDir, 'bad-nonce.txt');
    fs.writeFileSync(badNoncePath, badNonce);
    const verNonce = spawnSync('node', [regScript, '--verify', badNoncePath, '--head', headSha], { encoding: 'utf8' });
    assert.notEqual(verNonce.status, 0);

    // 4. pre-commit blocks non-ASCII secret filename and literal token (without leaking value)
    fs.mkdirSync(path.join(repo, 'café'), { recursive: true });
    fs.writeFileSync(path.join(repo, 'café', '.env'), 'FOO=bar\n');
    gitExec(['add', 'café/.env']);
    const pcFile = spawnSync('node', [ghScript, '--staged'], { cwd: repo, encoding: 'utf8' });
    assert.equal(pcFile.status, 1);
    assert.match(pcFile.stderr, /secret-filename:/);
    gitExec(['reset', 'HEAD', '--', 'café/.env']);

    const fakeTok = 'ghp_' + 'A'.repeat(24);
    fs.writeFileSync(path.join(repo, 'leak.txt'), `token=${fakeTok}\n`);
    gitExec(['add', 'leak.txt']);
    const pcTok = spawnSync('node', [ghScript, '--staged'], { cwd: repo, encoding: 'utf8' });
    assert.equal(pcTok.status, 1);
    assert.equal(pcTok.stderr.includes(fakeTok), false);
    gitExec(['reset', 'HEAD', '--', 'leak.txt']);

    // 5. pre-push blocks direct push to main & branch deletion
    const zero = '0'.repeat(40);
    const ppMain = spawnSync('node', [ghScript, '--pre-push'], {
      cwd: repo, encoding: 'utf8', input: `refs/heads/main ${headSha} refs/heads/main ${zero}\n`,
    });
    assert.equal(ppMain.status, 1);
    assert.match(ppMain.stderr, /protected branch/);

    const ppDel = spawnSync('node', [ghScript, '--pre-push'], {
      cwd: repo, encoding: 'utf8', input: `(delete) ${zero} refs/heads/feature ${headSha}\n`,
    });
    assert.equal(ppDel.status, 1);
    assert.match(ppDel.stderr, /branch deletion/);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('CHG-2026-016: Unified decodeSafe, frontmatter block scalars, applyMutant, and aggregate shutdown filter', async () => {
  const { pathToFileURL } = await import('node:url');
  const { decodeSafe } = await import(pathToFileURL(path.join(HOME, 'scripts', 'hooks', 'workspace-mode.mjs')).href);
  const { parseFrontmatter } = await import(pathToFileURL(path.join(HOME, 'scripts', 'frontmatter.mjs')).href);
  const { applyMutant } = await import(pathToFileURL(path.join(HOME, 'scripts', 'self-eval.mjs')).href);

  assert.equal(decodeSafe('%252e%252e/00-governance/a.md'), '../00-governance/a.md');
  assert.equal(decodeSafe('%ZZinvalid'), '%ZZinvalid');

  const fm = parseFrontmatter([
    '---',
    'id: TEST-001',
    'summary: >-',
    '  Line one',
    '  line two.',
    '',
    '  Para two.',
    'notes: |',
    '  Alpha',
    '    Indented',
    'tags: [a, b]',
    '---',
    '# Body',
  ].join('\n'));
  assert.equal(fm.id, 'TEST-001');
  assert.equal(fm.summary, 'Line one line two.\nPara two.');
  assert.equal(fm.notes, 'Alpha\n  Indented');
  assert.deepEqual(fm.tags, ['a', 'b']);

  const hit = applyMutant('a\r\nb\r\nc', 'b\nc', 'B\n$&');
  assert.equal(hit.matched, true);
  assert.equal(hit.next, 'a\nB\n$&');
  const miss = applyMutant('a\nb\nc', 'missing', 'x');
  assert.equal(miss.matched, false);
  assert.equal(miss.next, 'a\nb\nc');

  const tmpBrain = fs.mkdtempSync(path.join(os.tmpdir(), 'hr-agg-noise-'));
  try {
    const s1 = path.join(tmpBrain, 'sess-1', 'scratch');
    fs.mkdirSync(s1, { recursive: true });
    fs.writeFileSync(
      path.join(s1, 'session_failures.jsonl'),
      [
        JSON.stringify({ timestamp: '2026-12-23T01:00:00Z', cwd: 'C:\\proj', command: 'npm run start', error: 'context canceled' }),
        JSON.stringify({ timestamp: '2026-12-23T01:01:00Z', cwd: 'C:\\proj', command: 'npm run start', error: 'context canceled' }),
        JSON.stringify({ timestamp: '2026-12-23T01:02:00Z', cwd: 'C:\\proj', command: 'dotnet test', error: 'task killed' }),
        JSON.stringify({ timestamp: '2026-12-23T01:02:30Z', cwd: 'C:\\proj', command: 'node migrate.js', error: 'DB timeout: context canceled' }),
        JSON.stringify({ timestamp: '2026-12-23T01:02:45Z', cwd: 'C:\\proj', command: 'dotnet test', error: 'OOM: task killed' }),
        JSON.stringify({ timestamp: '2026-12-23T01:03:00Z', cwd: 'C:\\proj', command: 'npm test', error: 'ECONNREFUSED' }),
        JSON.stringify({ timestamp: '2026-12-23T01:04:00Z', cwd: 'C:\\proj', command: 'npm test', error: 'ECONNREFUSED' }),
      ].join('\n') + '\n'
    );
    const out = execFileSync(
      'node',
      [path.join(HOME, 'scripts', 'aggregate-failures.mjs'), '--brain-dir', tmpBrain, '--threshold', '2', '--json'],
      { encoding: 'utf8' }
    );
    const parsed = JSON.parse(out);
    assert.equal(parsed.totalEvents, 4);
    assert.equal(parsed.candidates.length, 1);
    assert.match(parsed.candidates[0].signature, /ECONNREFUSED/);
  } finally {
    fs.rmSync(tmpBrain, { recursive: true, force: true });
  }
});
