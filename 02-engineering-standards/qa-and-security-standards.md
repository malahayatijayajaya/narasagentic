---
id: STD-QA-001
title: QA Verification, Security Audit & Execution Receipt Standard
type: standard
domain: testing
scope: global
status: validated
confidence: high
source_project: global-standards
evidence:
  - "06-skills/qa-methodology/SKILL.md"
  - "06-skills/claude-security/SKILL.md"
  - "06-skills/qa/SKILL.md"
related: [STD-BE-001, STD-FE-001]
supersedes: null
created_at: 2026-12-15
updated_at: 2026-12-15
approved_by: user
tags: [qa, testing, security, aisvs, execution-receipt]
---

# QA & Security Verification Standard

- **Execution Receipt Rule:** Never mark work `Done` without running relevant lint, build, and test suites and observing `0 Failed, 0 Skipped, exit code 0`.
- **1-Hop Blast Radius:** Inspect `git diff --name-only` and trace 1-hop upstream callers and downstream consumers; ensure changed logic has deterministic **AAA** tests (happy path, boundaries, error paths).
- **Adversarial Security (`claude-security`):** Validate findings across 3 gates (*Reachability, Impact, Defenses*) and audit AISVS C2/C5/C7/C8/C9/C10 compliance.
- **Role Integrity:** `/qa` never edits production code or deletes/skips failing tests to force green runs.
