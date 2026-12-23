---
name: verify-app
description: >-
  Inspects a project repository and generates or runs a tailored project-local
  E2E verification harness (`verify-<app>`) that launches the real app in an
  isolated environment, drives user flows (clicks, forms, navigation, API/CLI),
  asserts side effects (DB/API/files + zero console errors), and captures E4 proof.
---

# Real-App E2E Verification (`verify-app`)

Creates and runs a project-local `verify-<app>` skill/guide so agents prove behavior by **actually driving the running application** instead of relying on build-only (`E2`) or mocked checks.

## 1. When to Invoke
- **New or existing UI/stateful project (Track 1–2):** Generate a local `verify-<app>` skill once so every future change reuses the exact boot, drive, and cleanup steps.
- **Before claiming `E4` runtime proof:** Run the generated `verify-<app>` steps against the live changed feature and capture evidence.
- **When routes, auth, or boot commands change:** Re-sync `sync_commit` in the local `verify-<app>` file.
- **Skip** on pure docs, static copy, or non-executable `Track 0` edits.

## 2. Mode A — Generate Local `verify-<app>` Skill
Inspect the target repository first (read-only): `package.json` / `pyproject.toml` / `*.csproj`, `README.md`, router/pages, API routes, DB/migrations, and existing E2E tests. Never invent unstated credentials or flows — mark missing items `unknown` and ask the human.

Write `<repo>/.agents/skills/verify-<app>/SKILL.md` (or follow the repo's existing agent skills folder) with **5 compact sections**:

```markdown
---
name: verify-<app>
description: Launch, drive, and verify real user flows for <app>.
sync_commit: <git-short-sha>
---

# Verify <app> (`E4` Real-App Harness)

## 1. Doctor (Preconditions)
- Required runtime/binaries (exact versions), ports, and env var **names only** (never values).

## 2. Launch (Isolated State)
- Exact start command using an isolated/temp DB, data dir, or seeded test fixture.
- Readiness check proving the app is *usable* (not just an open TCP port).

## 3. Drive (Critical User Flows)
| Flow ID | Driver | User Steps (stable selectors) | Expected UI & Side Effects |
| :--- | :--- | :--- | :--- |
| `F-01` | `browser` / `playwright` / `computer-use` / `cli` | ... | UI state + DB/API/file change + `0` console/network errors |

## 4. Cleanup
- Stop temporary server/process and remove temp data dirs **without deleting captured screenshots/logs**.

## 5. Drift Check
- Compare `git log <sync_commit>..HEAD --stat` before trusting outdated steps.
```

## 3. Mode B — Execute Verification (`E4`)
1. **Pick the matching driver:**
   - **Web apps:** `browser` subagent (Chrome DevTools) or Playwright MCP.
   - **Windows desktop apps:** `computer-use` MCP (`launch` -> `observe` -> `perform`/`act`).
   - **CLI / headless APIs:** Direct command / HTTP client against the isolated local process.
2. **Doctor -> Launch -> Drive -> Cleanup** in order. Do not skip cleanup; do not delete evidence artifacts.
3. **Assert real side effects:** Check UI output, zero console/runtime errors, **and** underlying persistence (DB row, API response, or output file). Capture screenshots or command transcripts as proof.
4. **If the app or driver cannot boot:** Stop and report **`INCONCLUSIVE`** with the exact blocker — never downgrade silently to `E2` and claim pass.

## 4. Non-Negotiable Rules
1. **Sanitize everything (AISVS C5):** Never store passwords, API keys, tokens, cookies, PII, or raw `.env` values inside `verify-<app>/SKILL.md` or evidence logs. Reference env var names only.
2. **Isolate test state (`PREV-004`):** Never drive destructive E2E flows against live production databases or user app-data directories.
3. **Honest verdict:** Report `PASS` (all critical flows verified with evidence), `FAIL` (reproducible bug with screenshot/log), or `INCONCLUSIVE` (runtime/driver unavailable).
4. **Do not hide regressions:** If a flow fails, report the defect; never rewrite expected UI/DB assertions just to turn it green.

## Limitations
Cannot catch visual or UX nuances outside the listed flows without human review. For `Critical` auth/money/multi-module changes, pair `verify-app` (`E4`) with `verification-contract` + `mutation-check` + independent `verifier` (`E5`).
