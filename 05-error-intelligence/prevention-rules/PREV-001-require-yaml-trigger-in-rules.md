---
id: PREV-001
title: Require Valid YAML Trigger Frontmatter in All `rules/*.md` Files
type: prevention-rule
domain: antigravity
scope: global
applicability: Authoring or auditing `~/.gemini/config/rules/*.md` or `<repo>/.agents/rules/*.md`
status: validated
confidence: high
source_project: Sistem Admin Malahayati
evidence:
  - "INC-2026-001"
  - "https://antigravity.google/docs/rules.md"
related: [INC-2026-001, LESSON-2026-001]
supersedes: null
created_at: 2026-12-15
updated_at: 2026-12-15
approved_by: user
tags: [antigravity, rules, frontmatter]
---

# Prevention Rule: Validate `trigger:` Frontmatter in Every `rules/*.md`

## Rule Statement
Every `.md` file inside `~/.gemini/config/rules/` or `.agents/rules/` MUST begin with YAML frontmatter declaring `trigger:` set to one of `always_on`, `model_decision`, `glob`, or `manual` (plus `description:` for `model_decision` and quoted `globs:` for `glob`), and sit directly 1 level inside `rules/` unless registered in `rules.json`.

## Pre-Flight Check
1. Inspect lines 1–10 for `---` frontmatter and exact lowercase `trigger:` value.
2. Confirm total rule size <= `24,000` bytes and active rules stay within the `20,000`-token budget.
