import fs from 'node:fs';
import path from 'node:path';
import {
  HOME_REPO,
  estimateTokens,
  loadConfig,
  loadOntologyFiles,
  normalizeTerm,
  readJson,
  tokenize,
} from './common.mjs';
import { buildBm25Cache } from './init.mjs';
import { buildAdjacency, loadGraph, traverseBfs } from './graph.mjs';

const RRF_K = 60;
const STATUS_BOOST = {
  confirmed: 1.25,
  proposed: 1.0,
  unknown: 0.9,
  inferred: 0.85,
  deprecated: 0.25,
};

const EXPANSION_EDGE_TYPES = new Set([
  'IMPLEMENTS',
  'DEPENDS_ON',
  'DERIVED_FROM',
  'CALCULATED_FROM',
  'READS_FROM',
  'WRITES_TO',
  'PERSISTS_TO',
  'CONSUMES',
  'PRODUCES',
  'PRECEDES',
  'FOLLOWED_BY',
  'REQUIRES',
  'VALIDATES',
  'CONTRADICTS',
  'AFFECTS',
]);

function expandQueryWithSynonyms(query, cache) {
  const normQ = normalizeTerm(query);
  const queryTokens = new Set(tokenize(query));
  const matchedConceptIds = new Set();

  for (const [conceptId, phrases] of Object.entries(cache.synonyms || {})) {
    for (const phrase of phrases) {
      const normP = normalizeTerm(phrase);
      if (normP && normQ.includes(normP)) {
        matchedConceptIds.add(conceptId);
        for (const p of phrases) {
          for (const t of tokenize(p)) queryTokens.add(t);
        }
        break;
      }
    }
  }
  return { expandedTokens: Array.from(queryTokens), matchedConceptIds };
}

function scoreBm25(queryTokens, doc, avgDl, df, totalDocs) {
  const k1 = 1.5;
  const b = 0.75;
  let score = 0;
  for (const t of queryTokens) {
    const tf = doc.tf[t] || 0;
    if (!tf) continue;
    const n = df[t] || 0;
    const idf = Math.log(1 + (totalDocs - n + 0.5) / (n + 0.5));
    const denom = tf + k1 * (1 - b + b * (doc.length / Math.max(1, avgDl)));
    score += idf * ((tf * (k1 + 1)) / denom);
  }
  return score;
}

function loadGlobalHomeIndexMatches(queryTokens) {
  const indexTargets = [
    { rel: '05-error-intelligence/INDEX.md', rowRe: /^\| `(PREV|INC|LESSON)-/ },
    { rel: '02-engineering-standards/INDEX.md', rowRe: /^\| \*\*/ },
    { rel: '03-knowledge-base/INDEX.md', rowRe: /^\| `PAT-/ },
    { rel: '04-memory/INDEX.md', rowRe: /^\| `(MEM|EP)-/ },
  ];
  const qSet = new Set(queryTokens);
  const hits = [];
  for (const target of indexTargets) {
    const idxPath = path.join(HOME_REPO, target.rel);
    if (!fs.existsSync(idxPath)) continue;
    const text = fs.readFileSync(idxPath, 'utf8');
    for (const line of text.split(/\r?\n/)) {
      if (!target.rowRe.test(line)) continue;
      const tokens = tokenize(line);
      let overlap = 0;
      for (const t of tokens) if (qSet.has(t)) overlap++;
      if (overlap >= 2) hits.push({ line: `[${target.rel}] ${line.trim()}`, overlap });
    }
  }
  return hits.sort((a, b) => b.overlap - a.overlap).slice(0, 3);
}

export function retrieveContext(
  projectDir,
  query,
  { budget = null, topK = 6, depth = 2, includeHistory = false, includeGlobal = true } = {}
) {
  const root = path.resolve(projectDir);
  const cfg = loadConfig(root);
  if (!cfg) throw new Error(`Project is not initialized with .ei/config.json: ${root}`);

  const maxBudget = Math.min(Number(budget || cfg.token_budget_default || 4000), cfg.token_budget_max || 8000);
  const graph = loadGraph(root, cfg);
  const ontologyDocs = loadOntologyFiles(root, cfg);
  const cachePath = path.join(root, cfg.cache_dir, 'index.json');
  const cache = readJson(cachePath, null) || buildBm25Cache(root, cfg, graph.nodes, ontologyDocs);

  const conceptMeta = new Map();
  for (const o of ontologyDocs) {
    for (const c of o.data.concepts || []) conceptMeta.set(c.id, c);
  }
  const ruleMeta = new Map();
  for (const o of ontologyDocs) {
    for (const r of o.data.rules || []) ruleMeta.set(r.id, r);
  }

  const nodeMap = new Map(graph.nodes.map((n) => [n.id, n]));
  const { expandedTokens, matchedConceptIds } = expandQueryWithSynonyms(query, cache);
  const normQuery = normalizeTerm(query);
  const exactIds = new Set(String(query).match(/\b[A-Z]{2,}-[A-Z0-9-]+\b/g) || []);
  const snakeTokens = new Set(String(query).match(/\b[a-z]+_[a-z0-9_]+\b/gi) || []);

  // Channel 1: Exact Identifier & Synonym Concept Match
  const exactScored = [];
  for (const n of graph.nodes) {
    if (!includeHistory && n.knowledge_status === 'deprecated') continue;
    let s = 0;
    if (exactIds.has(n.id)) s += 10;
    if (matchedConceptIds.has(n.id)) s += 8;
    const normName = normalizeTerm(n.name);
    if (normName && normQuery.includes(normName)) s += 5;
    if (n.path && normQuery.includes(normalizeTerm(n.path))) s += 4;
    for (const st of snakeTokens) {
      if (String(n.name || '').toLowerCase().includes(st.toLowerCase())) s += 6;
      if (String(n.summary || '').toLowerCase().includes(st.toLowerCase())) s += 3;
    }
    if (s > 0) exactScored.push({ id: n.id, score: s });
  }
  exactScored.sort((a, b) => b.score - a.score);

  // Channel 2: BM25 Lexical Match
  const bm25Scored = [];
  for (const d of cache.docs) {
    const n = nodeMap.get(d.id);
    if (!n) continue;
    if (!includeHistory && n.knowledge_status === 'deprecated') continue;
    const rawScore = scoreBm25(expandedTokens, d, cache.avg_dl, cache.df, cache.doc_count);
    if (rawScore > 0) {
      const boosted = rawScore * (STATUS_BOOST[n.knowledge_status] || 1.0);
      bm25Scored.push({ id: d.id, score: boosted });
    }
  }
  bm25Scored.sort((a, b) => b.score - a.score);

  // Reciprocal Rank Fusion (RRF)
  const rrfScores = new Map();
  exactScored.forEach((item, idx) => {
    rrfScores.set(item.id, (rrfScores.get(item.id) || 0) + 1.3 / (RRF_K + idx + 1));
  });
  bm25Scored.forEach((item, idx) => {
    rrfScores.set(item.id, (rrfScores.get(item.id) || 0) + 1.0 / (RRF_K + idx + 1));
  });

  const rankedSeeds = Array.from(rrfScores.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, topK)
    .map(([id, score]) => ({ id, score, node: nodeMap.get(id) }));

  // Channel 3: Graph-Enhanced Bounded Traversal
  const expandedMap = new Map();
  const collectedEdges = [];
  for (const seed of rankedSeeds) {
    const trav = traverseBfs(graph, seed.id, { direction: 'both', maxDepth: depth, edgeTypes: EXPANSION_EDGE_TYPES });
    for (const item of trav.nodes) {
      const n = item.node;
      if (!includeHistory && n.knowledge_status === 'deprecated') continue;
      const existing = expandedMap.get(n.id);
      if (!existing || item.depth < existing.depth) {
        expandedMap.set(n.id, {
          node: n,
          depth: item.depth,
          rrf: rrfScores.get(n.id) || 0,
          seed: seed.id === n.id,
        });
      }
    }
    collectedEdges.push(...trav.edges);
  }

  // Sort packed items: seeds first, then confirmed/rules/workflows, then shallow hops
  const packedCandidates = Array.from(expandedMap.values()).sort((a, b) => {
    if (a.seed !== b.seed) return a.seed ? -1 : 1;
    if (a.depth !== b.depth) return a.depth - b.depth;
    if (b.rrf !== a.rrf) return b.rrf - a.rrf;
    return (STATUS_BOOST[b.node.knowledge_status] || 0) - (STATUS_BOOST[a.node.knowledge_status] || 0);
  });

  // Pack within token budget
  const { outMap, inMap } = buildAdjacency(graph.nodes, graph.edges);
  const selectedNodes = [];
  const selectedIds = new Set();
  const blocks = [];
  let usedTokens = 0;

  const headerBlock = `## Contextual EI Pack (${cfg.project_id}: "${query}")\nBudget: <= ${maxBudget} tokens | Expanded terms: ${expandedTokens.slice(0, 10).join(', ')}`;
  blocks.push(headerBlock);
  usedTokens += estimateTokens(headerBlock);

  for (const item of packedCandidates) {
    const n = item.node;
    const cm = conceptMeta.get(n.id);
    const rm = ruleMeta.get(n.id);
    const tags = `[${String(n.knowledge_status || 'unknown').toUpperCase()}|${String(n.verification_status || 'unverified').toUpperCase()}]`;
    const rels = [
      ...(outMap.get(n.id) || []).slice(0, 4).map((e) => `${e.type}->${e.to}`),
      ...(inMap.get(n.id) || []).slice(0, 4).map((e) => `${e.from}-${e.type}->here`),
    ];
    const extras = [];
    if (cm?.data_owner) extras.push(`owner=${cm.data_owner}`);
    if (cm?.source_of_truth) extras.push(`SoT=${cm.source_of_truth}`);
    if (cm?.synonyms?.length) extras.push(`aliases=${cm.synonyms.join(', ')}`);
    if (cm?.behavior?.intended && cm?.behavior?.actual) {
      extras.push(`intended="${cm.behavior.intended}" | actual="${cm.behavior.actual}"`);
    }
    if (rm?.preconditions?.length) extras.push(`pre=${rm.preconditions.join('; ')}`);
    if (rm?.postconditions?.length) extras.push(`post=${rm.postconditions.join('; ')}`);

    const line =
      `- **${n.id}** (\`${n.type}\`) ${tags} **${n.name}**${n.path ? ` @ \`${n.path}\`` : ''}` +
      (n.summary ? `\n  - Meaning: ${n.summary}` : '') +
      (extras.length ? `\n  - Semantics: ${extras.join(' | ')}` : '') +
      (rels.length ? `\n  - Links: ${rels.join(', ')}` : '');

    const tok = estimateTokens(line);
    if (usedTokens + tok > maxBudget && selectedNodes.length >= Math.min(3, rankedSeeds.length)) break;
    usedTokens += tok;
    blocks.push(line);
    selectedNodes.push(n);
    selectedIds.add(n.id);
  }

  const globalHits = includeGlobal ? loadGlobalHomeIndexMatches(expandedTokens) : [];
  if (globalHits.length > 0) {
    const gBlock = '\n### Relevant Global Home Repo Records\n' + globalHits.map((g) => g.line).join('\n');
    const tok = estimateTokens(gBlock);
    if (usedTokens + tok <= maxBudget) {
      blocks.push(gBlock);
      usedTokens += tok;
    }
  }

  const warnings = selectedNodes
    .filter((n) => n.verification_status === 'stale' || n.verification_status === 'conflicted' || n.knowledge_status === 'unknown')
    .map((n) => `${n.id} (${n.verification_status}/${n.knowledge_status}): ${n.name}`);

  const selectedEdges = collectedEdges.filter((e) => selectedIds.has(e.from) && selectedIds.has(e.to));

  return {
    project_id: cfg.project_id,
    query,
    estimated_tokens: usedTokens,
    token_budget: maxBudget,
    seeds: rankedSeeds.map((s) => s.id),
    nodes: selectedNodes,
    edges: selectedEdges,
    global_matches: globalHits.length,
    warnings,
    formatted: blocks.join('\n'),
  };
}
