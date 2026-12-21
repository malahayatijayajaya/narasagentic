# Context Retrieval & Progressive Disclosure Policy

Agents MUST NOT dump the entire Home Repository into the context window. Follow this 7-step pipeline and 4-level progressive disclosure model on every substantial engineering task.

---

## 1. The 7-Step Context Engineering Pipeline

1. **Task Understanding:** Identify task type, active project (`08-project-registry/projects.yaml`), target domain (`frontend`, `backend`, `database`, `security`, `testing`, `antigravity`, `windows`), and risk level.
2. **Context Discovery (Level 1):** Read only `INDEX.md` entry points (`02-engineering-standards/INDEX.md`, `04-memory/INDEX.md`, `05-error-intelligence/INDEX.md`).
3. **Context Selection (Level 2):** Prioritize in order:
   1. Mandatory global rules & active project rules (`AGENTS.md`, `.agents/rules/*.md`).
   2. Active project specs (`PRD`, `TRD`, `SYSTEM_DESIGN`).
   3. Relevant `02-engineering-standards/` guide.
   4. Matching `05-error-intelligence/prevention-rules/` and historical `incidents/`.
   5. Relevant `03-knowledge-base/` patterns and `06-skills/` runbooks.
4. **Context Validation:** Verify `status: validated` (ignore `deprecated`/`archived`/`rejected`), check `applicability` against active project stack, and check `supersedes:` chains.
5. **Context Assembly (Level 3–4):** Read full Markdown bodies and source/evidence files **only** for validated matching items.
6. **Context Delivery & Token Ceiling:** Apply selected standards/prevention rules during execution, honor project `CONTEXT.md` **Context Exclusion (`Do NOT load:`)** lists, and keep per-step assembled context under `~8,000` tokens (*prevent rather than compress* to avoid **Context Rot**). State briefly which Home Repo records guided key decisions.
7. **Context Evaluation & Closed-Loop Learning:** After execution, verify **Evidence-Only Completion** (*Test-Witness* `exit code 0`), assess whether retrieved context helped or missed an existing error, and check `scripts/aggregate-failures.mjs` when recurring failures (`>= 2–3x`) appear.

---

## 2. Four Progressive Disclosure Levels

| Level | Artifact Type | Token Target | When to Load |
| :--- | :--- | :---: | :--- |
| **Level 1: Entry Points** | Global adapter `AGENTS.md`, `INDEX.md` files | `< 1,000` tokens | At task start / planning |
| **Level 2: Domain Summaries** | `02-engineering-standards/*.md`, `prevention-rules/*.md` | `300–1,500` tokens | When task enters that domain |
| **Level 3: Detailed Records** | Full `INC-*`, `LESSON-*`, `PAT-*`, `SKILL.md` | On demand | When matching domain/error pattern |
| **Level 4: Supporting Evidence** | Project logs, git diffs, test receipts | On demand | During RCA or deep audit only |

---

## 3. Retrieval Priority Rules

- **Correctness > Recency:** A validated invariant outranks an unverified recent note.
- **Keyword/Metadata Match != Blind Applicability:** Always check `applicability` / `tech_stack` before importing patterns across repositories.
- **Search Before Creating:** Always search `05-error-intelligence/` (`rg` or index lookup) before opening any new incident or prevention proposal.
- **Separate Factory from Product:** Keep stable reference material (`_shared/`, `02-engineering-standards/`) isolated from per-run working outputs (`output/`, `scratch/`) and enforce **Referential Integrity** via relative Markdown links.
- **Hybrid Project Retrieval (`STD-EI-001`):** For any repository initialized with `.ei/`, run `node C:\engineering-intelligence-home\scripts\ei\cli.mjs retrieve "<query>" --project "<repo>" --budget 4000` to fetch exact identifiers, ontology synonyms, BM25 matches, and bounded graph dependencies (`<= 8,000` tokens) rather than grepping raw Markdown files blindly.
