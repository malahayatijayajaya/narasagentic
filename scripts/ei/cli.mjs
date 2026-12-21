#!/usr/bin/env node
import { loadConfig } from './common.mjs';
import { initProjectEi } from './init.mjs';
import { updateProjectEiIncremental } from './update.mjs';
import { retrieveContext } from './retrieve.mjs';
import { analyzeImpact, loadGraph, shortestPath } from './graph.mjs';
import { formatValidationReport, validateProjectEi } from './validate.mjs';
import { renderOntologyDocs } from './render-docs.mjs';

function parseArgs(argv) {
  const cmd = argv[0] || '';
  const opts = { project: process.cwd(), json: false, strict: false, check: false, noDocsCheck: false, full: false };
  const positional = [];
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--project' && argv[i + 1]) opts.project = argv[++i];
    else if (a === '--project-id' && argv[i + 1]) opts.projectId = argv[++i];
    else if (a === '--name' && argv[i + 1]) opts.name = argv[++i];
    else if (a === '--budget' && argv[i + 1]) opts.budget = Number(argv[++i]);
    else if (a === '--depth' && argv[i + 1]) opts.depth = Number(argv[++i]);
    else if (a === '--top-k' && argv[i + 1]) opts.topK = Number(argv[++i]);
    else if (a === '--json') opts.json = true;
    else if (a === '--strict') opts.strict = true;
    else if (a === '--check') opts.check = true;
    else if (a === '--no-docs-check') opts.noDocsCheck = true;
    else if (a === '--full') opts.full = true;
    else if (a === '--include-history') opts.includeHistory = true;
    else positional.push(a);
  }
  return { cmd, opts, positional };
}

function main() {
  const { cmd, opts, positional } = parseArgs(process.argv.slice(2));

  if (!cmd || cmd === '--help' || cmd === '-h') {
    console.log(
      [
        'Usage: node scripts/ei/cli.mjs <command> [args] [--project <dir>] [--json]',
        'Commands:',
        '  init [--project-id ID] [--name NAME]   Initialize isolated .ei/ knowledge system',
        '  update [--full]                        Incremental hash-based refresh (--full rebuilds auto graph)',
        '  rebuild                                Alias for update --full (recovery/consistency rebuild)',
        '  retrieve "<query>" [--budget N]        Hybrid BM25 + synonym + RRF + graph context',
        '  impact <nodeId|name|filePath>          Direct & indirect dependency impact analysis',
        '  path <fromId> <toId>                   Shortest path connecting two graph nodes',
        '  validate [--strict] [--no-docs-check]  6-dimension integrity & drift validation',
        '  render-docs [--check]                  Generate/check human docs/ontology/*.md',
      ].join('\n')
    );
    return;
  }

  if (cmd === 'init') {
    const res = initProjectEi(opts.project, { projectId: opts.projectId, projectName: opts.name });
    console.log(opts.json ? JSON.stringify(res, null, 2) : `EI INIT COMPLETE: ${res.project_id} (${res.nodes} nodes, ${res.edges} edges, ${res.unknown_concepts} unknown concept(s)). Report: ${res.report_path}`);
    return;
  }

  if (cmd === 'update' || cmd === 'rebuild') {
    const res = updateProjectEiIncremental(opts.project, { full: opts.full || cmd === 'rebuild' });
    console.log(opts.json ? JSON.stringify(res, null, 2) : `EI ${res.mode.toUpperCase()} UPDATE COMPLETE: +${res.added} ~${res.modified} -${res.removed} file(s), ${res.marked_stale.length} marked stale (${res.nodes} nodes, ${res.edges} edges).`);
    return;
  }

  if (cmd === 'retrieve') {
    const query = positional.join(' ');
    if (!query) throw new Error('Missing query string.');
    const res = retrieveContext(opts.project, query, {
      budget: opts.budget,
      topK: opts.topK || 6,
      depth: opts.depth || 2,
      includeHistory: Boolean(opts.includeHistory),
    });
    console.log(opts.json ? JSON.stringify(res, null, 2) : res.formatted + `\n\n[Est. tokens: ${res.estimated_tokens}/${res.token_budget}]`);
    return;
  }

  if (cmd === 'impact') {
    const target = positional[0];
    if (!target) throw new Error('Missing target node ID, name, or file path.');
    const cfg = loadConfig(opts.project);
    if (!cfg) throw new Error(`Project not initialized: ${opts.project}`);
    const graph = loadGraph(opts.project, cfg);
    const res = analyzeImpact(graph, target, { maxDepth: opts.depth || 3 });
    if (opts.json) {
      console.log(JSON.stringify(res, null, 2));
      return;
    }
    console.log(`IMPACT ANALYSIS for '${target}' (${res.seeds.length} seed(s)):`);
    console.log(` - Direct (1-hop): ${res.direct.length} -> ${res.direct.slice(0, 8).map((n) => `${n.id}(${n.type})`).join(', ') || 'none'}`);
    console.log(` - Indirect (2-${opts.depth || 3}-hop): ${res.indirect.length} -> ${res.indirect.slice(0, 8).map((n) => `${n.id}(${n.type})`).join(', ') || 'none'}`);
    console.log(` - Mandatory Workflows: ${res.workflows.map((n) => n.id).join(', ') || 'none'}`);
    console.log(` - Linked Tests: ${res.tests.map((n) => n.id).join(', ') || 'none'}`);
    return;
  }

  if (cmd === 'path') {
    const [fromId, toId] = positional;
    if (!fromId || !toId) throw new Error('Usage: path <fromId> <toId>');
    const cfg = loadConfig(opts.project);
    if (!cfg) throw new Error(`Project not initialized: ${opts.project}`);
    const graph = loadGraph(opts.project, cfg);
    const res = shortestPath(graph, fromId, toId);
    if (opts.json) {
      console.log(JSON.stringify(res, null, 2));
      return;
    }
    if (!res.found) {
      console.log(`NO PATH found between '${fromId}' and '${toId}'.`);
      process.exitCode = 1;
      return;
    }
    const chain = [];
    for (let i = 0; i < res.nodes.length; i++) {
      chain.push(`${res.nodes[i].id}(${res.nodes[i].type})`);
      if (res.edges[i]) chain.push(`-[${res.edges[i].type}]->`);
    }
    console.log(`PATH: ${chain.join(' ')}`);
    return;
  }

  if (cmd === 'validate') {
    const res = validateProjectEi(opts.project, { strict: opts.strict, checkDocs: !opts.noDocsCheck });
    console.log(opts.json ? JSON.stringify(res, null, 2) : formatValidationReport(res));
    process.exitCode = res.exitCode;
    return;
  }

  if (cmd === 'render-docs') {
    const res = renderOntologyDocs(opts.project, { checkOnly: opts.check });
    if (opts.json) {
      console.log(JSON.stringify(res, null, 2));
    } else if (opts.check) {
      console.log(res.out_of_sync.length === 0 ? `ONTOLOGY DOCS IN SYNC (${res.files_total} files).` : `ONTOLOGY DOCS DRIFT (${res.out_of_sync.length}): ${res.out_of_sync.join(', ')}`);
    } else {
      console.log(`RENDERED ${res.files_total} human ontology doc(s) to '${res.output_dir}' (${res.out_of_sync.length} updated).`);
    }
    if (opts.check && res.out_of_sync.length > 0) process.exitCode = 1;
    return;
  }

  throw new Error(`Unknown command: ${cmd}`);
}

try {
  main();
} catch (err) {
  console.error(`EI ERROR: ${err.message}`);
  process.exit(1);
}
