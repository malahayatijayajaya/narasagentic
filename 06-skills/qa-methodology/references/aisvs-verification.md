# OWASP AISVS Verification Guide for QA Engineers / SDETs

The **OWASP AI Security Verification Standard (AISVS)** provides verifiable, testable security controls for AI-enabled and agentic software. As a QA Engineer / SDET, you own the verification test harness that validates these controls before code ships.

## Core AISVS Verification Categories for QA

### 1. C2 & C11: Input Validation & Adversarial Fuzzing
- **Special Character Injection:** Assert that special characters (e.g. `*`, `#`, `<script>`, `'; DROP TABLE;--`, XML brackets, null bytes `\0`, unicode direction overrides) do not break business logic, corrupt document generation, or trigger remote execution.
- **Boundary Value Analysis (BVA):** Test minimum, maximum, and extreme lengths for all text inputs (client names, phone numbers, item lists, notes).
- **Prompt & Template Injection:** Test template variables (e.g. `[NAMA]`, `[APLIKASI]`) and external docs to ensure untrusted text cannot overwrite or inject unexpected directives.

### 2. C7: Output Control & Format Safety
- **Invariant Assertions:** For every document, UI render, or API response, assert that required markers and sanitization match specifications (e.g. HTML/Markdown output safely escaped against XSS).
- **Format Conformance:** Validate that generated files (DOCX, PDF, JSON, SVG) conform to valid schema structures and do not contain corrupted binary streams or unclosed tags.
- **Data Leakage & PII Masking:** Assert that sensitive credentials, connection strings, or unmasked client tokens do not appear in generated outputs or application logs.

### 3. C9 & C10: Agentic & Tool Execution Verification
- **Tool Sandbox Boundaries:** Validate that tools and service generators write only to approved project/output directories and cannot write to system folders (`C:\Windows`, root drives, or outside workspace).
- **State Integrity:** Ensure idempotent behaviors: running a document generation or calculation multiple times with identical inputs produces consistent, predictable outputs without race conditions.

### 4. C12: Automated Verification Receipts
- Every test suite execution must produce a verifiable terminal exit code (`0` for success).
- Maintain 100% pass rate (`0` failed, `0` skipped) on all regression test suites before granting a release sign-off.
