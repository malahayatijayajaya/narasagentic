---
name: claude-security
description: >-
  Researcher vs Adversarial Verifier security scanner and threat modeling skill.
  Hunts for semantic vulnerabilities, filters false positives with reachability/impact/defense refutation,
  and generates style-matched patch files.
disable-model-invocation: false
---

# Claude Security — Dual-Agent Adversarial Vulnerability Scanner

Inspired by Anthropic's official `claude-security` plugin (`anthropics/claude-plugins-official`).

This skill turns security reviews into an **adversarial debate** between two specialized mindsets to eliminate false positives and produce concrete, verified patches.

---

## 1. Dual-Agent Architecture: Hunter vs Verifier

```
┌─────────────────────────────────┐
│       scan-researcher           │
│   (Hunter & Threat Modeler)     │
│   - Entry points & Trust bounds │
│   - Taint & Data Flow Analysis  │
│   - Surfaces Candidate Findings │
└───────────────┬─────────────────┘
                │ Candidate Findings
                ▼
┌─────────────────────────────────┐
│        scan-verifier            │
│  (Adversary / Devil's Advocate) │
│   - Read-only independent audit │
│   - 3-Gate Refutation Challenge │
│   - Discards False Positives    │
└───────────────┬─────────────────┘
                │ Verified Exploitable Findings
                ▼
┌─────────────────────────────────┐
│     Targeted Style-Matched      │
│      Patch File (.patch)        │
└─────────────────────────────────┘
```

### Phase 1: `scan-researcher` (Threat Hunter)
1. **Threat Modeling:** Maps entry points (REST controllers, webhooks, file parsers), trust boundaries, and data sinks (SQL queries, file storage, OS commands).
2. **Semantic & Business Logic Hunting:**
   - **IDOR / BOLA:** Verifies user identity is bound to resource tenant/session.
   - **Race Conditions:** Checks database transactions for concurrency safety under load.
   - **Taint Analysis:** Traces unsanitized user inputs into sensitive functions.
3. **Surfaces Candidates:** Proposes candidate security findings with suspected reproduction paths.

### Phase 2: `scan-verifier` (Adversarial Refutation)
The verifier aggressively attempts to **disprove** candidate findings using the **3-Gate Criteria**. A finding is rejected unless all 3 gates pass:
1. **Reachability:** Is the execution path actually reachable by an external attacker, or is it internal/dead code?
2. **Impact:** Does triggering this code produce real, measurable harm (data leak, privilege escalation, corruption), or is it benign?
3. **Defenses:** Are there upstream defenses (reverse proxy, framework auto-escaping, ORM parameterization, middleware) that already neutralize the threat?

### Phase 3: Targeted Remediation
- Generates precise, style-matched `.patch` diffs.
- Preserves existing public API contracts and error handling conventions.
- Minimal lines of code changed (Ponytail principle applied to security patches).
