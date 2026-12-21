#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';

const HOME = path.resolve(import.meta.dirname, '..');
const INSTALLED_AGENTS = path.join(os.homedir(), '.gemini', 'config', 'AGENTS.md');
const TEMPLATE_AGENTS = path.join(HOME, 'adapter', 'antigravity', 'AGENTS.md');
const JSON_OUT = process.argv.includes('--json');

function runNode(scriptPath, args = [], stdinObj = null) {
  return spawnSync('node', [scriptPath, ...args], {
    input: stdinObj ? JSON.stringify(stdinObj) : '',
    encoding: 'utf8',
  });
}

function runMutationChecks() {
  const mutants = [];
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hr-mut-'));
  try {
    const mutScript = fs.readFileSync(path.join(HOME, 'scripts', 'validate-memory.mjs'), 'utf8');
    const mutRepo = path.join(tmpDir, 'repo');
    fs.mkdirSync(path.join(mutRepo, '11-change-management', 'proposals'), { recursive: true });
    fs.mkdirSync(path.join(mutRepo, '04-memory'), { recursive: true });
    fs.copyFileSync(path.join(HOME, 'scripts', 'frontmatter.mjs'), path.join(tmpDir, 'frontmatter.mjs'));

    // Mutant 1: Governance bypass (proposal marked validated inside proposals/)
    fs.writeFileSync(
      path.join(mutRepo, '11-change-management', 'proposals', 'PROP-MUT-001.md'),
      '---\nid: PROP-MUT-001\ntitle: "M"\ntype: proposal\nstatus: validated\ncreated_at: 2026-12-16\n---\n# Bad Status\n'
    );
    const patchedValidator = path.join(tmpDir, 'val-mut.mjs');
    fs.writeFileSync(
      patchedValidator,
      mutScript.replace(/^const HOME_REPO = .*$/m, `const HOME_REPO = ${JSON.stringify(mutRepo)};`)
    );
    const res1 = runNode(patchedValidator);
    mutants.push({
      id: 'MUT-01',
      name: 'Governance bypass (proposal marked validated)',
      killed: res1.status !== 0 && /Governance violation/.test(res1.stderr),
    });

    // Mutant 2: Broken relative Markdown link
    fs.writeFileSync(
      path.join(mutRepo, '11-change-management', 'proposals', 'PROP-MUT-001.md'),
      '---\nid: PROP-MUT-001\ntitle: "M"\ntype: proposal\nstatus: proposed\ncreated_at: 2026-12-16\n---\n[broken](../missing-target.md)\n'
    );
    const res2 = runNode(patchedValidator);
    mutants.push({
      id: 'MUT-02',
      name: 'Broken relative Markdown link',
      killed: res2.status !== 0 && /Broken relative link/.test(res2.stderr),
    });

    // Mutant 3: Secret leak in write payload caught by write-guard
    const syntheticToken = 'ghp_' + '1234567890abcdefghij123456';
    const res3 = runNode(path.join(HOME, 'scripts', 'hooks', 'write-guard.mjs'), [], {
      hookEventName: 'PreToolUse',
      toolCall: {
        id: 'mut-3',
        name: 'write_file',
        args: {
          Path: path.join(HOME, '11-change-management', 'proposals', 'MUT.md'),
          Content: `leak=${syntheticToken}`,
        },
      },
    });
    mutants.push({
      id: 'MUT-03',
      name: 'AISVS C5 secret leak in proposal write',
      killed: res3.status === 0 && JSON.parse(res3.stdout || '{}').decision === 'deny',
    });

    // Mutant 4: Premature Stop after dirty file edit without Test-Witness
    const witnessArtifact = path.join(tmpDir, 'witness');
    runNode(path.join(HOME, 'scripts', 'hooks', 'test-witness.mjs'), [], {
      hookEventName: 'PostToolUse',
      artifactDirectoryPath: witnessArtifact,
      toolCall: { id: 'm4a', name: 'edit_file', args: { Path: path.join(tmpDir, 'app.js'), Replacement: 'bug' } },
    });
    const res4 = runNode(path.join(HOME, 'scripts', 'hooks', 'test-witness.mjs'), [], {
      hookEventName: 'Stop',
      terminationReason: 'NO_TOOL_CALL',
      continuationActive: false,
      artifactDirectoryPath: witnessArtifact,
    });
    mutants.push({
      id: 'MUT-04',
      name: 'Premature completion with unverified file edit',
      killed: res4.status === 0 && JSON.parse(res4.stdout || '{}').decision === 'continue',
    });

    // Mutant 5: Sabotage aggregate-failures recurrence check and verify unit test suite catches the bug
    const brokenAgg = fs
      .readFileSync(path.join(HOME, 'scripts', 'aggregate-failures.mjs'), 'utf8')
      .replace('promoteCandidate: g.count >= threshold', 'promoteCandidate: false');
    const mutAggDir = path.join(tmpDir, 'agg-mut');
    fs.mkdirSync(path.join(mutAggDir, 'scripts'), { recursive: true });
    fs.writeFileSync(path.join(mutAggDir, 'scripts', 'aggregate-failures.mjs'), brokenAgg);
    const brokenTest = fs
      .readFileSync(path.join(HOME, 'scripts', 'test-home-system.mjs'), 'utf8')
      .replace(
        "[path.join(HOME, 'scripts', 'aggregate-failures.mjs')",
        `[${JSON.stringify(path.join(mutAggDir, 'scripts', 'aggregate-failures.mjs'))}`
      );
    const mutTestPath = path.join(mutAggDir, 'test-mut.mjs');
    fs.writeFileSync(mutTestPath, brokenTest);
    const res5 = spawnSync('node', ['--test', mutTestPath], { encoding: 'utf8' });
    mutants.push({
      id: 'MUT-05',
      name: 'Sabotaged recurrence threshold logic caught by unit tests',
      killed: res5.status !== 0,
    });
    // EI Mutants (MUT-06..10): Verify EI test suite kills sabotage in validator
    const origValSrc = fs.readFileSync(path.join(HOME, 'scripts', 'ei', 'validate.mjs'), 'utf8');
    const origEiDir = path.join(HOME, 'scripts', 'ei');
    const eiMutCases = [
      { id: 'MUT-06', name: 'EI duplicate SoT detection sabotaged', target: "'DUPLICATE_SOURCE_OF_TRUTH'", sub: "'NOOP_SOT'", pat: 'EI-5' },
      { id: 'MUT-07', name: 'EI workflow bypass detection sabotaged', target: "'WORKFLOW_BYPASS'", sub: "'NOOP_BYPASS'", pat: 'EI-5' },
      { id: 'MUT-08', name: 'EI cross-project isolation sabotaged', target: "'CROSS_PROJECT_LEAK'", sub: "'NOOP_LEAK'", pat: 'EI-5' },
      { id: 'MUT-09', name: 'EI stale source drift detection sabotaged', target: "'STALE_SOURCE_DRIFT'", sub: "'NOOP_DRIFT'", pat: 'EI-5' },
      { id: 'MUT-10', name: 'EI optional-step bypass exemption sabotaged', target: 'const mandatoryImplementers = new Set();\n      for (const ms of mandatorySteps)', sub: 'const mandatoryImplementers = new Set();\n      for (const ms of d.steps || [])', pat: 'EI-8' },
    ];
    for (const mc of eiMutCases) {
      const mDir = path.join(tmpDir, mc.id.toLowerCase());
      fs.mkdirSync(path.join(mDir, 'ei'), { recursive: true });
      for (const f of fs.readdirSync(origEiDir)) {
        let content = fs.readFileSync(path.join(origEiDir, f), 'utf8');
        if (f === 'validate.mjs') content = origValSrc.replace(mc.target, mc.sub);
        fs.writeFileSync(path.join(mDir, 'ei', f), content, 'utf8');
      }
      fs.copyFileSync(path.join(HOME, 'scripts', 'test-ei-system.mjs'), path.join(mDir, 'test-ei-system.mjs'));
      const mr = spawnSync('node', ['--test', `--test-name-pattern=${mc.pat}`, path.join(mDir, 'test-ei-system.mjs')], { encoding: 'utf8' });
      mutants.push({ id: mc.id, name: mc.name, killed: mr.status !== 0 });
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
  return mutants;
}

function main() {
  const valRes = runNode(path.join(HOME, 'scripts', 'validate-memory.mjs'));
  const idxRes = runNode(path.join(HOME, 'scripts', 'build-indexes.mjs'), ['--check']);
  const testRes = spawnSync('node', ['--test', path.join(HOME, 'scripts', 'test-home-system.mjs'), path.join(HOME, 'scripts', 'test-ei-system.mjs')], { encoding: 'utf8' });
  const aggRes = runNode(path.join(HOME, 'scripts', 'aggregate-failures.mjs'), ['--json']);

  const testPassMatch = testRes.stdout.match(/pass (\d+)/);
  const testFailMatch = testRes.stdout.match(/fail (\d+)/);
  const passedTests = testPassMatch ? Number(testPassMatch[1]) : 0;
  const failedTests = testFailMatch ? Number(testFailMatch[1]) : 1;

  const agg = aggRes.status === 0 ? JSON.parse(aggRes.stdout || '{}') : { totalEvents: 0, candidates: [] };
  const mutants = runMutationChecks();
  const killedMutants = mutants.filter((m) => m.killed).length;
  const mutationScore = mutants.length ? Math.round((killedMutants / mutants.length) * 100) : 0;

  const adapterFile = fs.existsSync(TEMPLATE_AGENTS) ? TEMPLATE_AGENTS : INSTALLED_AGENTS;
  const adapterBytes = fs.existsSync(adapterFile) ? fs.statSync(adapterFile).size : 0;
  const overallPass =
    valRes.status === 0 &&
    idxRes.status === 0 &&
    testRes.status === 0 &&
    failedTests === 0 &&
    killedMutants === mutants.length &&
    adapterBytes > 0 &&
    adapterBytes <= 24_000;

  const report = {
    timestamp: new Date().toISOString(),
    overallPass,
    metrics: {
      validatorPassed: valRes.status === 0,
      indexesInSync: idxRes.status === 0,
      unitTests: { passed: passedTests, failed: failedTests },
      mutationTesting: { killed: killedMutants, total: mutants.length, scorePct: mutationScore, mutants },
      crossSessionFailures: { totalEvents: agg.totalEvents || 0, recurrenceCandidates: (agg.candidates || []).length },
      globalAdapterBytes: adapterBytes,
    },
  };

  if (JSON_OUT) {
    process.stdout.write(JSON.stringify(report, null, 2) + '\n');
  } else {
    console.log(`SELF-EVALUATION SCORECARD (${overallPass ? 'PASS' : 'FAIL'}):`);
    console.log(` - Governance & Link Validator: ${report.metrics.validatorPassed ? 'PASS' : 'FAIL'}`);
    console.log(` - Index Sync Check: ${report.metrics.indexesInSync ? 'PASS' : 'FAIL'}`);
    console.log(` - Unit & Hook Tests: ${passedTests}/${passedTests + failedTests} passed`);
    console.log(` - Mutation Testing (Intentional Bugs): ${killedMutants}/${mutants.length} killed (${mutationScore}%)`);
    for (const m of mutants) {
      console.log(`   * ${m.id} [${m.killed ? 'KILLED' : 'SURVIVED'}]: ${m.name}`);
    }
    console.log(` - Cross-Session Recurrence Candidates: ${report.metrics.crossSessionFailures.recurrenceCandidates}`);
    console.log(` - Global Adapter Size: ${adapterBytes} bytes (cap 24,000)`);
  }

  process.exit(overallPass ? 0 : 1);
}

main();
