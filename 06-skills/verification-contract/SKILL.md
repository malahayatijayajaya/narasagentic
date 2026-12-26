---
name: verification-contract
description: >-
  Drafts immutable pre-implementation SPEC-CONTRACT acceptance criteria, maps each
  requirement to E2-E5 evidence levels, and produces honest PASS / FAIL / INCONCLUSIVE
  Evidence & Assurance Reports before completion or human sign-off.
---

# Verification Contract & Evidence-Based Assurance

Prevents post-hoc redefinition of success and forces every completion claim to cite reproducible evidence rather than builder confidence.

## 1. When to Invoke
- **Track 0 (low-risk 1–2 file non-critical edit):** Inline 3-line contract only (`Goal / Invariant / Verify Command`) — skip `contract.md` file.
- **Track 1 (brownfield feature/bugfix/refactor):** Create `changes/<change-id>/contract.md` (`status: locked` once human approves, before code edits). On `ownership: shared | external` repos, store `contract.md` in your local overlay (`~/.gemini/agent-overlays/<repo-slug>/`) instead of committing it to the team repo.
- **Track 2 / High-Risk (API, DB schema, migrations, money, auth/authz, Home Repo `scripts/`/`hooks/`):** Mandatory locked `contract.md` (local overlay on `shared`/`external` repos) + fresh-context `verifier` subagent before sign-off.
- **Ask-Before-Write (Anti-Cognitive Debt):** Before creating a new `contract.md`, run at least 1 Q&A round confirming non-goals, critical edge cases, and trade-offs (plus a ≤12-line Decision Brief) unless the user explicitly asks to draft directly.

## 2. Pre-Implementation `SPEC-CONTRACT` Format
```markdown
---
id: SC-<TASK-ID>
status: draft   # change to 'locked' once user approves; write-guard gates edits while locked
---
# Verification Contract: <Title>

- **Original Requirements (verbatim):** ...
- **Acceptance Criteria:**
  - `AC-1`: GIVEN ... WHEN ... THEN ... | Min Evidence: `E3` | Method: unit test
- **Critical Constraints:** (auth, tenant isolation, ACID, backward compat, zero-assumption items)
- **Negative Scenarios & Edge Cases:** (invalid input, boundary, concurrency, missing env, failure rollback)
- **Explicit Non-Goals:** ...
- **Done Conditions:** All ACs verified at required `E`-level, `0` failed, `0` unexplained skipped, re-verified after final edit.
```
Missing business rules stay marked `unknown` — pause and ask the human (Zero-Assumption Protocol).

## 3. Non-Linear Evidence Matrix (`E0–E5`)

| Level | Artifact | Valid For | **Does NOT Prove** |
| :-: | :--- | :--- | :--- |
| `E0` | Unsupported assertion | **Nothing** (blocked) | Correctness or execution |
| `E1` | Code reading / review prose | Finding visible defects, style | Absence of bugs or runtime behavior |
| `E2` | Lint / typecheck / build / `validate-memory` | Syntax, types, links, static rules | Functional correctness or UX |
| `E3` | Executed unit / integration / contract tests | Tested scenarios & regressions | Untested edges or assertion strength |
| `E4` | Runtime / E2E / live DB / `break-ui` capture | Integrated runtime semantics | Adversarial security or unrun paths |
| `E5` | Fresh `verifier` + diff `mutation-check` + red→green / adversarial PoC | Test discriminative power & independence | Unstated requirements |

## 4. Post-Implementation `ASSURANCE REPORT`
Emit all sections honestly; never omit `Not Verified`:
1. **Implemented:** files changed (`+X/-Y`, commit/diff ref).
2. **Requirements Checked:** table (`AC-ID` → Method → `E`-level → `PASS | FAIL | INCONCLUSIVE`).
3. **Commands Executed:** exact command, exit code, pass/fail/**skipped** counts, timestamp.
4. **Not Verified / Missing Evidence:** explicit list (e.g., live Postgres migration not executed).
5. **Assumptions & Residual Risks:** remaining `unknown`/`inferred` items.
6. **Defects Found, Fixes & Re-Verification:** `DEF-XX` list and confirmation that affected checks **re-ran after the final edit**.
7. **Verdict:** `READY FOR HUMAN APPROVAL` | `BLOCKED` | `INCONCLUSIVE`.

## 5. Verdict Rules & Escalation
- **`PASS`:** All required ACs satisfied at target `E`-level, `0` failed, `0` unexplained skipped, re-verified post-fix.
- **`FAIL`:** Any AC violated, regression introduced, or critical mutant survived → return `DEFECT REPORT` to Builder.
- **`INCONCLUSIVE`:** Required DB, browser, env, or runtime unavailable, or evidence stale → refuse to claim pass and escalate with missing proof list.
- Locked `contract.md` / `SPEC-CONTRACT.md` edits and `.qa/waivers/**` / `release-decision.json` require explicit human approval (enforced by `write-guard.mjs`).

## 6. Adaptive Profile, Real-App Harness (`verify-<app>`) & Proof Trail
- **Adaptive Depth:** Run `node scripts/qa/assess-qa.mjs --file <profile.json>` (separates **size** from **risk** — small money/auth/PII services still get `Critical`/`E5`). Re-run when scope, integrations, or compliance changes.
- **Real-App Harness (`verify-<app>` for stateful/UI apps):**
  1. **Launch:** Start from an isolated/empty data directory; wait for usable readiness.
  2. **Doctor:** Verify required binaries/env/runtime before driving flows.
  3. **Drive:** Exercise real workflows using stable selectors (`Playwright MCP` for web, native UI automation for desktop) and assert real DB/API/file side effects + zero console errors.
  4. **Cleanup:** Tear down temporary processes/dirs **without deleting captured evidence**. Maintain a concise 4-section feature map (`sync_commit` marker detects drift).
- **Proof Trail (`decisions.tsv`):** On `Large`/`Critical` tasks, record verifiable append-only `timestamp | ac_id | command | exit | evidence_path` rows cross-checkable against the session transcript.

## Limitations
Cannot detect requirements omitted by both the user and source specs. Human review remains essential for `unknown`s, `INCONCLUSIVE` verdicts, and same-model blind spots (rotate model family for `verifier` on `Critical` diffs when available).
