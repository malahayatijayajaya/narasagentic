---
id: STD-EI-001
title: Evidence-Based Engineering Intelligence Standard (Ontology, Graph, RAG & Integrity)
type: standard
domain: governance
scope: global
status: validated
confidence: high
source_project: global-standards
evidence:
  - "07-templates/engineering-intelligence/ei-config.template.json"
  - "scripts/ei/cli.mjs"
related: [STD-DOC-001, STD-BE-001, STD-QA-001]
supersedes: null
created_at: 2026-12-21
updated_at: 2026-12-21
approved_by: user
tags: [ontology, knowledge-graph, rag, integrity, drift, sdlc]
---

# Engineering Intelligence Standard (`STD-EI-001`)

Reusable, project-agnostic standard enabling AI agents and humans to share verified understanding of business semantics, technical architecture, workflows, data lineage, and integrity constraints across any repository.

## 1. Four-Document Model (Human + AI, Zero Double Maintenance)

| Audience | Traditional SDLC | Ontology & System Semantics |
| :--- | :--- | :--- |
| **Human** | `docs/` (`PRD`, `TRD`, `SYSTEM-ARCHITECTURE`, `DATABASE-DESIGN`, `API-DESIGN`, `CODE-DESIGN`, `ADR`, `spec-delta`, `LOG.md`) | `docs/ontology/` (rendered deterministically from `.ei/` via `ei render-docs`: glossary, entities, business rules, Mermaid workflows, lineage mapping, conflicts/unknowns) |
| **AI & CI** | Slim `AGENTS.md` router (`< 60` lines) + `changes/<id>/` + `.agents/` | `<repo>/.ei/` (`ontology/*.json`, `workflows/*.json`, `graph/{nodes,edges}.jsonl`, `baseline/snapshot.json`, `cache/index.json`) |

- **Single Source of Truth:** Narrative intent lives in `docs/` (linking IDs like `ONT-*`, `RULE-*`, `WF-*`). Structured semantics live in `<repo>/.ei/`. Human-readable `docs/ontology/*.md` is generated deterministically from `.ei/` so it never drifts.
- **Strict Project Isolation:** Home Repo stores global schemas, standards, and `scripts/ei/` engines only. Project-specific business entities, schemas, rules, and workflows live strictly inside `<repo>/.ei/` and must carry a matching `project_id`. Never mix `.ei/` data across repositories.

## 2. Epistemic Status & Three-Behavior Separation

Every knowledge item must carry: `id`, `project_id`, `type`, `source_refs[]` (`path`, `sha256`, `lines`), `knowledge_status`, `verification_status`, `provenance`, `version`, and `updated_at`.

- **`knowledge_status`:** `confirmed` | `inferred` | `proposed` | `unknown` | `deprecated`
- **`verification_status`:** `verified` | `unverified` | `stale` | `conflicted`
- **Three Behaviors:** Separate `intended` (business rule/ADR), `actual` (implemented code/schema), and `verified` (passing tests/evidence). Discrepancies MUST be reported rather than silently overwriting `intended`.
- **Zero-Assumption Rule:** Missing business definitions are recorded as `unknown`, never invented.

## 3. Workflow Integration & Runtime Constraint

- **Pure Node.js `v24+` stdlib:** Zero external npm/Python dependencies (`INC-2026-002` / `PREV-002`). All ontology, workflow, knowledge graph, and retrieval data live natively inside `<repo>/.ei/`.
- **Track Proportionality:**
  - **Track 0:** Quick lookup (`ei retrieve --budget 2000`) when touching shared files.
  - **Track 1–2:** Run `ei retrieve` + `ei impact` before design/Spec-Delta; attach compact EI Impact Summary to approval proposal; run `ei validate` after changes; run `ei update` + `ei render-docs` before closing.
- **Human-Readable Failure Reports:** Every integrity failure/warning must explain (1) *what* failed, (2) *why it matters to business/system*, and (3) *concrete action to resolve*.
- **Default Strictness & Enforcement Matrix:**
  - **Track 0 (simple utility/hotfix):** Skip `.ei/` completely (do not generate empty ontology or graphs).
  - **Track 1 (standard brownfield):** `.ei/` is optional/recommended; `ei validate` exits `1` on hard integrity errors (`CONTRADICTING_KNOWLEDGE`, `WORKFLOW_BYPASS`, `DUPLICATE_SOURCE_OF_TRUTH`, `CROSS_PROJECT_LEAK`, `BROKEN_GRAPH_EDGE`, `INVALID_JSON_SYNTAX`) and warns on `stale`/`unknown`/`BROKEN_INFERRED_EDGE`.
  - **Track 2 (complex, money/auth/multi-module/approval):** `.ei/` is **mandatory**; run `ei validate --strict` before milestone sign-off so `unknown`, `stale`, unverified rules, and doc drift must be resolved or explicitly waived by the human.
