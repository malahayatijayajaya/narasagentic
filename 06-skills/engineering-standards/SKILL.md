---
name: engineering-standards
description: >-
  Canonical engineering standards for future projects: scale-proportional documentation
  architecture (01-foundation to 05-operations), Hybrid Kanban project management,
  Git/PR governance, global coding standards, technology stack policy, and domain-neutral templates.
  Use when initializing a project, planning work, writing specs/architecture docs, or checking governance.
disable-model-invocation: false
---

# Global Engineering Standards (Canonical Source of Truth)

This skill is the single canonical source of truth for project structure, documentation, project management, Git workflow, coding standards, and technology selection across future projects.

## Core Rule: Scale-Proportional Simplicity & Scalability

- **Default to lean simplicity and clean scalability.** Do not create empty folders, boilerplate docs, or premature abstractions just to match a reference tree.
- **Grow documentation and architecture with actual project complexity.** Combine related files on small projects; split into full `01..05` folders only when module count, team size, compliance, concurrency, or operational risk justifies it.
- **Legacy & Shared / Guest Repo Mode:** Apply these standards to **`ownership: solo` new/future projects**. In existing repos with established conventions — and strictly in **`ownership: shared | external` team repos** — follow the host repo's structure, code/DB style (*Mirror Nearest Neighbor*), and docs convention without creating unsolicited `.ei/`, `docs/01..05/`, `changes/`, `LOG.md`, or `AGENTS.md` files (keep personal artifacts in `~/.gemini/agent-overlays/<repo-slug>/` or `.git/info/exclude`).

---

## Progressive Disclosure References

Load only the reference needed for the active task:

| When you are... | Read this reference |
| :--- | :--- |
| Designing or auditing `docs/01..05`, writing ADRs, or adapting doc structure to scale | [references/documentation-standard.md](references/documentation-standard.md) |
| Planning epics/tasks, setting up Kanban, DoR/DoD, or issue trackers | [references/project-management.md](references/project-management.md) |
| Setting up branches, PR rules, coding conventions, or linters/CI checks | [references/git-and-coding-standards.md](references/git-and-coding-standards.md) |
| Initializing a new project or selecting a technology stack | [references/project-initialization.md](references/project-initialization.md) |

---

## Domain-Neutral Templates

| Document Scope | Template File |
| :--- | :--- |
| Product Requirements (`PRD.md`) | [templates/prd-template.md](templates/prd-template.md) |
| Technical Requirements (`TRD.md`) | [templates/trd-template.md](templates/trd-template.md) |
| Frontend Foundation (`UI-DESIGN-SYSTEM`, `UX-INTERACTION`, `FRONTEND-ARCH`, `CODE-DESIGN`) | [templates/foundation-frontend-templates.md](templates/foundation-frontend-templates.md) |
| Backend Foundation (`SYSTEM-ARCH`, `DATABASE-DESIGN`, `API-DESIGN`, `CODE-DESIGN`) | [templates/foundation-backend-templates.md](templates/foundation-backend-templates.md) |
| Shared Coding Standards (`GLOBAL-CODING-STANDARDS.md`) | [templates/global-coding-standards-template.md](templates/global-coding-standards-template.md) |
| Planning & Governance (`02-planning/*`, `03-engineering-governance/*`) | [templates/planning-and-governance-templates.md](templates/planning-and-governance-templates.md) |
| Module Spec, Operations & ADR (`04-specifications/*`, `05-operations/*`, `ADR`) | [templates/module-spec-and-operations-templates.md](templates/module-spec-and-operations-templates.md) |
| Architecture Diagrams (Mermaid + SVG rules) | [templates/diagram-standards.md](templates/diagram-standards.md) |
