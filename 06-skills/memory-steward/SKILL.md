---
name: memory-steward
description: >-
  Retrieves progressive context from C:\engineering-intelligence-home, routes /learn
  updates into governed proposals, and audits memory quality/conflicts. Use when
  retrieving cross-project knowledge, running /learn, or proposing global rule updates.
  Don't use for project-only task tracking (use GitHub Issues or project docs).
---

# Memory Steward (`C:\engineering-intelligence-home`)

Governed interface between any active project workspace and the Persistent Engineering Intelligence Home Repository.

## 1. Progressive Retrieval Workflow (Read-Only)
1. **Level 1:** Read `C:\engineering-intelligence-home\08-project-registry\INDEX.md`, `05-error-intelligence\INDEX.md`, and `02-engineering-standards\INDEX.md`.
2. **Level 2:** Open only the domain standard or `PREV-*` file matching the active task's domain and stack.
3. **Level 3–4:** Inspect specific `INC-*`, `LESSON-*`, or `PAT-*` files only when directly applicable. Check `status: validated` and `applicability:` before applying across projects.

## 2. Proposal & `/learn` Redirection Workflow
When `/learn` is invoked or a cross-project lesson emerges:
1. Search `05-error-intelligence/INDEX.md` and `04-memory/INDEX.md` for duplicates or contradictions.
2. Strip project-specific names, credentials, tokens, and PII.
3. Draft a proposal in `C:\engineering-intelligence-home\11-change-management\proposals\PROP-YYYY-NNN-<slug>.md` using `07-templates\memory-proposal-template.md` (`status: proposed`).
4. Run `node C:\engineering-intelligence-home\scripts\validate-memory.mjs`.
5. **Pause and wait for explicit human approval** before promoting to canonical `02..06` directories.
