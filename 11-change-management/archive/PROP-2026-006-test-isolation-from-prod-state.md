---
id: PROP-2026-006
title: "Prevent Automated Tests from Writing to Production AppData or Live Config"
type: proposal
domain: "error-intelligence"
scope: "global"
status: validated
confidence: "high"
source_project: "PRJ-002-PROD"
evidence:
  - "Confirmed 5-Whys RCA: test runner forced non-staging mode while static config service opened default production DB and JSON snapshot paths."
  - "Timestamp correlation verified production config snapshot overwritten at test execution time (2026-12-23)."
  - "Secondary finding: backup path hardcoded to production folder instead of resolving active environment root."
related: []
supersedes: null
created_at: 2026-12-23
updated_at: 2026-12-23
approved_by: user
tags:
  - testing
  - isolation
  - data-integrity
  - environment
  - backup
---

# Memory Change Proposal: Prevent Automated Tests from Writing to Production AppData or Live Config

## 1. Target Action & Affected Canonical Files
- **Action:** `Create` (new incident, lesson, and prevention rule; append rows to index)
- **Target Canonical Path(s):**
  - `C:\engineering-intelligence-home\05-error-intelligence\incidents\INC-2026-004-unit-test-overwrote-production-settings.md`
  - `C:\engineering-intelligence-home\05-error-intelligence\lessons-learned\LESSON-2026-004-fail-closed-test-storage-isolation.md`
  - `C:\engineering-intelligence-home\05-error-intelligence\prevention-rules\PREV-004-isolate-tests-from-live-appdata.md`
  - `C:\engineering-intelligence-home\05-error-intelligence\INDEX.md`

## 2. Rationale & Generalization Check
- **Why Needed:** An automated unit test ran on a developer workstation that also held live production data in the default OS user-profile directory (`%LOCALAPPDATA%`). Because the environment resolver forced `IsStaging = false` under the test runner and the static config service did not require an explicit sandbox path, the test overwrote live production settings (both SQLite table and JSON mirror). Separately, auto-backup logic hardcoded the production directory, causing staging backups to land inside production backups.
- **Project-Specific Assumptions Removed:** All branch names, client identifiers, personal names, local usernames, and repository-specific paths are stripped. Rule applies to any desktop, CLI, or backend app that stores local state (SQLite, JSON settings, caches, backups, logs) in user-profile directories.
- **Duplicate / Conflict Check:** Searched `05-error-intelligence/INDEX.md` (`PREV-001..003`, `INC-2026-001..003`, `LESSON-2026-001..003`). No existing entry covers automated test isolation from live OS AppData / fail-closed environment resolution.

## 3. Proposed Content / Diff

### 3.1 Proposed `PREV-004`: Isolate Automated Tests & Backups from Live AppData
1. **Fail-Closed Test Resolver (Never Default to Prod):**
   - When running under a unit-test host (`testhost`, `xunit`, `vstest`, `jest`, `pytest`, etc.), default storage paths MUST resolve to a unique per-run temp/sandbox directory (e.g., `Path.GetTempPath()/app-tests/<run-id>`) or **throw an exception** if a caller attempts to open the live production path.
   - Never write `if (IsRunningUnderUnitTest) return false;` where `false` maps to production storage.
2. **Dependency Injection / Explicit Path Override:**
   - Avoid static services calling `new AppDbContext()` or writing snapshots directly to global singleton paths. Accept an explicit `dbPath` / `settingsPath` / `env` context or an isolated test override scoped via `IDisposable` / fixture teardown.
3. **Single Source of Truth for Environment Paths:**
   - **All** writable paths—database, config mirror JSON, logs, auto-backups, output folders, temp renders—MUST derive from the single environment resolver (`GetAppDataDirectory()`), never hardcoded string literals like `Path.Combine(localAppData, "AppName", "AutoBackups")`.
4. **Defensive Guard Before Destructive Writes in Tests:**
   - Assert in test base/fixture setup that resolved DB/settings paths do NOT match the live production directory before executing any `SaveChanges()` or file write.
5. **Restore-Safe Operational Hygiene:**
   - Keep separate backup retention folders per environment (`Prod/AutoBackups` vs `Staging/AutoBackups`), and verify snapshot integrity before overwriting live settings.

### 3.2 5-Whys Root Cause Summary (`INC-2026-004`)
1. **Why did production settings switch to test fixture values?** Because the test suite wrote fixture values directly into the live DB table and JSON settings mirror.
2. **Why did the test write to live files instead of a sandbox?** Because the static config service constructed a default DB context and snapshot path with no test override.
3. **Why did the default DB context point to production during a test run?** Because the environment resolver returned `IsStaging = false` whenever a test runner was detected.
4. **Why was returning `false` unsafe?** Because `false` silently mapped to the live production directory instead of an isolated temp directory or throwing a guard error (fail-open to prod).
5. **Why did staging backups also mix into production?** Because backup/logging paths bypassed the environment resolver and hardcoded the production folder name.
