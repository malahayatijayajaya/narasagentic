---
id: MEM-001
title: Antigravity Surfaces, Discovery Limits & Windows Runtime Facts
type: declarative
domain: antigravity
scope: global
applicability: Windows workstation running Antigravity IDE/App/CLI
status: validated
confidence: high
source_project: workstation-audit-2026-12-15
evidence:
  - "C:/Users/USER/.gemini/bin/agy.version.json"
  - "https://antigravity.google/docs/rules.md"
  - "https://antigravity.google/docs/hooks.md"
  - "https://antigravity.google/docs/customization-discovery.md"
related: [INC-2026-001, INC-2026-002, PAT-001]
supersedes: null
created_at: 2026-12-15
updated_at: 2026-12-15
approved_by: user
tags: [antigravity, windows, runtime, rules, hooks]
---

# Declarative Facts: Antigravity & Windows Runtime

## 1. Installed Platform Versions (Verified 2026-12-15)
- **Antigravity CLI (`agy.exe`):** `1.5.30`
- **Antigravity IDE:** `2.10.0` (active host during audit)
- **Antigravity App:** `2.18.1`
- **Local Runtimes:** `Node.js v24.20.0`, `Git 2.56.0.2`, `gh 2.105.0`, PowerShell 5.1. **Python is NOT installed** (only Windows Store alias stub).

## 2. Verified Discovery & Context Budgets
- Global `AGENTS.md` lives at `~/.gemini/config/AGENTS.md` and is loaded automatically (`always_on`).
- Rules in `rules/*.md` are scanned only **1 level deep** and **require** YAML frontmatter `trigger: always_on | model_decision | glob | manual` (invalid/missing `trigger` causes silent discard).
- Single rule cap: `24,000` bytes (after `@[label](path)` expansion); aggregate rules budget: `20,000` tokens; aggregate customization budget (skills + subagents + MCP): `20,000` tokens.
- JSON discovery manifests (`skills.json`, `rules.json`, `plugins.json`) do **not** expand `~` — use absolute paths.
- Global MCP servers load from `~/.gemini/config/mcp_config.json`, not `~/.gemini/antigravity/mcp_config.json`.

## 3. Verified Windows Hook Execution Semantics
- `hooks.json` executes `command` via `cmd /c` on Windows (`.sh` scripts fail; invoke `node`, `powershell`, or `.cmd`).
- User/workspace `PreToolUse` hooks **fail open** on error, timeout, or invalid JSON; blocking/asking requires exit `0` with strict camelCase JSON on `stdout`.
