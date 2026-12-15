# Project Management & Development Workflow Standard

## 1. Methodology: Lightweight Hybrid Kanban

Default to **Hybrid Kanban** instead of heavy Scrum ceremonies unless a project explicitly requires sprints:
- **Kanban** for daily task execution and WIP control.
- **Milestones** for release progress tracking.
- **WBS** for work decomposition.
- **Lightweight weekly planning** and **continuous delivery/verification**.

---

## 2. Work Hierarchy (Use Only Needed Levels)

```text
Project -> Milestone -> Epic -> Feature -> User Story -> Task -> Subtask
```

Avoid unnecessary nesting on small or medium projects.

---

## 3. Bounded Task Requirements

Every actionable task must define:
- **Task ID** and **Title**
- **Objective** (single bounded outcome; never "build entire module")
- **Scope** and **Out of Scope**
- **Dependencies** and **Constraints**
- **Deliverables** and **Acceptance Criteria**
- **Verification Method** (tests, checks, or manual evidence)
- **Priority**, **Assignee**, optional **Estimate**, and **Related Docs/Requirements**

---

## 4. Task Lifecycle, DoR & DoD

```text
Backlog -> Ready -> In Progress -> In Review -> In Verification -> Done
                                        \-> Blocked (records blocker & owner)
```

- **Definition of Ready (DoR):** Clear objective, bounded scope, testable acceptance criteria, understood dependencies, assigned priority and owner.
- **Definition of Done (DoD):** Implementation complete, acceptance criteria met, relevant tests and CI checks pass (`exit code 0`), code review complete, affected docs updated, zero unresolved blockers.

---

## 5. Source of Truth & Activity Tracking

Do **not** maintain a shared Markdown backlog as the primary source of truth for dynamic task status, and do **not** write daily Markdown work logs.

Use three distinct sources of truth:
1. **Task Activity:** Project management platform (default for GitHub repos: **GitHub Issues** + **GitHub Projects**; or **Linear** / **Jira** if already adopted). Check which platform is actually configured before assuming.
2. **Development Activity:** Git branches, commits, pull requests, review threads, and merge history.
3. **Verification Activity:** Automated test output, build logs, CI/CD runs (`GitHub Actions`), and deployment status.

*(If working offline or in a local-only repo without an issue tracker, track current session steps cleanly via the platform's task tool or a minimal scoped checklist without duplicating Git history.)*

---

## 6. End-to-End Development Lifecycle

```text
Project Planning -> Work Breakdown -> Task Creation -> Task Assignment
-> Requirement & Doc Review -> Implementation Planning -> User Approval
-> Development -> Testing -> Pull Request -> Code Review
-> Verification -> Merge -> Release -> Documentation Synchronization
```
