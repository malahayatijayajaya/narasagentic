<div align="center">

<img src="assets/narasagentic-banner.jpg" alt="NarasAgentic — Persistent Engineering Intelligence for AI Coding Agents" width="100%" />

<br /><br />

# NarasAgentic v2.2

**A Filesystem-First Persistent Memory, Per-Project Engineering Intelligence Engine (Ontology · Knowledge Graph · Hybrid RAG), and Evidence-Verified Assurance Harness (`E0–E5`) for AI Coding Agents**

<p>
  <a href="scripts/self-eval.mjs">
    <img src="https://img.shields.io/badge/Self--Eval-21%2F21%20Tests%20%C2%B7%2013%2F13%20Mutants-15803d.svg?style=flat" alt="Self-Eval: 21/21 Tests and 13/13 Mutants" />
  </a>
  <a href="LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-0d9488.svg?style=flat" alt="License: MIT" />
  </a>
  <a href="CITATION.cff">
    <img src="https://img.shields.io/badge/Citation-CITATION.cff-4338ca.svg?style=flat" alt="Citation File Format" />
  </a>
  <img src="https://img.shields.io/badge/Node.js-%E2%89%A5%2024%20(Zero%20Deps)-334155.svg?style=flat&logo=node.js&logoColor=white" alt="Node.js >= 24 Zero Deps" />
  <a href=".github/ci-workflow.example.yml">
    <img src="https://img.shields.io/badge/CI%20Template-Ubuntu%20%2B%20Windows-2563eb.svg?style=flat&logo=githubactions&logoColor=white" alt="CI Template: Ubuntu + Windows" />
  </a>
</p>

<p>
  <a href="#3-architecture--whats-inside"><img src="assets/tags/architecture.svg" alt="Architecture: Filesystem-First" /></a>
  <a href="#5-daily-workflow-how-to-actually-use-it"><img src="assets/tags/delivery-tracks.svg" alt="Delivery Tracks: 0, 1, 2" /></a>
  <a href="09-context-engine/retrieval-policy.md"><img src="assets/tags/context-budget.svg" alt="Context Budget <= 8,000 Tokens" /></a>
  <a href="01-agent-instructions/core/global-protocol.md"><img src="assets/tags/security.svg" alt="OWASP AISVS C5 C9 C10" /></a>
  <a href="#8-verification--mutation-testing"><img src="assets/tags/mutation-testing.svg" alt="Mutation Eval: 13/13 Killed" /></a>
  <a href="scripts/setup.mjs"><img src="assets/tags/zero-deps.svg" alt="Runtime: Node.js Stdlib" /></a>
</p>

<p>
  <a href="#1-why-this-exists">Why It Exists</a> ·
  <a href="#2-strengths-vs-honest-limits">Strengths &amp; Limits</a> ·
  <a href="#3-architecture--whats-inside">What's Inside</a> ·
  <a href="#4-quickstart-2-minutes-on-a-new-laptop">Quickstart</a> ·
  <a href="#5-daily-workflow-how-to-actually-use-it">How to Use It</a> ·
  <a href="#6-engineering-intelligence-engine-std-ei-001">Ontology · Graph · RAG</a> ·
  <a href="#7-exploit-for-good-playbook">Exploit for Good</a> ·
  <a href="#8-verification--mutation-testing">Self-Eval</a> ·
  <a href="#10-governance-privacy--citation">Citation</a>
</p>

</div>

---

> [!IMPORTANT]
> **Portable Public Distribution:** Every template, hook, registry entry, and Engineering Intelligence module in this repo resolves paths dynamically (`{{HOME_REPO_PATH}}`, `path.resolve`, `os.homedir()`). Personal workspace paths, client data, and secrets are excluded and checked automatically against OWASP AISVS C5 patterns.

## 1. Why This Exists

Most AI coding setups break in the same three predictable ways the moment you juggle more than one project:

1. **You keep repeating yourself:** Conventions, Git hygiene, database invariants, and painful platform bugs vanish when a session ends or you switch laptops.
2. **Prompts get fat and fuzzy:** Dumping everything into a giant root `AGENTS.md` or `CLAUDE.md` drains attention on irrelevant rules while burying the two rules that actually matter for the file you are editing.
3. **Green claims without proof:** Agents happily say "done and tested" after editing code without running a single real check, or silently write secrets and drift docs out of sync.

**NarasAgentic** fixes that without spinning up a vector database, Docker stack, or LLM-powered middleware. It combines:
- A **Filesystem-First Institutional Memory** (`00`–`11`) written in plain Markdown, YAML, and Git.
- A **Thin Portable Adapter** (`adapter/antigravity/`) wired in 2 minutes via `scripts/setup.mjs`.
- **Zero-LLM Deterministic Runtime Hooks** (`scripts/hooks/`) that guard writes, block secrets, monitor context pressure, and demand real verification receipts.
- A **Per-Project Engineering Intelligence Engine** (`scripts/ei/`, `STD-EI-001`) that maps any repo's business ontology, JSONL knowledge graph, and hybrid BM25 + synonym + RRF + graph retrieval — completely isolated inside `<repo>/.ei/`.

You stay in control. Everything is readable by humans, diffable in Git, and portable to Cursor, VS Code, Claude Code, or whatever tool comes next.

---

## 2. Strengths vs. Honest Limits

### Why It's Worth Adopting (Strengths)

| Dimension | Ad-Hoc Prompting | Flat Root `AGENTS.md` | **NarasAgentic v2.2** |
| :--- | :---: | :---: | :---: |
| **Cross-Project Memory (`03`–`05`)** | Lost per chat | Stuck in 1 repo | Canonical SoT + thin global adapter (`2,689 B`) |
| **Context Efficiency (`<= 8,000` tok/step)** | Unbounded | Monolithic preload | 4-level `INDEX.md` progressive disclosure + `ei retrieve` budget |
| **Proportional Process (`Track 0 / 1 / 2`)** | None | Same ceremony always | Hotfix / Spec-Delta / Full SDLC |
| **Ontology · Graph · RAG (`STD-EI-001`)** | None | None | Pure Node.js `.ei/` per repo + generated `docs/ontology/` |
| **Human-Governed Learning** | Implicit | Manual copy-paste | `proposals/` → human approval → canonical |
| **Runtime Guardrails & Proof** | Trust the LLM | Trust the LLM | `write-guard` v2 + `context-monitor` + `test-witness` v2 |
| **Independent Assurance (`E0–E5`)** | None | Same-context self-check | Locked `SPEC-CONTRACT` + fresh `verifier` + `mutation-check` |
| **Fault-Injection Verification** | None | Manual lint | `21/21` unit/hook tests + **`13/13` targeted mutants killed** |
| **Infrastructure Lock-In** | Tool-bound | Single file | Zero external deps; plain Markdown/JSONL/Git |

### Realistic Limits (What This Repo Does *Not* Do Yet)

Being optimistic only helps if you also see the sharp edges clearly:

1. **Strong Engine, Starter Memory:** The governance, hooks, skills, and EI engine are battle-tested, but the bundled `03–05` knowledge records (`3` incidents, `3` prevention rules, `1` pattern, `2` memory notes) are intentionally minimal templates. The real payoff compounds as *you* add lessons from your own projects.
2. **Hybrid Lexical + Graph RAG, *Not* Vector Embeddings:** `scripts/ei/retrieve.mjs` combines exact IDs, BM25, ontology synonyms, RRF, and BFS graph traversal. That keeps it instant, deterministic, and dependency-free — at the cost of no neural semantic embeddings for vague paraphrased queries.
3. **Opt-In Per-Project `.ei/` Indexing:** `context-monitor.mjs` detects software repos missing `.ei/config.json` and *prompts* the agent to initialize it for Track 1–2 work. It does **not** silently run `ei init`, `ei update`, or `ei render-docs` on every save, keeping small scripts and non-code folders clutter-free.
4. **Learning Curve for Beginners:** Concepts like `Track 0/1/2`, `Spec-Delta`, `RRF`, and mutation testing shine once you manage multi-file systems or several repos. If you only build a single weekend script, a plain 20-line `AGENTS.md` is faster.
5. **Adapter Specificity:** Your *knowledge* is 100% platform-agnostic, while `adapter/antigravity/` targets Antigravity hooks and Windows-friendly Node `v24+` semantics (some bundled skills like `excel` also include Windows COM notes).

---

## 3. Architecture & What's Inside

Three cleanly separated layers keep global wisdom from contaminating project state:

```mermaid
flowchart LR
    subgraph WS["Project Workspace (App Code · Spec-Deltas · .ei/)"]
        Router["Slim AGENTS.md (&lt; 60 lines)"]
        EI["Isolated .ei/ (Ontology · Graph · Snapshot)"]
        Docs["docs/ontology/ (Rendered for Humans)"]
    end

    subgraph AD["Thin Runtime Adapter (~/.gemini/config/)"]
        Global["AGENTS.md (2,689 B) + 4 Personas + Verifier"]
        Hooks["Deterministic Node.js Hooks (v2)"]
    end

    subgraph HR["NarasAgentic Home Repository (Canonical SoT)"]
        L1["Level 1: INDEX.md Maps"]
        L2["Level 2–4: Standards · Patterns · RCA"]
        Skills["23 Curated Skills (06-skills/)"]
        Prop["11-change-management/proposals/"]
        Engine["scripts/ei/ + self-eval.mjs"]
    end

    Router -->|JIT Route| L1
    Global --> Hooks
    Hooks -->|SessionStart / PreInvocation| Router
    Hooks -->|PreToolUse Guard| HR
    Hooks -->|EI Missing Prompt| Engine
    Engine -->|ei init / update / render-docs| EI
    EI --> Docs
    L1 -->|Relevant Domain Only| L2
    Skills --> Router
    Prop -->|Explicit Human Approval| L2
```

### Complete Directory Map

| Directory | Contents & Responsibility | Write Gate |
| :--- | :--- | :--- |
| [00-governance/](00-governance/architecture-principles.md) | Architecture principles, memory lifecycle, repository boundaries | Human approval |
| [01-agent-instructions/](01-agent-instructions/core/global-protocol.md) | Track `0/1/2` triage, `E0–E5` evidence rules, AISVS C5/C9/C10 | Human approval |
| [02-engineering-standards/](02-engineering-standards/INDEX.md) | `6` canonical standards: Docs/Kanban, Git/`ponytail`, BE, FE, QA/`E0–E5`/AISVS, **`STD-EI-001`** | Human approval |
| [03-knowledge-base/](03-knowledge-base/INDEX.md) | Cross-project architectural patterns (`PAT-*`) & ADR references | Human approval |
| [04-memory/](04-memory/INDEX.md) | Declarative (`MEM-*`), Procedural (`06-skills/`), Episodic (`EP-*`) memory | Human approval |
| [05-error-intelligence/](05-error-intelligence/INDEX.md) | Sanitized incidents (`INC-*`), 5-Whys lessons (`LESSON-*`), prevention rules (`PREV-*`) | Human approval |
| [06-skills/](04-memory/procedural/README.md) | **`23` curated skills** wired globally via `skills.json` | Human approval |
| [07-templates/](07-templates/incident-template.md) | Templates for incidents, lessons, RFCs, project docs, and **`5` EI JSON schemas** | Human approval |
| [08-project-registry/](08-project-registry/INDEX.md) | Sanitized template registry (`PRJ-001`) for multi-repo routing | Local only / template |
| [09-context-engine/](09-context-engine/retrieval-policy.md) | 7-step retrieval pipeline, 4-level progressive disclosure, `<= 8k` token ceiling | Human approval |
| [10-evaluation/](10-evaluation/baseline-validation-report.md) | Baseline & `v2.2` verification receipts | Evidence reports |
| [11-change-management/](11-change-management/changelog.md) | Staging `proposals/`, immutable `changelog.md` (`CHG-2026-001..007`), `archive/` | Agents draft in `proposals/` |
| [adapter/antigravity/](adapter/antigravity/AGENTS.md) | Portable Antigravity adapter (`AGENTS.md`, `4` personas + `verifier`, `3` rules, `hooks.json`, `skills.json`) | Human approval |
| [scripts/](scripts/self-eval.mjs) | `validate-memory`, `build-indexes`, `scaffold-project-context`, `aggregate-failures`, `self-eval`, `setup`, `frontmatter` | Human approval |
| [scripts/ei/](scripts/ei/cli.mjs) | **`9` pure Node.js modules** implementing `STD-EI-001` (init, update, retrieve, impact, path, validate, render-docs) | Human approval |
| [scripts/hooks/](scripts/hooks/post-tool-dispatch.mjs) | **`6` zero-LLM hooks** (`session-check`, `context-monitor`, `write-guard`, `post-tool-dispatch`, `failure-collector`, `test-witness`) | Human approval |

<details>
<summary><strong>Browse All 23 Bundled Skills in 06-skills/</strong></summary>

- **Governance, Memory & Process:** `memory-steward`, `engineering-standards`, `incident-rca`, `ponytail`
- **Engineering Intelligence & Verification:** `engineering-intelligence`, `verification-contract`, `mutation-check`, `verifier` subagent (`E0–E5` evidence matrix)
- **Personas (Role-Bounded):** `pm`, `be`, `fe`, `qa`
- **Backend, Security & QA:** `backend-engineering`, `qa-methodology`, `claude-security`
- **Frontend & UI Craft:** `design-engineering`, `taste-skill`, `taste-skill-classics`, `imagegen-skills`
- **Documents, Data & Communication:** `docx`, `excel`, `visual-explainer`, `humanizer`, `i-have-adhd`

</details>

---

## 4. Quickstart (2 Minutes on a New Laptop)

**Prerequisites:** `Git` and **`Node.js >= 24`** (zero `npm install`, zero Python required).

### Step 1 — Clone & Dry-Run Preview

```bash
git clone https://github.com/malahayatijayajaya/narasagentic.git
cd narasagentic
node scripts/setup.mjs --dry-run
```

### Step 2 — Install the Portable Adapter

```bash
node scripts/setup.mjs
```

`setup.mjs` backs up any modified files in `~/.gemini/config/` (`.bak`), renders your machine's real absolute path into `AGENTS.md`, `4` persona briefs, `rules/`, `skills.json`, and `hooks.json`, and grants headless CLI read access so cross-workspace retrieval works immediately.

### Step 3 — Verify Everything Works Locally

```bash
node scripts/validate-memory.mjs
node scripts/build-indexes.mjs --check
node scripts/self-eval.mjs
```

Expected result: `SELF-EVALUATION SCORECARD (PASS)` with **`21/21` tests** and **`13/13` targeted mutants killed (`100%`)**.

### Step 4 — Onboard Any Existing Project

```bash
# 1. Check first (no files touched)
node scripts/scaffold-project-context.mjs --project /path/to/your-repo

# 2. Apply slim AGENTS.md router (< 60 lines) + .agents/rules/
node scripts/scaffold-project-context.mjs --project /path/to/your-repo --apply

# 3. (Optional, recommended for Track 1–2 codebases) Initialize isolated .ei/
node scripts/ei/cli.mjs init --project /path/to/your-repo
```

---

## 5. Daily Workflow: How to Actually Use It

Every task gets sized **before** work begins so you never bury a 5-line bugfix under enterprise paperwork:

```mermaid
flowchart TD
    Intake["New Task / Bug / Feature"] --> T0["Track 0: Fast-Lane Hotfix<br/>1–2 files · low blast radius"]
    Intake --> T1["Track 1: Brownfield Spec-Delta<br/>Feature change in existing repo"]
    Intake --> T2["Track 2: Full Greenfield / High-Risk<br/>New system · Auth · DB migration"]

    T0 --> V0["Minimal patch -> real check (exit 0)"]
    T1 --> V1["ei retrieve + ei impact -> changes/&lt;id&gt;/<br/>HITL approval -> ei validate & update"]
    T2 --> V2["docs/01..05 · ADRs · Hybrid Kanban<br/>Multi-persona (/pm /be /fe /qa) + QA sign-off"]
```

### Persona Separation of Concerns

<p>
  <a href="adapter/antigravity/agents/pm.md"><img src="assets/tags/persona-pm.svg" alt="Persona: /pm" /></a>
  <a href="adapter/antigravity/agents/be.md"><img src="assets/tags/persona-be.svg" alt="Persona: /be" /></a>
  <a href="adapter/antigravity/agents/fe.md"><img src="assets/tags/persona-fe.svg" alt="Persona: /fe" /></a>
  <a href="adapter/antigravity/agents/qa.md"><img src="assets/tags/persona-qa.svg" alt="Persona: /qa" /></a>
</p>

| Persona | Owns | Hard Boundary |
| :--- | :--- | :--- |
| **`/pm`** | Discovery, Track triage, PRDs/TRDs, Spec-Deltas, Hybrid Kanban, `ei render-docs` | **Cannot** edit app source code |
| **`/be`** | System/DB architecture, API contracts, ACID transactions, backend tests | **Cannot** edit frontend markup/CSS |
| **`/fe`** | Art direction, motion physics, WCAG 2.2 accessibility, UI stress checks | **Cannot** define DB schemas/server logic |
| **`/qa`** | Test strategy, 1-hop blast-radius suites, `claude-security` (4-Gate), CI gates | **Cannot** modify production code or skip tests |
| **`verifier`** | Independent fresh-context audit against locked `SPEC-CONTRACT`, `mutation-check`, `PASS/FAIL/INCONCLUSIVE` Assurance Report | **Read-only**; cannot edit code, tests, or contracts |

### Capturing Lessons Safely (`/learn` Loop)

1. When a bug repeats (`>= 2–3x`), run `node scripts/aggregate-failures.mjs` to inspect sanitized events logged by `failure-collector.mjs`.
2. Draft a proposal in `11-change-management/proposals/PROP-YYYY-NNN-<slug>.md` (using `07-templates/memory-proposal-template.md`, `status: proposed`).
3. Review the diff yourself. **Agents cannot promote proposals into `00..10` or `scripts/` without your explicit approval.**
4. Once approved, promote to canonical docs, update `11-change-management/changelog.md`, and run `node scripts/self-eval.mjs`.

---

## 6. Engineering Intelligence Engine (`STD-EI-001`)

Inside any software repo, `scripts/ei/cli.mjs` builds a **strictly isolated** `<repo>/.ei/` store plus human-readable `docs/ontology/*.md` (so business and code stay aligned without double maintenance):

```bash
# 1. Scan & map repo into isolated .ei/ (flags missing business definitions as "unknown")
node scripts/ei/cli.mjs init --project /path/to/repo

# 2. Hybrid RAG lookup: exact ID + BM25 + ontology synonyms + RRF + BFS graph expansion
node scripts/ei/cli.mjs retrieve "invoice tax calculation" --project /path/to/repo --budget 4000

# 3. Impact analysis (1-hop direct, 2-3 hop indirect, mandatory workflows, linked tests)
node scripts/ei/cli.mjs impact "src/services/payroll.ts" --project /path/to/repo

# 4. Shortest dependency path between a business concept and technical artifact
node scripts/ei/cli.mjs path "ONT-INVOICE" "API-CREATE-INVOICE" --project /path/to/repo

# 5. 6-dimension integrity & drift check (use --strict in CI to fail on warnings)
node scripts/ei/cli.mjs validate --project /path/to/repo

# 6. Incremental hash-based refresh after code or doc edits
node scripts/ei/cli.mjs update --project /path/to/repo

# 7. Render deterministic human-readable docs/ontology/*.md + Mermaid diagrams
node scripts/ei/cli.mjs render-docs --project /path/to/repo
```

Key epistemic safeguards built into `STD-EI-001`:
- **Separates `intended`, `actual`, and `verified`:** Code changes never silently overwrite intended business rules — discrepancies surface as explicit conflicts.
- **Zero-Assumption Rule:** Undefined business terms stay marked `unknown` until a human confirms them.
- **Cross-Project Isolation:** Every `.ei/` record carries `project_id`; foreign IDs fail `ei validate`.

---

## 7. "Exploit for Good" Playbook

> **Mindset:** *Understand how a system breaks or bends — not to harm anything, but so you can turn those exact mechanics into unfair productivity and stronger defenses.*

Here are **five high-leverage techniques** baked into NarasAgentic that borrow red-team/systems thinking for purely constructive engineering:

1. **Exploit Attention & Token Limits (Precision Over Volume)**
   LLMs degrade when flooded with irrelevant text (*context rot*). Instead of fighting it with longer prompts, exploit how attention works: load only `INDEX.md` first, put explicit `Do NOT load:` lists in `CONTEXT.md`, and run `ei retrieve --budget 4000`. Less noise reliably produces sharper code than a 100k-token context dump.
2. **Exploit Your Own Guardrails via Mutation Testing (`MUT-01..10`)**
   Green unit tests can lie — they only prove tests ran, not that they catch real defects. Intentionally sabotage your own code (`status: validated` inside `proposals/`, broken Markdown links, disabled `WORKFLOW_BYPASS` or `CROSS_PROJECT_LEAK` checks) and verify your suite **fails loudly**. If a mutant survives, your safety net had a blind spot.
3. **Exploit Adversarial Framing (`claude-security` Hunter vs. Verifier)**
   The same mindset that spots vulnerabilities can eliminate them before shipping. First hunt aggressively for injection, broken access control, path traversal, or secret exposure. Then switch hats to an **adversarial verifier** that checks real reachability, impact, and existing defenses — cutting false positives so you patch what actually matters.
4. **Exploit Bypass Patterns to Harden Hooks (`write-guard.mjs`)**
   Ask: *"If I were a sloppy or compromised script trying to bypass a naive write check, how would I do it?"* Think `../../` path traversal, URI-encoded `%20`, batch `Edits[]` arrays, inline `node -e "fs.writeFileSync(...)"`, or split tokens in shell commands. Knowing those exact tricks is how `CHG-2026-006` hardened `write-guard.mjs` and `test-witness.mjs` outside the LLM's discretion.
5. **Exploit Determinism Over Probabilistic Memory**
   Never spend reasoning tokens on tasks a 20-line script performs with 100% accuracy. Offload link checking, YAML parsing, secret regex scanning, index generation, hash-based drift detection, and `Stop` verification gates to pure Node.js scripts — save the AI for design trade-offs, debugging, and creativity.

*Golden rule: use sharp tools to protect systems you own, verify claims honestly, and leave every repo cleaner and safer than you found it.*

---

## 8. Verification & Mutation Testing

NarasAgentic treats its own governance and hooks as testable software. `node scripts/self-eval.mjs` verifies everything in one command:

```mermaid
flowchart LR
    Val["validate-memory.mjs<br/>YAML · AISVS C5 · 140 Docs Links"] --> Idx["build-indexes.mjs --check<br/>INDEX Sync"]
    Idx --> Unit["test-home-system + test-ei-system<br/>21/21 Unit & Hook Tests"]
    Unit --> Mut["Fault Injection (MUT-01..13)<br/>Inject Bug -> Must Fail"]
    Mut -->|13/13 Killed (100%)| Pass["Exit Code 0"]
```

| Verification Check | Latest Result (`v2.2`, Commit `700a9a1`) |
| :--- | :--- |
| **Governance, Link & Secret Scan** (`validate-memory.mjs`) | **`PASS`** (`18` records, `140` docs, `0` warnings, `0` leaks, `0` broken links) |
| **Index Synchronization** (`build-indexes.mjs --check`) | **`PASS`** (`3` rules, `3` incidents, `3` lessons, `2` memory) |
| **Unit, Hook & EI Test Suite** | **`21/21 passed`** (`0` skipped, `test-home-system.mjs` + `test-ei-system.mjs`) |
| **Targeted Mutation Testing (Validator, Hooks, EI)** | **`13/13 killed (100%)`** *(targeted fault injection, not exhaustive)* |
| **Global Adapter Footprint** | **`2,689` bytes** (cap `24,000` bytes; lean target `<= 4,096` bytes) |

<details>
<summary><strong>Inspect All 13 Targeted Fault-Injection Mutants (MUT-01 .. MUT-13)</strong></summary>

1. **`MUT-01`:** `validate-memory.mjs` rejects proposal marked `status: validated` inside `proposals/`.
2. **`MUT-02`:** `validate-memory.mjs` detects broken relative link inside `06-skills/`.
3. **`MUT-03`:** `write-guard.mjs` `run_command` secret scan sabotaged → killed by `write-guard v2`.
4. **`MUT-04`:** `write-guard.mjs` project-repo destructive `git` guard sabotaged → killed by `write-guard v2`.
5. **`MUT-05`:** `test-witness.mjs` `build-indexes --check` requirement sabotaged → killed by `test-witness v2`.
6. **`MUT-06`:** `test-witness.mjs` targeted-test isolation sabotaged → killed by `test-witness v2`.
7. **`MUT-07`:** `test-witness.mjs` non-zero `exitCode` detection sabotaged → killed by `test-witness v2`.
8. **`MUT-08`:** `aggregate-failures.mjs` recurrence threshold sabotaged → killed by `aggregator` test.
9. **`MUT-09`:** `ei/extractors.mjs` `FOLLOWED_BY` edge direction inverted → killed by `EI-9`.
10. **`MUT-10`:** `ei/validate.mjs` `DUPLICATE_SOURCE_OF_TRUTH` check disabled → killed by `EI-5`.
11. **`MUT-11`:** `ei/validate.mjs` `WORKFLOW_BYPASS` check disabled → killed by `EI-5`.
12. **`MUT-12`:** `ei/validate.mjs` `CROSS_PROJECT_LEAK` check disabled → killed by `EI-5`.
13. **`MUT-13`:** `ei/validate.mjs` optional-step bypass exemption broken → killed by `EI-8`.

</details>

---

## 9. Deterministic Runtime Hooks (`scripts/hooks/`)

All hooks are zero-LLM Node.js scripts wired in [adapter/antigravity/hooks.json](adapter/antigravity/hooks.json):

| Hook Event | Script | Guarantee |
| :--- | :--- | :--- |
| `SessionStart` | [session-check.mjs](scripts/hooks/session-check.mjs) | Announces active Home Repo & progressive disclosure entrypoint |
| `PreInvocation` | [context-monitor.mjs](scripts/hooks/context-monitor.mjs) | Checks missing `AGENTS.md` / `.agents/` / `.ei/config.json` (monorepo-aware); emits debounced context warnings with exact byte/token/step proof |
| `PreToolUse` | [write-guard.mjs](scripts/hooks/write-guard.mjs) | Blocks secrets (`deny`) on file writes **and `run_command`**; gates canonical Home writes, all-repo destructive `git`, `.ei/config.json`+`baseline`, locked `contract.md`, and inline shell mutations (`ask`) |
| `PostToolUse` | [post-tool-dispatch.mjs](scripts/hooks/post-tool-dispatch.mjs) | Single-process dispatcher running [failure-collector.mjs](scripts/hooks/failure-collector.mjs) (redacted failure log) and [test-witness.mjs](scripts/hooks/test-witness.mjs) (file + `run_command` mutation tracker, targeted-test isolation, `exitCode`/`skipped` checks) |
| `Stop` | [test-witness.mjs](scripts/hooks/test-witness.mjs) | Blocks premature completion once when modified non-artifact files lack a matching verification receipt (logs `unverified_stops.jsonl` on loop-safe bounce) |

---

## 10. Governance, Privacy & Citation

- **Contributing:** Read [CONTRIBUTING.md](CONTRIBUTING.md) before opening a proposal or PR. Keep personal directories and secrets out of Git and verify `node scripts/self-eval.mjs` exits `0`.
- **Syncing Across Laptops:** Run `git pull`, re-run `node scripts/setup.mjs` if `adapter/` changed, and run `node scripts/self-eval.mjs`. Keep your private local project registry out of this public repo (or fork it as a **private** repo for personal workspace sync).
- **License:** Distributed under the [MIT License](LICENSE).

### How to Cite

GitHub parses [CITATION.cff](CITATION.cff) natively in the **"Cite this repository"** widget:

```bibtex
@software{malahayatijayajaya_narasagentic_2026,
  author       = {Malahayati Jaya},
  title        = {NarasAgentic: Persistent Engineering Intelligence System for AI Coding Agents},
  year         = {2026},
  month        = dec,
  version      = {2.2.0},
  url          = {https://github.com/malahayatijayajaya/narasagentic},
  license      = {MIT}
}
```
