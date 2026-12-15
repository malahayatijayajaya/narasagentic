---
id: PREV-002
title: Verify Real Runtime Execution and Use Node/PowerShell for Windows Hooks
type: prevention-rule
domain: windows
scope: global
applicability: Any `hooks.json` or `mcp_config.json` deployed on Windows
status: validated
confidence: high
source_project: workstation-audit-2026-12-15
evidence:
  - "INC-2026-002"
  - "https://antigravity.google/docs/hooks.md"
related: [INC-2026-002, LESSON-2026-002]
supersedes: null
created_at: 2026-12-15
updated_at: 2026-12-15
approved_by: user
tags: [windows, hooks, mcp, runtime]
---

# Prevention Rule: Windows Hooks & MCP Runtime Verification

## Rule Statement
Never configure `.sh` scripts or unverified `python` commands inside Antigravity `hooks.json` or `mcp_config.json` on Windows. Invoke `node <absolute-script-path>` (verified `Node.js v24.20.0`) or `powershell -NoProfile -File`, validate strict camelCase JSON on `stdout`, and test each hook handler standalone with sample `stdin` JSON before enabling.

## Pre-Flight Check
1. Execute `<runtime> --version` (`exit code 0`) before referencing it.
2. Pipe sample `stdin` JSON into `node <hook.mjs>` and verify `exit code 0` + valid camelCase JSON output.
