---
trigger: model_decision
description: >-
  Check {{HOME_REPO_POSIX}}/05-error-intelligence/INDEX.md and apply the incident-rca
  and memory-steward skills whenever debugging reproducible errors, handling recurring test failures,
  processing user corrections, or executing /learn.
---

# Error Intelligence & Memory Stewardship Router

1. Before investigating or retrying a non-trivial failure, read `{{HOME_REPO_POSIX}}/05-error-intelligence/INDEX.md` to check existing `PREV-*` prevention rules and `INC-*` incidents.
2. If an error recurs despite an existing `PREV-*` rule, diagnose why the rule failed (`not retrieved`, `too vague`, `ignored`, `wrong applicability`, or `environment changed`).
3. After resolving a meaningful failure or receiving a reusable user correction (including `/learn`), draft a sanitized proposal inside `{{HOME_REPO_POSIX}}/11-change-management/proposals/` using `07-templates/memory-proposal-template.md`, run `node {{HOME_REPO_POSIX}}/scripts/validate-memory.mjs`, and pause for human approval.
