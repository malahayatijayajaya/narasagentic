import fs from 'node:fs';
import path from 'node:path';
import { sha256Text, slugify, todayIso } from './common.mjs';

const CODE_EXTS = new Set(['.js', '.mjs', '.cjs', '.jsx', '.ts', '.tsx', '.cs', '.py', '.go']);
const SQL_EXTS = new Set(['.sql']);
const DOC_EXTS = new Set(['.md']);
const REF_ID_RE = /\b(ONT|RULE|WF|ADR|REQ|TBL|API|SVC|UI|FEAT|TEST|PREV|INC)-[A-Z0-9]+(?:-[A-Z0-9]+)*\b/g;

function makeSourceRef(rel, hash, lines = null) {
  const ref = { path: rel, sha256: hash };
  if (lines) ref.lines = lines;
  return ref;
}

function makeNode({
  id,
  projectId,
  type,
  name,
  summary = '',
  rel = null,
  symbol = null,
  domain = 'general',
  knowledgeStatus = 'inferred',
  verificationStatus = 'unverified',
  provenance = 'static-extractor',
  hash = '',
  lines = null,
}) {
  return {
    id,
    project_id: projectId,
    type,
    name,
    summary,
    path: rel,
    symbol,
    domain,
    knowledge_status: knowledgeStatus,
    verification_status: verificationStatus,
    provenance,
    source_refs: rel ? [makeSourceRef(rel, hash, lines)] : [],
    version: '1.0.0',
    updated_at: todayIso(),
  };
}

function makeEdge({
  from,
  to,
  type,
  projectId,
  evidence = '',
  knowledgeStatus = 'inferred',
  confidence = 0.75,
}) {
  return {
    from,
    to,
    type,
    project_id: projectId,
    knowledge_status: knowledgeStatus,
    evidence,
    confidence,
    updated_at: todayIso(),
  };
}

function detectDomainFromPath(rel) {
  const lower = rel.toLowerCase();
  const segs = lower.split('/');
  for (const marker of ['features', 'modules', 'domains', 'services', 'pages', 'api', 'docs']) {
    const idx = segs.indexOf(marker);
    if (idx !== -1 && segs[idx + 1]) {
      const candidate = segs[idx + 1].replace(/\.[a-z0-9]+$/i, '');
      if (candidate && candidate !== 'route' && candidate !== 'index') return slugify(candidate);
    }
  }
  return 'general';
}

function splitSqlDefinitions(body) {
  const parts = [];
  let cur = '';
  let depth = 0;
  let quote = null;
  for (let i = 0; i < body.length; i++) {
    const ch = body[i];
    if (quote) {
      cur += ch;
      if (ch === quote && body[i - 1] !== '\\') quote = null;
      continue;
    }
    if (ch === "'" || ch === '"') {
      quote = ch;
      cur += ch;
      continue;
    }
    if (ch === '(') depth++;
    else if (ch === ')' && depth > 0) depth--;
    if (ch === ',' && depth === 0) {
      parts.push(cur);
      cur = '';
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) parts.push(cur);
  return parts;
}

function extractSql(rel, content, hash, projectId) {
  const nodes = [];
  const edges = [];
  const tableRe = /CREATE\s+TABLE(?:\s+IF\s+NOT\s+EXISTS)?\s+(?:[a-zA-Z0-9_"]+\.)?"?([a-zA-Z_][a-zA-Z0-9_]*)"?\s*\(([\s\S]*?)\);/gi;
  let m;
  while ((m = tableRe.exec(content)) !== null) {
    const tableName = m[1].toLowerCase();
    const body = m[2];
    const tableId = `TBL-${slugify(tableName).toUpperCase()}`;
    const isMigration = /migration/i.test(rel);
    nodes.push(
      makeNode({
        id: tableId,
        projectId,
        type: 'db_table',
        name: tableName,
        summary: `SQL table ${tableName} declared in ${rel}`,
        rel,
        symbol: tableName,
        domain: slugify(tableName),
        provenance: 'sql-ddl-extractor',
        hash,
      })
    );
    if (isMigration) {
      const migId = `MIG-${slugify(path.basename(rel, '.sql')).toUpperCase()}`;
      nodes.push(
        makeNode({
          id: migId,
          projectId,
          type: 'migration',
          name: path.basename(rel),
          summary: `Database migration ${rel}`,
          rel,
          domain: slugify(tableName),
          provenance: 'sql-ddl-extractor',
          hash,
        })
      );
      edges.push(makeEdge({ from: migId, to: tableId, type: 'PRODUCES', projectId, evidence: rel, confidence: 0.9 }));
    }

    for (const rawLine of splitSqlDefinitions(body)) {
      const line = rawLine.trim().replace(/,$/, '');
      if (!line || line.startsWith('--') || /^(PRIMARY|FOREIGN|UNIQUE|CHECK|CONSTRAINT)\b/i.test(line)) {
        const fkMatch = line.match(/REFERENCES\s+(?:[a-zA-Z0-9_"]+\.)?"?([a-zA-Z_][a-zA-Z0-9_]*)"?/i);
        if (fkMatch) {
          edges.push(
            makeEdge({
              from: tableId,
              to: `TBL-${slugify(fkMatch[1]).toUpperCase()}`,
              type: 'REFERENCES',
              projectId,
              evidence: `${rel}: ${line.slice(0, 80)}`,
              confidence: 0.95,
            })
          );
        }
        continue;
      }
      const colMatch = line.match(/^"?([a-zA-Z_][a-zA-Z0-9_]*)"?\s+([A-Za-z][A-Za-z0-9_()]*)/);
      if (colMatch) {
        const colName = colMatch[1].toLowerCase();
        const colId = `COL-${slugify(tableName).toUpperCase()}-${slugify(colName).toUpperCase()}`;
        nodes.push(
          makeNode({
            id: colId,
            projectId,
            type: 'db_column',
            name: `${tableName}.${colName}`,
            summary: `Column ${colName} (${colMatch[2]}) on table ${tableName}`,
            rel,
            symbol: `${tableName}.${colName}`,
            domain: slugify(tableName),
            provenance: 'sql-ddl-extractor',
            hash,
          })
        );
        edges.push(makeEdge({ from: colId, to: tableId, type: 'PERSISTS_TO', projectId, evidence: rel, confidence: 0.95 }));
        const inlineFk = line.match(/REFERENCES\s+(?:[a-zA-Z0-9_"]+\.)?"?([a-zA-Z_][a-zA-Z0-9_]*)"?/i);
        if (inlineFk) {
          edges.push(
            makeEdge({
              from: tableId,
              to: `TBL-${slugify(inlineFk[1]).toUpperCase()}`,
              type: 'REFERENCES',
              projectId,
              evidence: `${rel}: ${line.slice(0, 80)}`,
              confidence: 0.95,
            })
          );
        }
      }
    }
  }
  return { nodes, edges };
}

function extractPrisma(rel, content, hash, projectId) {
  const nodes = [];
  const edges = [];
  const modelRe = /^model\s+([A-Za-z_][A-Za-z0-9_]*)\s*\{([\s\S]*?)^\}/gm;
  let m;
  while ((m = modelRe.exec(content)) !== null) {
    const modelName = m[1];
    const tableId = `TBL-${slugify(modelName).toUpperCase()}`;
    nodes.push(
      makeNode({
        id: tableId,
        projectId,
        type: 'db_table',
        name: modelName,
        summary: `Prisma model ${modelName} in ${rel}`,
        rel,
        symbol: modelName,
        domain: slugify(modelName),
        provenance: 'prisma-extractor',
        hash,
      })
    );
    for (const rawLine of m[2].split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith('//') || line.startsWith('@@')) continue;
      const f = line.match(/^([a-zA-Z_][a-zA-Z0-9_]*)\s+([A-Za-z_][A-Za-z0-9_?[\]]*)/);
      if (!f) continue;
      const fieldName = f[1];
      const fieldType = f[2].replace(/[?[\]]/g, '');
      const colId = `COL-${slugify(modelName).toUpperCase()}-${slugify(fieldName).toUpperCase()}`;
      nodes.push(
        makeNode({
          id: colId,
          projectId,
          type: 'db_column',
          name: `${modelName}.${fieldName}`,
          summary: `Prisma field ${fieldName}: ${f[2]}`,
          rel,
          symbol: `${modelName}.${fieldName}`,
          domain: slugify(modelName),
          provenance: 'prisma-extractor',
          hash,
        })
      );
      edges.push(makeEdge({ from: colId, to: tableId, type: 'PERSISTS_TO', projectId, evidence: rel, confidence: 0.9 }));
      if (line.includes('@relation')) {
        edges.push(
          makeEdge({
            from: tableId,
            to: `TBL-${slugify(fieldType).toUpperCase()}`,
            type: 'REFERENCES',
            projectId,
            evidence: `${rel}: ${line.slice(0, 80)}`,
            confidence: 0.9,
          })
        );
      }
    }
  }
  return { nodes, edges };
}

function classifyCodeNode(rel) {
  const lower = rel.toLowerCase();
  if (/(^|\/)(__tests__|tests?|spec)\/|\.(test|spec)\.[a-z0-9]+$/i.test(lower)) return 'test';
  if (/\/api\/.*\/route\.[jt]sx?$/i.test(lower)) return 'api_endpoint';
  if (/(routes?|controllers?|handlers?)\//i.test(lower) || /(route|controller)\.[jt]sx?$/i.test(lower)) return 'api_endpoint';
  if (/(components?|pages?|app|views?|screens?|forms?)\//i.test(lower) && /\.(jsx|tsx)$/i.test(lower)) return 'ui_component';
  if (/(migrations?)\//i.test(lower)) return 'migration';
  return 'service';
}

export function stripComments(source, ext) {
  const src = String(source || '');
  const isPy = ext === '.py';
  let out = '';
  let i = 0;
  let quote = null;
  while (i < src.length) {
    const ch = src[i];
    const next = src[i + 1];
    if (quote) {
      out += ch;
      if (ch === '\\' && i + 1 < src.length) {
        out += next;
        i += 2;
        continue;
      }
      if (ch === quote) quote = null;
      i++;
      continue;
    }
    if (ch === '"' || ch === "'" || ch === '`') {
      quote = ch;
      out += ch;
      i++;
      continue;
    }
    if (!isPy && ch === '/' && next === '/') {
      while (i < src.length && src[i] !== '\n') i++;
      continue;
    }
    if (!isPy && ch === '/' && next === '*') {
      i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) {
        if (src[i] === '\n') out += '\n';
        i++;
      }
      i += 2;
      continue;
    }
    if (isPy && ch === '#') {
      while (i < src.length && src[i] !== '\n') i++;
      continue;
    }
    out += ch;
    i++;
  }
  return out;
}

function extractCode(rel, content, hash, projectId, ext = '') {
  const nodes = [];
  const edges = [];
  const codeOnly = stripComments(content, ext);
  const domain = detectDomainFromPath(rel);
  const nodeType = classifyCodeNode(rel);
  const baseIdPrefix =
    nodeType === 'test' ? 'TEST' : nodeType === 'ui_component' ? 'UI' : nodeType === 'api_endpoint' ? 'API' : nodeType === 'migration' ? 'MIG' : 'SVC';
  const fileNodeId = `${baseIdPrefix}-${slugify(rel.replace(/\.[a-z0-9]+$/i, '')).toUpperCase()}`;

  nodes.push(
    makeNode({
      id: fileNodeId,
      projectId,
      type: nodeType,
      name: path.basename(rel),
      summary: `${nodeType.replace(/_/g, ' ')} module at ${rel}`,
      rel,
      symbol: path.basename(rel, path.extname(rel)),
      domain,
      provenance: 'code-extractor',
      hash,
    })
  );

  // Extract Express / HTTP route definitions (comment-stripped)
  const routeRe = /\b(?:app|router)\.(get|post|put|patch|delete)\s*\(\s*['"`]([^'"`]+)['"`]/gi;
  let rm;
  while ((rm = routeRe.exec(codeOnly)) !== null) {
    const method = rm[1].toUpperCase();
    const routePath = rm[2];
    const epId = `API-${method}-${slugify(routePath).toUpperCase()}`;
    nodes.push(
      makeNode({
        id: epId,
        projectId,
        type: 'api_endpoint',
        name: `${method} ${routePath}`,
        summary: `HTTP endpoint ${method} ${routePath} defined in ${rel}`,
        rel,
        symbol: `${method} ${routePath}`,
        domain,
        provenance: 'route-extractor',
        hash,
      })
    );
    edges.push(makeEdge({ from: epId, to: fileNodeId, type: 'IMPLEMENTS', projectId, evidence: `${rel}`, confidence: 0.85 }));
  }

  // Extract SQL / Supabase / ORM table references (comment-stripped to avoid prose false-positives)
  const sqlReadRe = /\bFROM\s+(?:[a-zA-Z0-9_"]+\.)?"?([a-zA-Z_][a-zA-Z0-9_]{2,})"?/gi;
  let sr;
  while ((sr = sqlReadRe.exec(codeOnly)) !== null) {
    const tbl = sr[1].toLowerCase();
    if (['select', 'where', 'this', 'that', 'const', 'node', 'window', 'document', 'import', 'react'].includes(tbl)) continue;
    const isLikelySql = /select\s+.+\s+from\s+/i.test(codeOnly.slice(Math.max(0, sr.index - 80), sr.index + 80));
    if (!isLikelySql) continue;
    edges.push(makeEdge({ from: fileNodeId, to: `TBL-${slugify(tbl).toUpperCase()}`, type: 'READS_FROM', projectId, evidence: `${rel}`, confidence: 0.7 }));
  }
  const sqlWriteRe = /\b(INSERT\s+INTO|UPDATE|DELETE\s+FROM)\s+(?:[a-zA-Z0-9_"]+\.)?"?([a-zA-Z_][a-zA-Z0-9_]{2,})"?/gi;
  let sw;
  while ((sw = sqlWriteRe.exec(codeOnly)) !== null) {
    const kw = sw[1].toUpperCase();
    const tbl = sw[2].toLowerCase();
    if (['sqlite_sequence', 'sqlite_master', 'sqlite_temp_master'].includes(tbl)) continue;
    if (kw === 'UPDATE' && !/\bSET\b/i.test(codeOnly.slice(sw.index, sw.index + 80))) continue;
    edges.push(makeEdge({ from: fileNodeId, to: `TBL-${slugify(tbl).toUpperCase()}`, type: 'WRITES_TO', projectId, evidence: `${rel}`, confidence: 0.75 }));
  }
  const supaRe = /\.from\(\s*['"`]([a-zA-Z_][a-zA-Z0-9_]*)['"`]\s*\)/g;
  let sb;
  while ((sb = supaRe.exec(codeOnly)) !== null) {
    const tbl = sb[1].toLowerCase();
    const after = codeOnly.slice(sb.index, sb.index + 120);
    const edgeType = /\.(insert|update|upsert|delete)\s*\(/.test(after) ? 'WRITES_TO' : 'READS_FROM';
    edges.push(makeEdge({ from: fileNodeId, to: `TBL-${slugify(tbl).toUpperCase()}`, type: edgeType, projectId, evidence: `${rel}`, confidence: 0.8 }));
  }
  const prismaRe = /\bprisma\.([a-zA-Z_][a-zA-Z0-9_]*)\.(findMany|findFirst|findUnique|count|aggregate|groupBy|create|createMany|update|updateMany|upsert|delete|deleteMany)\s*\(/g;
  let pm;
  while ((pm = prismaRe.exec(codeOnly)) !== null) {
    const model = pm[1].toLowerCase();
    if (model.startsWith('$')) continue;
    const op = pm[2];
    const edgeType = /^(create|update|upsert|delete)/.test(op) ? 'WRITES_TO' : 'READS_FROM';
    edges.push(makeEdge({ from: fileNodeId, to: `TBL-${slugify(model).toUpperCase()}`, type: edgeType, projectId, evidence: `${rel}`, confidence: 0.8 }));
  }

  // Extract explicit business/ontology ID references in comments or code (intentionally scans raw content)
  const seenRefs = new Set();
  let refMatch;
  REF_ID_RE.lastIndex = 0;
  while ((refMatch = REF_ID_RE.exec(content)) !== null) {
    const refId = refMatch[0];
    if (refId === fileNodeId || seenRefs.has(refId)) continue;
    seenRefs.add(refId);
    const edgeType = nodeType === 'test' ? 'VALIDATES' : refId.startsWith('ONT-') || refId.startsWith('RULE-') ? 'IMPLEMENTS' : 'REFERENCES';
    edges.push(makeEdge({ from: fileNodeId, to: refId, type: edgeType, projectId, evidence: rel, confidence: 0.85 }));
  }

  // Extract relative JS/TS imports as DEPENDS_ON edges (comment-stripped)
  const importRe = /(?:import\s+[\s\S]*?\s+from\s+|require\s*\(\s*)['"`](\.[^'"`]+)['"`]/g;
  let im;
  const dir = path.posix.dirname(rel);
  while ((im = importRe.exec(codeOnly)) !== null) {
    const spec = im[1];
    const resolved = path.posix.normalize(path.posix.join(dir, spec));
    edges.push(
      makeEdge({
        from: fileNodeId,
        to: `PATH:${resolved}`,
        type: 'DEPENDS_ON',
        projectId,
        evidence: `${rel} imports ${spec}`,
        confidence: 0.9,
      })
    );
  }

  return { nodes, edges };
}

function extractMarkdown(rel, content, hash, projectId) {
  const nodes = [];
  const edges = [];
  const isAdr = /(^|\/)(adr|decisions?)\//i.test(rel) || /ADR-\d+/i.test(rel);
  const titleMatch = content.match(/^#\s+(.+)$/m);
  const title = titleMatch ? titleMatch[1].trim() : path.basename(rel, '.md');
  const nodeId = isAdr ? `ADR-${slugify(path.basename(rel, '.md')).toUpperCase()}` : null;

  if (nodeId) {
    nodes.push(
      makeNode({
        id: nodeId,
        projectId,
        type: 'adr',
        name: title,
        summary: title,
        rel,
        domain: detectDomainFromPath(rel),
        knowledgeStatus: 'confirmed',
        verificationStatus: 'verified',
        provenance: 'markdown-adr-extractor',
        hash,
      })
    );
    let refMatch;
    REF_ID_RE.lastIndex = 0;
    while ((refMatch = REF_ID_RE.exec(content)) !== null) {
      const refId = refMatch[0];
      const isSelfRef =
        refId === nodeId ||
        nodeId === `ADR-${refId}` ||
        nodeId.startsWith(`ADR-${refId}-`);
      if (!isSelfRef) {
        edges.push(makeEdge({ from: nodeId, to: refId, type: 'AFFECTS', projectId, evidence: rel, confidence: 0.8 }));
      }
    }
  }
  return { nodes, edges };
}

export function extractFromFile(fileEntry, projectId) {
  let content;
  try {
    content = fs.readFileSync(fileEntry.abs, 'utf8');
  } catch {
    return { hash: '', nodes: [], edges: [] };
  }
  const hash = sha256Text(content);
  const { rel, ext } = fileEntry;

  if (ext === '.prisma') return { hash, ...extractPrisma(rel, content, hash, projectId) };
  if (SQL_EXTS.has(ext)) return { hash, ...extractSql(rel, content, hash, projectId) };
  if (CODE_EXTS.has(ext)) return { hash, ...extractCode(rel, content, hash, projectId, ext) };
  if (DOC_EXTS.has(ext)) return { hash, ...extractMarkdown(rel, content, hash, projectId) };
  return { hash, nodes: [], edges: [] };
}

export function resolvePathEdges(nodes, edges) {
  const pathToId = new Map();
  for (const n of nodes) {
    if (!n.path) continue;
    const noExt = n.path.replace(/\.[a-z0-9]+$/i, '');
    pathToId.set(n.path, n.id);
    pathToId.set(noExt, n.id);
    if (noExt.endsWith('/index')) {
      pathToId.set(noExt.slice(0, -6), n.id);
    }
  }
  return edges
    .map((e) => {
      if (!String(e.to).startsWith('PATH:')) return e;
      const targetPath = e.to.slice(5);
      const resolved =
        pathToId.get(targetPath) ||
        pathToId.get(targetPath.replace(/\.[a-z0-9]+$/i, '')) ||
        null;
      if (!resolved) return null;
      return { ...e, to: resolved };
    })
    .filter(Boolean);
}

export function ontologyAndWorkflowsToGraph(projectId, ontologyDocs, workflowDocs) {
  const nodes = [];
  const edges = [];

  for (const ont of ontologyDocs) {
    const d = ont.data;
    const domain = d.domain || 'general';
    for (const c of d.concepts || []) {
      const nType = c.type === 'derived_metric' ? 'derived_metric' : 'business_entity';
      nodes.push({
        id: c.id,
        project_id: d.project_id || projectId,
        type: nType,
        name: c.name,
        summary: c.definition || '',
        path: ont.rel,
        symbol: c.name,
        domain: c.bounded_context || domain,
        knowledge_status: c.knowledge_status || 'inferred',
        verification_status: c.verification_status || 'unverified',
        provenance: c.provenance || ont.rel,
        source_refs: Array.isArray(c.source_refs) ? c.source_refs : [],
        version: c.version || '1.0.0',
        updated_at: c.updated_at || todayIso(),
      });
      if (c.source_of_truth) {
        const sotId = c.source_of_truth.includes('.')
          ? `COL-${slugify(c.source_of_truth.split('.')[0]).toUpperCase()}-${slugify(c.source_of_truth.split('.')[1]).toUpperCase()}`
          : `TBL-${slugify(c.source_of_truth).toUpperCase()}`;
        edges.push(
          makeEdge({
            from: c.id,
            to: sotId,
            type: 'PERSISTS_TO',
            projectId,
            evidence: `${ont.rel}: source_of_truth=${c.source_of_truth}`,
            knowledgeStatus: c.knowledge_status || 'confirmed',
            confidence: 1.0,
          })
        );
      }
      for (const dep of c.derived_from || []) {
        edges.push(
          makeEdge({
            from: c.id,
            to: dep,
            type: 'DERIVED_FROM',
            projectId,
            evidence: ont.rel,
            knowledgeStatus: c.knowledge_status || 'confirmed',
            confidence: 1.0,
          })
        );
      }
      if (c.calculation_rule) {
        edges.push(
          makeEdge({
            from: c.id,
            to: c.calculation_rule,
            type: 'CALCULATED_FROM',
            projectId,
            evidence: ont.rel,
            knowledgeStatus: c.knowledge_status || 'confirmed',
            confidence: 1.0,
          })
        );
      }
      for (const wp of c.workflow_participation || []) {
        edges.push(
          makeEdge({
            from: wp.split('#')[0],
            to: c.id,
            type: 'CONSUMES',
            projectId,
            evidence: ont.rel,
            knowledgeStatus: c.knowledge_status || 'confirmed',
            confidence: 0.9,
          })
        );
      }
    }

    for (const r of d.rules || []) {
      nodes.push({
        id: r.id,
        project_id: d.project_id || projectId,
        type: 'business_rule',
        name: r.id,
        summary: r.statement || '',
        path: ont.rel,
        symbol: r.id,
        domain,
        knowledge_status: r.knowledge_status || 'inferred',
        verification_status: r.verification_status || 'unverified',
        provenance: ont.rel,
        source_refs: Array.isArray(r.source_refs) ? r.source_refs : [],
        version: r.version || '1.0.0',
        updated_at: r.updated_at || todayIso(),
      });
      for (const enf of r.enforced_by || []) {
        edges.push(makeEdge({ from: enf, to: r.id, type: 'IMPLEMENTS', projectId, evidence: ont.rel, knowledgeStatus: r.knowledge_status || 'confirmed', confidence: 0.95 }));
      }
      for (const ver of r.verified_by || []) {
        edges.push(makeEdge({ from: ver, to: r.id, type: 'VALIDATES', projectId, evidence: ont.rel, knowledgeStatus: r.knowledge_status || 'confirmed', confidence: 0.95 }));
      }
    }
  }

  for (const wf of workflowDocs) {
    const d = wf.data;
    nodes.push({
      id: d.id,
      project_id: d.project_id || projectId,
      type: 'workflow',
      name: d.name,
      summary: d.description || '',
      path: wf.rel,
      symbol: d.id,
      domain: d.domain || 'general',
      knowledge_status: d.knowledge_status || 'confirmed',
      verification_status: 'unverified',
      provenance: wf.rel,
      source_refs: Array.isArray(d.source_refs) ? d.source_refs : [],
      version: d.version || '1.0.0',
      updated_at: d.updated_at || todayIso(),
    });
    for (const s of d.steps || []) {
      nodes.push({
        id: s.id,
        project_id: d.project_id || projectId,
        type: 'workflow_step',
        name: s.name,
        summary: `${s.mandatory ? '[MANDATORY]' : '[OPTIONAL]'} ${s.name}${s.approval_required ? ' (approval required)' : ''}`,
        path: wf.rel,
        symbol: s.id,
        domain: d.domain || 'general',
        knowledge_status: d.knowledge_status || 'confirmed',
        verification_status: 'unverified',
        provenance: wf.rel,
        source_refs: Array.isArray(d.source_refs) ? d.source_refs : [],
        version: d.version || '1.0.0',
        updated_at: d.updated_at || todayIso(),
      });
      edges.push(makeEdge({ from: d.id, to: s.id, type: 'REQUIRES', projectId, evidence: wf.rel, knowledgeStatus: d.knowledge_status || 'confirmed', confidence: 1.0 }));
      if (s.required_permission) {
        nodes.push({
          id: s.required_permission,
          project_id: d.project_id || projectId,
          type: 'permission',
          name: s.required_permission,
          summary: `Required permission for workflow step ${s.id} (${s.name})`,
          path: wf.rel,
          symbol: s.required_permission,
          domain: d.domain || 'general',
          knowledge_status: d.knowledge_status || 'confirmed',
          verification_status: 'unverified',
          provenance: wf.rel,
          source_refs: Array.isArray(d.source_refs) ? d.source_refs : [],
          version: d.version || '1.0.0',
          updated_at: d.updated_at || todayIso(),
        });
        edges.push(makeEdge({ from: s.id, to: s.required_permission, type: 'REQUIRES', projectId, evidence: wf.rel, knowledgeStatus: d.knowledge_status || 'confirmed', confidence: 1.0 }));
      }
      for (const impl of s.implemented_by || []) {
        edges.push(makeEdge({ from: impl, to: s.id, type: 'IMPLEMENTS', projectId, evidence: wf.rel, knowledgeStatus: d.knowledge_status || 'confirmed', confidence: 0.95 }));
      }
      for (const wt of s.writes_to || []) {
        edges.push(makeEdge({ from: s.id, to: wt, type: 'WRITES_TO', projectId, evidence: wf.rel, knowledgeStatus: d.knowledge_status || 'confirmed', confidence: 0.95 }));
      }
    }
    for (const tr of d.transitions || []) {
      edges.push(makeEdge({ from: tr.from, to: tr.to, type: 'PRECEDES', projectId, evidence: tr.guard ? `guard: ${tr.guard}` : wf.rel, knowledgeStatus: d.knowledge_status || 'confirmed', confidence: 1.0 }));
      edges.push(makeEdge({ from: tr.from, to: tr.to, type: 'FOLLOWED_BY', projectId, evidence: tr.guard ? `guard: ${tr.guard}` : wf.rel, knowledgeStatus: d.knowledge_status || 'confirmed', confidence: 1.0 }));
    }
  }

  return { nodes, edges };
}
