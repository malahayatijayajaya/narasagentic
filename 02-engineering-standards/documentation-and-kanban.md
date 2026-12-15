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
updated_at: 2026-12-15
approved_by: user
tags: [documentation, kanban, adr, governance]
---

# Documentation & Hybrid Kanban Standard

- **Scale-Proportional Docs:** Small projects start with `README.md`, `PRD.md`, `TRD.md`, and `CHANGELOG.md`. Expand `docs/01-foundation/` .. `05-operations/` only when module count, team boundaries, or compliance risk justify it. Never create empty placeholder directories.
- **Legacy Repo Clause:** Inside existing repositories with established `docs/` conventions (e.g., `C:\backup\Bu Ria\docs\`), preserve the existing structure unless asked to migrate.
- **Hybrid Kanban Workflow:** Track bounded tasks via `Backlog -> Ready -> In Progress -> In Review -> In Verification -> Done` (+ `Blocked`), using GitHub Issues/Projects (or issue trackers) rather than shared Markdown backlogs.
- **Optional Session Checkpoint (`LOG.md`):** Projects needing cross-session human continuity may keep a compact `LOG.md` inside the project repo using [session-log-template.md](../07-templates/project-docs/session-log-template.md) (milestones and resume points only; never duplicate `git log`).
- **Canonical Templates:** Use [07-templates/project-docs/](../07-templates/project-docs/) and `06-skills/engineering-standards/references/` for PRDs, TRDs, ADRs, and Mermaid diagrams.
