---
id: INC-2026-003
title: URI-Encoded Directory Leak Created C:\Engineering%20Academy
type: incident
domain: windows
scope: global
project_id: PRJ-003
status: validated
confidence: high
source_project: Engineering Academy
evidence:
  - "C:/Users/USER/.gemini/config/projects/72ef1059-6e0d-4241-b1a4-420e0cd3fbf8.json"
  - "C:/Engineering%20Academy/assessments/tier-3-assessment.md"
related: [LESSON-2026-003, PREV-003]
supersedes: null
created_at: 2026-12-15
updated_at: 2026-12-15
approved_by: user
tags: [windows, paths, uri-encoding]
---

# Incident: Stray `C:\Engineering%20Academy` Directory From Un-Decoded Folder URI

## 1. Classification & Impact
- **Category:** `environment`
- **Severity:** `LOW`
- **Affected Component:** `C:\Engineering Academy` vs stray `C:\Engineering%20Academy`

## 2. Observed vs Expected Behavior
- **Observed:** `C:\Engineering%20Academy\assessments\tier-3-assessment.md` exists outside the git repo `C:\Engineering Academy`.
- **Expected:** Assessment files belong inside `C:\Engineering Academy\assessments\`.

## 3. Root Cause Analysis
- **Investigation Method:** Compared Antigravity project JSON `folderUri` (`file:///c%3A/Engineering%20Academy`) against disk tree.
- **Confirmed Root Cause:** Writing a path copied from a URL-encoded `file:///` URI without `decodeURIComponent` created literal `%20` in the Windows folder name.

## 4. Resolution & Verification
- **Corrective Action:** Documented `PREV-003` and kept `C:\engineering-intelligence-home` path space-free. Original stray file preserved untouched pending user cleanup approval.
