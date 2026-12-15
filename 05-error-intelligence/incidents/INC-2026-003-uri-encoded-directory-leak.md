---
id: INC-2026-003
title: URI-Encoded Directory Leak From Un-Decoded Folder URI
type: incident
domain: windows
scope: global
project_id: PRJ-001
status: validated
confidence: high
source_project: sample-workspace
evidence:
  - "Writing a path containing literal %20 created a stray duplicate directory on NTFS"
related: [LESSON-2026-003, PREV-003]
supersedes: null
created_at: 2026-12-15
updated_at: 2026-12-15
approved_by: maintainer
tags: [windows, paths, uri-encoding]
---

# Incident: Stray `%20` Directory From Un-Decoded `file:///` URI

## 1. Classification & Impact
- **Category:** `environment`
- **Severity:** `LOW`
- **Affected Component:** Filesystem paths with spaces

## 2. Observed vs Expected Behavior
- **Observed:** Writing a file to a path copied from an un-decoded `file:///` URI (`%20`) created a stray duplicate directory instead of writing to the real workspace.
- **Expected:** Paths must be URI-decoded before filesystem operations.

## 3. Root Cause Analysis
- **Confirmed Root Cause:** Literal `%20` passed to file-creation tools instead of `decodeURIComponent(...)`.

## 4. Resolution & Verification
- **Corrective Action:** Documented `PREV-003` and used hyphenated space-free directory names for `narasagentic`.
