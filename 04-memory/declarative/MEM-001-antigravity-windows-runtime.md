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
updated_at: 2026-12-23
approved_by: user
tags: [antigravity, windows, runtime, rules, hooks]
---

# Declarative Facts: Antigravity & Windows Runtime

## 1. Installed Platform Versions & Live Runtimes
- **Antigravity CLI (`agy.exe`):** `1.5.30` (verified `2026-12-15`)
- **Antigravity IDE:** `2.10.0` (verified `2026-12-15`)
- **Antigravity App:** `2.18.1` (verified `2026-12-15`)
- **Local Runtimes (re-verified `2026-12-23`):**
  - `Node.js v24.20.0`, `Git 2.56.0.windows.2`, `gh 2.105.0`, PowerShell 5.1 (no `&&`/`||`; use `npm.cmd` because `npm.ps1` is blocked by ExecutionPolicy).
  - `Python 3.12.10` IS installed at `%LOCALAPPDATA%\Programs\Python\Python312\python.exe` (in `PATH`; supersedes the `2026-12-15` snapshot in `EP-2026-001` / `INC-2026-002`, kept intact as historical record).
  - `.NET SDK 8.0.404` at `C:\Users\USER\.dotnet\dotnet.exe`.
- **Browser & UI Automation (re-verified `2026-12-23`):**
  - Edge (`C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe`) and per-user Chrome (`%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe`) are installed.
  - Playwright browser cache populated under `%LOCALAPPDATA%\ms-playwright` (`chromium-1200`, `chromium-1255`, `chromium_headless_shell-1255`, `ffmpeg-1013`, `winldd-1007`); MCP configured via `@executeautomation/playwright-mcp-server`.
  - Windows desktop UI automation plugin: `computer-use-for-antigravity` `v0.4.0` (`PRJ-007` at `C:\projects\computer-use-for-antigravity`). (There is no "Pointframe" / "Playframe" tool installed.)

## 2. Verified Discovery & Context Budgets
- Global `AGENTS.md` lives at `~/.gemini/config/AGENTS.md` and is loaded automatically (`always_on`).
- Rules in `rules/*.md` are scanned only **1 level deep** and **require** YAML frontmatter `trigger: always_on | model_decision | glob | manual` (invalid/missing `trigger` causes silent discard).
- Single rule cap: `24,000` bytes (after `@[label](path)` expansion); aggregate rules budget: `20,000` tokens; aggregate customization budget (skills + subagents + MCP): `20,000` tokens.
- JSON discovery manifests (`skills.json`, `rules.json`, `plugins.json`) do **not** expand `~` — use absolute paths.
- Global MCP servers load from `~/.gemini/config/mcp_config.json`, not `~/.gemini/antigravity/mcp_config.json`.

## 3. Verified Windows Hook Execution Semantics
- `hooks.json` executes `command` via `cmd /c` on Windows (`.sh` scripts fail; invoke `node`, `powershell`, or `.cmd`).
- User/workspace `PreToolUse` hooks **fail open** on error, timeout, or invalid JSON; blocking/asking requires exit `0` with strict camelCase JSON on `stdout`.
