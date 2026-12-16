---
id: PROP-2026-001
title: "Scale-Adaptive Agentic Workflow, Context Contracts, and Closed-Loop Self-Evaluation"
type: proposal
domain: governance
scope: global
status: validated
confidence: high
source_project: "cross-project-architecture-benchmark"
evidence:
  - "02-engineering-standards/documentation-and-kanban.md (STD-DOC-001)"
  - "09-context-engine/retrieval-policy.md"
  - "09-context-engine/evaluation-rubric.md"
  - "10-evaluation/baseline-validation-report.md"
  - "scripts/validate-memory.mjs"
  - "scripts/hooks/failure-collector.mjs"
  - "External benchmarks: icm-architect, dotagents, progressive-agents-md, OpenSpec, BMAD-METHOD, DYNO-SOFT/self-improving-loop"
related: [STD-DOC-001]
supersedes: null
created_at: 2026-12-16
updated_at: 2026-12-16
approved_by: user
tags: [agentic-engineering, sdlc, context-engineering, progressive-disclosure, spec-driven-development, self-evaluation, telemetry]
---

# Memory Change Proposal: Scale-Adaptive Agentic Workflow, Context Contracts, and Closed-Loop Self-Evaluation

## 1. Target Action & Affected Canonical Files
- **Action:** `Update` (Standards & Governance) + `Create` (Project Templates & Deterministic Scripts)
- **Target Canonical Path(s) *(awaiting explicit human approval)*:**
  - `C:\engineering-intelligence-home\01-agent-instructions\core\global-protocol.md`
  - `C:\engineering-intelligence-home\02-engineering-standards\documentation-and-kanban.md`
  - `C:\engineering-intelligence-home\09-context-engine\retrieval-policy.md`
  - `C:\engineering-intelligence-home\07-templates\project-docs\` (new `agents-router-template.md`, `context-contract-template.md`, `spec-delta-template.md`)
  - `C:\engineering-intelligence-home\scripts\validate-memory.mjs` (add relative Markdown link integrity check)
  - `C:\engineering-intelligence-home\scripts\aggregate-failures.mjs` (new cross-session failure aggregator + test-witness helper)

---

## 2. Rationale & Generalization Check
- **Why Needed:**
  1. Current SDLC rules apply uniform ceremony across trivial fixes, brownfield features, and greenfield systems, increasing **token overhead** and **process friction**.
  2. `validate-memory.mjs` validates YAML `related:` IDs but does not verify **relative Markdown link integrity** inside document bodies.
  3. `failure-collector.mjs` logs errors to isolated per-conversation `scratch/session_failures.jsonl` files without cross-session aggregation, **recurrence threshold detection**, or **test-witness** pre-completion verification.
- **Project-Specific Assumptions Removed:** Confirmed. All proposed tracks, templates, and telemetry schemas are domain-neutral and independent of any single project repository (`PRJ-001..009`).
- **Duplicate / Conflict Check:** Checked `04-memory/INDEX.md`, `05-error-intelligence/INDEX.md`, and `02-engineering-standards/INDEX.md`. Extends `STD-DOC-001` and `09-context-engine/` without contradicting `ponytail` (*Ladder of Laziness*), OWASP AISVS C5/C9/C10, or the *Human-Governed Learning* write gate.

---

## 3. Proposed Architecture & Changes (Official Agentic Engineering & SDLC Terms)

### 3.1 Scale-Adaptive Delivery Tracks & Workspace Archetypes (Requirement 1)

Classify every task at **Task Intake / Triage** into one of three **Risk-Based Delivery Tracks** instead of applying maximum governance by default:

| Delivery Track | Scope & Blast Radius | Required SDLC & Agentic Artifacts | Approval & Verification Gate |
| :--- | :--- | :--- | :--- |
| **Track 0: Fast-Lane / Hotfix** | Low blast radius (1–2 files, local refactor, utility script, typo/lint fix) | No PRD/TRD or change folder; inspect callers -> minimal patch | Execution Receipt (`exit code 0` on affected check/test); skip verbose mentorship block |
| **Track 1: Brownfield Feature (Spec-Delta)** | Medium complexity in existing repo (new endpoint/UI flow, multi-file feature) | **Specification-Driven Development (SDD)** via `changes/<change-id>/` (`proposal.md`, `spec-delta.md`, `tasks.md`) | **HITL Approval** before schema/API contract edits; archive change folder upon **Definition of Done (DoD)** |
| **Track 2: Full Greenfield / High-Risk System** | High complexity, new system, auth/payment/migration, or multi-persona work | Full `docs/01-foundation/` .. `05-operations/`, **ADRs**, **Hybrid Kanban**, Persona **Separation of Concerns** (`/pm`, `/fe`, `/be`, `/qa`) | Explicit phase gates (**DoR** -> Design Approval -> **1-Hop Blast-Radius** QA Sign-Off) |

For **Workspace Archetypes** (adapted from *Interpretable Context Methodology / ICM*):
- Classify each repository in `08-project-registry/` by archetype: **Software Codebase**, **Sequential Pipeline** (*Factory vs. Product* separation: immutable `_shared/` templates vs. per-run `output/`), or **Knowledge Bundle** (source corpus -> curated notes).
- Apply the **Structurization Ladder**: `Single Prompt -> Reusable Skill -> Structured Workspace`. Never scaffold speculative folders before a workflow repeats.

---

### 3.2 Context Engineering, Token Budgeting & Repository Hygiene (Requirement 2)

1. **Slim Context Router (`AGENTS.md`) + Scoped `.agents/` Library:**
   - Keep project-root `AGENTS.md` under `~60` lines (`< 1,000` tokens) strictly as a **Conditional Context Router** (identity, hard invariants, and pointer table).
   - Offload heavy context into `.agents/` (`rules/`, `context/`, `specs/`, `memory/`) loaded via **Just-in-Time (JIT) Progressive Disclosure**.
2. **Deterministic Context Contracts (`CONTEXT.md`) & Context Exclusion:**
   - Multi-stage pipelines and complex modules define a local `CONTEXT.md` specifying:
     - **Context Budget Target:** `<= 8,000` tokens per execution step (*prevent rather than compress* to avoid **Context Rot**).
     - **Working Inputs** (current run artifacts) vs. **Reference Inputs** (stable invariants).
     - **Explicit Context Exclusion (`Do NOT load:`):** paths excluded from the active step's context window.
3. **Single-Responsibility Document Purity & Link Verification:**
   - Enforce one **Document Function** per Markdown file (*Catalog/Index*, *Policy/Rule*, *Procedure/Runbook*, or *Record/Artifact*).
   - Extend `scripts/validate-memory.mjs` to parse relative Markdown links (`[label](relative/path.md)`) outside fenced code blocks and fail on broken targets (**Referential Integrity Check**).
4. **Conditional Output Verbosity:**
   - Restrict the mandatory 3-bullet `Engineering Insight` block in `global-protocol.md` to **Track 1–2**, **Architecture/Design**, **Incident RCA**, or explicit user mentorship requests—eliminating output token overhead on Track 0 tasks.

---

### 3.3 Requirements & Error Traceability (Requirement 3)

1. **Delta-Based Change Management (`changes/<change-id>/`):**
   - Instead of rewriting monolithic PRDs for every brownfield iteration, store bounded feature specs as **Spec Deltas** (`ADDED`, `MODIFIED`, `REMOVED` requirements with testable **WHEN/THEN Acceptance Scenarios**).
   - Upon verification (`DoD`), archive to `changes/archive/YYYY-MM-DD-<change-id>/` and update living specs—preserving end-to-end **Requirements Traceability** (`Proposal -> Spec Delta -> Tasks -> Verification Receipt -> Git Commit`).
2. **Disk-Backed Stage Verification (`check.md`):**
   - Sequential pipeline stages terminate at an explicit **Stage Gate** producing a machine- and human-readable `check.md` (`pass` or `fail: <reason>`), ensuring workspace state is inspectable purely from disk (**Cold-Start Walk Test**).

---

### 3.4 Closed-Loop Self-Evaluation & Continual Learning (Requirement 4)

All runtime enforcement remains **Zero-LLM-in-Hooks** (deterministic Node.js stdlib scripts only) to avoid token cost and **Hook Recursion**:

1. **Pre-Completion Verification Gate (*Test-Witness Pattern*):**
   - Record successful test/build/lint runs (`exit code 0`, command, timestamp, workspace) in session scratch state so completion checks can verify **Evidence-Only Completion** (*executed vs. claimed*) before marking tasks `Done`.
2. **Cross-Session Failure Aggregation & Promotion Threshold:**
   - Add `scripts/aggregate-failures.mjs` to scan session `scratch/session_failures.jsonl` logs across recent sessions, normalize error signatures (keeping AISVS C5 secret redaction), and flag **Recurring Patterns (`count >= 2–3`)** for **5-Whys Root Cause Analysis (RCA)** via `incident-rca`.
   - Candidate rules drafted from recurring failures remain `status: validated` (**Untrusted Agent-Written Memory**) in `11-change-management/proposals/` until explicit **HITL Approval**.
3. **Rule/Skill Telemetry & Silent Degradation Audit:**
   - Maintain a lightweight append-only audit log (`10-evaluation/telemetry.jsonl` or local counter) tracking skill/prevention-rule invocations, human overrides, and recurrence events (`not retrieved` | `too vague` | `wrong trigger` | `ignored` | `environment changed`) per `09-context-engine/evaluation-rubric.md`.
   - Trigger a periodic **Memory Hygiene & Degradation Audit** (e.g., every 7 days or N sessions) to deprecate (`supersedes:`) stale rules and prune dead references.

---

## 4. Phased Implementation Plan (Pending Approval)

1. **Phase A (Standards & Templates):** Update `STD-DOC-001`, `global-protocol.md`, and `retrieval-policy.md` with Delivery Tracks (0/1/2) and Conditional Output Verbosity; add templates (`agents-router`, `context-contract`, `spec-delta`) to `07-templates/project-docs/`.
2. **Phase B (Deterministic Validation & Aggregation):** Extend `scripts/validate-memory.mjs` with relative Markdown link checks and add `scripts/aggregate-failures.mjs` + unit tests in `scripts/test-home-system.mjs`.
3. **Phase C (Verification & Walk Test):** Run `validate-memory.mjs`, `build-indexes.mjs --check`, `node --test scripts/test-home-system.mjs`, and verify Track 0/1/2 routing on a live workspace.
