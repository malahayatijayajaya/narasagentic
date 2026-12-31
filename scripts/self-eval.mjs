#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

export function applyMutant(src, target, sub) {
  const normSrc = String(src).replace(/\r\n/g, '\n');
  const normTarget = String(target).replace(/\r\n/g, '\n');
  const next = normSrc.replace(normTarget, () => sub);
  return { matched: next !== normSrc, next };
}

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
    fs.mkdirSync(path.join(mutRepo, '06-skills', 'demo'), { recursive: true });
    fs.copyFileSync(path.join(HOME, 'scripts', 'frontmatter.mjs'), path.join(tmpDir, 'frontmatter.mjs'));
    fs.mkdirSync(path.join(tmpDir, 'hooks'), { recursive: true });
    fs.copyFileSync(path.join(HOME, 'scripts', 'hooks', 'workspace-mode.mjs'), path.join(tmpDir, 'hooks', 'workspace-mode.mjs'));
    const patchedValidator = path.join(tmpDir, 'val-mut.mjs');
    const valPatch = applyMutant(
      mutScript,
      'const HOME_REPO = path.resolve(import.meta.dirname, \'..\');',
      `const HOME_REPO = ${JSON.stringify(mutRepo)};`
    );
    const valPatchAlt = valPatch.matched
      ? valPatch
      : applyMutant(
          mutScript,
          mutScript.match(/^const HOME_REPO = .*$/m)?.[0] || '__NO_MATCH__',
          `const HOME_REPO = ${JSON.stringify(mutRepo)};`
        );
    if (!valPatchAlt.matched) {
      mutants.push({ id: 'MUT-01', name: 'validate-memory: proposal marked validated rejected (MUTANT TARGET NOT FOUND)', killed: false });
      mutants.push({ id: 'MUT-02', name: 'validate-memory: broken link inside 06-skills/ detected (MUTANT TARGET NOT FOUND)', killed: false });
    } else {
      fs.writeFileSync(patchedValidator, valPatchAlt.next);

      // MUT-01: Governance bypass (proposal marked validated inside proposals/)
      fs.writeFileSync(
        path.join(mutRepo, '11-change-management', 'proposals', 'PROP-MUT-001.md'),
        '---\nid: PROP-MUT-001\ntitle: "M"\ntype: proposal\nstatus: validated\ncreated_at: 2026-12-16\n---\n# Bad Status\n'
      );
      const res1 = runNode(patchedValidator);
      mutants.push({
        id: 'MUT-01',
        name: 'validate-memory: proposal marked validated rejected',
        killed: res1.status !== 0 && /Governance violation/.test(res1.stderr),
      });

      // MUT-02: Broken relative link inside 06-skills/
      fs.writeFileSync(
        path.join(mutRepo, '11-change-management', 'proposals', 'PROP-MUT-001.md'),
        '---\nid: PROP-MUT-001\ntitle: "M"\ntype: proposal\nstatus: proposed\ncreated_at: 2026-12-16\n---\n# Clean\n'
      );
      fs.writeFileSync(
        path.join(mutRepo, '06-skills', 'demo', 'SKILL.md'),
        '[dead](../missing-skill/SKILL.md)\n'
      );
      const res2 = runNode(patchedValidator);
      mutants.push({
        id: 'MUT-02',
        name: 'validate-memory: broken link inside 06-skills/ detected',
        killed: res2.status !== 0 && /Broken relative link/.test(res2.stderr),
      });
    }

    // Prepare isolated hook copies for real sabotage mutants
    const origWg = fs.readFileSync(path.join(HOME, 'scripts', 'hooks', 'write-guard.mjs'), 'utf8');
    const origTw = fs.readFileSync(path.join(HOME, 'scripts', 'hooks', 'test-witness.mjs'), 'utf8');
    const origFc = fs.readFileSync(path.join(HOME, 'scripts', 'hooks', 'failure-collector.mjs'), 'utf8');
    const origDisp = fs.readFileSync(path.join(HOME, 'scripts', 'hooks', 'post-tool-dispatch.mjs'), 'utf8');
    const origWm = fs.readFileSync(path.join(HOME, 'scripts', 'hooks', 'workspace-mode.mjs'), 'utf8');
    const origHomeTest = fs.readFileSync(path.join(HOME, 'scripts', 'test-home-system.mjs'), 'utf8');

    const runSabotagedHookTest = (sabotageFile, mutatedSrc, testPattern) => {
      const mDir = path.join(tmpDir, `ht-${Math.random().toString(36).slice(2, 8)}`);
      fs.mkdirSync(path.join(mDir, 'scripts', 'hooks'), { recursive: true });
      fs.writeFileSync(path.join(mDir, 'scripts', 'hooks', 'write-guard.mjs'), sabotageFile === 'write-guard.mjs' ? mutatedSrc : origWg);
      fs.writeFileSync(path.join(mDir, 'scripts', 'hooks', 'test-witness.mjs'), sabotageFile === 'test-witness.mjs' ? mutatedSrc : origTw);
      fs.writeFileSync(path.join(mDir, 'scripts', 'hooks', 'failure-collector.mjs'), origFc);
      fs.writeFileSync(path.join(mDir, 'scripts', 'hooks', 'post-tool-dispatch.mjs'), origDisp);
      fs.writeFileSync(path.join(mDir, 'scripts', 'hooks', 'workspace-mode.mjs'), sabotageFile === 'workspace-mode.mjs' ? mutatedSrc : origWm);
      const patchedTest = origHomeTest
        .replace(/^const HOME = .*$/m, `const HOME = ${JSON.stringify(mDir)};`);
      const tFile = path.join(mDir, 'scripts', 'test-home.mjs');
      fs.writeFileSync(tFile, patchedTest);
      const r = spawnSync('node', ['--test', `--test-name-pattern=${testPattern}`, tFile], { encoding: 'utf8' });
      return r.status !== 0 && !/ERR_MODULE_NOT_FOUND/.test(`${r.stdout}\n${r.stderr}`);
    };

    // MUT-03: Sabotage write-guard run_command secret scanning
    mutants.push({
      id: 'MUT-03',
      name: 'write-guard: run_command secret scan sabotaged',
      killed: runSabotagedHookTest(
        'write-guard.mjs',
        origWg.replace('if (pat.test(cmdLine)) {', 'if (false && pat.test(cmdLine)) {'),
        'write-guard v2'
      ),
    });

    // MUT-04: Sabotage write-guard destructive git guard across project repos
    mutants.push({
      id: 'MUT-04',
      name: 'write-guard: project-repo destructive git guard sabotaged',
      killed: runSabotagedHookTest(
        'write-guard.mjs',
        origWg.replace('if (isDestructiveGitCommand(cmdLine)) {', 'if (false && isDestructiveGitCommand(cmdLine)) {'),
        'write-guard v2'
      ),
    });

    // MUT-05: Sabotage test-witness build-indexes --check requirement
    mutants.push({
      id: 'MUT-05',
      name: 'test-witness: build-indexes --check requirement sabotaged',
      killed: runSabotagedHookTest(
        'test-witness.mjs',
        origTw.replace('build-indexes(?:\\.mjs)?\\s+[^\\r\\n;|&]*--check', 'build-indexes(?:\\.mjs)?'),
        'test-witness v2'
      ),
    });

    // MUT-06: Sabotage test-witness targeted-test isolation
    mutants.push({
      id: 'MUT-06',
      name: 'test-witness: targeted-test isolation sabotaged',
      killed: runSabotagedHookTest(
        'test-witness.mjs',
        origTw.replace("return { valid: true, scope: 'targeted', targetedFiles };", "return { valid: true, scope: 'full', targetedFiles: [] };"),
        'test-witness v2'
      ),
    });

    // MUT-07: Sabotage test-witness non-zero exitCode check
    mutants.push({
      id: 'MUT-07',
      name: 'test-witness: non-zero exitCode detection sabotaged',
      killed: runSabotagedHookTest(
        'test-witness.mjs',
        origTw.replace("if (typeof code === 'number' && code !== 0) return true;", 'if (false) return true;'),
        'test-witness v2'
      ),
    });

    // MUT-07b: Sabotage test-witness scripts/ docs-only exemption guard
    mutants.push({
      id: 'MUT-07b',
      name: 'test-witness: Home scripts/ treated as docs-only',
      killed: runSabotagedHookTest(
        'test-witness.mjs',
        origTw.replace("if (/\\/scripts\\//.test(norm) || CODE_EXT_RE.test(norm)) return false;", 'if (false) return false;'),
        'Unit 2 hardening'
      ),
    });

    // MUT-07c: Sabotage write-guard waiver/release-decision guard
    mutants.push({
      id: 'MUT-07c',
      name: 'write-guard: QA waiver/release-decision guard sabotaged',
      killed: runSabotagedHookTest(
        'write-guard.mjs',
        origWg.replace('if (isProtectedQaGovernanceFile(target)) {', 'if (false && isProtectedQaGovernanceFile(target)) {'),
        'Unit 2 hardening'
      ),
    });

    // MUT-08: Sabotage aggregate-failures recurrence threshold logic
    const aggSrc = fs.readFileSync(path.join(HOME, 'scripts', 'aggregate-failures.mjs'), 'utf8');
    const m08 = applyMutant(aggSrc, 'promoteCandidate: g.count >= threshold', 'promoteCandidate: false');
    if (!m08.matched) {
      mutants.push({ id: 'MUT-08', name: 'aggregate-failures: recurrence threshold sabotaged (MUTANT TARGET NOT FOUND)', killed: false });
    } else {
      const mutAggDir = path.join(tmpDir, 'agg-mut');
      fs.mkdirSync(path.join(mutAggDir, 'scripts', 'hooks'), { recursive: true });
      fs.writeFileSync(path.join(mutAggDir, 'scripts', 'aggregate-failures.mjs'), m08.next);
      fs.writeFileSync(path.join(mutAggDir, 'scripts', 'hooks', 'failure-collector.mjs'), origFc);
      const brokenTest = origHomeTest.replace(
        "[path.join(HOME, 'scripts', 'aggregate-failures.mjs')",
        `[${JSON.stringify(path.join(mutAggDir, 'scripts', 'aggregate-failures.mjs'))}`
      );
      const mutTestPath = path.join(mutAggDir, 'test-mut.mjs');
      fs.writeFileSync(mutTestPath, brokenTest);
      const res8 = spawnSync('node', ['--test', '--test-name-pattern=aggregator', mutTestPath], { encoding: 'utf8' });
      mutants.push({
        id: 'MUT-08',
        name: 'aggregate-failures: recurrence threshold sabotaged',
        killed: res8.status !== 0 && !/ERR_MODULE_NOT_FOUND/.test(`${res8.stdout}\n${res8.stderr}`),
      });
    }

    // MUT-15: Sabotage run-regression.mjs footer nonce verification
    const regSrc = fs.readFileSync(path.join(HOME, 'scripts', 'run-regression.mjs'), 'utf8');
    const m15 = applyMutant(regSrc, "if (lines[lines.length - 5] !== `${MARKER} END id=${nonce} ===`) {", 'if (false) {');
    if (!m15.matched) {
      mutants.push({ id: 'MUT-15', name: 'run-regression: footer nonce check sabotaged (MUTANT TARGET NOT FOUND)', killed: false });
    } else {
      const mutRegDir = path.join(tmpDir, 'reg-mut');
      fs.mkdirSync(path.join(mutRegDir, 'scripts', 'git-hooks'), { recursive: true });
      fs.mkdirSync(path.join(mutRegDir, 'scripts', 'hooks'), { recursive: true });
      fs.writeFileSync(path.join(mutRegDir, 'scripts', 'run-regression.mjs'), m15.next);
      fs.copyFileSync(path.join(HOME, 'scripts', 'git-hooks', 'check-git-hooks.mjs'), path.join(mutRegDir, 'scripts', 'git-hooks', 'check-git-hooks.mjs'));
      fs.writeFileSync(path.join(mutRegDir, 'scripts', 'hooks', 'write-guard.mjs'), origWg);
      fs.writeFileSync(path.join(mutRegDir, 'scripts', 'hooks', 'workspace-mode.mjs'), origWm);
      const t15 = origHomeTest
        .replaceAll("path.join(HOME, 'scripts', 'run-regression.mjs')", JSON.stringify(path.join(mutRegDir, 'scripts', 'run-regression.mjs')))
        .replaceAll("path.join(HOME, 'scripts', 'git-hooks', 'check-git-hooks.mjs')", JSON.stringify(path.join(mutRegDir, 'scripts', 'git-hooks', 'check-git-hooks.mjs')));
      const t15Path = path.join(mutRegDir, 'scripts', 'test-mut15.mjs');
      fs.writeFileSync(t15Path, t15);
      const r15 = spawnSync('node', ['--test', '--test-name-pattern=CHG-2026-015', t15Path], { encoding: 'utf8' });
      mutants.push({
        id: 'MUT-15',
        name: 'run-regression: footer nonce check sabotaged',
        killed: r15.status !== 0 && !/ERR_MODULE_NOT_FOUND/.test(`${r15.stdout}\n${r15.stderr}`),
      });
    }

    // MUT-16: Sabotage check-git-hooks.mjs pre-commit secret literal scan
    const ghSrc = fs.readFileSync(path.join(HOME, 'scripts', 'git-hooks', 'check-git-hooks.mjs'), 'utf8');
    const m16 = applyMutant(ghSrc, 'if (SECRET_PATTERNS.some((re) => re.test(added))) {', 'if (false) {');
    if (!m16.matched) {
      mutants.push({ id: 'MUT-16', name: 'check-git-hooks: pre-commit secret scan sabotaged (MUTANT TARGET NOT FOUND)', killed: false });
    } else {
      const mutGhDir = path.join(tmpDir, 'gh-mut');
      fs.mkdirSync(path.join(mutGhDir, 'scripts', 'git-hooks'), { recursive: true });
      fs.mkdirSync(path.join(mutGhDir, 'scripts', 'hooks'), { recursive: true });
      fs.writeFileSync(path.join(mutGhDir, 'scripts', 'git-hooks', 'check-git-hooks.mjs'), m16.next);
      fs.copyFileSync(path.join(HOME, 'scripts', 'run-regression.mjs'), path.join(mutGhDir, 'scripts', 'run-regression.mjs'));
      fs.writeFileSync(path.join(mutGhDir, 'scripts', 'hooks', 'write-guard.mjs'), origWg);
      fs.writeFileSync(path.join(mutGhDir, 'scripts', 'hooks', 'workspace-mode.mjs'), origWm);
      const t16 = origHomeTest
        .replaceAll("path.join(HOME, 'scripts', 'run-regression.mjs')", JSON.stringify(path.join(mutGhDir, 'scripts', 'run-regression.mjs')))
        .replaceAll("path.join(HOME, 'scripts', 'git-hooks', 'check-git-hooks.mjs')", JSON.stringify(path.join(mutGhDir, 'scripts', 'git-hooks', 'check-git-hooks.mjs')));
      const t16Path = path.join(mutGhDir, 'scripts', 'test-mut16.mjs');
      fs.writeFileSync(t16Path, t16);
      const r16 = spawnSync('node', ['--test', '--test-name-pattern=CHG-2026-015', t16Path], { encoding: 'utf8' });
      mutants.push({
        id: 'MUT-16',
        name: 'check-git-hooks: pre-commit secret scan sabotaged',
        killed: r16.status !== 0 && !/ERR_MODULE_NOT_FOUND/.test(`${r16.stdout}\n${r16.stderr}`),
      });
    }

    // MUT-09..13: EI extractor + validator real mutants
    const origEiDir = path.join(HOME, 'scripts', 'ei');
    const origValSrc = fs.readFileSync(path.join(origEiDir, 'validate.mjs'), 'utf8');
    const origExtSrc = fs.readFileSync(path.join(origEiDir, 'extractors.mjs'), 'utf8');
    const eiMutCases = [
      { id: 'MUT-09', file: 'extractors.mjs', name: 'ei/extractors: FOLLOWED_BY edge direction inverted', target: "from: tr.from, to: tr.to, type: 'FOLLOWED_BY'", sub: "from: tr.to, to: tr.from, type: 'FOLLOWED_BY'", pat: 'EI-9' },
      { id: 'MUT-10', file: 'validate.mjs', name: 'ei/validate: duplicate SoT detection sabotaged', target: "'DUPLICATE_SOURCE_OF_TRUTH'", sub: "'NOOP_SOT'", pat: 'EI-5' },
      { id: 'MUT-11', file: 'validate.mjs', name: 'ei/validate: workflow bypass detection sabotaged', target: "'WORKFLOW_BYPASS'", sub: "'NOOP_BYPASS'", pat: 'EI-5' },
      { id: 'MUT-12', file: 'validate.mjs', name: 'ei/validate: cross-project isolation sabotaged', target: "'CROSS_PROJECT_LEAK'", sub: "'NOOP_LEAK'", pat: 'EI-5' },
      { id: 'MUT-13', file: 'validate.mjs', name: 'ei/validate: optional-step bypass exemption broken', target: 'const mandatoryImplementers = new Set();\n      for (const ms of mandatorySteps)', sub: 'const mandatoryImplementers = new Set();\n      for (const ms of d.steps || [])', pat: 'EI-8' },
    ];
    for (const mc of eiMutCases) {
      const mDir = path.join(tmpDir, mc.id.toLowerCase());
      fs.mkdirSync(path.join(mDir, 'ei'), { recursive: true });
      for (const f of fs.readdirSync(origEiDir)) {
        let content = fs.readFileSync(path.join(origEiDir, f), 'utf8');
        if (f === mc.file) {
          const src = (mc.file === 'validate.mjs' ? origValSrc : origExtSrc).replace(/\r\n/g, '\n');
          const next = src.replace(mc.target, mc.sub);
          if (next === src) {
            mutants.push({ id: mc.id, name: `${mc.name} (MUTANT TARGET NOT FOUND)`, killed: false });
            content = null;
          } else {
            content = next;
          }
        }
        if (content !== null) fs.writeFileSync(path.join(mDir, 'ei', f), content, 'utf8');
      }
      if (mutants.some((m) => m.id === mc.id)) continue;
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
  const testRes = spawnSync(
    'node',
    [
      '--test',
      path.join(HOME, 'scripts', 'test-home-system.mjs'),
      path.join(HOME, 'scripts', 'test-ei-system.mjs'),
      path.join(HOME, 'scripts', 'test-qa-system.mjs'),
    ],
    { encoding: 'utf8' }
  );
  const aggRes = runNode(path.join(HOME, 'scripts', 'aggregate-failures.mjs'), ['--json']);

  const testPassMatch = testRes.stdout.match(/pass (\d+)/);
  const testFailMatch = testRes.stdout.match(/fail (\d+)/);
  const testSkipMatch = testRes.stdout.match(/skipped (\d+)/);
  const passedTests = testPassMatch ? Number(testPassMatch[1]) : 0;
  const failedTests = testFailMatch ? Number(testFailMatch[1]) : 1;
  const skippedTests = testSkipMatch ? Number(testSkipMatch[1]) : 0;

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
    skippedTests === 0 &&
    killedMutants === mutants.length &&
    adapterBytes > 0 &&
    adapterBytes <= 24_000;

  const report = {
    timestamp: new Date().toISOString(),
    overallPass,
    metrics: {
      validatorPassed: valRes.status === 0,
      indexesInSync: idxRes.status === 0,
      unitTests: { passed: passedTests, failed: failedTests, skipped: skippedTests },
      mutationTesting: {
        scope: 'Targeted fault injection (validator, hooks, aggregator, EI extractor/validator — NOT exhaustive)',
        killed: killedMutants,
        total: mutants.length,
        scorePct: mutationScore,
        mutants,
      },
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
    console.log(` - Unit & Hook Tests: ${passedTests}/${passedTests + failedTests} passed (${skippedTests} skipped)`);
    console.log(` - Targeted Mutation Testing (validator, hooks, EI): ${killedMutants}/${mutants.length} killed (${mutationScore}%)`);
    for (const m of mutants) {
      console.log(`   * ${m.id} [${m.killed ? 'KILLED' : 'SURVIVED'}]: ${m.name}`);
    }
    console.log(` - Cross-Session Recurrence Candidates: ${report.metrics.crossSessionFailures.recurrenceCandidates}`);
    console.log(` - Global Adapter Size: ${adapterBytes} bytes (cap 24,000; lean target <= 4,096)`);
  }

  process.exit(overallPass ? 0 : 1);
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase();
if (isDirectRun) {
  main();
}
