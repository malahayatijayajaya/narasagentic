---
id: PREV-003
title: Decode URI-Encoded Segments Before Filesystem Writes
type: prevention-rule
domain: windows
scope: global
applicability: Any path derived from Antigravity project JSONs or `file:///` links containing spaces
status: validated
confidence: high
source_project: Engineering Academy
evidence:
  - "INC-2026-003"
related: [INC-2026-003, LESSON-2026-003]
supersedes: null
created_at: 2026-12-15
updated_at: 2026-12-15
approved_by: user
tags: [windows, paths, uri]
---

# Prevention Rule: Never Write Literal `%20` Into Filesystem Paths

## Rule Statement
Never pass URL-encoded strings (`%20`, `%3A`) directly to `write_file`, `edit_file`, or shell commands. Verify the target parent directory exists on disk (`Test-Path`) before writing into a project directory containing spaces.
