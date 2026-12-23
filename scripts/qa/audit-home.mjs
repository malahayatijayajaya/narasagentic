#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HOME_REPO = path.resolve(import.meta.dirname, '..', '..');
const DEFAULT_ADAPTER_DIR = path.join(HOME_REPO, 'adapter', 'antigravity');
const DEFAULT_USER_CFG_DIR = path.join(os.homedir(), '.gemini', 'config');

function runNode(scriptPath, args = []) {
  return spawnSync('node', [scriptPath, ...args], { encoding: 'utf8' });
}

function checkHookEntrypoints(hooksFile, homeRepo) {
  const missing = [];
  if (!fs.existsSync(hooksFile)) return { ok: false, checked: 0, missing: ['hooks.json missing'] };
  let cfg;
  try {
    cfg = JSON.parse(fs.readFileSync(hooksFile, 'utf8'));
  } catch (err) {
    return { ok: false, checked: 0, missing: [`hooks.json invalid JSON: ${err.message}`] };
  }
  let checked = 0;
  const homePosix = homeRepo.replace(/\\/g, '/');
  const scanCommands = (nodeObj) => {
    if (!nodeObj || typeof nodeObj !== 'object') return;
    if (Array.isArray(nodeObj)) {
      for (const item of nodeObj) scanCommands(item);
      return;
    }
    if (typeof nodeObj.command === 'string') {
      const cmdExpanded = nodeObj.command
        .replace(/\{\{HOME_REPO_POSIX\}\}/g, homePosix)
        .replace(/\{\{HOME_REPO_PATH\}\}/g, homeRepo);
      const matches = cmdExpanded.matchAll(/(?:[a-zA-Z]:)?[\\/][^\s"'`]+\.(?:mjs|js|cjs|ps1|cmd)/gi);
      for (const m of matches) {
        checked++;
        if (!fs.existsSync(m[0])) missing.push(m[0]);
      }
    }
    for (const val of Object.values(nodeObj)) scanCommands(val);
  };
  scanCommands(cfg);
  return { ok: missing.length === 0, checked, missing: [...new Set(missing)] };
}

function checkBudgets(adapterDir) {
  const files = [];
  const agentsMd = path.join(adapterDir, 'AGENTS.md');
  const warnings = [];
  const errors = [];
  let totalRulesAndAgents = 0;

  if (fs.existsSync(agentsMd)) {
    const size = fs.statSync(agentsMd).size;
    files.push({ file: 'AGENTS.md', bytes: size });
    if (size > 24_000) errors.push(`AGENTS.md exceeds 24,000 B cap (${size} B)`);
    else if (size > 4_096) warnings.push(`AGENTS.md exceeds lean 4,096 B target (${size} B)`);
    totalRulesAndAgents += size;
  } else {
    errors.push('Adapter AGENTS.md missing');
  }

  for (const sub of ['rules', 'agents']) {
    const dir = path.join(adapterDir, sub);
    if (!fs.existsSync(dir)) continue;
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (!entry.isFile() || !entry.name.endsWith('.md')) continue;
      const full = path.join(dir, entry.name);
      const size = fs.statSync(full).size;
      files.push({ file: `${sub}/${entry.name}`, bytes: size });
      totalRulesAndAgents += size;
      if (size > 6_144) warnings.push(`${sub}/${entry.name} is large (${size} B; aim <= 6,144 B)`);
    }
  }
  return { ok: errors.length === 0, totalRulesAndAgents, files, warnings, errors };
}

function checkSkillsCatalog(homeRepo) {
  const skillsDir = path.join(homeRepo, '06-skills');
  const catalogFile = path.join(homeRepo, '04-memory', 'procedural', 'README.md');
  if (!fs.existsSync(skillsDir) || !fs.existsSync(catalogFile)) {
    return { ok: false, uncataloged: ['06-skills or procedural/README.md missing'], totalDirs: 0 };
  }
  const catalog = fs.readFileSync(catalogFile, 'utf8');
  const dirs = fs.readdirSync(skillsDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  const uncataloged = dirs.filter((d) => !catalog.includes(`06-skills/${d}/`) && !catalog.includes(`\`${d}\``));
  return { ok: uncataloged.length === 0, totalDirs: dirs.length, uncataloged };
}

function checkOpenProposals(homeRepo, nowMs = Date.now()) {
  const propDir = path.join(homeRepo, '11-change-management', 'proposals');
  if (!fs.existsSync(propDir)) return { count: 0, stale: [] };
  const files = fs.readdirSync(propDir).filter((f) => f.endsWith('.md') && f !== 'README.md');
  const stale = [];
  for (const f of files) {
    const full = path.join(propDir, f);
    const stat = fs.statSync(full);
    const ageDays = Math.floor((nowMs - stat.mtimeMs) / 86_400_000);
    if (ageDays > 14) stale.push({ file: f, ageDays });
  }
  return { count: files.length, open: files, stale };
}

function checkMcpPinning(mcpFile) {
  const unpinned = [];
  if (!fs.existsSync(mcpFile)) return { ok: true, unpinned };
  try {
    const cfg = JSON.parse(fs.readFileSync(mcpFile, 'utf8'));
    for (const [name, spec] of Object.entries(cfg?.mcpServers || {})) {
      const args = Array.isArray(spec?.args) ? spec.args : [];
      const argsStr = args.join(' ');
      if (/@latest\b/i.test(argsStr)) {
        unpinned.push(name);
      } else if (/\bnpx\b/i.test(argsStr)) {
        const pkg = args.find((a) => /^@[a-z0-9-]+\/[a-z0-9._-]+(?:@.*)?$/i.test(a));
        if (pkg && !/@\d+\.\d+\.\d+/.test(pkg)) unpinned.push(name);
      }
    }
  } catch {
    return { ok: false, unpinned: ['mcp_config.json parse error'] };
  }
  return { ok: true, unpinned };
}

export function auditHomeRepo(opts = {}) {
  const homeRepo = opts.homeRepo || HOME_REPO;
  const adapterDir = opts.adapterDir || DEFAULT_ADAPTER_DIR;
  const userCfgDir = opts.userCfgDir || DEFAULT_USER_CFG_DIR;

  const valRes = runNode(path.join(homeRepo, 'scripts', 'validate-memory.mjs'));
  const idxRes = runNode(path.join(homeRepo, 'scripts', 'build-indexes.mjs'), ['--check']);
  const aggRes = runNode(path.join(homeRepo, 'scripts', 'aggregate-failures.mjs'), ['--json']);
  const agg = aggRes.status === 0 ? JSON.parse(aggRes.stdout || '{}') : { totalEvents: 0, candidates: [], unverifiedStops: { totalStops: 0, sessionsWithStops: 0 } };

  const hooks = checkHookEntrypoints(path.join(adapterDir, 'hooks.json'), homeRepo);
  const budgets = checkBudgets(adapterDir);
  const skills = checkSkillsCatalog(homeRepo);
  const proposals = checkOpenProposals(homeRepo);
  const mcp = checkMcpPinning(path.join(userCfgDir, 'mcp_config.json'));

  const warnings = [
    ...budgets.warnings,
    ...mcp.unpinned.map((n) => `Unpinned MCP server: ${n}`),
    ...proposals.stale.map((p) => `Proposal open > 14d: ${p.file} (${p.ageDays}d)`),
  ];

  const errors = [
    ...(valRes.status === 0 ? [] : ['validate-memory.mjs failed']),
    ...(idxRes.status === 0 ? [] : ['build-indexes.mjs --check failed']),
    ...(!hooks.ok ? hooks.missing.map((m) => `Missing hook entrypoint: ${m}`) : []),
    ...budgets.errors,
    ...(!skills.ok ? skills.uncataloged.map((s) => `Uncataloged skill dir: ${s}`) : []),
  ];

  return {
    timestamp: new Date().toISOString(),
    ok: errors.length === 0,
    checks: {
      validatorPassed: valRes.status === 0,
      indexesInSync: idxRes.status === 0,
      hooks,
      budgets: { totalRulesAndAgents: budgets.totalRulesAndAgents, files: budgets.files },
      skillsCatalog: skills,
      proposals,
      mcpPinning: mcp,
      telemetry: {
        totalFailureEvents: agg.totalEvents || 0,
        recurrenceCandidates: (agg.candidates || []).length,
        unverifiedStops: agg.unverifiedStops?.totalStops || 0,
        sessionsWithUnverifiedStops: agg.unverifiedStops?.sessionsWithStops || 0,
      },
    },
    warnings,
    errors,
  };
}

function main() {
  const json = process.argv.includes('--json');
  const report = auditHomeRepo();
  if (json) {
    process.stdout.write(JSON.stringify(report, null, 2) + '\n');
    process.exit(report.ok ? 0 : 1);
  }
  console.log(`HOME REPO AUDIT (${report.ok ? 'PASS' : 'FAIL'}):`);
  console.log(` - Validator: ${report.checks.validatorPassed ? 'PASS' : 'FAIL'} | Indexes: ${report.checks.indexesInSync ? 'PASS' : 'FAIL'}`);
  console.log(` - Hook Entrypoints: ${report.checks.hooks.checked} checked (${report.checks.hooks.ok ? 'OK' : 'MISSING'})`);
  console.log(` - Rules+Agents Budget: ${report.checks.budgets.totalRulesAndAgents} B across ${report.checks.budgets.files.length} files`);
  console.log(` - Skills Catalog: ${report.checks.skillsCatalog.totalDirs} dirs (${report.checks.skillsCatalog.ok ? 'all cataloged' : 'drift'})`);
  console.log(` - Open Proposals: ${report.checks.proposals.count} | Unpinned MCP: ${report.checks.mcpPinning.unpinned.length}`);
  console.log(` - Telemetry: ${report.checks.telemetry.totalFailureEvents} failures, ${report.checks.telemetry.recurrenceCandidates} recurrence candidate(s), ${report.checks.telemetry.unverifiedStops} unverified stop(s)`);
  for (const w of report.warnings) console.log(` [WARN] ${w}`);
  for (const e of report.errors) console.error(` [ERROR] ${e}`);
  process.exit(report.ok ? 0 : 1);
}

const isEntry = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntry) main();
