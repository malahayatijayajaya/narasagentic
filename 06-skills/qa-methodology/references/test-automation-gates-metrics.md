# Test Automation, Quality Gates & Reliability Metrics

Compact, workstation-aligned reference covering actual active stacks (`Node.js v24+`, `TypeScript/Next.js`, `Express/Prisma/PostgreSQL`, `.NET/C#`, `Playwright`).

## 1. Runner Selection

| Stack | Unit / Integration | E2E / Browser | Mutation Check |
| :--- | :--- | :--- | :--- |
| Node.js stdlib / Home Repo | `node --test` | N/A | Temp-dir mutant runner (`scripts/self-eval.mjs` / `mutation-check`) |
| React / Next.js / TS | `vitest` (or existing `jest`) | `playwright` (`playwright` MCP for live checks) | `@stryker-mutator/core` (only if installed/approved) or diff-scoped `mutation-check` |
| C# / .NET (`Malahayati`) | `dotnet test` | Desktop/UI check where applicable | Diff-scoped `mutation-check` |

## 2. Staged Quality Gates (`E2–E5`)

| Gate | Type | Minimum Requirement |
| :--- | :---: | :--- |
| Lint / Typecheck / Build (`E2`) | Blocking | `0` compile/type errors (does **not** satisfy behavioral ACs alone) |
| Unit & Regression Tests (`E3`) | Blocking | `0` failed, `0` unexplained skipped, `> 0` tests actually executed, `exit code 0` |
| Contract / DB Integrity (`E3–E4`) | Blocking (when schema/API changed) | Schema validation, rollback/idempotency test, `ei validate --strict` (Track 2) |
| Runtime / Browser E2E (`E4`) | Blocking (when UI/API flow critical) | Observed runtime execution + `break-ui` edge states |
| Diff-Scoped Mutation (`E5`) | Blocking on critical logic/hooks | All non-equivalent mutants on changed critical hunks killed (`mutation-check`) |
| Independent Verifier (`E5`) | Blocking on Track 2 / high-risk | Fresh-context `verifier` verdict = `PASS` (or human-reviewed `INCONCLUSIVE`) |

## 3. Flaky Test Stabilization Rules
- Replace blind sleeps (`waitForTimeout`) with observable state assertions (`expect(...).toBeVisible()`).
- Seed randomness, freeze clocks when asserting timestamps, isolate temp dirs (`fs.mkdtempSync` + `finally` cleanup), and roll back DB test transactions.
- Never silently mark a failing critical-path test `.skip` to force green CI.

## 4. Core Trustworthiness Metrics (Track Only What Drives Decisions)
- **Misleading Completion Rate (target `0%`):** Tasks claimed `PASS` where hidden oracle/user finds defect.
- **Defect Detection Rate (DDP):** Pre-release caught defects / (pre-release + post-release defects).
- **Mutation Kill Rate (scoped to critical hunks):** Killed non-equivalent mutants / total non-equivalent mutants.
- **Flakiness Rate (target `< 1%`):** Nondeterministic failures / total runs.
- **Skipped / Zero-Test Receipts (target `0`):** Any test receipt with unexplained `skipped > 0` or `0 tests run`.
