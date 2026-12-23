# Baseline Validation Report (`Phase 4 — 2026-12-15`)

Evidence-backed verification across live cross-workspace `agy` CLI executions, standalone Node.js `node:test` suites, and deterministic schema validators.

---

## 1. Scenario Matrix (A–J)

| Scenario | Scope Tested | Verification Method & Evidence | Status |
| :--- | :--- | :--- | :---: |
| **A: Global Knowledge Retrieval** | Opened `C:\backup\Bu Ria` (`PRJ-001`) via `agy.exe` (`v1.5.30`) and retrieved `08-project-registry/INDEX.md` + `05-error-intelligence/INDEX.md` | Live `agy -p` run (`agy_exit=0`): returned `PREV-001..003` and `PRJ-001` TypeScript stack note | **Tested & Passed** |
| **B: Known Error Lookup** | Retrieved `INC-2026-001` & `PREV-001` from `05-error-intelligence/INDEX.md` | Verified in live `C:\projects` run (`task-255`) + `test-home-system.mjs` | **Tested & Passed** |
| **C: New Error & Sanitization** | Tested `PostToolUse` `failure-collector.mjs` redacting `ghp_...` token into session `scratch/session_failures.jsonl` | `node --test scripts/test-home-system.mjs` (`exit code 0`, caught & fixed `ghp_` hyphen bug!) | **Tested & Passed** |
| **D: Recurring Error Workflow** | Recurrence triage procedure codified in `06-skills/incident-rca/SKILL.md` + `~/.gemini/config/rules/home-error-intelligence.md` | Rules validated by `validate-memory.mjs` (`trigger: model_decision` valid) | **Implemented / Rule-Verified** |
| **E: Cross-Project Reuse** | Switched workspace to `C:\projects` (`PRJ-002`) via `agy.exe`; retrieved `PRJ-002` + `INC-2026-001` + `memory-steward` without loading `Bu Ria` specifics | Live `agy -p` run (`agy_exit=0`) | **Tested & Passed** |
| **F: Conflicting Knowledge & Schema** | Validator rejects duplicate IDs, missing frontmatter, broken `related:` links, secret leaks, and `proposed` files inside canonical dirs | `scripts/validate-memory.mjs` (`17 governed records verified, 0 broken links, 0 leaks`) | **Tested & Passed** |
| **G: Memory Governance Write Guard** | `PreToolUse` `write-guard.mjs` returns `ask` on canonical writes, `{}` on `11-change-management/proposals/`, and `deny` on secret leaks | `node --test scripts/test-home-system.mjs` (`exit code 0`); CLI default mode also denies ungranted non-workspace writes | **Tested & Passed** |
| **H: Context Efficiency (Progressive Disclosure)** | Both live `agy` runs read only Level-1 `INDEX.md` files (`08-project-registry`, `05-error-intelligence`) without loading full repo | Observed in `task-246` & `task-255`; `~/.gemini/config/AGENTS.md` size is `4,892` bytes (`< 24 KB` cap) | **Tested & Passed** |
| **I: Cross-Workspace Persistence** | Verified across `no workspace` (Antigravity IDE), `C:\backup\Bu Ria` (`agy`), and `C:\projects` (`agy`) | Live cross-workspace runs + `~/.gemini/antigravity-cli/settings.json` allow rule | **Tested & Passed** |
| **J: Antigravity Hooks (`Windows cmd /c`)** | Verified `SessionStart` (`[HomeRepo Active]`) live in `agy` CLI (`v1.5.30`) across two repos; `PreToolUse` & `PostToolUse` verified via Node harness | `SessionStart` live-tested (`task-246`, `task-255`); `PreToolUse` & `PostToolUse` unit-tested (`test-home-system.mjs`). *App `v2.18.1` / IDE `v2.10.0` interactive `PreToolUse` prompt deferred to next fresh IDE session.* | **Tested (CLI + Unit) / Fresh IDE Restart Recommended** |

---

## 2. Final Automated Execution Receipts (`2026-12-15`)

- `node C:\engineering-intelligence-home\scripts\validate-memory.mjs` -> `exit code 0` (`17 governed records verified, 0 secret leaks, 0 broken links`)
- `node C:\engineering-intelligence-home\scripts\build-indexes.mjs --check` -> `exit code 0`
- `node --test C:\engineering-intelligence-home\scripts\test-home-system.mjs` -> `6 pass, 0 fail, 0 skipped` (`exit code 0`)
- Live `agy.exe -p` in `C:\backup\Bu Ria` -> `[HomeRepo Active]` + `PRJ-001` + `PREV-001..003` (`agy_exit=0`)
- Live `agy.exe -p` in `C:\projects` -> `[HomeRepo Active]` + `PRJ-002` + `INC-2026-001` + `memory-steward` (`agy_exit=0`)

---

## 3. Current Verified State (`2026-12-21`, post `CHG-2026-007` & `CHG-2026-008`)

- `node scripts/self-eval.mjs` -> `exit code 0`: Governance & Link Validator `PASS`, Index Sync `PASS` (`3` indexes), Unit & Hook Tests `21/21 passed`, Mutation Testing `10/10 killed (100%)`.
- Removed `graphify` adapter & `06-skills/graphify/` (`f15045a`); `06-skills/` now holds `21` skill directories.
- Real-world `C:\projects` `.ei/` rebuild + validate (`--no-docs-check`): `139` nodes, `33` edges, `0` errors, `1` real warning (`ONT-MAL-006` multi-table `source_of_truth`). Signal-to-noise rose from `0.06%` (`1/1,576`) to `100%` (`1/1`).
- Home Repo footprint: core intelligence (`00..05`, `07..11`, `scripts/`) is `0.31 MB` (`82` files); `06-skills/` accounts for `5.15 MB` (`~220` files).

---

## 4. Trustworthiness Audit Remediation Receipts (`2026-12-22`, `CHG-2026-009`, branch `audit/trustworthiness-v1`)

- Config backup saved at `C:\Users\USER\.gemini\config-backups\2026-12-22-audit-v1\` (no auth/secret files).
- `~/.gemini/config/skills/` reduced from `16` shadowed/ghost directories (incl. `graphify` & drifted `engineering-standards`) to `0`; `06-skills/` is single SoT with `23` skill directories (added `verification-contract`, `mutation-check`).
- `~/.gemini/config/AGENTS.md` reduced from `5,327` bytes to `2,706` bytes (`-49.2%`).
- `~/.gemini/config/agents/` adds read-only fresh-context `verifier.md`; `~/.gemini/config/rules/` adds `home-verification-gate.md` (`trigger: model_decision`).
- `scripts/hooks/write-guard.mjs` v2 & `scripts/hooks/test-witness.mjs` v2 harden shell/project/exitCode/skipped/targeted-test/locked-contract checks.
- `scripts/validate-memory.mjs` scans all `06-skills/**/*.md` (`138` docs total, `13` previously broken links fixed) and checks duplicate skills, ghost `graphify`, legacy MCP config, and adapter size.
- `scripts/self-eval.mjs` upgraded to `13` real targeted mutants across validator, hooks, aggregator, EI extractor, and EI validator (`13/13` killed). *Scope caveat: targeted fault injection, not exhaustive mutation coverage.*
- Automated test suite: `28/28` passed (`0` failed, `0` skipped, `exit code 0`).
- **Remaining Deferred Items:** `C:/projects/AGENTS.md` & `C:/projects-staging/AGENTS.md` (`22,005 B` each) untouched pending project-level review; `06-skills/taste-skill` & `humanizer` `SKILL.md` splits; MCP `@latest` version pinning; Section 14 A/B Benchmark (`k >= 3` trials); live interactive Antigravity IDE/App failing-command `test-witness` payload check.

---

## 5. Five-Limitation Remediation & Dual Auditors (`2026-12-23`, `CHG-2026-010`)

- **Baseline & Stale Facts Fixed:** Re-synced `05-error-intelligence/INDEX.md` (with `PREV-004`/`INC-2026-004`/`LESSON-2026-004`); archived implemented `PROP-2026-003` (`EI-10` + global secret test); updated global `AGENTS.md` (`2,727 B`) and `MEM-001` with live-verified workstation facts (`Python 3.12.10`, `.NET 8.0.404`, per-user Chrome + Edge, `ms-playwright` cache, `computer-use-for-antigravity v0.4.0`, `npm.cmd` PowerShell note). Historical snapshots (`EP-2026-001`, `INC-2026-002`) preserved intact.
- **Hooks & Validator Hardened:**
  - `test-witness.mjs`: Home Repo `scripts/` and code extensions are no longer treated as docs-only; widened weak-receipt checks (`playwright`, `dotnet test`, `pytest`, `vitest`, `node --test`).
  - `write-guard.mjs`: protects any locked `contract.md` / `SPEC-CONTRACT.md` (`status: locked`), `.qa/waivers/*.json`, and `release-decision.json`.
  - `failure-collector.mjs`: captures non-zero `exitCode` failures without `input.error`; ignores expected `context canceled` / `task killed` shutdowns.
  - `aggregate-failures.mjs`: surfaces `unverified_stops.jsonl` counts (`58` historical stops recorded across sessions during audit).
  - `validate-memory.mjs`: checks all active persona/assurance skills and `~/.gemini/config/agents/*.md`, warns on `@latest` MCP entries, and blocks stale `"no Python installed"` contradictions in active `AGENTS.md` / `MEM-001`.
- **Lean Dual Auditors & Adaptive QA:** Added `scripts/qa/assess-qa.mjs` (15-factor size-vs-risk classifier + domain overlays), `scripts/qa/audit-home.mjs` (single-command factory audit), `~/.gemini/config/agents/home-auditor.md` (Home Repo Auditor), upgraded `~/.gemini/config/agents/verifier.md` (Project Auditor + `verify-<app>` / `decisions.tsv` transcript cross-check), and `scripts/test-qa-system.mjs` wired into `scripts/self-eval.mjs`.
- **MCP Pinned:** Pinned `@sbroenne/mcp-server-excel@2.6.13` and `@executeautomation/playwright-mcp-server@1.0.12` in `~/.gemini/config/mcp_config.json`.
- **Explicit Remaining Host-Level Limits:**
  - Same-model verification shares correlated blind spots with the builder (recommend cross-model rotation for `verifier` / `home-auditor` on `Critical` reviews).
  - Antigravity `PreToolUse` / `Stop` hooks remain fail-open on crash/timeout by platform design, and live interactive IDE/App failing-command payload verification is still pending.
  - `C:/projects/AGENTS.md` & `C:/projects-staging/AGENTS.md` and external curated skills (`taste-skill`, `humanizer`) remain untouched to avoid unapproved project edits or upstream skill drift.
  - `Stop` hook still allows continuation after logging `unverified_stops.jsonl` to prevent infinite agent loops (visibility via `audit-home.mjs` / `aggregate-failures.mjs`).
