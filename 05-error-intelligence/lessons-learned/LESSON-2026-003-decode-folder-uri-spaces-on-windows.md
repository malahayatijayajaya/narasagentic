---
id: LESSON-2026-003
title: Decode File URIs and Prefer Space-Free Root Paths for Automation
type: lesson
domain: windows
scope: global
applicability: Windows paths containing spaces or `file:///` workspace URIs
status: validated
confidence: high
source_project: Engineering Academy
evidence:
  - "INC-2026-003"
related: [INC-2026-003, PREV-003]
supersedes: null
created_at: 2026-12-15
updated_at: 2026-12-15
approved_by: user
tags: [windows, paths, uri]
---

# Lesson: Avoid Un-Decoded `%20` Paths in Tool Calls

## 1. Context & Incorrect Assumption
- **Wrong Assumption:** Passing a path derived from `file:///...%20...` directly to file-creation tools maps to the human-readable folder.

## 2. Generalized Principle
- Filesystem tools treat `%20` literally on NTFS. Always decode URIs before file writes and use hyphenated space-free directory names for automation infrastructure (`C:\engineering-intelligence-home`).
