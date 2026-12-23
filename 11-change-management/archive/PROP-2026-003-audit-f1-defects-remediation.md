---
id: PROP-2026-003
title: "Remediate F.1 Audit Defects in EI Engine and PreToolUse Write Guard"
type: proposal
domain: governance
scope: global
status: archived
confidence: high
source_project: engineering-intelligence-home
evidence:
  - "Independent Architecture Audit & Adversarial Battle Test (commit 42a02f9, 2026-12-21)"
  - "Implemented in scripts/hooks/write-guard.mjs, scripts/ei/extractors.mjs, scripts/ei/validate.mjs"
  - "Regression tests passing: EI-10 (scripts/test-ei-system.mjs) and PROP-2026-003 (scripts/test-home-system.mjs)"
related: [STD-EI-001]
supersedes: null
created_at: 2026-12-21
updated_at: 2026-12-23
approved_by: user
tags: [audit, ei, write-guard, secrets, sql-parser, workflow-graph, api-contract]
---

# Memory Change Proposal: Remediate F.1 Audit Defects in EI Engine and PreToolUse Write Guard

> **Archived 2026-12-23:** All 4 defects (`H-01` `FOLLOWED_BY` edge direction, `H-02` `stripComments` before `API_CONTRACT_MISSING_FIELD`, `H-03` global `SECRET_PATTERNS` before `isUnderHome`, `M-01` `splitSqlDefinitions` single-line SQL DDL) were implemented and are covered by passing regression tests (`scripts/test-ei-system.mjs` `EI-10` and `scripts/test-home-system.mjs`).

## 1. Target Action & Affected Canonical Files
- **Action:** `Update`
- **Target Canonical Path(s):**
  - `scripts/hooks/write-guard.mjs`
  - `scripts/ei/extractors.mjs`
  - `scripts/ei/validate.mjs`
  - `scripts/test-home-system.mjs` (regression test for global secret scanning)
  - `scripts/test-ei-system.mjs` (regression tests for `FOLLOWED_BY`, single-line SQL DDL, and comment-stripped API contract check)

## 2. Rationale & Generalization Check
- **Why Needed:** Adversarial battle testing on commit `42a02f9` reproduced four high/medium correctness defects:
  1. **H-03 (`write-guard.mjs`):** `SECRET_PATTERNS` runs only when `isUnderHome(target)` is true; writes of raw tokens (e.g., `sk-...`) to any external project repo return `{}` (allowed).
  2. **H-01 (`extractors.mjs:664`):** `FOLLOWED_BY` edges are emitted backwards (`from: tr.to, to: tr.from`), so `STEP-DRAFT -> STEP-APPROVE` becomes `STEP-APPROVE -FOLLOWED_BY-> STEP-DRAFT`.
  3. **M-01 (`extractors.mjs:117`):** `extractSql` splits `CREATE TABLE` bodies strictly on `\r?\n`, silently dropping all columns on single-line DDL statements (`CREATE TABLE t (id INT, total NUMERIC);`), causing false `MISSING_SOURCE_OF_TRUTH_TARGET` errors.
  4. **H-02 (`validate.mjs:550-566`):** `API_CONTRACT_MISSING_FIELD` uses raw `src.includes(field)` substring matching, so a removed field mentioned only inside a comment passes `ei validate` with `exit 0`.
- **Project-Specific Assumptions Removed:** All findings are generalized to the Home Repo hooks and `.ei/` engine; no project secrets or proprietary business rules are referenced.
- **Duplicate / Conflict Check:** Checked `11-change-management/archive/` (`PROP-2026-001`, `PROP-2026-002`) and `11-change-management/proposals/` (empty). No overlapping open proposal exists.
- **Out of Scope (deferred to F.2 follow-up):** `test-witness.mjs` lint-clearing behavior (`H-04`), `context-monitor.mjs` dead `isContainerRoot()` / Track 0 nagging (`M-02`), Prisma ORM extraction (`M-03`), and `STD-EI-001` / `projects.yaml` reconciliation (`M-04`).

## 3. Verification Summary
- Verified implemented in `scripts/hooks/write-guard.mjs`, `scripts/ei/extractors.mjs`, and `scripts/ei/validate.mjs`.
- Covered by `EI-10 (PROP-2026-003)` in `scripts/test-ei-system.mjs` and `PROP-2026-003: write-guard blocks secrets written outside Home Repo too` in `scripts/test-home-system.mjs`.
