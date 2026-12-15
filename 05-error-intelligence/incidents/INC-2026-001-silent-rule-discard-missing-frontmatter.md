---
id: INC-2026-001
title: Antigravity Silently Discards Rules Missing YAML Trigger Frontmatter
type: incident
domain: antigravity
scope: global
project_id: PRJ-002
status: validated
confidence: high
source_project: Sistem Admin Malahayati
evidence:
  - "https://antigravity.google/docs/rules.md"
  - "C:/projects/Sistem Admin Malahayati/.agents/rules/document-template-governance.md"
  - "C:/projects/.agents/rules/diagram-governance.md"
related: [LESSON-2026-001, PREV-001, MEM-001]
supersedes: null
created_at: 2026-12-15
updated_at: 2026-12-15
approved_by: user
tags: [antigravity, rules, frontmatter, silent-failure]
---

# Incident: Rules Without YAML `trigger:` Frontmatter Are Silently Discarded

## 1. Classification & Impact
- **Category:** `config`
- **Severity:** `HIGH`
- **Affected Component:** `.agents/rules/*.md` across `PRJ-002` and `PRJ-008`

## 2. Observed vs Expected Behavior
- **Observed:** `document-template-governance.md` and `diagram-governance.md` sit inside `.agents/rules/` as plain Markdown without YAML frontmatter, and `diagram-governance.md` still references a deleted `C:\projects\AGENTS.md`.
- **Expected:** Active rules under `rules/` must load into agent context.

## 3. Root Cause Analysis
- **Investigation Method:** Doc verification against `https://antigravity.google/docs/rules.md` + direct file read.
- **Confirmed Root Cause:** Antigravity strictly requires YAML frontmatter declaring `trigger: always_on | model_decision | glob | manual` inside `rules/*.md` and silently discards files missing frontmatter or using invalid camelCase triggers.

## 4. Resolution & Verification
- **Corrective Action:** Codified `PREV-001` and added a deterministic frontmatter check in `scripts/validate-memory.mjs`. Project file fixes await separate project-level PR approval.
