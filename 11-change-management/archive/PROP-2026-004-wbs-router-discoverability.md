---
id: PROP-2026-004
title: "Close WBS & Project Planning Router Discoverability Gaps"
type: proposal
domain: governance
scope: global
status: validated
confidence: high
source_project: petty-cash-tracker
evidence:
  - "C:/Users/USER/.gemini/config/rules/home-standards-router.md (missing WBS/planning/milestone/task triggers)"
  - "02-engineering-standards/INDEX.md (generic folder link only, missing direct links to planning templates & PM reference)"
  - "02-engineering-standards/documentation-and-kanban.md (missing WBS hierarchy, 13-field bounded task schema, and direct template links)"
  - "06-skills/pm/SKILL.md ('skipping unneeded levels' lacked minimum Track 2 floor)"
related: [STD-DOC-001]
supersedes: null
created_at: 2026-12-22
updated_at: 2026-12-22
approved_by: user
tags: [governance, wbs, milestones, router, index, progressive-retrieval]
---

# Memory Change Proposal: Close WBS & Project Planning Router Discoverability Gaps

## 1. Target Action & Affected Canonical Files
- **Action:** `Update` (approved by user on 2026-12-22)
- **Target Canonical Path(s):**
  - `C:\Users\USER\.gemini\config\rules\home-standards-router.md`
  - `02-engineering-standards/INDEX.md`
  - `02-engineering-standards/documentation-and-kanban.md`
  - `06-skills/pm/SKILL.md`

## 2. Rationale & Generalization Check
- **Why Needed:** On a new `Track 2` project (`petty-cash-tracker`), the agent generated a flat 1-level `Fase -> Task` table (`WBS.md`) instead of the canonical `Milestone -> Epic -> Task -> Subtask` hierarchy, `MILESTONES.md`, `WORK-BREAKDOWN-STRUCTURE.md`, and 13-field bounded task schema.
  - Root causes found in the routing chain:
    1. `home-standards-router.md` trigger description omitted `WBS`, `planning`, `milestones`, `epics`, `task breakdown`, and `roadmaps`.
    2. `02-engineering-standards/INDEX.md` linked only to the generic folder `07-templates/project-docs/` rather than naming `planning-and-governance-templates.md` and `references/project-management.md`.
    3. `02-engineering-standards/documentation-and-kanban.md` omitted the canonical WBS hierarchy, canonical filenames, 13-field bounded task requirement, and direct links to the two reference files.
    4. `06-skills/pm/SKILL.md` stated `"skipping unneeded levels"` without specifying a minimum floor (`Milestone -> Epic -> Task`) for `Track 2` projects.
- **Project-Specific Assumptions Removed:** Fix applies to all future `Track 1–2` projects routed through Home Repo; contains zero project-specific logic or PII.

## 3. Verification Plan
- Run `node scripts/validate-memory.mjs` inside `C:\engineering-intelligence-home` and confirm `exit code 0` with zero broken links.
