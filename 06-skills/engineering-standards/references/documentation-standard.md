# Documentation Standard & Architecture

## 1. Scale-Proportional Adaptation Rule

Prioritize **lean simplicity and clean scalability** at every stage. Expand documentation and architectural boundaries only when real project conditions demand it:

| Project Scale | Documentation Layout | When to Expand |
| :--- | :--- | :--- |
| **Small / Prototype / Utility** | `README.md`, `docs/01-foundation/PRD.md` + `TRD.md` (combined if tiny), `CHANGELOG.md` | Split `frontend/` and `backend/` docs once UI/API contracts grow beyond one screen/service. |
| **Medium / Standard Product** | `01-foundation/` (core files), `02-planning/` (lightweight roadmap/milestones), `03-engineering-governance/` (combined or core workflow + PR rules), `.github/`, `README.md`, `CONTRIBUTING.md`, `CHANGELOG.md` | Add `04-specifications/[MODULE]/` only for complex multi-step business modules or workflows. |
| **Large / Multi-Team / Regulated** | Full `01-foundation/` through `05-operations/` tree + ADRs + module specs | Triggered by strict security/compliance, high concurrency, multi-team boundaries, or SLA handover. |

Never create empty placeholder files or folders.

---

## 2. Reference Project Tree (Default Starting Point)

```text
project-root/
├── docs/
│   ├── 01-foundation/
│   │   ├── PRD.md
│   │   ├── TRD.md
│   │   ├── frontend/
│   │   │   ├── UI-DESIGN-SYSTEM.md
│   │   │   ├── UX-INTERACTION-DESIGN.md
│   │   │   ├── FRONTEND-ARCHITECTURE.md
│   │   │   └── CODE-DESIGN.md
│   │   ├── backend/
│   │   │   ├── SYSTEM-ARCHITECTURE.md
│   │   │   ├── DATABASE-DESIGN.md
│   │   │   ├── API-DESIGN.md
│   │   │   └── CODE-DESIGN.md
│   │   └── shared/
│   │       └── GLOBAL-CODING-STANDARDS.md
│   ├── 02-planning/
│   │   ├── PROJECT-ROADMAP.md
│   │   ├── WORK-BREAKDOWN-STRUCTURE.md
│   │   └── MILESTONES.md
│   ├── 03-engineering-governance/
│   │   ├── DEVELOPMENT-WORKFLOW.md
│   │   ├── TASK-GOVERNANCE.md
│   │   ├── BRANCHING-AND-PR-POLICY.md
│   │   └── CODE-REVIEW-AND-QUALITY.md
│   ├── 04-specifications/
│   │   └── [PROJECT-MODULES]/
│   │       ├── MODULE-SPECIFICATION.md
│   │       └── workflows/
│   └── 05-operations/
│       ├── DEPLOYMENT-AND-ENVIRONMENT.md
│       ├── MAINTENANCE-AND-MONITORING.md
│       └── HANDOVER.md
├── .github/
│   ├── ISSUE_TEMPLATE/
│   ├── PULL_REQUEST_TEMPLATE.md
│   └── workflows/
├── src/
├── tests/
├── README.md
├── CONTRIBUTING.md
└── CHANGELOG.md
```

---

## 3. Document Responsibilities

### 01-foundation
- **PRD.md:** Product vision, business problem, target users, functional requirements, scope boundaries, and success criteria.
- **TRD.md:** Technical requirements, constraints, performance, security, scalability, availability, and external integrations.
- **frontend/UI-DESIGN-SYSTEM.md:** Visual tokens, colors, typography, sizing, spacing, components, layout, and responsive rules.
- **frontend/UX-INTERACTION-DESIGN.md:** User flows, interaction patterns, motion/transitions, feedback, loading, empty, and error states.
- **frontend/FRONTEND-ARCHITECTURE.md:** Routing, feature organization, state management, API client integration, and performance.
- **frontend/CODE-DESIGN.md:** Frontend folder layout, component boundaries, hooks/functions, and implementation conventions.
- **backend/SYSTEM-ARCHITECTURE.md:** Module boundaries, inter-module communication, security boundaries, and runtime infrastructure.
- **backend/DATABASE-DESIGN.md:** ERD, tables/collections, relationships, constraints, indexing, and migration strategy.
- **backend/API-DESIGN.md:** Endpoints, HTTP methods, request/response schemas, validation, authn/authz, and error taxonomy.
- **backend/CODE-DESIGN.md:** Backend folder structure (`src/features/<feature>/`, `shared/`, `infrastructure/`), layer roles, patterns, and conventions.
- **shared/GLOBAL-CODING-STANDARDS.md:** Cross-project naming, formatting, readability, function design, import/export rules, and quality gates.

### 02-planning
- **PROJECT-ROADMAP.md:** Direction, phases, and sequencing.
- **WORK-BREAKDOWN-STRUCTURE.md:** Hierarchical decomposition of deliverables.
- **MILESTONES.md:** Major targets, deliverables, and completion criteria.

### 03-engineering-governance
- **DEVELOPMENT-WORKFLOW.md:** End-to-end engineering lifecycle.
- **TASK-GOVERNANCE.md:** Work hierarchy, bounded task schema, Kanban states, ownership, DoR, DoD, and AI task rules.
- **BRANCHING-AND-PR-POLICY.md:** Branch naming, PR template/rules, commit style, merge policy, and branch protection.
- **CODE-REVIEW-AND-QUALITY.md:** Review depth, automated tests, static analysis, and release quality gates.

### 04-specifications & 05-operations
- **04-specifications/[MODULE]/:** Detailed module specs and workflows, created only when complexity warrants them.
- **05-operations/:** Deployment, env config, monitoring/maintenance, and handover runbooks.

---

## 4. Documentation Quality & Change Management

1. **One Primary Source of Truth:** Never duplicate the same specification across two documents; link instead.
2. **Zero Contradictions:** Update affected specs whenever approved code changes behavior.
3. **Consistent Terminology:** Use the exact domain terms defined in `PRD.md` across code, tests, and docs.
4. **Architecture Decision Records (ADR):** Store under `docs/01-foundation/decisions/` (or `docs/adr/`) **only** for meaningful architectural decisions requiring permanent rationale (stack choice, auth model, database engine, major pattern). Do not write ADRs for trivial choices.
5. **No Unnecessary File Sprawl:** Add sections to an existing relevant doc before creating a new file.
