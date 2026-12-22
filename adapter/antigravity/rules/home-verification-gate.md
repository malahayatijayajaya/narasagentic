---
trigger: model_decision
description: >-
  Apply {{HOME_REPO_POSIX}}/06-skills/verification-contract/SKILL.md and invoke
  the fresh-context verifier subagent before declaring completion on Track 1-2 features,
  bug fixes, API/DB/migration/money/auth changes, or Home Repo scripts/hooks modifications.
---

# Verification Contract & Independent Verifier Gate

1. Before implementing Track 1–2 or high-risk changes, lock acceptance criteria (`GIVEN/WHEN/THEN`, negative scenarios, target `E2–E5` level) using `{{HOME_REPO_POSIX}}/06-skills/verification-contract/SKILL.md`. Never silently edit a locked contract.
2. Before declaring completion on Track 2, API/DB/money/auth, or Home Repo `scripts/`/`hooks/` changes, invoke the independent `verifier` subagent with **only** the locked contract, `git diff`, and test files/commands (omit builder self-justification prose).
3. On critical business/auth/parser/hook hunks, run diff-scoped `mutation-check` (`06-skills/mutation-check/SKILL.md`). Report `INCONCLUSIVE` honestly whenever required runtime/DB/browser proof is unavailable.
