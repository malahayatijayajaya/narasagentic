# Planning & Engineering Governance Templates (`02-planning/` & `03-engineering-governance/`)

*(Adapt to project scale: combine into one planning doc and one workflow doc for small projects.)*

---

## A. `02-planning/PROJECT-ROADMAP.md`
1. **Strategic Phases:** [Phase 1 (MVP), Phase 2 (Core Expansion), Phase 3 (Hardening/Scale)]
2. **Sequencing & Dependencies:** [What unlocks what]
3. **Key Risks & Mitigations:** [Technical, integration, or scope risks]

## B. `02-planning/WORK-BREAKDOWN-STRUCTURE.md`
Use only required hierarchy levels (`Milestone -> Epic -> Feature -> User Story -> Task`):
- **Milestone 1 — [Name]:**
  - **Epic 1.1:** [Bounded deliverable]
    - **Task [ID]:** [Bounded objective, owner role, dependencies]

## C. `02-planning/MILESTONES.md`
| Milestone | Target Deliverables | Completion Criteria | Status |
| :--- | :--- | :--- | :--- |
| M1: [Name] | [Deliverables] | [Measurable criteria] | [Planned / Active / Done] |

---

## D. `03-engineering-governance/DEVELOPMENT-WORKFLOW.md`
- **Lifecycle:** Planning -> WBS -> Task Creation -> Assignment -> Doc Review -> Implementation Plan -> User Approval -> Development -> Testing -> PR -> Review -> Verification -> Merge -> Release -> Doc Sync.
- **3 Sources of Truth:** Task Activity (GitHub Issues/Projects, Linear, or Jira), Development Activity (Git branches/PRs), Verification Activity (CI/test/build runs).

## E. `03-engineering-governance/TASK-GOVERNANCE.md`
- **Kanban States:** `Backlog -> Ready -> In Progress -> In Review -> In Verification -> Done` (+ `Blocked`).
- **Task Schema:** ID, Title, Objective, Scope, Out of Scope, Dependencies, Constraints, Deliverables, Acceptance Criteria, Verification Method, Priority, Assignee, Estimate (optional), Related Docs.
- **Definition of Ready (DoR) & Definition of Done (DoD):** Explicit gate checklists before start and before `Done`.

## F. `03-engineering-governance/BRANCHING-AND-PR-POLICY.md`
- **Branches:** `main` (protected), `feature/TASK-ID-desc`, `fix/TASK-ID-desc`, `refactor/TASK-ID-desc`, `docs/TASK-ID-desc`.
- **PR Rules:** Link Task ID, state Objective + Scope, require green CI/tests (`exit code 0`), require technical review for security/auth/DB/architecture changes.

## G. `03-engineering-governance/CODE-REVIEW-AND-QUALITY.md`
- **Automated Checks:** Format, lint, static/type check, unit + integration tests.
- **Review Focus:** Correctness, security/authz boundaries, modularity (`src/features/`), test coverage, and zero bloat (`ponytail`).
