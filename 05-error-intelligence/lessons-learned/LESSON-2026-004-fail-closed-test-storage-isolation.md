---
id: LESSON-2026-004
title: Fail Closed on Test Storage Resolution Instead of Defaulting to Production
type: lesson
domain: testing
scope: global
applicability: Desktop, CLI, and backend apps that store local databases, settings mirrors, logs, or backups under OS user-profile directories
status: validated
confidence: high
source_project: PRJ-002-PROD
evidence:
  - "INC-2026-004"
related: [INC-2026-004, PREV-004]
supersedes: null
created_at: 2026-12-23
updated_at: 2026-12-23
approved_by: user
tags: [testing, isolation, fail-closed, appdata, backup]
---

# Lesson: Never Let a Test Runner Fall Back to Live OS AppData

## 1. Context & Incorrect Assumption
- **Wrong Assumption:** Forcing `IsStaging = false` under a test runner keeps unit tests from mutating staging data.

## 2. Generalized Principle
- In any binary `staging vs production` flag, returning `false` silently selects **production**. Test runners must resolve to a dedicated temporary sandbox directory (or fail loudly), and every writable path (DB, config mirror, logs, backups, temp renders) must come from one shared environment resolver with zero hardcoded production folder names.
