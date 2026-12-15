# Memory & Retrieval Evaluation Rubric

Use this rubric during post-incident reviews, milestone sign-offs, and periodic maintenance audits (`10-evaluation/`).

---

## 1. Memory Quality Criteria (Per Record / Audit)

1. **Accuracy:** Technical claims verified against executable tests, official docs, or observed logs.
2. **Relevance & Actionability:** Gives concrete checks, commands, or constraints rather than generic advice.
3. **Freshness:** Reviewed against current installed tool versions (`node`, Antigravity, frameworks).
4. **Zero Duplication:** No overlapping incidents or duplicate prevention rules without explicit `supersedes:` links.
5. **Conflict-Free:** Contradictions resolved or explicitly scoped by stack/context.
6. **Provenance Completeness:** `source_project`, `evidence`, `approved_by`, and dates are populated.
7. **Scope Correctness:** Project-only rules stay in their Project Repo; Home Repo holds only reusable cross-project knowledge.
8. **Secret Hygiene:** Zero credentials, tokens, passwords, or raw PII present.

---

## 2. Retrieval & Application Effectiveness Criteria

Evaluate after substantial tasks or recurring failures:
- **Hit Rate:** Did the agent discover and retrieve relevant `PREV-*` / `INC-*` before failing?
- **Precision:** Were retrieved files concise and domain-relevant (no full-repo dumps)?
- **Rule Compliance:** Did retrieved prevention rules actually change implementation/verification behavior?
- **Recurrence Diagnosis:** When a documented error recurred, identify the exact failure mode (`not retrieved` | `too vague` | `wrong trigger` | `ignored` | `environment changed`) and propose a targeted fix.
