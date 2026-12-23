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
- **Legacy & Shared / Guest Repo Mode (`ownership: shared | external`):** Preserve existing `docs/` conventions unless asked to migrate. On `shared`/`external` team repos, do **not** create `.ei/`, `docs/ontology/`, `docs/01..05/`, `changes/`, `LOG.md`, `SPEC-CONTRACT.md`, or `AGENTS.md` inside the repo without explicit team approval; keep personal artifacts in `~/.gemini/agent-overlays/<repo-slug>/` or `.git/info/exclude`.
- **Hybrid Kanban Workflow:** Track bounded tasks via `Backlog -> Ready -> In Progress -> In Review -> In Verification -> Done` (+ `Blocked`), using GitHub Issues/Projects (or issue trackers) rather than shared Markdown backlogs.
- **Canonical WBS & Planning Hierarchy (`Track 2` Floor):** Before drafting any WBS/roadmap, load [project-management.md](../06-skills/engineering-standards/references/project-management.md) and [planning-and-governance-templates.md](../07-templates/project-docs/planning-and-governance-templates.md). Use `docs/02-planning/WORK-BREAKDOWN-STRUCTURE.md` + `MILESTONES.md` with minimum `Milestone -> Epic -> Task` (+ `Subtask` when complex; never flat ad-hoc `Fase -> Task` tables on `Track 2`), define the 13-field bounded task schema, and state explicit `DoR` / `DoD` checklists.
- **Ontology & Business Logic Separation (`STD-EI-001` Intake Gate):** Pair narrative `docs/` with structured `<repo>/.ei/` + deterministically rendered `docs/ontology/` (`ONT-*`, `RULE-*`, `WF-*`) per [engineering-intelligence-standard.md](engineering-intelligence-standard.md). **Track 0 & `shared`/`external` repos (unless opted in):** skip `.ei/`. **Track 1 (`solo`):** optional/recommended. **Track 2 (`solo`, including greenfield repos without `.ei/` yet):** mandatory — run `ei init` at intake, map entities/business rules/workflows linked to DB/API/UI/tests, render `docs/ontology/` via `ei render-docs`, and pass `ei validate --strict` before milestone sign-off.
- **Optional Session Checkpoint (`LOG.md`):** Projects needing cross-session human continuity may keep a compact `LOG.md` inside the project repo using [session-log-template.md](../07-templates/project-docs/session-log-template.md) (milestones and resume points only; never duplicate `git log`).
- **Canonical Templates:** Use [07-templates/project-docs/](../07-templates/project-docs/) and `06-skills/engineering-standards/references/` for PRDs, TRDs, ADRs, Spec Deltas, Context Contracts, and Mermaid diagrams.
