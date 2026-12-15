---
id: INC-2026-002
title: Inactive Graphify MCP Server and Missing Python Runtime on Windows
type: incident
domain: windows
scope: global
project_id: global
status: validated
confidence: high
source_project: workstation-audit
evidence:
  - "python --version -> Python was not found"
related: [LESSON-2026-002, PREV-002, MEM-001]
supersedes: null
created_at: 2026-12-15
updated_at: 2026-12-15
approved_by: maintainer
tags: [mcp, windows, python, nodejs, hooks]
---

# Incident: Inactive MCP Config Path and Missing Python Runtime

## 1. Classification & Impact
- **Category:** `config`
- **Severity:** `MEDIUM`
- **Affected Component:** Global MCP configuration (`mcp_config.json`) & automation runtime assumptions

## 2. Observed vs Expected Behavior
- **Observed:** `mcp_config.json` placed in `~/.gemini/antigravity/` was ignored (active config is `~/.gemini/config/mcp_config.json`), and `python` resolved to an unconfigured Windows Store stub.
- **Expected:** Global MCP configs load from `~/.gemini/config/mcp_config.json` and invoke verified installed runtimes.

## 3. Root Cause Analysis
- **Investigation Method:** Runtime probing (`node --version`, `python --version`).
- **Confirmed Root Cause:** Unverified runtime assumption plus legacy config directory path.

## 4. Resolution & Verification
- **Corrective Action:** All Home Repository scripts and Antigravity hooks target `Node.js >= 18` (zero Python/bash `.sh` dependencies).
