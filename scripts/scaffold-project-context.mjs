#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { initProjectEi } from './ei/init.mjs';
import { renderOntologyDocs } from './ei/render-docs.mjs';

function parseArgs(argv) {
  let projectDir = '';
  let apply = false;
  let initEi = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--project' && argv[i + 1]) projectDir = argv[++i];
    else if (argv[i] === '--apply') apply = true;
    else if (argv[i] === '--init-ei') initEi = true;
  }
  return { projectDir, apply, initEi };
}

function detectProjectProfile(dir) {
  const name = path.basename(dir);
  const hasPkg = fs.existsSync(path.join(dir, 'package.json'));
  const hasPy = fs.existsSync(path.join(dir, 'pyproject.toml')) || fs.existsSync(path.join(dir, 'requirements.txt'));
  const hasDocs = fs.existsSync(path.join(dir, 'docs'));
  let stack = 'Markdown / Scripting';
  let archetype = 'Sequential Pipeline | Knowledge Bundle';
  if (hasPkg) {
    const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
    const deps = Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }).slice(0, 5).join(', ');
    stack = `Node.js / TypeScript${deps ? ` (${deps})` : ''}`;
    archetype = 'Software Codebase';
  } else if (hasPy) {
    stack = 'Python';
    archetype = 'Software Codebase';
  }
  return { name, stack, archetype, hasDocs };
}

function buildRouterMarkdown(profile) {
  return [
    `# AGENTS.md — ${profile.name} Context Router`,
    '',
    `> Slim conditional context router (< 60 lines). Canonical global governance: \`C:\\engineering-intelligence-home\`.`,
    '',
    '## Identity & Track',
    `- **Project:** \`${profile.name}\``,
    `- **Archetype:** \`${profile.archetype}\``,
    '- **Default Track:** `Track 1: Brownfield Spec-Delta` (use `Track 0` for 1–2 file hotfixes)',
    `- **Stack:** \`${profile.stack}\``,
    '',
    '## Hard Invariants',
    '1. Follow `C:\\engineering-intelligence-home` governance (HITL approval before schema/contract/destructive changes; AISVS C5/C9/C10).',
    '2. Never claim completion without an observed verification receipt (`exit code 0`).',
    '',
    '## Conditional Context Routing (JIT Load)',
    '| Task / Scope | Load Only This Path |',
    '| :--- | :--- |',
    profile.hasDocs ? '| Architecture & domain docs | `docs/` |' : '| Project overview | `README.md` |',
    '| Active feature changes (`Track 1`) | `changes/<change-id>/` |',
    '| Local rules & memory | `.agents/` |',
    '',
  ].join('\n');
}

function main() {
  const { projectDir, apply, initEi } = parseArgs(process.argv.slice(2));
  if (!projectDir || !fs.existsSync(projectDir)) {
    console.error('Usage: node scaffold-project-context.mjs --project <dir> [--apply] [--init-ei]');
    process.exit(1);
  }
  const agentsPath = path.join(projectDir, 'AGENTS.md');
  const dotAgentsDir = path.join(projectDir, '.agents');
  const hasAgents = fs.existsSync(agentsPath);
  const hasDotAgents = fs.existsSync(dotAgentsDir);

  if (hasAgents && !initEi) {
    console.log(`OK: '${projectDir}' already has AGENTS.md.`);
    return;
  }

  const profile = detectProjectProfile(projectDir);
  if (!apply && (!hasAgents || initEi)) {
    const missing = [!hasAgents ? 'AGENTS.md' : null, initEi ? '.ei/ & docs/ontology/' : null].filter(Boolean).join(' and ');
    console.log(`CHECK: '${projectDir}' requires --apply before creating/updating ${missing} (detected ${profile.archetype} / ${profile.stack}).`);
    process.exit(2);
  }

  if (!hasAgents && apply) {
    fs.writeFileSync(agentsPath, buildRouterMarkdown(profile), 'utf8');
    if (!hasDotAgents) fs.mkdirSync(path.join(dotAgentsDir, 'rules'), { recursive: true });
    console.log(`SCAFFOLDED: Created slim AGENTS.md router (${profile.stack}) in '${projectDir}'.`);
  }

  if (initEi && apply) {
    const eiRes = initProjectEi(projectDir);
    const docRes = renderOntologyDocs(projectDir);
    console.log(`EI INITIALIZED: ${eiRes.project_id} (${eiRes.nodes} nodes, ${eiRes.edges} edges, ${docRes.files_total} human ontology docs rendered).`);
  }
}

main();
