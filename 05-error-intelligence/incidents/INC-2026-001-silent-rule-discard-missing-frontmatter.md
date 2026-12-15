---
id: INC-2026-001
title: Antigravity Silently Discards Rules Missing YAML Trigger Frontmatter
type: incident
domain: antigravity
scope: global
project_id: PRJ-001
status: validated
confidence: high
source_project: sample-desktop-repo
evidence:
  - "https://antigravity.google/docs/rules.md"
related: [LESSON-2026-001, PREV-001, MEM-001]
supersedes: null
created_at: 2026-12-15
updated_at: 2026-12-15
approved_by: maintainer
tags: [antigravity, rules, frontmatter, silent-failure]
---

# Incident: Rules Without YAML `trigger:` Frontmatter Are Silently Discarded

## 1. Classification & Impact
- **Category:** `config`
- **Severity:** `HIGH`
- **Affected Component:** `.agents/rules/*.md`

## 2. Observed vs Expected Behavior
- **Observed:** Plain Markdown rule files inside `.agents/rules/` without YAML `trigger:` frontmatter were ignored silently.
- **Expected:** Active rules under `rules/` must load into agent context.

## 3. Root Cause Analysis
- **Investigation Method:** Verified against `https://antigravity.google/docs/rules.md`.
- **Confirmed Root Cause:** Antigravity strictly requires YAML frontmatter declaring `trigger: always_on | model_decision | glob | manual` inside `rules/*.md` and silently discards files missing frontmatter or using invalid camelCase triggers.

## 4. Resolution & Verification
- **Corrective Action:** Codified `PREV-001` and added a deterministic frontmatter check in `scripts/validate-memory.mjs`.
