import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { assessQaProfile } from './qa/assess-qa.mjs';

const HOME = 'C:\\engineering-intelligence-home';

test('assess-qa: separates size from risk across Small, Small-Critical, Medium, and Large-Enterprise', () => {
  // 1. Small low-risk static utility
  const small = assessQaProfile({
    name: 'static-landing',
    project_size: 'small',
    module_count: 2,
    integration_count: 0,
    functional_complexity: 'low',
    security_privacy_sensitivity: 'low',
    business_criticality: 'low',
    failure_impact_recovery: 'low',
    has_web_ui: true,
  });
  assert.equal(small.sizeBand, 'small');
  assert.equal(small.riskBand, 'low');
  assert.equal(small.profile, 'Small');
  assert.equal(small.minEvidence, 'E3');
  assert.ok(small.overlays.some((o) => o.id === 'web_ui'));

  // 2. Small codebase with payments/auth -> MUST escalate to Critical (size != risk!)
  const smallCritical = assessQaProfile({
    name: 'payment-webhook-mini',
    project_size: 'small',
    module_count: 2,
    has_money: true,
    has_auth: true,
    has_api: true,
  });
  assert.equal(smallCritical.sizeBand, 'small');
  assert.equal(smallCritical.riskBand, 'critical');
  assert.equal(smallCritical.profile, 'Critical');
  assert.equal(smallCritical.minEvidence, 'E5');
  assert.ok(smallCritical.gates.includes('mutation-check-critical'));
  assert.ok(smallCritical.overlays.some((o) => o.id === 'security_integrity'));

  // 2b. Small codebase with ONLY auth or ONLY PII must also escalate to Critical (DEF-02)
  const smallAuthOnly = assessQaProfile({ name: 'mini-auth', project_size: 'small', module_count: 1, has_auth: true });
  assert.equal(smallAuthOnly.profile, 'Critical');
  assert.equal(smallAuthOnly.minEvidence, 'E5');
  const smallPiiOnly = assessQaProfile({ name: 'mini-pii', project_size: 'small', module_count: 1, has_pii: true });
  assert.equal(smallPiiOnly.profile, 'Critical');
  assert.equal(smallPiiOnly.minEvidence, 'E5');

  // 3. Medium web CRUD app (internal, no auth/PII/money)
  const medium = assessQaProfile({
    name: 'team-tracker',
    project_size: 'medium',
    module_count: 6,
    integration_count: 2,
    has_database: true,
    has_api: true,
    has_web_ui: true,
  });
  assert.equal(medium.sizeBand, 'medium');
  assert.equal(medium.profile, 'Medium');
  assert.ok(medium.categories.includes('D.Database_Integrity'));
  assert.ok(medium.categories.includes('E.UI_UX_Browser'));
  assert.ok(medium.categories.includes('F.Security'));

  // 4. Large enterprise Windows desktop + AI + Excel import/export
  const enterprise = assessQaProfile({
    name: 'admin-suite-ai',
    project_size: 'large',
    module_count: 16,
    integration_count: 5,
    has_desktop_ui: true,
    has_spreadsheet_data: true,
    has_ai_llm: true,
    has_database: true,
    compliance_regulatory: 'high',
  });
  assert.equal(enterprise.sizeBand, 'large');
  assert.equal(enterprise.profile, 'Critical');
  assert.ok(enterprise.overlays.some((o) => o.id === 'windows_desktop'));
  assert.ok(enterprise.overlays.some((o) => o.id === 'data_import_export'));
  assert.ok(enterprise.overlays.some((o) => o.id === 'ai_llm'));
  assert.ok(enterprise.categories.includes('O.AI_LLM_Eval'));
  assert.ok(enterprise.categories.includes('M.Import_Export_Migration'));
});

test('assess-qa: supports dynamic reclassification on growth and simplification', () => {
  const v1 = assessQaProfile({ name: 'notes-app', project_size: 'small', module_count: 1 });
  assert.equal(v1.profile, 'Small');

  const v2 = assessQaProfile({
    name: 'notes-app',
    project_size: 'small',
    module_count: 1,
    has_money: true,
    security_privacy_sensitivity: 'critical',
  });
  assert.equal(v2.profile, 'Critical');

  const v3 = assessQaProfile({
    name: 'notes-app',
    project_size: 'small',
    module_count: 1,
    has_money: false,
    security_privacy_sensitivity: 'low',
  });
  assert.equal(v3.profile, 'Small');
});

test('audit-home CLI: reports healthy Home Repo factory with structured JSON', () => {
  const res = spawnSync('node', [path.join(HOME, 'scripts', 'qa', 'audit-home.mjs'), '--json'], {
    encoding: 'utf8',
  });
  assert.equal(res.status, 0, res.stderr || res.stdout);
  const report = JSON.parse(res.stdout);
  assert.equal(report.ok, true);
  assert.equal(report.checks.validatorPassed, true);
  assert.equal(report.checks.indexesInSync, true);
  assert.ok(report.checks.hooks.checked >= 4);
  assert.equal(report.checks.hooks.ok, true);
  assert.equal(report.checks.skillsCatalog.ok, true);
  assert.ok(report.checks.budgets.totalRulesAndAgents > 0);
});
