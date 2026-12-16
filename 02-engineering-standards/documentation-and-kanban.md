---
id: STD-DOC-001
title: Scale-Proportional Documentation & Hybrid Kanban Standard
type: standard
domain: governance
scope: global
status: validated
confidence: high
source_project: global-standards
evidence:
  - "06-skills/engineering-standards/SKILL.md"
related: [STD-GIT-001]
supersedes: null
created_at: 2026-12-15
updated_at: 2026-12-16
approved_by: user
tags: [documentation, kanban, adr, governance]
---

# Documentation & Hybrid Kanban Standard

- **Scale-Proportional Delivery Tracks:**
  - **Track 0 (Fast-Lane):** Small fixes/scripts skip formal specs; rely on code inspection and Verification Receipt (`exit code 0`).
  - **Track 1 (Brownfield Spec-Delta):** Feature changes in existing repos use `changes/<change-id>/` (`ADDED`/`MODIFIED`/`REMOVED` requirements + `WHEN/THEN` scenarios via [spec-delta-template.md](../07-templates/project-docs/spec-delta-template.md)), then move to `changes/archive/YYYY-MM-DD-<change-id>/` at `DoD`.
  - **Track 2 (Full System):** Expand `docs/01-foundation/` .. `05-operations/` only when module count, team boundaries, or compliance risk justify it. Never create empty placeholder directories.
- **Slim Context Router & Single-Responsibility Docs:** Keep project `AGENTS.md` under `~60` lines using [agents-router-template.md](../07-templates/project-docs/agents-router-template.md) and offload domain context to `.agents/`. Enforce one document function per file (*Catalog/Index*, *Policy/Rule*, *Procedure/Runbook*, or *Record/Artifact*).
- **Pipeline Archetypes (`Factory` vs. `Product`):** Non-software/recurring workspaces use `CONTEXT.md` ([context-contract-template.md](../07-templates/project-docs/context-contract-template.md)) and disk-backed stage gates (`check.md`: `pass` / `fail: <reason>`).
- **Legacy Repo Clause:** Inside existing repositories with established `docs/` conventions (e.g., `C:\backup\Bu Ria\docs\`), preserve the existing structure unless asked to migrate.
- **Hybrid Kanban Workflow:** Track bounded tasks via `Backlog -> Ready -> In Progress -> In Review -> In Verification -> Done` (+ `Blocked`), using GitHub Issues/Projects (or issue trackers) rather than shared Markdown backlogs.
- **Optional Session Checkpoint (`LOG.md`):** Projects needing cross-session human continuity may keep a compact `LOG.md` inside the project repo using [session-log-template.md](../07-templates/project-docs/session-log-template.md) (milestones and resume points only; never duplicate `git log`).
- **Canonical Templates:** Use [07-templates/project-docs/](../07-templates/project-docs/) and `06-skills/engineering-standards/references/` for PRDs, TRDs, ADRs, Spec Deltas, Context Contracts, and Mermaid diagrams.
