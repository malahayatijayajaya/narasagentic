# Memory Lifecycle & Governance Policy

## 1. The 13-Step Memory Lifecycle

Every persistent knowledge item (incident, RCA, lesson, prevention rule, pattern, or standard update) follows this controlled lifecycle:

1. **Capture:** Observe failure, human correction, or validated cross-project pattern.
2. **Classify:** Assign memory type (`declarative`, `procedural`, `episodic`, `incident`, `lesson`, `prevention-rule`).
3. **Deduplicate:** Search `04-memory/INDEX.md` and `05-error-intelligence/INDEX.md` before drafting.
4. **Identify Scope:** Classify strictly as `project`, `cross-project`, or `global`.
5. **Detect Conflicts:** Compare against existing validated standards/rules; flag contradictions instead of overwriting.
6. **Verify Evidence:** Confirm reproducible root cause, test receipt (`exit code 0`), or authoritative doc reference; sanitize all secrets/PII.
7. **Prepare Proposal:** Draft using templates in `07-templates/` under `11-change-management/proposals/<PROPOSAL-ID>.md` with `status: proposed`.
8. **Obtain Approval:** Present concise summary, affected canonical files, rationale, and risks to the user; wait for explicit approval.
9. **Persist:** Move/write approved record into its canonical directory with `status: validated` and `approved_by: user`.
10. **Validate:** Run `node scripts/validate-memory.mjs` and `node scripts/build-indexes.mjs` (`exit code 0`).
11. **Evaluate:** Review post-task whether retrieved memory improved execution and prevented recurrence.
12. **Maintain:** Periodically audit for staleness, broken links, or duplicate rules (`10-evaluation/`).
13. **Deprecate or Archive:** Transition superseded records to `status: deprecated` or move to `11-change-management/archive/` with `supersedes: <NEW-ID>`.

---

## 2. Status Taxonomy

| Status | Meaning | Allowed Location |
| :--- | :--- | :--- |
| `proposed` | Drafted, unapproved candidate knowledge | `11-change-management/proposals/` |
| `validated` | Evidence-verified and human-approved canonical knowledge | Canonical directories (`02..06`, `08..09`) |
| `deprecated` | Superseded by newer validated knowledge (kept readable for historical trace) | Canonical directory or `11-change-management/archive/` |
| `rejected` | Proposal declined during review (preserved with rationale) | `11-change-management/archive/` |
| `archived` | Retired historical record no longer active in retrieval | `11-change-management/archive/` |

---

## 3. Autonomous vs Approval-Required Actions

- **Agents MAY autonomously:** Read Home Repo knowledge, search incidents/indexes, analyze project code/logs, detect duplicates/conflicts, draft proposals in `11-change-management/proposals/`, and run `validate-memory.mjs`.
- **Agents MUST pause for explicit human approval before:** Writing/editing canonical `00..09` or `scripts/` files, promoting project insights to global memory, changing standards or core rules, deprecating/archiving validated knowledge, or committing changes to `main`.
