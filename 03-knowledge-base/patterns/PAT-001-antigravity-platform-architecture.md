---
id: PAT-001
title: Thin Platform Adapter + Standalone Git Memory Repository
type: pattern
domain: antigravity
scope: global
applicability: Multi-project AI coding workflows across Antigravity App, IDE, CLI, and portable editors
status: validated
confidence: high
source_project: persistent-engineering-intelligence-system
evidence:
  - "https://antigravity.google/docs/rules.md"
  - "https://antigravity.google/docs/customization-discovery.md"
related: [MEM-001, PREV-001]
supersedes: null
created_at: 2026-12-15
updated_at: 2026-12-15
approved_by: user
tags: [architecture, memory, cross-workspace, portability]
---

# Pattern: Thin Platform Adapter + Standalone Git Memory Repository

## Context
Storing engineering standards, skills, and lessons inside tool-specific config folders (`~/.gemini/config/`) locks memory to one runtime, lacks Git version history, and mixes runtime wiring with institutional knowledge.

## Solution
1. Keep `~/.gemini/config/` strictly as a thin adapter (`AGENTS.md` pointer `<4 KB`, `rules/`, `skills.json`, `hooks.json`).
2. Store canonical governance, standards, skills, incidents, and memory in a standalone Git repository (`C:\engineering-intelligence-home`).
3. Use explicit absolute paths in `skills.json` (Antigravity manifests do not expand `~`) and read `INDEX.md` files via 4-level progressive disclosure.

## Consequences & Boundaries
- **Pros:** Survives platform upgrades/reinstalls, works across workspaces even with zero workspace open, portable to Cursor/Claude/VS Code.
- **Limits:** Requires explicit read-vs-write separation via permission rules + `PreToolUse` hooks + Git commits so agents do not mutate canonical memory silently.
