<div align="center">

<img src="assets/narasagentic-banner.jpg" alt="NarasAgentic — Persistent Engineering Intelligence for AI Coding Agents" width="100%" />

<br /><br />

# NarasAgentic v2.0

**A Filesystem-First Persistent Memory, Scale-Adaptive SDLC Governance, and Mutation-Verified Runtime Harness for AI Coding Agents**

<p>
  <a href="scripts/self-eval.mjs">
    <img src="https://img.shields.io/badge/Self--Eval-10%2F10%20Tests%20%C2%B7%205%2F5%20Mutants-15803d.svg?style=flat" alt="Self-Eval: 10/10 Tests and 5/5 Mutants" />
  </a>
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-0d9488.svg?style=flat" alt="License: MIT" />
  </a>
  <a href="CITATION.cff">
    <img src="https://img.shields.io/badge/Citation-CITATION.cff-4338ca.svg?style=flat" alt="Citation File Format" />
  </a>
  <img src="https://img.shields.io/badge/Node.js-%E2%89%A5%2018-334155.svg?style=flat&logo=node.js&logoColor=white" alt="Node.js >= 18" />
  <a href=".github/ci-workflow.example.yml">
    <img src="https://img.shields.io/badge/CI%20Template-Ubuntu%20%2B%20Windows-2563eb.svg?style=flat&logo=githubactions&logoColor=white" alt="CI Template: Ubuntu + Windows" />
  </a>
</p>

<p>
  <a href="#3-system-architecture"><img src="assets/tags/architecture.svg" alt="Architecture: Filesystem-First" /></a>
  <a href="#4-scale-adaptive-sdlc--delivery-tracks"><img src="assets/tags/delivery-tracks.svg" alt="Delivery Tracks: 0, 1, 2" /></a>
  <a href="09-context-engine/retrieval-policy.md"><img src="assets/tags/context-budget.svg" alt="Context Budget <= 8,000 Tokens" /></a>
  <a href="01-agent-instructions/core/global-protocol.md"><img src="assets/tags/security.svg" alt="OWASP AISVS C5 C9 C10" /></a>
  <a href="#6-empirical-verification--mutation-testing"><img src="assets/tags/mutation-testing.svg" alt="Mutation Eval: 5/5 Killed" /></a>
  <a href="scripts/setup.mjs"><img src="assets/tags/zero-deps.svg" alt="Runtime: Node.js Stdlib" /></a>
</p>

<p>
  <a href="#1-abstract">Abstract</a> ·
  <a href="#2-comparative-framework-matrix">Comparison</a> ·
  <a href="#3-system-architecture">Architecture</a> ·
  <a href="#4-scale-adaptive-sdlc--delivery-tracks">Delivery Tracks</a> ·
  <a href="#5-deterministic-runtime-harness">Hooks</a> ·
  <a href="#6-empirical-verification--mutation-testing">Self-Evaluation</a> ·
  <a href="#7-reproducible-quickstart-2-minutes">Quickstart</a> ·
  <a href="#9-governance-privacy--citation">Citation</a>
</p>

</div>

---

> [!IMPORTANT]
> **Portable Public Distribution:** Every template, registry entry, hook script, and incident record in this repository uses relative paths (`{{HOME_REPO_PATH}}`, `path.resolve`, `os.homedir()`) and synthetic identifiers. Personal workspace directories and API credentials are excluded and verified against OWASP AISVS C5 checks.

## 1. Abstract

Autonomous coding agents operating across multi-repository workspaces exhibit three structural failure modes:

1. **Stateless Amnesia:** Lessons learned, architectural decision records (ADRs), and recurring platform bugs vanish when a conversation terminates or switches repositories.
2. **Context Rot & Ceremony Bloat:** Loading monolithic global prompts (`AGENTS.md` / `CLAUDE.md`) degrades attention allocation, while forcing full waterfall artifacts onto trivial hotfixes wastes output tokens.
3. **Unverified Completion Claims:** Without deterministic runtime enforcement, agents can overlook modified files, silently drift out of context budgets, or hallucinate verification passes.

**NarasAgentic** operationalizes a **Filesystem-First Persistent Context & Memory Architecture** (`00`–`11`) coupled with a thin platform adapter (`adapter/antigravity/`) and deterministic Node.js stdlib runtime hooks (`scripts/hooks/`). Rather than introducing brittle vector databases or token-consuming LLM-in-hook loops, governance rules, episodic memories, progressive retrieval policies, and fault-injection verification live as version-controlled, human-governed Markdown and zero-dependency Node.js artifacts.

---

## 2. Comparative Framework Matrix

| Architectural Property | Ad-Hoc Prompting | Flat Root `AGENTS.md` | **NarasAgentic v2.0** |
| :--- | :---: | :---: | :---: |
| **Cross-Project Institutional Memory** (`03`–`05`) | ❌ Ephemeral | ⚠️ Project-bound only | ✅ Canonical SoT + thin adapter |
| **4-Level Progressive Disclosure** (`<= 8,000` tok/step) | ❌ Unbounded | ❌ Monolithic preload | ✅ `INDEX.md` -> JIT + `Do NOT load:` |
| **Scale-Adaptive Delivery Tracks (`Track 0 / 1 / 2`)** | ❌ None | ❌ Fixed ceremony | ✅ Hotfix / Spec-Delta / Full SDLC |
| **Human-Governed Learning Gate** | ❌ Implicit | ❌ Manual copy-paste | ✅ `proposals/` -> HITL -> `archive/` |
| **Live Context Pressure Proof** (disk bytes + steps) | ❌ None | ❌ None | ✅ `PreInvocation` debounced alert |
| **Pre-Completion Test-Witness Gate** | ❌ Self-reported | ❌ Self-reported | ✅ `PostToolUse` + `Stop` gate |
| **Mutation-Tested Verification Harness** | ❌ None | ❌ Manual lint | ✅ 5-Mutant Fault Injection (`100%`) |
| **OWASP AISVS Hygiene & Secret Redaction** | ❌ Unchecked | ❌ Manual | ✅ `write-guard` + `failure-collector` |

---

## 3. System Architecture

NarasAgentic enforces a strict separation between the **Thin Runtime Adapter** (installed into `~/.gemini/config/` via `setup.mjs`), the **Workspace Project Repo** (application code, PRDs, Spec-Deltas), and the **Canonical Home Repository** (immutable standards, memory indexes, and error intelligence).

```mermaid
flowchart LR
    subgraph WS["Project Workspace (App Code · Spec-Deltas)"]
        Router["Slim AGENTS.md (&lt; 60 lines)"]
        Delta["changes/&lt;id&gt;/ · CONTEXT.md"]
    end

    subgraph AD["Thin Runtime Adapter (~/.gemini/config/)"]
        Global["AGENTS.md + 4 Personas"]
        Hooks["Deterministic Node.js Hooks"]
    end

    subgraph HR["NarasAgentic Home Repository (Canonical SoT)"]
        L1["Level 1: INDEX.md Maps"]
        L2["Level 2–4: Standards · Patterns · RCA"]
        Prop["11-change-management/proposals/"]
        Eval["self-eval.mjs (Unit + 5 Mutants)"]
    end

    Router -->|JIT Route| L1
    Global --> Hooks
    Hooks -->|SessionStart / PreInvocation| Router
    Hooks -->|PreToolUse Guard| HR
    L1 -->|Relevant Domain Only| L2
    Hooks -->|2+ Cross-Session Failures| Prop
    Prop -->|Explicit Human Approval| L2
    HR --> Eval
```

### Core Memory Taxonomy (Cognitive Triad)

| Memory Class | Repository Store | Lifecycle & Update Mechanism |
| :--- | :--- | :--- |
| **Declarative** | [04-memory/declarative/](04-memory/INDEX.md) | Verifiable environment/runtime facts (`MEM-*`); updated via RFC proposal |
| **Procedural** | [06-skills/](04-memory/procedural/README.md) (`20` skills) | Executable workflows & playbooks wired via `skills.json` |
| **Episodic & Error RCA** | [05-error-intelligence/](05-error-intelligence/INDEX.md) | Sanitized incidents (`INC-*`), 5-Whys lessons, and active prevention rules (`PREV-*`) |

---

## 4. Scale-Adaptive SDLC & Delivery Tracks

To prevent unnecessary ceremony on trivial edits while preserving rigor on high-risk systems, every task is triaged at intake into one of three **Risk-Based Delivery Tracks** ([global-protocol.md](01-agent-instructions/core/global-protocol.md)):

```mermaid
flowchart TD
    Intake["Task Intake / Blast-Radius Triage"] --> T0["Track 0: Fast-Lane Hotfix<br/>1–2 files · utility scripts"]
    Intake --> T1["Track 1: Brownfield Spec-Delta<br/>Multi-file feature · API/UI change"]
    Intake --> T2["Track 2: Full Greenfield System<br/>New app · Auth/DB · Multi-Persona"]

    T0 --> V0["Minimal Patch -> Verification Receipt (exit 0)<br/>(Skip Engineering Insight verbosity)"]
    T1 --> V1["changes/&lt;id&gt;/ Spec-Delta (WHEN/THEN)<br/>HITL Contract Approval -> Archive on DoD"]
    T2 --> V2["docs/01..05 · ADRs · Hybrid Kanban<br/>1-Hop Blast-Radius QA Sign-Off"]
```

### Workspace Archetypes & Persona Separation of Concerns

NarasAgentic classifies non-software and software workspaces cleanly (**Software Codebase**, **Sequential Pipeline** with immutable *Factory* templates vs per-run *Product* artifacts, or **Knowledge Bundle**) and isolates multi-agent authority across four non-overlapping personas:

<p>
  <a href="adapter/antigravity/agents/pm.md"><img src="assets/tags/persona-pm.svg" alt="Persona: /pm" /></a>
  <a href="adapter/antigravity/agents/be.md"><img src="assets/tags/persona-be.svg" alt="Persona: /be" /></a>
  <a href="adapter/antigravity/agents/fe.md"><img src="assets/tags/persona-fe.svg" alt="Persona: /fe" /></a>
  <a href="adapter/antigravity/agents/qa.md"><img src="assets/tags/persona-qa.svg" alt="Persona: /qa" /></a>
</p>

| Persona | Jurisdiction | Hard Boundary |
| :--- | :--- | :--- |
| **`/pm`** | Discovery, Track triage, PRDs/TRDs, Spec-Deltas, Hybrid Kanban | **Forbidden** from editing application source code |
| **`/be`** | System/DB architecture, API contracts, ACID transactions, backend tests | **Forbidden** from editing frontend UI markup or CSS |
| **`/fe`** | Art direction, motion physics, WCAG 2.2 accessibility, UI stress checks | **Forbidden** from defining DB schemas or server logic |
| **`/qa`** | Test strategy, 1-hop blast-radius regression, AISVS security audit | **Forbidden** from modifying production code or skipping tests |

---

## 5. Deterministic Runtime Harness

All runtime guardrails are implemented in **Zero-LLM Node.js stdlib hooks** (`scripts/hooks/`) configured in [adapter/antigravity/hooks.json](adapter/antigravity/hooks.json), eliminating hook latency, token burn, and recursive hook triggers.

| Hook Event | Script | Deterministic Guarantee |
| :--- | :--- | :--- |
| `SessionStart` | [session-check.mjs](scripts/hooks/session-check.mjs) | Injects active Home Repo index pointers and cross-workspace rules |
| `PreInvocation` | [context-monitor.mjs](scripts/hooks/context-monitor.mjs) | Checks missing project `AGENTS.md`/`.agents/` once per session; emits debounced `WARNING` (`>= 320 KB` or `>= 45` steps) / `CRITICAL` (`>= 480 KB`) notices with **on-disk byte & token proof** |
| `PreToolUse` | [write-guard.mjs](scripts/hooks/write-guard.mjs) | Enforces OWASP AISVS C5 secret blocking (`deny`) and prompts human approval (`ask`) before canonical directory writes outside `proposals/` |
| `PostToolUse` | [failure-collector.mjs](scripts/hooks/failure-collector.mjs) | Redacts tokens from failed commands and logs normalized events to `scratch/session_failures.jsonl` for cross-session aggregation (`aggregate-failures.mjs`) |
| `PostToolUse` + `Stop` | [test-witness.mjs](scripts/hooks/test-witness.mjs) | Tracks unverified file edits (`dirtyFiles`) and blocks premature `Stop` once (`continuationActive === false`) until an actual test/validation check runs |

---

## 6. Empirical Verification & Mutation Testing

NarasAgentic treats governance and guardrails as testable engineering artifacts rather than aspirational prose. Running `node scripts/self-eval.mjs` executes governance validation, index synchronization checks, `10` deterministic unit/hook tests, cross-session failure aggregation, and **5-mutant fault-injection testing**:

```mermaid
flowchart LR
    Edit["Governance / Hook Change"] --> Val["validate-memory.mjs<br/>YAML · AISVS C5 · Relative Links"]
    Val --> Idx["build-indexes.mjs --check<br/>INDEX Synchronization"]
    Idx --> Unit["test-home-system.mjs<br/>10/10 Unit & Hook Tests"]
    Unit --> Mut["Fault Injection (MUT-01..05)<br/>Inject Bug -> Verify Detection"]
    Mut -->|5/5 Mutants Killed (100%)| Pass["Verification Receipt (exit 0)"]
```

### Verification Scorecard (`self-eval.mjs`)

| Check Dimension | Target Metric | Latest Verified Result |
| :--- | :--- | :--- |
| **Governance & Relative Link Integrity** | `0` YAML/AISVS errors, `0` broken links | `PASS` (`validate-memory.mjs`) |
| **Progressive Index Synchronization** | Canonical records match `INDEX.md` maps | `PASS` (`build-indexes.mjs --check`) |
| **Unit & Runtime Hook Suite** | `10/10` deterministic scenarios pass | `10/10 passed` (`test-home-system.mjs`) |
| **Mutation Testing (Fault Injection)** | `100%` of injected defects killed | `5/5 killed (100%)` |
| **Global Adapter Footprint** | Strictly `<= 24,000` bytes | `6,229` bytes (`adapter/antigravity/AGENTS.md`) |

<details>
<summary><strong>Inspect Fault-Injection Mutants (MUT-01 .. MUT-05)</strong></summary>

1. **`MUT-01` (Governance Bypass):** Injects a proposal marked `status: validated` inside `11-change-management/proposals/` and asserts `validate-memory.mjs` rejects it (`exit !== 0`).
2. **`MUT-02` (Broken Referential Link):** Injects a dangling relative Markdown link inside a governed record body and asserts `findBrokenRelativeLinks()` fails validation.
3. **`MUT-03` (AISVS C5 Secret Leak):** Simulates writing a synthetic token pattern into `proposals/` and asserts `write-guard.mjs` returns `decision: "deny"`.
4. **`MUT-04` (Premature Completion):** Simulates editing a source file without a subsequent verification command and asserts `test-witness.mjs` (`Stop`) blocks conclusion (`decision: "continue"`).
5. **`MUT-05` (Sabotaged Recurrence Detector):** Mutates `promoteCandidate` in `aggregate-failures.mjs` to `false` and asserts `test-home-system.mjs` catches the broken logic (`exit !== 0`).

</details>

---

## 7. Reproducible Quickstart (2 Minutes)

**Prerequisites:** `Git` and `Node.js >= 18` (zero Python or third-party `npm` packages required; verified on Node `v24`, with ready-to-enable CI matrix in [.github/ci-workflow.example.yml](.github/ci-workflow.example.yml)).

### Step 1 — Clone & Preview Installation

```bash
git clone https://github.com/malahayatijayajaya/narasagentic.git
cd narasagentic
node scripts/setup.mjs --dry-run
```

### Step 2 — Install Global Antigravity Adapter

```bash
node scripts/setup.mjs
```

`setup.mjs` safely backs up any modified existing files in `~/.gemini/config/` (`.bak`), renders OS-portable paths across `AGENTS.md`, `4` persona briefs, `rules/`, `skills.json`, and `hooks.json`, and grants headless read access for CLI runs.

### Step 3 — Scaffold a Slim Context Router in Any Existing Project

```bash
node scripts/scaffold-project-context.mjs --project /path/to/your-repo --apply
```

### Step 4 — Reproduce Verification & Mutation Self-Evaluation

```bash
node scripts/validate-memory.mjs
node scripts/build-indexes.mjs --check
node scripts/self-eval.mjs
```

---

## 8. Repository Taxonomy

| Directory | Responsibility | Write Governance |
| :--- | :--- | :--- |
| [00-governance/](00-governance/architecture-principles.md) | Core architectural invariants, 13-step memory lifecycle, repo boundaries | Human approval required |
| [01-agent-instructions/](01-agent-instructions/core/global-protocol.md) | Track `0/1/2` triage, 8-step HITL protocol, AISVS C5/C9/C10 | Human approval required |
| [02-engineering-standards/](02-engineering-standards/INDEX.md) | Documentation (`STD-DOC-001`), Hybrid Kanban, Git/PR, Ponytail, BE/FE/QA | Human approval required |
| [03-knowledge-base/](03-knowledge-base/INDEX.md) | Cross-project architectural patterns (`PAT-*`) and curated ADRs | Human approval required |
| [04-memory/](04-memory/INDEX.md) | Declarative (`MEM-*`), procedural (`06-skills/`), episodic (`EP-*`) memory | Human approval required |
| [05-error-intelligence/](05-error-intelligence/INDEX.md) | Sanitized incidents (`INC-*`), 5-Whys RCAs, prevention rules (`PREV-*`) | Human approval required |
| [06-skills/](04-memory/procedural/README.md) | `20` modular engineering, governance, visual, security, and document skills | Human approval required |
| [07-templates/](07-templates/incident-template.md) | Templates for incidents, lessons, RFCs, routers, `CONTEXT.md`, Spec-Deltas | Human approval required |
| [08-project-registry/](08-project-registry/INDEX.md) | Sanitized template registry (`PRJ-001`) for workspace routing | Template / Local only |
| [09-context-engine/](09-context-engine/retrieval-policy.md) | 7-step retrieval workflow, `<= 8,000` token budgets, evaluation rubric | Human approval required |
| [10-evaluation/](10-evaluation/baseline-validation-report.md) | Baseline Scenario `A`–`J` validation receipts & quality audits | Evidence reports |
| [11-change-management/](11-change-management/changelog.md) | Staging `proposals/`, immutable `changelog.md`, and `archive/` | Agents draft in `proposals/` |
| [adapter/antigravity/](adapter/antigravity/AGENTS.md) | Portable Antigravity adapter bundle installed by `scripts/setup.mjs` | Human approval required |
| [scripts/](scripts/self-eval.mjs) | Validator, index builder, scaffolder, failure aggregator, self-eval, hooks | Human approval required |

<details>
<summary><strong>Browse All 20 Bundled Skills in 06-skills/</strong></summary>

- **Governance & Process:** `memory-steward`, `engineering-standards`, `incident-rca`, `ponytail`
- **Personas:** `pm`, `be`, `fe`, `qa`
- **Backend, Security & QA:** `backend-engineering`, `qa-methodology`, `claude-security`
- **Frontend & UI Craft:** `design-engineering`, `taste-skill`, `taste-skill-classics`, `imagegen-skills`
- **Knowledge, Docs & Communication:** `graphify`, `visual-explainer`, `docx`, `humanizer`, `i-have-adhd`

</details>

---

## 9. Governance, Privacy & Citation

- **Contributions:** Please read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a proposal or Pull Request. All contributions must keep private machine paths and tokens out of version control and pass `node scripts/self-eval.mjs`.
- **License:** Distributed under the [MIT License](LICENSE).

### How to Cite

GitHub natively parses [CITATION.cff](CITATION.cff) in the **"Cite this repository"** sidebar widget. If referencing NarasAgentic in technical reports, courses, or research benchmarks:

```bibtex
@software{malahayatijayajaya_narasagentic_2026,
  author       = {Malahayati Jaya},
  title        = {NarasAgentic: Persistent Engineering Intelligence System for AI Coding Agents},
  year         = {2026},
  month        = dec,
  version      = {2.0.0},
  url          = {https://github.com/malahayatijayajaya/narasagentic},
  license      = {MIT}
}
```
