---
id: PREV-004
title: Isolate Automated Tests, Logs, and Backups from Live AppData Directories
type: prevention-rule
domain: testing
scope: global
applicability: Any project persisting SQLite/JSON/logs/backups in OS user-profile directories (`%LOCALAPPDATA%`, `%APPDATA%`, `$HOME`)
status: validated
confidence: high
source_project: PRJ-002-PROD
evidence:
  - "INC-2026-004"
related: [INC-2026-004, LESSON-2026-004]
supersedes: null
created_at: 2026-12-23
updated_at: 2026-12-23
approved_by: user
tags: [testing, isolation, data-integrity, backup]
---

# Prevention Rule: Fail-Closed Test & Backup Path Isolation

## Rule Statement
1. **Fail-Closed Resolver:** Under any unit-test host (`testhost`, `xunit`, `vstest`, `jest`, `pytest`), the environment resolver MUST route storage to an isolated temp directory (e.g., `%TEMP%/<app>_Tests/<pid>`) or throw — never fall back to production.
2. **Single Source of Truth for Writable Paths:** Every writable path (database, config mirror JSON, logs, auto-backups, output folders) MUST call the environment resolver. Never hardcode production folder literals.
3. **No Hardcoded Prod Paths in Tests:** Tests MUST read/write paths via the resolver or explicit fixture overrides and initialize schema inside the sandbox DB.
4. **Hash-Verified Isolation Proof:** When fixing storage isolation bugs, verify live DB and config mirror SHA-256 hashes match before and after test execution.
