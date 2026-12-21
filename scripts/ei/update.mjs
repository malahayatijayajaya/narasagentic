import path from 'node:path';
import {
  loadConfig,
  loadOntologyFiles,
  loadWorkflowFiles,
  readJson,
  sha256File,
  todayIso,
  walkProjectFiles,
  writeJson,
} from './common.mjs';
import { extractFromFile, ontologyAndWorkflowsToGraph, resolvePathEdges } from './extractors.mjs';
import { loadGraph, saveGraph } from './graph.mjs';
import { buildBm25Cache } from './init.mjs';

export function updateProjectEiIncremental(projectDir) {
  const root = path.resolve(projectDir);
  const cfg = loadConfig(root);
  if (!cfg) throw new Error(`Project is not initialized with .ei/config.json: ${root}`);

  const hashFile = path.join(root, cfg.cache_dir, 'file-hashes.json');
  const prevHashes = readJson(hashFile, {});
  const files = walkProjectFiles(root, cfg.exclude_dirs, { filterIndexable: true });
  const fileMap = new Map(files.map((f) => [f.rel, f]));

  const added = [];
  const modified = [];
  const removed = [];
  const nextHashes = {};

  for (const f of files) {
    let h = '';
    try {
      h = sha256File(f.abs);
    } catch {
      continue;
    }
    nextHashes[f.rel] = h;
    if (!(f.rel in prevHashes)) added.push(f.rel);
    else if (prevHashes[f.rel] !== h) modified.push(f.rel);
  }
  for (const oldRel of Object.keys(prevHashes)) {
    if (!fileMap.has(oldRel)) removed.push(oldRel);
  }

  const touchedSet = new Set([...added, ...modified, ...removed]);
  const existing = loadGraph(root, cfg);

  // Preserve confirmed/manual nodes and untouched auto-extracted nodes
  const keptNodes = [];
  const staleIds = [];
  for (const n of existing.nodes) {
    const isAuto = !n.path?.startsWith(cfg.ontology_dir) && !n.path?.startsWith(cfg.workflows_dir);
    const touches = n.path && touchedSet.has(n.path);
    const refTouches = Array.isArray(n.source_refs) && n.source_refs.some((r) => touchedSet.has(r.path));

    if (!isAuto) {
      if (refTouches && n.knowledge_status === 'confirmed') {
        staleIds.push(n.id);
        keptNodes.push({ ...n, verification_status: 'stale', updated_at: todayIso() });
      } else {
        keptNodes.push(n);
      }
      continue;
    }
    if (touches && n.knowledge_status === 'inferred') {
      continue; // Will be re-extracted below
    }
    if (touches && n.knowledge_status === 'confirmed') {
      staleIds.push(n.id);
      keptNodes.push({ ...n, verification_status: 'stale', updated_at: todayIso() });
      continue;
    }
    keptNodes.push(n);
  }

  // Drop stale auto edges sourced from touched files
  const keptEdges = existing.edges.filter((e) => {
    if (e.knowledge_status === 'confirmed') return true;
    return !Array.from(touchedSet).some((t) => String(e.evidence || '').includes(t));
  });

  // Re-extract ONLY added + modified files (incremental!)
  const reExtractedNodes = [];
  const reExtractedEdges = [];
  for (const rel of [...added, ...modified]) {
    const f = fileMap.get(rel);
    if (!f) continue;
    const res = extractFromFile(f, cfg.project_id);
    reExtractedNodes.push(...res.nodes);
    reExtractedEdges.push(...res.edges);
  }

  // Refresh ontology & workflow nodes (tiny files, always authoritative)
  const ontologyDocs = loadOntologyFiles(root, cfg);
  const workflowDocs = loadWorkflowFiles(root, cfg);
  const ow = ontologyAndWorkflowsToGraph(cfg.project_id, ontologyDocs, workflowDocs);

  // Merge stale flags back onto ontology/workflow nodes whose source_refs changed
  const staleSet = new Set(staleIds);
  const mergedOwNodes = ow.nodes.map((n) =>
    staleSet.has(n.id) ? { ...n, verification_status: 'stale' } : n
  );

  // Remove old ontology/workflow node copies from keptNodes so updates apply cleanly
  const nonOwKeptNodes = keptNodes.filter(
    (n) => !n.path?.startsWith(cfg.ontology_dir) && !n.path?.startsWith(cfg.workflows_dir)
  );
  const nonOwKeptEdges = keptEdges.filter(
    (e) =>
      !String(e.evidence || '').startsWith(cfg.ontology_dir) &&
      !String(e.evidence || '').startsWith(cfg.workflows_dir)
  );

  const allNodes = [...mergedOwNodes, ...nonOwKeptNodes, ...reExtractedNodes];
  const allEdges = resolvePathEdges(allNodes, [...ow.edges, ...nonOwKeptEdges, ...reExtractedEdges]);
  const saved = saveGraph(root, cfg, allNodes, allEdges);

  writeJson(hashFile, nextHashes);
  buildBm25Cache(root, cfg, saved.nodes, ontologyDocs);

  return {
    project_id: cfg.project_id,
    added: added.length,
    modified: modified.length,
    removed: removed.length,
    marked_stale: staleIds,
    nodes: saved.nodes.length,
    edges: saved.edges.length,
  };
}
