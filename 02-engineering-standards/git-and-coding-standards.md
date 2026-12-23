---
id: STD-GIT-001
title: Git Governance, Coding Standards & Ponytail Minimalism
type: standard
domain: engineering
scope: global
status: validated
confidence: high
source_project: global-standards
evidence:
  - "06-skills/engineering-standards/references/git-and-coding-standards.md"
  - "06-skills/ponytail/SKILL.md"
related: [STD-DOC-001]
supersedes: null
created_at: 2026-12-15
updated_at: 2026-12-15
approved_by: user
tags: [git, coding-standards, ponytail, modularity]
---

# Git, Coding & Minimalism Standard

- **Branch & PR Governance:** Protect `main`; branch as `feature|fix|refactor|docs/<TASK-ID>-<desc>`; enforce formatting, lint, build, and tests (`exit code 0`) before merge; never run destructive git resets (`git reset --hard`, `git checkout .`, `git clean -fd`).
- **Modular Structure:** Prefer feature-based modular monoliths (`src/features/<feature>/`, `src/shared/`, `src/infrastructure/`) over premature microservices or cross-feature internal imports.
- **Ponytail Ladder of Laziness (Build Mode):** Walk `YAGNI -> Reuse -> Stdlib -> Native Platform -> Installed Package -> One-liner -> Minimal Viable Code` before adding abstractions or new packages (never add unapproved dependencies; never compromise ACID, security, or a11y).
- **Stack Policy:** Choose tech from real project constraints. For modern greenfield web apps where requirements fit, prefer Next.js + React + JS/JSX (or TypeScript when justified, documented per project) + Tailwind CSS + Express REST + Prisma + PostgreSQL + Argon2id + Zod.
- **Shared / Guest Repo Rule (*Universal Principles vs. Repo-Local Opinions*):** In `ownership: shared | external` repos, keep universal principles (minimalism, security, error handling, tests) while **mirroring the nearest existing files** for folder layout, naming, stack, ORM, linter, commit/PR format, and `.gitignore` (put personal ignores in `.git/info/exclude` instead of editing shared `.gitignore`). Never force `src/features/` or drive-by refactors into another team's codebase.
