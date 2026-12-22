---
id: PROP-2026-005
title: "Close Track 2 Ontology & Business Logic Intake Gate Loophole"
type: proposal
domain: governance
scope: global
status: validated
confidence: high
source_project: petty-cash-tracker
evidence:
  - "02-engineering-standards/engineering-intelligence-standard.md (already mandates .ei/ + ei validate --strict on Track 2)"
  - "C:/Users/USER/.gemini/config/rules/home-standards-router.md (missing ontology/knowledge graph/business logic triggers)"
  - "02-engineering-standards/documentation-and-kanban.md (missing STD-EI-001 Track 2 intake link)"
  - "01-agent-instructions/core/global-protocol.md (circular 'when .ei/ exists' wording skipped greenfield Track 2 repos)"
  - "06-skills/pm/SKILL.md (missing mandatory Track 2 ei init + ei validate --strict gate)"
related: [STD-EI-001, STD-DOC-001, PROP-2026-004]
supersedes: null
created_at: 2026-12-22
updated_at: 2026-12-22
approved_by: user
tags: [governance, ontology, knowledge-graph, business-logic, track-2, router]
---

# Memory Change Proposal: Close Track 2 Ontology & Business Logic Intake Gate Loophole

## 1. Target Action & Affected Canonical Files
- **Action:** `Update` (approved by user on 2026-12-22)
- **Target Canonical Path(s):**
  - `C:\Users\USER\.gemini\config\rules\home-standards-router.md`
  - `02-engineering-standards/documentation-and-kanban.md`
  - `01-agent-instructions/core/global-protocol.md`
  - `06-skills/pm/SKILL.md`

## 2. Rationale & Generalization Check
- **Why Needed:** On a new greenfield `Track 2` project (`petty-cash-tracker`), the agent skipped initializing `.ei/` and `docs/ontology/` even though `STD-EI-001` already mandates `.ei/` and `ei validate --strict` for `Track 2`.
  - Root cause: entry-point routers and protocol wording checked only `"when .ei/ exists"`, creating a chicken-and-egg loophole for brand-new repos where `.ei/` has not been created yet.
- **Project-Specific Assumptions Removed:** Applies generally to all future `Track 1–2` projects routed through Home Repo; contains zero project-specific logic or PII.

## 3. Verification Plan
- Run `node scripts/validate-memory.mjs` inside `C:\engineering-intelligence-home` and confirm `exit code 0` with zero broken links.
