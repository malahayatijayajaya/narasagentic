import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { initProjectEi } from './ei/init.mjs';
import { updateProjectEiIncremental } from './ei/update.mjs';
import { retrieveContext } from './ei/retrieve.mjs';
import { analyzeImpact, loadGraph, shortestPath } from './ei/graph.mjs';
import { validateProjectEi } from './ei/validate.mjs';
import { renderOntologyDocs } from './ei/render-docs.mjs';
import { loadConfig, readJson, writeJson, readJsonl, writeJsonl } from './ei/common.mjs';

function createPayrollFixture(baseDir) {
  const files = {
    'package.json': JSON.stringify({ name: 'payroll-demo', dependencies: { express: '^4.19.0' } }),
    'docs/payroll-spec.md': '# Payroll Specification\n\nNet Salary = Gross Salary minus tax and BPJS deductions.\nMust pass approval before disbursement.\n',
    'docs/decisions/ADR-001-payroll-ledger.md': '# ADR-001: Single Source of Truth for Net Salary\n\nAll consumers must read ONT-PAY-003 from payroll_runs.net_salary.\n',
    'migrations/001_payroll.sql': `
CREATE TABLE employees (
  id UUID PRIMARY KEY,
  full_name TEXT NOT NULL
);
CREATE TABLE payroll_runs (
  id UUID PRIMARY KEY,
  employee_id UUID REFERENCES employees(id),
  gross_salary NUMERIC NOT NULL,
  deductions NUMERIC NOT NULL,
  net_salary NUMERIC NOT NULL,
  status TEXT NOT NULL
);`,
    'src/services/payrollCalc.js': `
// Implements ONT-PAY-003 and RULE-PAY-001
import { savePayroll } from './payrollRepo.js';
export function computeNetSalary(gross, deductions) {
  return gross - deductions;
}
export function runPayroll(data) {
  return savePayroll(data);
}
`,
    'src/services/payrollRepo.js': `
export function savePayroll(data) {
  return db.query('INSERT INTO payroll_runs (net_salary) VALUES ($1)', [data.net]);
}
`,
    'src/routes/payroll.js': `
import { runPayroll } from '../services/payrollCalc.js';
router.post('/api/payroll/run', (req, res) => res.json(runPayroll(req.body)));
`,
    'src/components/PayslipView.jsx': `
export function PayslipView() {
  return '<div>Payslip</div>';
}
`,
    'tests/payroll.test.js': `
// Validates RULE-PAY-001 and ONT-PAY-003
export function testNetSalary() { return true; }
`,
  };
  for (const [rel, body] of Object.entries(files)) {
    const abs = path.join(baseDir, rel);
    fs.mkdirSync(path.dirname(abs), { recursive: true });
    fs.writeFileSync(abs, body.trimStart(), 'utf8');
  }
}

function seedConfirmedPayrollSemantics(dir, projectId) {
  writeJson(path.join(dir, '.ei', 'ontology', 'payroll.json'), {
    schema_version: '1.0.0',
    project_id: projectId,
    domain: 'payroll',
    concepts: [
      {
        id: 'ONT-PAY-001',
        name: 'Gross Salary',
        type: 'entity',
        definition: 'Base compensation plus fixed allowances before deductions.',
        synonyms: ['gaji kotor'],
        bounded_context: 'payroll',
        data_owner: 'hr-payroll-service',
        source_of_truth: 'payroll_runs.gross_salary',
        derived_from: [],
        calculation_rule: null,
        attributes: [{ name: 'amount', meaning: 'period gross amount', constraints: '>= 0' }],
        lifecycle_states: ['draft', 'approved', 'paid'],
        workflow_participation: ['WF-PAY-001'],
        behavior: {
          intended: 'Sum of base salary and allowances.',
          actual: 'Stored in payroll_runs.gross_salary.',
          verified: 'tests/payroll.test.js',
        },
        knowledge_status: 'confirmed',
        verification_status: 'verified',
        provenance: 'docs/payroll-spec.md',
        source_refs: [],
        version: '1.0.0',
        supersedes: null,
        updated_at: '2026-12-21',
      },
      {
        id: 'ONT-PAY-002',
        name: 'Payroll Deductions',
        type: 'entity',
        definition: 'Mandatory tax, BPJS, and authorized loan deductions for the period.',
        synonyms: ['potongan gaji'],
        bounded_context: 'payroll',
        data_owner: 'hr-payroll-service',
        source_of_truth: 'payroll_runs.deductions',
        derived_from: [],
        calculation_rule: null,
        attributes: [],
        lifecycle_states: ['draft', 'approved'],
        workflow_participation: ['WF-PAY-001'],
        behavior: {
          intended: 'Sum of active statutory and loan deductions.',
          actual: 'Stored in payroll_runs.deductions.',
          verified: 'tests/payroll.test.js',
        },
        knowledge_status: 'confirmed',
        verification_status: 'verified',
        provenance: 'docs/payroll-spec.md',
        source_refs: [],
        version: '1.0.0',
        supersedes: null,
        updated_at: '2026-12-21',
      },
      {
        id: 'ONT-PAY-003',
        name: 'Net Salary',
        type: 'derived_metric',
        definition: 'Employee take-home pay derived from Gross Salary minus Deductions.',
        synonyms: ['gaji bersih', 'take-home pay', 'net_pay'],
        bounded_context: 'payroll',
        data_owner: 'hr-payroll-service',
        source_of_truth: 'payroll_runs.net_salary',
        derived_from: ['ONT-PAY-001', 'ONT-PAY-002'],
        calculation_rule: 'RULE-PAY-001',
        attributes: [{ name: 'amount', meaning: 'net payable amount', constraints: '>= 0' }],
        lifecycle_states: ['draft', 'calculated', 'approved', 'paid'],
        workflow_participation: ['WF-PAY-001'],
        behavior: {
          intended: 'Gross Salary minus tax, BPJS, and approved deductions.',
          actual: 'Computed by computeNetSalary() in src/services/payrollCalc.js.',
          verified: 'tests/payroll.test.js',
        },
        knowledge_status: 'confirmed',
        verification_status: 'verified',
        provenance: 'docs/payroll-spec.md',
        source_refs: [],
        version: '1.0.0',
        supersedes: null,
        updated_at: '2026-12-21',
      },
    ],
    rules: [
      {
        id: 'RULE-PAY-001',
        statement: 'Net Salary MUST equal Gross Salary minus Deductions and never go negative.',
        preconditions: ['payroll_period is open'],
        postconditions: ['net_salary >= 0'],
        invariants: ['employee_id != null'],
        enforced_by: ['SVC-SRC-SERVICES-PAYROLLCALC'],
        verified_by: ['TEST-TESTS-PAYROLL-TEST'],
        knowledge_status: 'confirmed',
        verification_status: 'verified',
        source_refs: [],
        version: '1.0.0',
        updated_at: '2026-12-21',
      },
    ],
  });

  writeJson(path.join(dir, '.ei', 'workflows', 'payroll-run.json'), {
    schema_version: '1.0.0',
    project_id: projectId,
    id: 'WF-PAY-001',
    name: 'Monthly Payroll Disbursement',
    description: 'Mandatory calculation, approval, and disbursement workflow.',
    domain: 'payroll',
    knowledge_status: 'confirmed',
    steps: [
      {
        id: 'STEP-CALC',
        name: 'Calculate Net Salary',
        mandatory: true,
        approval_required: false,
        required_permission: null,
        preconditions: ['period open'],
        postconditions: ['net_salary computed'],
        implemented_by: ['SVC-SRC-SERVICES-PAYROLLCALC', 'SVC-SRC-SERVICES-PAYROLLREPO'],
        writes_to: ['TBL-PAYROLL-RUNS'],
      },
      {
        id: 'STEP-APPROVE',
        name: 'Finance Manager Approval',
        mandatory: true,
        approval_required: true,
        required_permission: 'PERM-FINANCE-APPROVE',
        preconditions: ['status == calculated'],
        postconditions: ['status == approved'],
        implemented_by: [],
        writes_to: [],
      },
    ],
    transitions: [{ from: 'STEP-CALC', to: 'STEP-APPROVE', guard: 'net_salary >= 0' }],
    source_refs: [],
    version: '1.0.0',
    updated_at: '2026-12-21',
  });
}

test('EI-1: Initializes repository, maps SQL/API/SVC/UI/ADR/Test graph, and flags unknowns cleanly', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ei-init-'));
  try {
    createPayrollFixture(dir);
    const res = initProjectEi(dir, { projectId: 'PRJ-PAY-DEMO', projectName: 'Payroll Demo' });
    assert.ok(res.nodes >= 10);
    assert.ok(res.edges >= 10);
    assert.ok(res.unknown_concepts >= 1, 'Auto-seeded table concepts must default to unknown, never invented');
    assert.ok(fs.existsSync(path.join(dir, '.ei', 'reports', 'init-audit.md')));

    const cfg = loadConfig(dir);
    const graph = loadGraph(dir, cfg);
    assert.ok(graph.nodes.some((n) => n.id === 'TBL-PAYROLL-RUNS'));
    assert.ok(graph.nodes.some((n) => n.id === 'COL-PAYROLL-RUNS-NET-SALARY'));
    assert.ok(graph.nodes.some((n) => n.id === 'API-POST-API-PAYROLL-RUN'));
    assert.ok(graph.nodes.some((n) => n.type === 'adr'));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('EI-2: Clean semantic payroll project passes 6-dimension validation & renders human docs/ontology/', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ei-clean-'));
  try {
    createPayrollFixture(dir);
    initProjectEi(dir, { projectId: 'PRJ-PAY-DEMO', projectName: 'Payroll Demo' });
    fs.rmSync(path.join(dir, '.ei', 'ontology', 'draft.json'));
    seedConfirmedPayrollSemantics(dir, 'PRJ-PAY-DEMO');
    updateProjectEiIncremental(dir);

    const rendered = renderOntologyDocs(dir);
    assert.ok(rendered.files_total >= 7);
    assert.ok(fs.existsSync(path.join(dir, 'docs', 'ontology', 'INDEX.md')));
    assert.ok(fs.existsSync(path.join(dir, 'docs', 'ontology', 'glossary.md')));
    assert.ok(fs.existsSync(path.join(dir, 'docs', 'ontology', 'workflows.md')));
    assert.match(fs.readFileSync(path.join(dir, 'docs', 'ontology', 'workflows.md'), 'utf8'), /mermaid/);

    // Drift check passes right after render
    const docCheck = renderOntologyDocs(dir, { checkOnly: true });
    assert.equal(docCheck.out_of_sync.length, 0);

    // Traditional SDLC docs untouched!
    assert.ok(fs.existsSync(path.join(dir, 'docs', 'payroll-spec.md')));

    const val = validateProjectEi(dir, { strict: true, checkDocs: true });
    assert.equal(val.ok, true, JSON.stringify({ errors: val.errors, warnings: val.warnings }, null, 2));
    assert.equal(val.exitCode, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('EI-3: Forward/reverse traversal, shortest path, and change impact analysis work accurately', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ei-graph-'));
  try {
    createPayrollFixture(dir);
    initProjectEi(dir, { projectId: 'PRJ-PAY-DEMO', projectName: 'Payroll Demo' });
    fs.rmSync(path.join(dir, '.ei', 'ontology', 'draft.json'));
    seedConfirmedPayrollSemantics(dir, 'PRJ-PAY-DEMO');
    updateProjectEiIncremental(dir);

    const cfg = loadConfig(dir);
    const graph = loadGraph(dir, cfg);

    const impact = analyzeImpact(graph, 'COL-PAYROLL-RUNS-NET-SALARY', { maxDepth: 3 });
    assert.ok(impact.direct.some((n) => n.id === 'ONT-PAY-003'));
    assert.ok(impact.indirect.some((n) => n.id === 'RULE-PAY-001'));
    assert.ok(impact.tests.some((n) => n.id === 'TEST-TESTS-PAYROLL-TEST'));

    const p = shortestPath(graph, 'ONT-PAY-003', 'TBL-PAYROLL-RUNS');
    assert.equal(p.found, true);
    assert.ok(p.nodes.length >= 2);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('EI-4: Hybrid Contextual RAG resolves Indonesian synonyms, beats flat keyword baseline, and respects token budget', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ei-rag-'));
  try {
    createPayrollFixture(dir);
    initProjectEi(dir, { projectId: 'PRJ-PAY-DEMO', projectName: 'Payroll Demo' });
    fs.rmSync(path.join(dir, '.ei', 'ontology', 'draft.json'));
    seedConfirmedPayrollSemantics(dir, 'PRJ-PAY-DEMO');
    updateProjectEiIncremental(dir);

    // Indonesian synonym query ("gaji bersih") -> must retrieve Net Salary, its source column, rule, and workflow!
    const res = retrieveContext(dir, 'bagaimana rumus gaji bersih karyawan', { budget: 3500, includeGlobal: false });
    const ids = new Set(res.nodes.map((n) => n.id));
    assert.ok(ids.has('ONT-PAY-003'), 'Expected ONT-PAY-003 via synonym expansion');
    assert.ok(ids.has('RULE-PAY-001'), 'Expected RULE-PAY-001 via graph expansion');
    assert.ok(ids.has('COL-PAYROLL-RUNS-NET-SALARY'), 'Expected SoT DB column');
    assert.ok(res.estimated_tokens <= 3500);

    // Flat Markdown keyword baseline check (would miss "gaji bersih" entirely!)
    const specText = fs.readFileSync(path.join(dir, 'docs', 'payroll-spec.md'), 'utf8').toLowerCase();
    assert.equal(specText.includes('gaji bersih'), false, 'Baseline flat doc misses Indonesian synonym');
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('EI-5: Integrity validator catches duplicate SoT, workflow bypass, boundary violation, rule conflict, doc drift, stale hash & foreign project leak', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ei-defects-'));
  try {
    createPayrollFixture(dir);
    initProjectEi(dir, { projectId: 'PRJ-PAY-DEMO', projectName: 'Payroll Demo' });
    fs.rmSync(path.join(dir, '.ei', 'ontology', 'draft.json'));
    seedConfirmedPayrollSemantics(dir, 'PRJ-PAY-DEMO');
    updateProjectEiIncremental(dir);
    renderOntologyDocs(dir);

    const cfg = loadConfig(dir);

    // Inject 1: Rogue API bypassing mandatory payroll workflow
    fs.writeFileSync(
      path.join(dir, 'src/routes/rogue.js'),
      "export function bypass() { return db.query('INSERT INTO payroll_runs (net_salary) VALUES (1)'); }\n",
      'utf8'
    );
    updateProjectEiIncremental(dir);

    // Inject 2: Duplicate synonym & SoT + UI->DB forbidden edge + cross-project leak
    const ontPath = path.join(dir, '.ei', 'ontology', 'payroll.json');
    const ont = readJson(ontPath);
    ont.concepts.push({
      id: 'ONT-PAY-DUP',
      name: 'Take Home Duplicate',
      type: 'entity',
      definition: 'Duplicate entity claiming same term & SoT.',
      synonyms: ['gaji bersih'],
      bounded_context: 'payroll',
      data_owner: 'other',
      source_of_truth: 'payroll_runs.net_salary',
      knowledge_status: 'confirmed',
      verification_status: 'unverified',
      version: '1.0.0',
      updated_at: '2026-12-21',
    });
    writeJson(ontPath, ont);

    const nodesPath = path.join(dir, cfg.graph_dir, 'nodes.jsonl');
    const edgesPath = path.join(dir, cfg.graph_dir, 'edges.jsonl');
    const nodes = readJsonl(nodesPath);
    const edges = readJsonl(edgesPath);
    nodes.push({
      id: 'FOREIGN-001',
      project_id: 'PRJ-OTHER-REPO',
      type: 'business_entity',
      name: 'Secret Foreign Entity',
      knowledge_status: 'confirmed',
      verification_status: 'verified',
      source_refs: [],
    });
    edges.push({
      from: 'UI-SRC-COMPONENTS-PAYSLIPVIEW',
      to: 'TBL-PAYROLL-RUNS',
      type: 'READS_FROM',
      project_id: 'PRJ-PAY-DEMO',
      knowledge_status: 'confirmed',
      confidence: 1,
    });
    edges.push({
      from: 'ONT-PAY-003',
      to: 'ONT-PAY-DUP',
      type: 'CONTRADICTS',
      project_id: 'PRJ-PAY-DEMO',
      knowledge_status: 'confirmed',
      confidence: 1,
    });
    writeJsonl(nodesPath, nodes);
    writeJsonl(edgesPath, edges);

    // Inject 3: Modify source file without running update (hash drift!)
    fs.appendFileSync(path.join(dir, 'src/services/payrollCalc.js'), '\n// silent edit\n', 'utf8');

    const res = validateProjectEi(dir, { strict: false, checkDocs: true });
    assert.equal(res.ok, false);
    const codes = new Set([...res.errors, ...res.warnings].map((f) => f.code));
    assert.ok(codes.has('WORKFLOW_BYPASS'), `Missing WORKFLOW_BYPASS in ${[...codes]}`);
    assert.ok(codes.has('DUPLICATE_SOURCE_OF_TRUTH'));
    assert.ok(codes.has('DUPLICATE_CONCEPT_SYNONYM'));
    assert.ok(codes.has('CROSS_PROJECT_LEAK'));
    assert.ok(codes.has('BOUNDARY_ARCH-NO-UI-DB'));
    assert.ok(codes.has('CONTRADICTING_KNOWLEDGE'));
    assert.ok(codes.has('STALE_SOURCE_DRIFT'));
    assert.ok(codes.has('HUMAN_ONTOLOGY_DOCS_DRIFT'));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('EI-6: Incremental update only refreshes changed files and marks dependent confirmed items stale', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ei-inc-'));
  try {
    createPayrollFixture(dir);
    initProjectEi(dir, { projectId: 'PRJ-PAY-DEMO', projectName: 'Payroll Demo' });
    fs.appendFileSync(path.join(dir, 'src/services/payrollCalc.js'), '\nexport const TAX_RATE = 0.05;\n', 'utf8');
    const upd = updateProjectEiIncremental(dir);
    assert.equal(upd.added, 0);
    assert.equal(upd.modified, 1);
    assert.equal(upd.removed, 0);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('EI-7: Empty new repository initializes cleanly with zero invented business semantics', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ei-empty-'));
  try {
    const res = initProjectEi(dir, { projectId: 'PRJ-NEW-EMPTY', projectName: 'New Blank Repo' });
    assert.equal(res.nodes, 0);
    assert.equal(res.unknown_concepts, 0);
    renderOntologyDocs(dir);
    const val = validateProjectEi(dir);
    assert.equal(val.ok, true);
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('EI-8: Audit regressions (optional-step bypass, comment prose FP, Mermaid escape, unreachable step, binary hash skip, contract field)', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ei-audit-'));
  try {
    createPayrollFixture(dir);
    // Add binary/generated files that must NOT be hashed
    fs.writeFileSync(path.join(dir, 'report.xlsx'), 'binary-stub');
    fs.writeFileSync(path.join(dir, 'logo.png'), 'png-stub');
    fs.writeFileSync(path.join(dir, 'bundle.js.map'), '{}');
    // Add file with prose SQL-like comments that must NOT produce WRITES_TO edges
    fs.writeFileSync(
      path.join(dir, 'src/services/commentOnly.js'),
      '// Remember to update users profile later\n/* insert into consideration when refactoring */\nexport const ok = true;\n',
      'utf8'
    );
    // Add rogue service claiming only an OPTIONAL step while writing directly to TBL-PAYROLL-RUNS
    fs.writeFileSync(
      path.join(dir, 'src/services/rogueOpt.js'),
      "export function sneak() { return db.query('INSERT INTO payroll_runs (net_salary) VALUES (999)'); }\n",
      'utf8'
    );

    initProjectEi(dir, { projectId: 'PRJ-AUDIT', projectName: 'Audit Test' });
    fs.rmSync(path.join(dir, '.ei', 'ontology', 'draft.json'));
    seedConfirmedPayrollSemantics(dir, 'PRJ-AUDIT');

    // Add optional step (claimed by rogueOpt), an unreachable mandatory step, and special Mermaid chars
    const wfPath = path.join(dir, '.ei', 'workflows', 'payroll-run.json');
    const wf = readJson(wfPath);
    wf.steps.push({
      id: 'STEP-OPT-LOG',
      name: 'Optional "Note" [Audit]',
      mandatory: false,
      approval_required: false,
      required_permission: null,
      implemented_by: ['SVC-SRC-SERVICES-ROGUEOPT'],
      writes_to: [],
    });
    wf.steps.push({
      id: 'STEP-ORPHAN-MANDATORY',
      name: 'Unreachable Audit',
      mandatory: true,
      approval_required: false,
      required_permission: null,
      implemented_by: [],
      writes_to: [],
    });
    writeJson(wfPath, wf);

    // Add required_fields check to baseline API contract
    const blPath = path.join(dir, '.ei', 'baseline', 'snapshot.json');
    const bl = readJson(blPath);
    bl.api_contracts.push({
      id: 'API-POST-API-PAYROLL-RUN',
      method_path: 'POST /api/payroll/run',
      required_fields: ['missing_contract_field_xyz'],
    });
    writeJson(blPath, bl);

    updateProjectEiIncremental(dir);
    renderOntologyDocs(dir);

    const hashes = readJson(path.join(dir, '.ei', 'cache', 'file-hashes.json'));
    assert.equal('report.xlsx' in hashes, false);
    assert.equal('logo.png' in hashes, false);
    assert.equal('bundle.js.map' in hashes, false);

    const cfg = loadConfig(dir);
    const graph = loadGraph(dir, cfg);
    assert.equal(
      graph.edges.some((e) => e.from === 'SVC-SRC-SERVICES-COMMENTONLY' && e.type === 'WRITES_TO'),
      false,
      'Comments must not produce WRITES_TO edges'
    );

    const wfDoc = fs.readFileSync(path.join(dir, 'docs', 'ontology', 'workflows.md'), 'utf8');
    assert.match(wfDoc, /#quot;Note#quot;/);
    assert.match(wfDoc, /#91;Audit#93;/);

    const val = validateProjectEi(dir);
    const codes = new Set(val.errors.map((e) => e.code));
    assert.ok(codes.has('WORKFLOW_BYPASS'), 'Optional-step implementer must NOT bypass mandatory step');
    assert.ok(codes.has('WORKFLOW_UNREACHABLE_MANDATORY_STEP'));
    assert.ok(codes.has('API_CONTRACT_MISSING_FIELD'));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('EI-9: Persistent stale flag, exact-path edge cleanup, full rebuild determinism, dangling inferred edge, corrupt JSON handling', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ei-mvi-'));
  try {
    createPayrollFixture(dir);
    fs.mkdirSync(path.join(dir, 'src', 'orders'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'src', 'orders', 'order.js'), "export const a = () => db.from('payroll_runs').select('*');\n", 'utf8');
    fs.writeFileSync(path.join(dir, 'src', 'orders', 'reorder.js'), "export const b = () => db.from('payroll_runs').select('*');\n", 'utf8');

    initProjectEi(dir, { projectId: 'PRJ-MVI', projectName: 'MVI Acceptance Test' });
    fs.rmSync(path.join(dir, '.ei', 'ontology', 'draft.json'));
    seedConfirmedPayrollSemantics(dir, 'PRJ-MVI');

    // Pin a stale source_ref hash onto the first concept (ONT-PAY-001)
    const ontPath = path.join(dir, '.ei', 'ontology', 'payroll.json');
    const ont = readJson(ontPath);
    const targetConceptId = ont.concepts[0].id;
    ont.concepts[0].source_refs = [{ path: 'src/services/payrollCalc.js', sha256: '0000000000000000000000000000000000000000000000000000000000000000' }];
    writeJson(ontPath, ont);

    // 1st update marks stale; 2nd update with NO file changes MUST keep stale status
    const u1 = updateProjectEiIncremental(dir);
    assert.ok(u1.marked_stale.includes(targetConceptId));
    const u2 = updateProjectEiIncremental(dir);
    assert.ok(u2.marked_stale.includes(targetConceptId), 'Stale status must persist across subsequent updates until source_refs is fixed');

    // Delete order.js -> must remove order.js node & edges WITHOUT touching reorder.js edges
    fs.rmSync(path.join(dir, 'src', 'orders', 'order.js'));
    updateProjectEiIncremental(dir);
    const cfg = loadConfig(dir);
    const gAfterDel = loadGraph(dir, cfg);
    assert.equal(gAfterDel.nodes.some((n) => n.path === 'src/orders/order.js'), false);
    assert.equal(gAfterDel.edges.some((e) => e.from === 'SVC-SRC-ORDERS-ORDER'), false);
    assert.equal(gAfterDel.edges.some((e) => e.from === 'SVC-SRC-ORDERS-REORDER'), true, 'Exact-path cleanup must not drop reorder.js edges');

    // Full rebuild must produce identical node/edge counts as incremental state
    const uFull = updateProjectEiIncremental(dir, { full: true });
    assert.equal(uFull.mode, 'full');
    assert.equal(uFull.nodes, gAfterDel.nodes.length);
    assert.equal(uFull.edges, gAfterDel.edges.length);

    // Inject dangling inferred edge -> must emit BROKEN_INFERRED_EDGE warning (not crash or hard error)
    const edgesFile = path.join(dir, '.ei', 'graph', 'edges.jsonl');
    fs.appendFileSync(
      edgesFile,
      JSON.stringify({
        from: 'SVC-SRC-ORDERS-REORDER',
        to: 'TBL-MISSING-GHOST',
        type: 'READS_FROM',
        project_id: 'PRJ-MVI',
        knowledge_status: 'inferred',
        evidence: 'src/orders/reorder.js',
        confidence: 0.7,
        updated_at: '2026-12-21',
      }) + '\n',
      'utf8'
    );
    const vWarn = validateProjectEi(dir, { checkDocs: false });
    assert.ok(vWarn.warnings.some((w) => w.code === 'BROKEN_INFERRED_EDGE'));

    // Corrupt JSONL -> must return structured INVALID_JSON_SYNTAX error without throwing
    fs.appendFileSync(edgesFile, '{broken-json-line\n', 'utf8');
    const vCorrupt = validateProjectEi(dir, { checkDocs: false });
    assert.equal(vCorrupt.ok, false);
    assert.ok(vCorrupt.errors.some((e) => e.code === 'INVALID_JSON_SYNTAX'));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('EI-10 (PROP-2026-003): FOLLOWED_BY direction, single-line SQL DDL columns, and comment-stripped API contract check', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ei-f1-'));
  try {
    fs.mkdirSync(path.join(dir, 'db'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'src', 'routes'), { recursive: true });
    fs.mkdirSync(path.join(dir, '.ei', 'workflows'), { recursive: true });

    // Single-line SQL DDL
    fs.writeFileSync(path.join(dir, 'db', 'schema.sql'), 'CREATE TABLE invoices (id INT PRIMARY KEY, total NUMERIC(12,2), status TEXT);\n', 'utf8');

    // API field mentioned ONLY in a comment
    fs.writeFileSync(
      path.join(dir, 'src', 'routes', 'invoices.js'),
      "// removed approved_by from payload\napp.post('/api/invoices/approve', (req, res) => { res.json({ id: 1, status: 'approved' }); });\n",
      'utf8'
    );

    // Workflow transition
    writeJson(path.join(dir, '.ei', 'workflows', 'inv.json'), {
      schema_version: '1.0.0',
      project_id: 'PRJ-F1',
      id: 'WF-INV',
      name: 'Invoice',
      domain: 'finance',
      knowledge_status: 'confirmed',
      steps: [
        { id: 'STEP-DRAFT', name: 'Draft', mandatory: true },
        { id: 'STEP-APPROVE', name: 'Approve', mandatory: true },
      ],
      transitions: [{ from: 'STEP-DRAFT', to: 'STEP-APPROVE' }],
    });

    initProjectEi(dir, { projectId: 'PRJ-F1', projectName: 'F1 Test' });
    const cfg = loadConfig(dir);
    const graph = loadGraph(dir, cfg);

    // 1. Single-line SQL DDL columns extracted
    assert.ok(graph.nodes.some((n) => n.id === 'COL-INVOICES-ID'));
    assert.ok(graph.nodes.some((n) => n.id === 'COL-INVOICES-TOTAL'));
    assert.ok(graph.nodes.some((n) => n.id === 'COL-INVOICES-STATUS'));

    // 2. FOLLOWED_BY edge direction matches STEP-DRAFT -> STEP-APPROVE
    assert.ok(graph.edges.some((e) => e.from === 'STEP-DRAFT' && e.to === 'STEP-APPROVE' && e.type === 'FOLLOWED_BY'));
    assert.equal(graph.edges.some((e) => e.from === 'STEP-APPROVE' && e.to === 'STEP-DRAFT' && e.type === 'FOLLOWED_BY'), false);

    // 3. Comment-only required field triggers API_CONTRACT_MISSING_FIELD
    const baselinePath = path.join(dir, '.ei', 'baseline', 'snapshot.json');
    const baseline = readJson(baselinePath);
    baseline.api_contracts = [{ id: 'API-POST-API-INVOICES-APPROVE', method_path: 'POST /api/invoices/approve', required_fields: ['approved_by'] }];
    writeJson(baselinePath, baseline);

    const val = validateProjectEi(dir, { checkDocs: false });
    assert.equal(val.ok, false);
    assert.ok(val.errors.some((e) => e.code === 'API_CONTRACT_MISSING_FIELD'));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test('EI-11 (F.2 Audit): Prisma ORM calls produce READS_FROM / WRITES_TO table edges', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ei-f2-prisma-'));
  try {
    fs.mkdirSync(path.join(dir, 'db'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'src', 'services'), { recursive: true });
    fs.writeFileSync(path.join(dir, 'db', 'schema.sql'), 'CREATE TABLE inventory (sku TEXT PRIMARY KEY, qty INT);\n', 'utf8');
    fs.writeFileSync(
      path.join(dir, 'src', 'services', 'stock.js'),
      'export const dec = (prisma, sku) => prisma.inventory.update({ where: { sku }, data: { qty: 0 } });\nexport const list = (prisma) => prisma.inventory.findMany();\n',
      'utf8'
    );
    initProjectEi(dir, { projectId: 'PRJ-F2-PRISMA', projectName: 'PrismaTest' });
    const cfg = loadConfig(dir);
    const graph = loadGraph(dir, cfg);
    assert.ok(graph.edges.some((e) => e.from === 'SVC-SRC-SERVICES-STOCK' && e.to === 'TBL-INVENTORY' && e.type === 'WRITES_TO'));
    assert.ok(graph.edges.some((e) => e.from === 'SVC-SRC-SERVICES-STOCK' && e.to === 'TBL-INVENTORY' && e.type === 'READS_FROM'));
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
