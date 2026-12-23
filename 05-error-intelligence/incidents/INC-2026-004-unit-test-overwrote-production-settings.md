---
id: INC-2026-004
title: Automated Unit Test Overwrote Live Production Settings and Hardcoded Backup Path
type: incident
domain: testing
scope: global
project_id: PRJ-002-PROD
status: validated
confidence: high
source_project: PRJ-002-PROD
evidence:
  - "Confirmed 5-Whys RCA across environment resolver, static config service, and backup paths (2026-12-23)."
  - "Timestamp correlation verified production config JSON mirror was overwritten during test execution while client rows remained untouched."
  - "Post-fix verification confirmed SHA-256 hashes of live DB and JSON mirror remained unchanged across test execution."
related: [LESSON-2026-004, PREV-004]
supersedes: null
created_at: 2026-12-23
updated_at: 2026-12-23
approved_by: user
tags: [testing, isolation, data-integrity, environment, backup]
---

# Incident: Automated Unit Test Overwrote Live Production Settings

## 1. Classification & Impact
- **Category:** `data-integrity`
- **Severity:** `HIGH`
- **Affected Component:** Environment resolver (`AppEnvironment`), static settings service, and backup/log path resolution.

## 2. Observed vs Expected Behavior
- **Observed:** Live production settings (both SQLite table and JSON mirror) switched to test fixture values after running unit tests on a workstation hosting production data; staging backups also landed inside the production backup folder.
- **Expected:** Unit tests execute exclusively inside an isolated per-run temporary sandbox and never read or write live OS AppData directories; backups/logs follow the active environment root.

## 3. Root Cause Analysis (5-Whys)
1. **Why did production settings switch to test fixture values?** Because the test suite wrote fixture values directly into the live DB table and JSON settings mirror.
2. **Why did the test write to live files instead of a sandbox?** Because the static config service constructed a default DB context and snapshot path with no test override.
3. **Why did the default DB context point to production during a test run?** Because the environment resolver returned `IsStaging = false` whenever a test runner was detected.
4. **Why was returning `false` unsafe?** Because `false` silently mapped to the live production directory instead of an isolated temp directory (fail-open to prod).
5. **Why did staging backups also mix into production?** Because backup and logging paths bypassed the environment resolver and hardcoded the production folder name.

## 4. Resolution & Verification
- **Data Recovery:** Restored live settings table inside a SQLite transaction from the clean pre-incident backup (after creating a safety backup) and regenerated the JSON mirror.
- **Code Fix:** Routed `GetAppDataDirectory()` to a unique per-process temp folder under unit tests, replaced hardcoded backup/log paths with the environment resolver, ensured test schema initialization inside the sandbox DB, and replaced hardcoded test assertions with resolver calls.
- **Verification:** Re-running the affected test suite preserved identical SHA-256 hashes for both live DB and JSON mirror (`MATCH=True`).
