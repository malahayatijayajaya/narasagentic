import path from 'node:path';
import { readJsonl, writeJsonl } from './common.mjs';

export function loadGraph(projectDir, cfg) {
  const gDir = path.join(projectDir, cfg.graph_dir);
  const nodes = readJsonl(path.join(gDir, 'nodes.jsonl'));
  const edges = readJsonl(path.join(gDir, 'edges.jsonl'));
  return { nodes, edges };
}

export function saveGraph(projectDir, cfg, nodes, edges) {
  const gDir = path.join(projectDir, cfg.graph_dir);
  const dedupNodes = dedupeNodes(nodes).sort((a, b) => a.id.localeCompare(b.id));
  const dedupEdges = dedupeEdges(edges).sort((a, b) =>
    `${a.from}|${a.type}|${a.to}`.localeCompare(`${b.from}|${b.type}|${b.to}`)
  );
  writeJsonl(path.join(gDir, 'nodes.jsonl'), dedupNodes);
  writeJsonl(path.join(gDir, 'edges.jsonl'), dedupEdges);
  return { nodes: dedupNodes, edges: dedupEdges };
}

export function dedupeNodes(nodes) {
  const map = new Map();
  const rank = { confirmed: 5, proposed: 4, unknown: 3, inferred: 2, deprecated: 1 };
  for (const n of nodes) {
    const existing = map.get(n.id);
    if (!existing) {
      map.set(n.id, n);
      continue;
    }
    const rNew = rank[n.knowledge_status] || 0;
    const rOld = rank[existing.knowledge_status] || 0;
    if (rNew > rOld) map.set(n.id, n);
  }
  return Array.from(map.values());
}

export function dedupeEdges(edges) {
  const map = new Map();
  for (const e of edges) {
    const key = `${e.from}|${e.type}|${e.to}`;
    const existing = map.get(key);
    if (!existing || (e.confidence || 0) >= (existing.confidence || 0)) {
      map.set(key, e);
    }
  }
  return Array.from(map.values());
}

export function buildAdjacency(nodes, edges) {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const outMap = new Map();
  const inMap = new Map();
  for (const e of edges) {
    if (!outMap.has(e.from)) outMap.set(e.from, []);
    outMap.get(e.from).push(e);
    if (!inMap.has(e.to)) inMap.set(e.to, []);
    inMap.get(e.to).push(e);
  }
  return { nodeMap, outMap, inMap };
}

export function traverseBfs(graph, startId, { direction = 'both', maxDepth = 3, edgeTypes = null } = {}) {
  const { nodeMap, outMap, inMap } = buildAdjacency(graph.nodes, graph.edges);
  const visited = new Map(); // id -> depth
  const collectedEdges = [];
  const queue = [{ id: startId, depth: 0 }];
  visited.set(startId, 0);

  while (queue.length > 0) {
    const { id, depth } = queue.shift();
    if (depth >= maxDepth) continue;
    const nextEdges = [];
    if (direction === 'out' || direction === 'both') {
      for (const e of outMap.get(id) || []) nextEdges.push({ e, next: e.to });
    }
    if (direction === 'in' || direction === 'both') {
      for (const e of inMap.get(id) || []) nextEdges.push({ e, next: e.from });
    }
    for (const { e, next } of nextEdges) {
      if (edgeTypes && !edgeTypes.has(e.type)) continue;
      collectedEdges.push(e);
      if (!visited.has(next)) {
        visited.set(next, depth + 1);
        queue.push({ id: next, depth: depth + 1 });
      }
    }
  }

  const nodes = Array.from(visited.entries())
    .map(([id, depth]) => ({ depth, node: nodeMap.get(id) || { id, type: 'unresolved', name: id } }))
    .sort((a, b) => a.depth - b.depth || a.node.id.localeCompare(b.node.id));
  return { root: nodeMap.get(startId) || null, nodes, edges: dedupeEdges(collectedEdges) };
}

export function shortestPath(graph, fromId, toId, { maxDepth = 6 } = {}) {
  const { nodeMap, outMap, inMap } = buildAdjacency(graph.nodes, graph.edges);
  if (fromId === toId) return { found: true, nodes: [nodeMap.get(fromId) || { id: fromId }], edges: [] };
  const visited = new Set([fromId]);
  const queue = [{ id: fromId, path: [fromId], edges: [] }];

  while (queue.length > 0) {
    const cur = queue.shift();
    if (cur.edges.length >= maxDepth) continue;
    const neighbors = [
      ...(outMap.get(cur.id) || []).map((e) => ({ e, next: e.to })),
      ...(inMap.get(cur.id) || []).map((e) => ({ e, next: e.from })),
    ];
    for (const { e, next } of neighbors) {
      if (visited.has(next)) continue;
      const newEdges = [...cur.edges, e];
      const newPath = [...cur.path, next];
      if (next === toId) {
        return {
          found: true,
          nodes: newPath.map((id) => nodeMap.get(id) || { id, name: id, type: 'unresolved' }),
          edges: newEdges,
        };
      }
      visited.add(next);
      queue.push({ id: next, path: newPath, edges: newEdges });
    }
  }
  return { found: false, nodes: [], edges: [] };
}

export function analyzeImpact(graph, target, { maxDepth = 3 } = {}) {
  const normTarget = String(target || '').replace(/\\/g, '/').toLowerCase();
  const seedIds = graph.nodes
    .filter(
      (n) =>
        n.id === target ||
        String(n.name || '').toLowerCase() === normTarget ||
        (n.path && n.path.toLowerCase() === normTarget)
    )
    .map((n) => n.id);
  if (seedIds.length === 0) {
    return { target, seeds: [], direct: [], indirect: [], workflows: [], tests: [], edges: [] };
  }

  const allNodes = new Map();
  const allEdges = [];
  for (const sid of seedIds) {
    const res = traverseBfs(graph, sid, { direction: 'both', maxDepth });
    for (const item of res.nodes) {
      const prev = allNodes.get(item.node.id);
      if (prev === undefined || item.depth < prev.depth) allNodes.set(item.node.id, item);
    }
    allEdges.push(...res.edges);
  }

  const direct = [];
  const indirect = [];
  const workflows = [];
  const tests = [];
  for (const item of allNodes.values()) {
    if (item.depth === 0) continue;
    if (item.depth === 1) direct.push(item.node);
    else indirect.push(item.node);
    if (item.node.type === 'workflow' || item.node.type === 'workflow_step') workflows.push(item.node);
    if (item.node.type === 'test') tests.push(item.node);
  }

  return {
    target,
    seeds: seedIds.map((id) => allNodes.get(id)?.node).filter(Boolean),
    direct,
    indirect,
    workflows,
    tests,
    edges: dedupeEdges(allEdges),
  };
}
