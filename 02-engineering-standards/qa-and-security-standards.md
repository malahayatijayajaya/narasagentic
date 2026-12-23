---
id: STD-QA-001
title: QA Verification, Evidence Framework & Independent Assurance Standard
type: standard
domain: testing
scope: global
status: validated
confidence: high
source_project: global-standards
evidence:
  - "06-skills/qa-methodology/SKILL.md"
  - "06-skills/claude-security/SKILL.md"
  - "06-skills/qa/SKILL.md"
  - "06-skills/verification-contract/SKILL.md"
  - "06-skills/mutation-check/SKILL.md"
related: [STD-BE-001, STD-FE-001]
supersedes: null
created_at: 2026-12-15
updated_at: 2026-12-22
approved_by: user
tags: [qa, testing, security, aisvs, verification, mutation, assurance]
---

# QA & Evidence-Based Verification Standard

- **Evidence Framework (`E0–E5`, Non-Linear):** Map every acceptance criterion in a pre-implementation `SPEC-CONTRACT` to the right evidence type (`E2` static/build, `E3` unit/integration/contract tests, `E4` runtime/E2E/DB, `E5` independent `verifier` + diff `mutation-check` + adversarial PoC). `E2` build success never proves `E3+` behavior; `E1` prose review never proves absence of bugs.
- **Execution Receipt & Honest `INCONCLUSIVE`:** Require `> 0` tests run, `0 Failed, 0 unexplained Skipped, exit code 0` **after the final edit**. If a required DB/browser/runtime is unavailable, report **`INCONCLUSIVE`** with exact missing proof — never claim pass.
- **Builder ≠ Verifier (Track 2 / High-Risk):** Invoke the fresh-context `verifier` subagent with only the locked `SPEC-CONTRACT` + `git diff` + tests/receipts (no builder justification prose) on API/DB/money/auth/Home Repo `scripts/`/`hooks/` changes.
- **Test Quality (`mutation-check`):** Pair changed critical logic/guardrails with diff-scoped fault injection (temp dir only; fail loudly if mutant target unmatched) and `red -> green` repro tests on bug fixes.
- **Adversarial Security (`claude-security`):** Require 4-Gate validation (*Reachability, Impact, Defenses, Reproducible Evidence*) and AISVS C2/C5/C7/C8/C9/C10 compliance.
- **Dual Independent Auditors:** **`verifier`** audits project diffs/releases (paired with `scripts/qa/assess-qa.mjs` adaptive sizing/risk profiling and optional `verify-<app>` + `decisions.tsv` proof trail). **`home-auditor`** audits the Home Repo factory itself (`scripts/qa/audit-home.mjs`). Neither edits production/canonical files directly.
- **Role Integrity:** `/qa`, `verifier`, and `home-auditor` never edit production code or delete/skip failing tests to force green runs.
