import path from 'node:path';
import {
  SCHEMA_VERSION,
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

function evidenceMatchesPath(evidence, relPath) {
  const ev = String(evidence || '').replace(/\\/g, '/');
  if (!ev || !relPath) return false;
  if (ev === relPath) return true;
  const escaped = relPath.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`(?:^|[^a-zA-Z0-9_./-])${escaped}(?:$|[^a-zA-Z0-9_./-])`).test(ev);
}

function refIsDrifted(root, ref) {
  if (!ref?.path || !ref?.sha256) return false;
  const abs = path.join(root, ref.path);
  try {
    return sha256File(abs) !== ref.sha256;
  } catch {
    return true;
  }
}

export function updateProjectEiIncremental(projectDir, { full = false } = {}) {
  const root = path.resolve(projectDir);
  const cfg = loadConfig(root);
  if (!cfg) throw new Error(`Project is not initialized with .ei/config.json: ${root}`);

  const hashFile = path.join(root, cfg.cache_dir, 'file-hashes.json');
  const metaFile = path.join(root, cfg.cache_dir, 'meta.json');
  const prevHashes = full ? {} : readJson(hashFile, {});
  const prevMeta = readJson(metaFile, null);
  const schemaChanged = Boolean(prevMeta && prevMeta.schema_version !== SCHEMA_VERSION);
  const doFull = full || schemaChanged;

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
    if (doFull || !(f.rel in prevHashes)) added.push(f.rel);
    else if (prevHashes[f.rel] !== h) modified.push(f.rel);
  }
  if (!doFull) {
    for (const oldRel of Object.keys(prevHashes)) {
      if (!fileMap.has(oldRel)) removed.push(oldRel);
    }
  }

  const touchedSet = new Set([...added, ...modified, ...removed]);
  const existing = loadGraph(root, cfg);

  // Preserve confirmed/manual nodes and untouched auto-extracted nodes
  const keptNodes = [];
  const staleIds = [];
  for (const n of existing.nodes) {
    const isAuto = !n.path?.startsWith(cfg.ontology_dir) && !n.path?.startsWith(cfg.workflows_dir);
    const touches = n.path && touchedSet.has(n.path);
    const refTouches =
      Array.isArray(n.source_refs) &&
      n.source_refs.some((r) => touchedSet.has(r.path) || refIsDrifted(root, r));

    if (!isAuto) {
      if (refTouches && n.knowledge_status === 'confirmed') {
        staleIds.push(n.id);
        keptNodes.push({ ...n, verification_status: 'stale', updated_at: todayIso() });
      } else {
        keptNodes.push(n);
      }
      continue;
    }
    if (doFull && n.knowledge_status === 'inferred') {
      continue;
    }
    if (touches && n.knowledge_status === 'inferred') {
      continue; // Will be re-extracted below if still present
    }
    if ((touches || refTouches) && n.knowledge_status === 'confirmed') {
      staleIds.push(n.id);
      keptNodes.push({ ...n, verification_status: 'stale', updated_at: todayIso() });
      continue;
    }
    keptNodes.push(n);
  }

  // Drop stale auto edges sourced from touched files using exact path matching
  const touchedList = Array.from(touchedSet);
  const keptEdges = existing.edges.filter((e) => {
    if (e.knowledge_status === 'confirmed') return true;
    if (doFull) return false;
    return !touchedList.some((t) => evidenceMatchesPath(e.evidence, t));
  });

  // Re-extract ONLY added + modified files (or all indexable files on --full)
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

  // Persist stale status whenever source_refs still drift against disk SHA-256
  const staleSet = new Set(staleIds);
  const mergedOwNodes = ow.nodes.map((n) => {
    const stillDrifted = Array.isArray(n.source_refs) && n.source_refs.some((r) => refIsDrifted(root, r));
    if (n.knowledge_status === 'confirmed' && (staleSet.has(n.id) || stillDrifted)) {
      if (!staleSet.has(n.id)) staleIds.push(n.id);
      return { ...n, verification_status: 'stale' };
    }
    return n;
  });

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
  const nodeIds = new Set(allNodes.map((n) => n.id));
  const rawEdges = resolvePathEdges(allNodes, [...ow.edges, ...nonOwKeptEdges, ...reExtractedEdges]);
  // Prune auto-inferred edges whose source node no longer exists (keeps confirmed edges visible for validate)
  const prunedEdges = rawEdges.filter((e) => e.knowledge_status === 'confirmed' || nodeIds.has(e.from));
  const saved = saveGraph(root, cfg, allNodes, prunedEdges);

  writeJson(hashFile, nextHashes);
  writeJson(metaFile, {
    schema_version: SCHEMA_VERSION,
    project_id: cfg.project_id,
    last_mode: doFull ? 'full' : 'incremental',
    updated_at: new Date().toISOString(),
  });
  buildBm25Cache(root, cfg, saved.nodes, ontologyDocs);

  return {
    project_id: cfg.project_id,
    mode: doFull ? 'full' : 'incremental',
    schema_changed: schemaChanged,
    added: added.length,
    modified: modified.length,
    removed: removed.length,
    marked_stale: staleIds,
    nodes: saved.nodes.length,
    edges: saved.edges.length,
  };
}
