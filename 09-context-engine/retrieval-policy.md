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
6. **Context Delivery:** Apply selected standards/prevention rules during execution and state briefly which Home Repo records guided key decisions.
7. **Context Evaluation:** After execution, assess whether retrieved context helped, missed an existing error, or revealed a new reusable lesson.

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
