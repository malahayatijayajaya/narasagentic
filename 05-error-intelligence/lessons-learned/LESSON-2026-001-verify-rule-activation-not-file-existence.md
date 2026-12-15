---
id: LESSON-2026-001
title: Never Assume a Rule or Config File Is Active Simply Because It Exists
type: lesson
domain: antigravity
scope: global
applicability: Antigravity App, IDE, CLI, and VS Code / Cursor rule discovery
status: validated
confidence: high
source_project: Sistem Admin Malahayati
evidence:
  - "INC-2026-001"
related: [INC-2026-001, PREV-001]
supersedes: null
created_at: 2026-12-15
updated_at: 2026-12-15
approved_by: user
tags: [antigravity, rules, discovery]
---

# Lesson: File Presence Does Not Equal Rule Activation

## 1. Context & Incorrect Assumption
- **Wrong Assumption:** Dropping any `.md` file inside `.agents/rules/` or `~/.gemini/antigravity/` activates it automatically.

## 2. Generalized Principle
- Antigravity silently drops `rules/*.md` files missing valid YAML `trigger:` frontmatter, ignores files nested >1 level deep unless declared in `rules.json`, and reads global MCP/rules from `~/.gemini/config/` rather than `~/.gemini/antigravity/`.

## 3. Recommended Action
- Validate every rule file's frontmatter and depth deterministically (`PREV-001`, `validate-memory.mjs`).
