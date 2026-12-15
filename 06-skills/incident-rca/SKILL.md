---
name: incident-rca
description: >-
  Investigates meaningful technical failures, runs 5-Whys Root Cause Analysis,
  checks 05-error-intelligence for recurrence, and drafts sanitized lesson/prevention
  proposals. Use after reproducible errors, test regressions, or human corrections.
  Don't use for trivial typos fixed immediately.
---

# Incident RCA & Recurrence Intelligence

## 1. Triage Gate (Avoid Noise)
- **Skip permanent memory** for simple syntax typos or transient network blips.
- **Trigger RCA** for reproducible bugs, architectural mistakes, repeated failures, security/data-integrity risks, or explicit human corrections.

## 2. Investigation & Recurrence Check
1. Search `C:\engineering-intelligence-home\05-error-intelligence\INDEX.md` for matching symptoms or `PREV-*` rules.
2. If a matching `PREV-*` exists, diagnose **why it recurred** (`not retrieved`, `too vague`, `ignored`, `wrong applicability`, or `environment changed`).
3. Collect sanitized evidence (strip passwords, tokens, API keys, PII) and trace confirmed root cause (5-Whys / code path). Mark uncertainty explicitly—never present a guess as confirmed RCA.
4. Fix and verify with an Execution Receipt (`exit code 0`).
5. Draft `INC-*` + `LESSON-*` (and `PREV-*` if generalizable) inside `11-change-management/proposals/`, run `node C:\engineering-intelligence-home\scripts\validate-memory.mjs`, and pause for human approval.
