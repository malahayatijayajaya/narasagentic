# Baseline Validation Report (`narasagentic`)

Run the automated checks below after cloning or updating `narasagentic`:

```bash
node scripts/validate-memory.mjs
node scripts/build-indexes.mjs --check
node scripts/setup.mjs --dry-run
node scripts/self-eval.mjs
```

All checks must exit with code `0` (`0` failed, `0` skipped, `0` warnings, `0` secret leaks, `0` broken links).

## Latest Verified Receipt (`v2.2`, Commit `700a9a1`)

- `validate-memory.mjs`: `PASS` (`18` governed records, `140` docs link-checked, `0` warning(s), `0` secret leaks, `0` broken links)
- `build-indexes.mjs --check`: `PASS` (`INDEX CHECK PASSED: 3 prevention rules, 3 incidents, 3 lessons, 2 memory records`)
- `setup.mjs --dry-run`: `PASS` (renders slim `AGENTS.md`, `4` personas + `verifier.md`, `3` rules incl. `home-verification-gate.md`, `hooks.json`, `skills.json`)
- `self-eval.mjs`: `PASS` (`21/21` tests passed, `0` skipped, `13/13` targeted mutants killed, adapter size `2,689` bytes)

*Scope caveat: `13/13` mutants represent targeted fault injection across validator, hooks, aggregator, EI extractor, and EI validator — not exhaustive mutation coverage.*
