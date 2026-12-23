# Regression Testing

## What Belongs in a Regression Suite

| Include | Exclude |
| :--- | :--- |
| Every fixed bug (as a `red -> green` repro test) | Tests for permanently deleted features |
| Critical user, auth, money, and data-integrity paths | Redundant duplicates strictly subsumed by stronger tests |
| Known failure patterns & `PREV-*` guardrails | WIP visual snapshot noise |
| API contract & schema checks | Unbounded slow load tests (separate suite) |

## Suite Hygiene

| Condition | Action |
| :--- | :--- |
| Test hasn't failed in 6+ months | **KEEP** if it guards active invariants, money, auth, or contracts (a working guard *should* stay green). Archive **only** if feature is deleted or strictly subsumed (verify via `mutation-check`). |
| Test flakes > 1% over 10 runs | Investigate root cause (clock/async/state leak) and fix immediately — do not mask with retries on critical paths. |
| Test takes > 5s (unit) / > 30s (integration) | Optimize or promote to slower tier. |
| Test depends on another test's state | Fix isolation — every test must run independently. |
| Test runs against production data | Switch to synthetic deterministic fixtures. |

## Change-Based Test Selection

| Change Type | Required Tests |
| :--- | :--- |
| Bug fix | Repro test (fails pre-fix, passes post-fix) + 1-hop related tests |
| Feature addition | New AC tests + negative/BVA tests + adjacent regression smoke |
| Refactoring | Full unit suite + integration smoke tests |
| Config / hook / guardrail change | Positive + adversarial negative/bypass tests + mutation check |
| Dependency update | Full regression suite |
| Schema / migration change | Integration + transaction/rollback + data-integrity tests |
