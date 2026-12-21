import fs from 'node:fs';
import path from 'node:path';
import {
  DEFAULT_CONFIG,
  SCHEMA_VERSION,
  ensureDir,
  loadConfig,
  loadOntologyFiles,
  loadWorkflowFiles,
  readJson,
  slugify,
  todayIso,
  tokenize,
  walkProjectFiles,
  writeJson,
} from './common.mjs';
import {
  extractFromFile,
  importOptionalGraphify,
  ontologyAndWorkflowsToGraph,
  resolvePathEdges,
} from './extractors.mjs';
import { saveGraph } from './graph.mjs';

export function buildBm25Cache(projectDir, cfg, nodes, ontologyDocs) {
  const docs = [];
  const synonymsByConcept = {};

  for (const ont of ontologyDocs) {
    for (const c of ont.data.concepts || []) {
      synonymsByConcept[c.id] = [c.name, ...(c.synonyms || [])];
    }
  }

  for (const n of nodes) {
    const syns = synonymsByConcept[n.id] ? synonymsByConcept[n.id].join(' ') : '';
    const text = [n.id, n.name, n.type, n.domain, n.symbol || '', n.path || '', n.summary || '', syns].join(' ');
    const tokens = tokenize(text);
    const tf = {};
    for (const t of tokens) tf[t] = (tf[t] || 0) + 1;
    docs.push({
      id: n.id,
      type: n.type,
      domain: n.domain,
      path: n.path,
      length: tokens.length,
      tf,
    });
  }

  const df = {};
  let totalLen = 0;
  for (const d of docs) {
    totalLen += d.length;
    for (const term of Object.keys(d.tf)) {
      df[term] = (df[term] || 0) + 1;
    }
  }

  const cache = {
    schema_version: SCHEMA_VERSION,
    project_id: cfg.project_id,
    built_at: new Date().toISOString(),
    doc_count: docs.length,
    avg_dl: docs.length ? totalLen / docs.length : 0,
    df,
    synonyms: synonymsByConcept,
    docs,
  };
  writeJson(path.join(projectDir, cfg.cache_dir, 'index.json'), cache);
  return cache;
}

export function initProjectEi(projectDir, { projectId = null, projectName = null, force = false } = {}) {
  const root = path.resolve(projectDir);
  if (!fs.existsSync(root)) {
    throw new Error(`Project directory does not exist: ${root}`);
  }

  const existingCfg = loadConfig(root);
  const name = projectName || existingCfg?.project_name || path.basename(root);
  const pid = projectId || existingCfg?.project_id || `PRJ-${slugify(name).toUpperCase().slice(0, 20)}`;

  const cfg = {
    ...DEFAULT_CONFIG,
    ...(existingCfg || {}),
    project_id: pid,
    project_name: name,
  };

  for (const dir of [
    cfg.ontology_dir,
    cfg.workflows_dir,
    cfg.graph_dir,
    path.dirname(cfg.baseline_file),
    cfg.cache_dir,
    '.ei/reports',
  ]) {
    ensureDir(path.join(root, dir));
  }

  writeJson(path.join(root, '.ei', 'config.json'), cfg);

  // Step 1-2: Scan indexable text/code/schema/doc files only
  const files = walkProjectFiles(root, cfg.exclude_dirs, { filterIndexable: true });
  const fileHashes = {};
  const extractedNodes = [];
  const extractedEdges = [];

  for (const f of files) {
    const res = extractFromFile(f, pid);
    if (res.hash) fileHashes[f.rel] = res.hash;
    extractedNodes.push(...res.nodes);
    extractedEdges.push(...res.edges);
  }

  const gfy = importOptionalGraphify(root, pid);
  extractedNodes.push(...gfy.nodes);
  extractedEdges.push(...gfy.edges);

  // Step 3: Seed ontology draft only if empty (preserve confirmed ontology!)
  const existingOnts = loadOntologyFiles(root, cfg);
  if (existingOnts.length === 0 || force) {
    const tables = extractedNodes.filter((n) => n.type === 'db_table');
    const concepts = tables.slice(0, 30).map((t, idx) => ({
      id: `ONT-AUTO-${String(idx + 1).padStart(3, '0')}`,
      name: t.name,
      type: 'entity',
      definition: `UNKNOWN: Business definition for table '${t.name}' has not been confirmed yet.`,
      synonyms: [],
      bounded_context: t.domain || 'general',
      data_owner: null,
      source_of_truth: t.name,
      derived_from: [],
      calculation_rule: null,
      attributes: [],
      lifecycle_states: [],
      workflow_participation: [],
      behavior: {
        intended: null,
        actual: `Mapped from technical schema ${t.path || 'unknown'}.`,
        verified: null,
      },
      knowledge_status: 'unknown',
      verification_status: 'unverified',
      provenance: `init-auto-draft:${t.path || 'unknown'}`,
      source_refs: t.source_refs || [],
      version: '0.1.0',
      supersedes: null,
      updated_at: todayIso(),
    }));
    writeJson(path.join(root, cfg.ontology_dir, 'draft.json'), {
      schema_version: SCHEMA_VERSION,
      project_id: pid,
      domain: 'draft',
      concepts,
      rules: [],
    });
  }

  // Step 4-5: Merge ontology + workflows + code graph
  const ontologyDocs = loadOntologyFiles(root, cfg);
  const workflowDocs = loadWorkflowFiles(root, cfg);
  const ow = ontologyAndWorkflowsToGraph(pid, ontologyDocs, workflowDocs);
  const resolvedEdges = resolvePathEdges([...ow.nodes, ...extractedNodes], [...ow.edges, ...extractedEdges]);
  const saved = saveGraph(root, cfg, [...ow.nodes, ...extractedNodes], resolvedEdges);

  // Step 6: Save hashes & build BM25 cache
  writeJson(path.join(root, cfg.cache_dir, 'file-hashes.json'), fileHashes);
  buildBm25Cache(root, cfg, saved.nodes, ontologyDocs);

  // Step 7: Create baseline snapshot if absent
  const baselinePath = path.join(root, cfg.baseline_file);
  if (!readJson(baselinePath, null)) {
    const baseline = {
      schema_version: SCHEMA_VERSION,
      project_id: pid,
      captured_at: new Date().toISOString(),
      approved: false,
      critical_workflows: workflowDocs.map((w) => w.data.id),
      sources_of_truth: ontologyDocs
        .flatMap((o) => o.data.concepts || [])
        .filter((c) => c.source_of_truth && c.knowledge_status === 'confirmed')
        .map((c) => ({ concept_id: c.id, target: c.source_of_truth })),
      api_contracts: saved.nodes
        .filter((n) => n.type === 'api_endpoint')
        .map((n) => ({ id: n.id, method_path: n.name, required_fields: [] })),
      architecture_boundaries: [
        {
          id: 'ARCH-NO-UI-DB',
          from_type: 'ui_component',
          forbidden_edge: 'READS_FROM',
          to_type: 'db_table',
          reason: 'UI components must go through API/service layers instead of reading DB tables directly.',
        },
        {
          id: 'ARCH-NO-UI-DB-WRITE',
          from_type: 'ui_component',
          forbidden_edge: 'WRITES_TO',
          to_type: 'db_table',
          reason: 'UI components must not write to DB tables directly (bypassing business rules & auth).',
        },
      ],
    };
    writeJson(baselinePath, baseline);
  }

  // Step 8: Write human-readable init audit report
  const unknownCount = ontologyDocs
    .flatMap((o) => o.data.concepts || [])
    .filter((c) => c.knowledge_status === 'unknown').length;
  const inferredCount = saved.nodes.filter((n) => n.knowledge_status === 'inferred').length;
  const counts = {};
  for (const n of saved.nodes) counts[n.type] = (counts[n.type] || 0) + 1;

  const reportLines = [
    `# Engineering Intelligence Init Audit: ${name} (\`${pid}\`)`,
    '',
    `- **Generated:** ${todayIso()}`,
    `- **Files Scanned:** ${files.length}`,
    `- **Graph Nodes:** ${saved.nodes.length} | **Edges:** ${saved.edges.length}`,
    `- **Unknown Concepts (need human definition):** ${unknownCount}`,
    `- **Inferred Nodes (need verification):** ${inferredCount}`,
    '',
    '## Node Breakdown',
    '| Node Type | Count |',
    '| :--- | ---: |',
    ...Object.entries(counts)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => `| \`${k}\` | ${v} |`),
    '',
    '## Next Steps for Human Review',
    unknownCount > 0
      ? `1. Review \`${cfg.ontology_dir}/\` and confirm definitions, owners, and rules for ${unknownCount} \`unknown\` concept(s).`
      : '1. Confirmed ontology detected — keep definitions up to date as requirements change.',
    '2. Review `.ei/baseline/snapshot.json` and set `"approved": true` once critical workflows and API contracts are verified.',
    '3. Run `ei render-docs` to generate human-readable `docs/ontology/` pages and `ei validate` to check integrity.',
    '',
  ];
  fs.writeFileSync(path.join(root, '.ei', 'reports', 'init-audit.md'), reportLines.join('\n'), 'utf8');

  return {
    project_id: pid,
    project_name: name,
    files_scanned: files.length,
    nodes: saved.nodes.length,
    edges: saved.edges.length,
    unknown_concepts: unknownCount,
    inferred_nodes: inferredCount,
    report_path: '.ei/reports/init-audit.md',
  };
}
