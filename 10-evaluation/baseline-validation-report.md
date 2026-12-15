# Baseline Validation Report (`narasagentic`)

Run the automated checks below after cloning or updating `narasagentic`:

```bash
node scripts/validate-memory.mjs
node scripts/build-indexes.mjs --check
node --test scripts/test-home-system.mjs
```

All checks must exit with code `0` (`0` failed, `0` skipped, `0` secret leaks, `0` broken links).
