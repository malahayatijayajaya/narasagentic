---
id: STD-FE-001
title: Frontend Design, Motion & WCAG 2.2 Standard
type: standard
domain: frontend
scope: global
status: validated
confidence: high
source_project: global-standards
evidence:
  - "06-skills/design-engineering/SKILL.md"
  - "06-skills/taste-skill/SKILL.md"
  - "06-skills/fe/SKILL.md"
related: [STD-GIT-001, STD-QA-001]
supersedes: null
created_at: 2026-12-15
updated_at: 2026-12-15
approved_by: user
tags: [frontend, ui, motion, accessibility, wcag]
---

# Frontend, Motion & Accessibility Standard

- **Surface Mode Selection:** Distinguish **Operate** screens (dashboards/tables/forms: fixed `rem` scale, `tabular-nums`, `<=5%` accent, skeletons) from **Persuade/Experience** pages before coding (`06-skills/taste-skill/`).
- **Motion & React 19/Next.js:** Honor Frequency Gate (`0ms` on frequent shortcuts), `--ease-out` / `bounce: 0` springs, GPU-only `transform`/`opacity`, `prefers-reduced-motion`, and `<ViewTransition>` + `startTransition` (`06-skills/design-engineering/`).
- **Worst-Case UI & WCAG 2.2:** Stress-test at `320px` and `200%` zoom (`min-width: 0`, `flex-shrink: 0`, `overflow-wrap: anywhere`), `40–44px` hit targets, `:focus-visible`, and full `loading/empty/error/disabled` states. Sanitize dynamic HTML/Markdown (AISVS C7).
