---
id: INC-YYYY-NNN
title: "<Short Descriptive Failure Title>"
type: incident
domain: "<antigravity|frontend|backend|database|security|testing|windows>"
scope: "<project|cross-project|global>"
project_id: "<PRJ-XXX or global>"
status: proposed
confidence: "<low|medium|high>"
source_project: "<Project Name>"
evidence:
  - "<Command output, log snippet path, or doc URL>"
related: []
supersedes: null
created_at: YYYY-MM-DD
updated_at: YYYY-MM-DD
approved_by: pending
tags: []
---

# Incident: <Title>

> **Security Check:** Confirm zero API keys, tokens, passwords, or PII appear in this record before saving.

## 1. Classification & Impact
- **Category:** `<reproducible-error | architectural | workflow | recurring | security | assumption | config | external-dep>`
- **Severity:** `<CRITICAL | HIGH | MEDIUM | LOW>`
- **Affected Component:** `<File, service, tool, or platform surface>`

## 2. Observed vs Expected Behavior
- **Observed:** `<Exact symptom and error message>`
- **Expected:** `<Expected behavior>`
- **Reproduction Steps:** `<Minimal steps>`

## 3. Root Cause Analysis
- **Investigation Method:** `<5-Whys | Code-path trace | Doc check | Hypothesis test>`
- **Confirmed Root Cause:** `<Confirmed cause or explicit uncertainty>`

## 4. Resolution & Verification
- **Corrective Action:** `<Exact fix>`
- **Verification Receipt:** `<Command + exit code 0 / observed check>`
