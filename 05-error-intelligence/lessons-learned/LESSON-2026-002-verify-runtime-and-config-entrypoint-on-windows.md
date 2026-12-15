---
id: LESSON-2026-002
title: Verify Executable Runtimes and Windows Shell Semantics Before Scripting
type: lesson
domain: windows
scope: global
applicability: Windows 10/11 workstations running Antigravity hooks or MCP servers
status: validated
confidence: high
source_project: workstation-audit-2026-12-15
evidence:
  - "INC-2026-002"
  - "https://antigravity.google/docs/hooks.md"
related: [INC-2026-002, PREV-002]
supersedes: null
created_at: 2026-12-15
updated_at: 2026-12-15
approved_by: user
tags: [windows, hooks, nodejs, python]
---

# Lesson: Verify Real Runtimes & Use `cmd /c`-Safe Commands on Windows

## 1. Context & Incorrect Assumption
- **Wrong Assumption:** `Get-Command python` returning `WindowsApps\python.exe` means Python works, and `.sh` hook recipes from Linux docs run cross-platform.

## 2. Generalized Principle
- Always test `<runtime> --version` (`exit code 0`), and remember Antigravity runs Windows hooks via `cmd /c`. Use `Node.js` (or PowerShell) rather than `.sh` or unverified Python commands.

## 3. Recommended Action
- Enforce `PREV-002` for all global and workspace hooks.
