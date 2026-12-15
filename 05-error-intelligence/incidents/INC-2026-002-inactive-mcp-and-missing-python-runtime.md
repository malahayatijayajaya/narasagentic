---
id: INC-2026-002
title: Inactive Graphify MCP Server and Missing Python Runtime on Windows
type: incident
domain: windows
scope: global
project_id: global
status: validated
confidence: high
source_project: workstation-audit-2026-12-15
evidence:
  - "C:/Users/USER/.gemini/antigravity/mcp_config.json"
  - "C:/Users/USER/.gemini/config/mcp_config.json"
  - "python --version -> Python was not found"
related: [LESSON-2026-002, PREV-002, MEM-001]
supersedes: null
created_at: 2026-12-15
updated_at: 2026-12-15
approved_by: user
tags: [mcp, windows, python, nodejs, hooks]
---

# Incident: Inactive Graphify MCP and Missing Python Runtime

## 1. Classification & Impact
- **Category:** `config`
- **Severity:** `MEDIUM`
- **Affected Component:** Global MCP configuration (`mcp_config.json`) & automation runtime assumptions

## 2. Observed vs Expected Behavior
- **Observed:** `graphify` (`python -m graphify.serve`) was placed in `~/.gemini/antigravity/mcp_config.json`, `Get-Command python` resolved to a Windows Store stub, and `python --version` exited non-zero (`Python was not found`). Active MCP tools came exclusively from `~/.gemini/config/mcp_config.json`.
- **Expected:** Global MCP configs load from the active config root and invoke installed runtimes.

## 3. Root Cause Analysis
- **Investigation Method:** Runtime probing (`node --version`, `python --version`, `py --version`) + live `<mcp_servers>` comparison.
- **Confirmed Root Cause:** Two configuration errors compounded: (1) writing MCP config to `~/.gemini/antigravity/` instead of `~/.gemini/config/`, and (2) assuming `python` was installed based on `WindowsApps\python.exe` alias stub.

## 4. Resolution & Verification
- **Corrective Action:** All Home Repository scripts and Antigravity hooks target verified `Node.js v24.20.0` (zero Python/bash `.sh` dependencies).
