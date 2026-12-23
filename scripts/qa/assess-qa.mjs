#!/usr/bin/env node
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

/**
 * 15-factor adaptive QA & risk profiler (pure stdlib, zero dependencies).
 * Deliberately separates codebase SIZE from RISK so a small payment/auth
 * service escalates to Critical while a large low-risk site stays proportionate.
 */

const SIZE_LEVELS = { small: 1, medium: 2, large: 3 };
const RISK_LEVELS = { none: 0, low: 1, medium: 2, high: 3, critical: 4 };

const BOOL_OR_LEVEL = (v) => {
  if (typeof v === 'boolean') return v ? 2 : 0;
  if (typeof v === 'number') return Math.max(0, Math.min(4, v));
  const key = String(v || 'low').trim().toLowerCase();
  return RISK_LEVELS[key] ?? 1;
};

const SIZE_SCORE = (v) => {
  if (typeof v === 'number') return Math.max(1, Math.min(3, v));
  const key = String(v || 'small').trim().toLowerCase();
  return SIZE_LEVELS[key] ?? 1;
};

export function assessQaProfile(raw = {}) {
  // 15 factors normalized
  const factors = {
    project_size: SIZE_SCORE(raw.project_size ?? raw.size),
    functional_complexity: BOOL_OR_LEVEL(raw.functional_complexity),
    architectural_complexity: BOOL_OR_LEVEL(raw.architectural_complexity),
    module_count: Number(raw.module_count ?? 1),
    integration_count: Number(raw.integration_count ?? 0),
    data_db_risk: BOOL_OR_LEVEL(raw.data_db_risk ?? (raw.has_database ? 'medium' : 'none')),
    security_privacy_sensitivity: BOOL_OR_LEVEL(raw.security_privacy_sensitivity ?? ((raw.has_auth || raw.has_pii) ? 'high' : 'low')),
    business_criticality: BOOL_OR_LEVEL(raw.business_criticality ?? (raw.has_money ? 'critical' : 'low')),
    workflow_complexity: BOOL_OR_LEVEL(raw.workflow_complexity),
    deployment_infra: BOOL_OR_LEVEL(raw.deployment_infra),
    expected_workload: BOOL_OR_LEVEL(raw.expected_workload),
    failure_impact_recovery: BOOL_OR_LEVEL(raw.failure_impact_recovery ?? (raw.has_money ? 'high' : 'low')),
    compliance_regulatory: BOOL_OR_LEVEL(raw.compliance_regulatory),
    technical_uncertainty: BOOL_OR_LEVEL(raw.technical_uncertainty),
    existing_coverage_maturity: BOOL_OR_LEVEL(raw.existing_coverage_maturity ?? 'medium'),
  };

  // Explicit size axis
  let sizeBand = 'small';
  if (factors.project_size >= 3 || factors.module_count >= 12) sizeBand = 'large';
  else if (factors.project_size >= 2 || factors.module_count >= 4) sizeBand = 'medium';

  // Explicit risk axis (never diluted by small codebase size!)
  const criticalDrivers = [];
  if (raw.has_money || factors.business_criticality >= 4) criticalDrivers.push('money_or_critical_business_impact');
  if (raw.has_auth || raw.has_pii || factors.security_privacy_sensitivity >= 4) criticalDrivers.push('critical_security_auth_or_privacy');
  if (factors.compliance_regulatory >= 3) criticalDrivers.push('regulatory_compliance');
  if (factors.failure_impact_recovery >= 4) criticalDrivers.push('severe_failure_impact');
  if (factors.data_db_risk >= 4) criticalDrivers.push('high_stakes_data_integrity');

  const riskScore =
    Math.max(factors.security_privacy_sensitivity, factors.business_criticality, factors.failure_impact_recovery) * 2 +
    factors.data_db_risk +
    factors.compliance_regulatory +
    factors.technical_uncertainty +
    Math.min(3, Math.floor(factors.integration_count / 2));

  let riskBand = 'low';
  if (criticalDrivers.length > 0 || riskScore >= 13) riskBand = 'critical';
  else if (
    raw.has_auth ||
    raw.has_pii ||
    factors.security_privacy_sensitivity >= 3 ||
    factors.data_db_risk >= 3 ||
    riskScore >= 9
  ) riskBand = 'high';
  else if (riskScore >= 5 || factors.integration_count >= 2 || factors.functional_complexity >= 2) riskBand = 'medium';

  // Combined adaptive QA profile
  let profile = 'Small';
  if (riskBand === 'critical') profile = 'Critical';
  else if (sizeBand === 'large' && riskBand !== 'low') profile = 'Large';
  else if (sizeBand === 'large' || sizeBand === 'medium' || riskBand === 'high' || riskBand === 'medium') {
    profile = (riskBand === 'high' && sizeBand !== 'small') ? 'Large' : 'Medium';
  }
  if (sizeBand === 'small' && riskBand === 'low') profile = 'Small';
  if (sizeBand === 'small' && riskBand === 'high') profile = 'Medium';

  // Domain overlays (workstation-matched tooling)
  const overlays = [];
  if (raw.has_web_ui || raw.ui_type === 'web') {
    overlays.push({ id: 'web_ui', tool: 'playwright-mcp (@executeautomation/playwright-mcp-server)', scope: 'E2E workflows, console/network checks, responsive & screenshot evidence' });
  }
  if (raw.has_desktop_ui || raw.ui_type === 'windows-desktop') {
    overlays.push({ id: 'windows_desktop', tool: 'computer-use-for-antigravity v0.4.0', scope: 'Native UIA / desktop workflow verification, launch from clean data dir, evidence preserved after teardown' });
  }
  if (raw.has_spreadsheet_data || raw.has_import_export) {
    overlays.push({ id: 'data_import_export', tool: 'excel-mcp / reconciliation script', scope: 'Mapping, rounding, duplicates, partial rollback, export reconciliation' });
  }
  if (raw.has_ai_llm) {
    overlays.push({ id: 'ai_llm', tool: 'eval harness + adversarial prompt suite', scope: 'Prompt injection, groundedness/citations, tool permission bounds, non-deterministic regression checks' });
  }
  if (raw.has_money || raw.has_auth || criticalDrivers.length > 0) {
    overlays.push({ id: 'security_integrity', tool: 'claude-security (4-Gate) + mutation-check', scope: 'Auth/authz, IDOR, injection, ACID/idempotency, diff-scoped fault injection' });
  }

  // Catalog mapping (A-Q families selected proportionally, never blindly)
  const categories = ['A.Functional', 'B.Unit_Component', 'K.Static_Quality'];
  if (factors.integration_count > 0 || raw.has_api || factors.data_db_risk >= 2 || profile !== 'Small') {
    categories.push('B.Integration', 'C.API_Backend', 'J.Regression_Smoke');
  }
  if (factors.data_db_risk >= 2 || raw.has_database) categories.push('D.Database_Integrity');
  if (raw.has_web_ui || raw.has_desktop_ui) categories.push('E.UI_UX_Browser');
  if (profile === 'Medium' || profile === 'Large' || profile === 'Critical' || raw.has_auth || raw.has_pii) {
    categories.push('F.Security', 'L.Coverage_Mutation', 'Q.Governance_Traceability');
  }
  if (profile === 'Large' || profile === 'Critical' || factors.expected_workload >= 3) {
    categories.push('G.Performance', 'H.Reliability_Resilience', 'I.Compatibility', 'N.Observability_Ops');
  }
  if (raw.has_spreadsheet_data || raw.has_import_export) categories.push('M.Import_Export_Migration');
  if (raw.has_ai_llm) categories.push('O.AI_LLM_Eval');

  // Evidence, independence, gates, and harness guidance
  const byProfile = {
    Small: {
      track: 'Track 0',
      minEvidence: 'E3',
      independence: 'Implementer inline check + execution receipt (verifier optional)',
      gates: ['inline-contract', 'static-and-unit', 'execution-receipt'],
      verifyHarness: 'Optional (single smoke command suffices unless UI/state grows)',
      modelTierHint: 'Fast/inherit model adequate; escalate if requirements are ambiguous.',
    },
    Medium: {
      track: 'Track 1',
      minEvidence: 'E4',
      independence: 'QA test review + verifier on auth/DB/contract-sensitive diffs',
      gates: ['spec-contract', 'static-and-unit', 'integration-and-ui', 'security-baseline', 'execution-receipt'],
      verifyHarness: 'Recommended: verify-<app> script (Launch/Doctor/Drive/Cleanup) if stateful or UI-driven',
      modelTierHint: 'Standard/inherit model; use stronger model for schema/security reviews.',
    },
    Large: {
      track: 'Track 2',
      minEvidence: 'E4-E5',
      independence: 'Fresh-context verifier subagent mandatory on Track 2 / critical diffs',
      gates: ['locked-spec-contract', 'ei-validate-strict', 'static-unit-integration-e2e', 'security-4-gate', 'mutation-check', 'independent-verifier', 'release-readiness'],
      verifyHarness: 'Mandatory: verify-<app> (clean data dir, stable selectors, evidence kept after teardown) + decisions.tsv proof log',
      modelTierHint: 'Strong model for architecture & verification; prefer different model family for verifier when available.',
    },
    Critical: {
      track: 'Track 2 (Critical)',
      minEvidence: 'E5',
      independence: 'Mandatory fresh-context verifier subagent + human release sign-off (cross-model verifier recommended)',
      gates: ['locked-spec-contract', 'ei-validate-strict', 'full-regression-e2e', 'security-4-gate-poc', 'mutation-check-critical', 'resilience-rollback', 'independent-verifier', 'human-release-approval'],
      verifyHarness: 'Mandatory: verify-<app> (isolated clean data dir, side-effect/DB proof, surviving artifacts) + decisions.tsv cross-checked vs transcript.jsonl',
      modelTierHint: 'Strongest model for design & adversarial verification; rotate model family between builder and verifier to reduce correlated blind spots.',
    },
  };

  return {
    name: raw.name || 'unnamed-project',
    sizeBand,
    riskBand,
    profile,
    criticalDrivers,
    riskScore,
    ...byProfile[profile],
    overlays,
    categories: [...new Set(categories)],
    testQuantityPolicy: 'Derived from requirements, boundary values, state transitions, and risk — never an arbitrary fixed count.',
    reclassificationTriggers: [
      'Added auth/RBAC, money/billing, PII, or compliance scope -> escalate to Critical',
      'New external integration, database, or multi-module growth -> re-run assess-qa.mjs',
      'Architecture/deployment change or new AI/LLM feature -> add matching overlay',
      'Feature removal or simplification -> may downgrade only with documented rationale',
    ],
  };
}

function parseArgs(argv) {
  let file = '';
  let useStdin = false;
  let json = false;
  let help = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--file' && argv[i + 1]) file = argv[++i];
    else if (argv[i] === '--stdin') useStdin = true;
    else if (argv[i] === '--json') json = true;
    else if (argv[i] === '--help' || argv[i] === '-h') help = true;
  }
  return { file, useStdin, json, help };
}

function main() {
  const { file, useStdin, json, help } = parseArgs(process.argv.slice(2));
  if (help) {
    console.log('Usage: node scripts/qa/assess-qa.mjs [--file input.json | --stdin] [--json]');
    process.exit(0);
  }
  let payload = {};
  if (file) {
    payload = JSON.parse(fs.readFileSync(file, 'utf8'));
  } else if (useStdin) {
    const raw = fs.readFileSync(0, 'utf8');
    payload = raw.trim() ? JSON.parse(raw) : {};
  }
  const result = assessQaProfile(payload);
  if (json) {
    process.stdout.write(JSON.stringify(result, null, 2) + '\n');
    return;
  }
  console.log(`QA PROFILE: ${result.profile} (${result.track}) — size=${result.sizeBand}, risk=${result.riskBand}, riskScore=${result.riskScore}`);
  console.log(` - Min Evidence: ${result.minEvidence}`);
  console.log(` - Independence: ${result.independence}`);
  if (result.criticalDrivers.length) console.log(` - Critical Drivers: ${result.criticalDrivers.join(', ')}`);
  console.log(` - Categories: ${result.categories.join(', ')}`);
  if (result.overlays.length) console.log(` - Overlays: ${result.overlays.map((o) => `${o.id} [${o.tool}]`).join('; ')}`);
  console.log(` - Harness: ${result.verifyHarness}`);
}

const isEntry = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntry) main();
