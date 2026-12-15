---
id: MEM-001
title: Antigravity Surfaces, Discovery Limits & Hook Execution Facts
type: declarative
domain: antigravity
scope: global
applicability: Workstations running Antigravity App, IDE, or CLI
status: validated
confidence: high
source_project: narasagentic
evidence:
  - "https://antigravity.google/docs/rules.md"
  - "https://antigravity.google/docs/hooks.md"
  - "https://antigravity.google/docs/customization-discovery.md"
related: [INC-2026-001, INC-2026-002, PAT-001]
supersedes: null
created_at: 2026-12-15
updated_at: 2026-12-15
approved_by: maintainer
tags: [antigravity, runtime, rules, hooks]
---

# Declarative Facts: Antigravity Discovery & Hook Runtime

## 1. Verified Discovery & Context Budgets
- Global `AGENTS.md` lives at `~/.gemini/config/AGENTS.md` and is loaded automatically (`always_on`).
- Rules in `rules/*.md` are scanned only **1 level deep** and **require** YAML frontmatter `trigger: always_on | model_decision | glob | manual` (invalid/missing `trigger` causes silent discard).
- Single rule cap: `24,000` bytes (after `@[label](path)` expansion); aggregate rules budget: `20,000` tokens; aggregate customization budget (skills + subagents + MCP): `20,000` tokens.
- JSON discovery manifests (`skills.json`, `rules.json`, `plugins.json`) do **not** expand `~` — use absolute paths (handled automatically by `scripts/setup.mjs`).

## 2. Verified Hook Execution Semantics
- `hooks.json` executes `command` via `sh -c` on Unix and `cmd /c` on Windows (`.sh` scripts fail on Windows; invoke `node` for cross-platform portability).
- User/workspace `PreToolUse` hooks **fail open** on error, timeout, or invalid JSON; blocking/asking requires exit `0` with strict camelCase JSON on `stdout`.
