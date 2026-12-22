---
name: qa-methodology
description: >-
  Quality assurance methodology: risk-based test strategy, deterministic AAA automation,
  regression suite hygiene, quality gates, and OWASP AISVS test verification.
---

# QA Methodology

Quality assurance designs confidence into the verification pipeline rather than bolting checks on at the end.

## Role Boundary (Aligned With `/qa` and `verifier`)

| Role | Owns | Does Not Own |
| :--- | :--- | :--- |
| **`/qa` (Test Engineer)** | Test strategy, deterministic AAA tests, regression suites, fixtures, AISVS test harnesses, UI stress checks | Production code edits, final Track 1–2 completion verdict |
| **`verifier` (Independent)** | Fresh-context verification against locked `SPEC-CONTRACT`, `mutation-check`, `PASS / FAIL / INCONCLUSIVE` Assurance Report | Feature implementation, production code edits |
| **Builder (`/fe` / `/be`)** | Implementation, unit tests for own code, initial checks | Sole completion authority on Track 1–2 / high-risk work |

## Reference Files

| Reference | When to Load |
| :--- | :--- |
| `references/test-strategy.md` | Selecting unit / integration / E2E mix and risk-based priorities |
| `references/test-automation-gates-metrics.md` | Workstation-matched tooling (`node:test`, `vitest`, `playwright`, `dotnet test`), quality gates, flaky management, and mutation metrics |
| `references/regression-testing.md` | Building regression suites, change-based test selection, and safe suite hygiene |
| `references/aisvs-verification.md` | Testable OWASP AISVS controls (C2/C11, C7, C9/C10, C12) |

## Core Principles
- **Untested behavior is unverified behavior.** Code reading (`E1`) and passing builds (`E2`) never substitute for execution (`E3–E5`).
- **Test behavior and invariants, not implementation internals.**
- **Mutation over vanity coverage:** Line coverage proves execution, not assertion strength. Pair critical hunks with `mutation-check`.
- **Flaky tests destroy trust:** Isolate nondeterminism immediately; never mask flakes with blind retries on critical paths.

## Related Skills
- `qa`, `verification-contract`, `mutation-check`, `claude-security`, `incident-rca`
