# `<NN_stage-name>` — Context Contract (`CONTEXT.md`)

> Single job: `<One-sentence responsibility of this folder/stage>`.
> Context Budget Ceiling: `<= 8,000` tokens total (contract + inputs + references).

## Inputs
- **Working (this run):** `<../NN-1_prev/output/artifact.md>`
- **Reference (every run):** `<../../_shared/standards.md>`
- **Do NOT load (Context Exclusion):** `<other stages' references, earlier runs, unrelated modules>`

## Process
1. Verify all required inputs exist and are non-empty; halt immediately if missing.
2. Execute `<deterministic command or bounded agent task>` from the workspace root.
3. Write outputs strictly to `output/`.

## Outputs
- `output/<artifact-name.md>`

## Stage Gate (`check.md`)
- **Verifier:** `<Human | Deterministic Script | Reviewer Subagent>`
- **Acceptance Criterion:** `<Concrete, testable pass condition>`
- **Artifact:** Write `output/check.md` with first line `pass` or `fail: <reason>`. Never advance on `fail`.
