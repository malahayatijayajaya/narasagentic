# Change Spec Delta: `<change-id>` (`Track 1: Brownfield SDD`)

> Store in `changes/<change-id>/spec-delta.md`. Archive to `changes/archive/YYYY-MM-DD-<change-id>/` once Definition of Done (`DoD`) is verified.

## 1. Change Summary
- **Goal:** `<Why this change is needed>`
- **Blast Radius:** `<Affected modules, APIs, UI routes, or tables>`
- **HITL Approval:** `<pending | approved by user on YYYY-MM-DD>`

## 2. Spec Delta

### ADDED Requirements
- **REQ-ADD-01:** The system SHALL `<new behavior>`.
  - **Scenario (WHEN / THEN):**
    - **WHEN** `<trigger / precondition>`
    - **THEN** `<observable outcome>`

### MODIFIED Requirements
- **REQ-MOD-01:** `<Existing requirement>` now SHALL `<updated behavior>`.
  - **Scenario (WHEN / THEN):**
    - **WHEN** `<trigger>`
    - **THEN** `<updated outcome>`

### REMOVED Requirements
- **REQ-REM-01:** `<Deprecated requirement and migration/fallback note>`.

## 3. Bounded Task Checklist & Verification (`DoD`)
- [ ] Implementation matches Spec Delta (`ponytail` minimal diff)
- [ ] Unit / integration / 1-hop regression tests pass (`exit code 0`)
- [ ] Living docs updated & change folder archived to `changes/archive/`
