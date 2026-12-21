import fs from 'node:fs';
import path from 'node:path';
import {
  ensureDir,
  loadConfig,
  loadOntologyFiles,
  loadWorkflowFiles,
} from './common.mjs';
import { buildAdjacency, loadGraph } from './graph.mjs';

function escMd(s) {
  return String(s ?? '-').replace(/\|/g, '\\|').replace(/\r?\n/g, ' ');
}

function escMermaid(s) {
  return String(s ?? '')
    .replace(/\r?\n/g, ' ')
    .replace(/"/g, '#quot;')
    .replace(/\[/g, '#91;')
    .replace(/\]/g, '#93;');
}

function renderIndex(cfg, ontologyDocs, workflowDocs, graph) {
  const concepts = ontologyDocs.flatMap((o) => o.data.concepts || []);
  const rules = ontologyDocs.flatMap((o) => o.data.rules || []);
  const unknown = concepts.filter((c) => c.knowledge_status === 'unknown').length;
  const conflicts = graph.edges.filter((e) => e.type === 'CONTRADICTS').length;

  return [
    `# Ontology Documentation — ${cfg.project_name} (\`${cfg.project_id}\`)`,
    '',
    '> **Generated deterministically from `.ei/`** via `ei render-docs`. Do not edit these generated pages by hand — update `.ei/` and re-render so human docs and AI knowledge never drift.',
    '',
    `- **Bounded Contexts / Domains:** ${ontologyDocs.length}`,
    `- **Business Concepts:** ${concepts.length} (\`${unknown}\` unknown needing confirmation)`,
    `- **Business Rules:** ${rules.length}`,
    `- **Workflows:** ${workflowDocs.length}`,
    `- **Knowledge Graph:** ${graph.nodes.length} nodes, ${graph.edges.length} edges (\`${conflicts}\` conflict(s))`,
    '',
    '## Navigation (Bacaan Manusia)',
    '| Document | Contents |',
    '| :--- | :--- |',
    '| [glossary.md](glossary.md) | Kamus istilah bisnis (Ubiquitous Language), sinonim, dan domain |',
    '| [business-rules.md](business-rules.md) | Aturan bisnis, precondition, postcondition, invariant, dan test terkait |',
    '| [workflows.md](workflows.md) | Alur proses bisnis wajib lengkap dengan diagram Mermaid |',
    '| [lineage-and-mapping.md](lineage-and-mapping.md) | Pemetaan Konsep Bisnis <-> Tabel DB <-> API <-> Service <-> UI <-> Test |',
    '| [conflicts-and-unknowns.md](conflicts-and-unknowns.md) | Daftar istilah belum pasti (`unknown`), item usang (`stale`), dan konflik |',
    ...ontologyDocs.map((o) => `| [entities/${o.data.domain}.md](entities/${o.data.domain}.md) | Detail entitas domain \`${o.data.domain}\` |`),
    '',
  ].join('\n');
}

function renderGlossary(ontologyDocs) {
  const rows = [];
  for (const ont of ontologyDocs) {
    for (const c of ont.data.concepts || []) {
      rows.push(
        `| \`${c.id}\` | **${escMd(c.name)}** | \`${c.bounded_context || ont.data.domain}\` | ${escMd((c.synonyms || []).join(', ') || '-')} | ${escMd(c.definition)} | \`${c.knowledge_status}\` |`
      );
    }
  }
  return [
    '# Business Glossary (Ubiquitous Language)',
    '',
    'Kamus istilah resmi agar tim bisnis, developer, dan AI agent memakai arti kata yang sama.',
    '',
    '| ID | Term | Domain | Synonyms / Aliases | Definition | Status |',
    '| :--- | :--- | :--- | :--- | :--- | :---: |',
    ...(rows.length ? rows : ['| - | *Belum ada konsep ontologi* | - | - | - | - |']),
    '',
  ].join('\n');
}

function renderDomainEntityDoc(ont) {
  const d = ont.data;
  const lines = [
    `# Domain Entities: \`${d.domain}\``,
    '',
    `- **Project ID:** \`${d.project_id}\``,
    `- **Schema Version:** \`${d.schema_version}\``,
    '',
  ];
  for (const c of d.concepts || []) {
    lines.push(`## ${c.name} (\`${c.id}\`)`);
    lines.push(`- **Type:** \`${c.type}\` | **Status:** \`${c.knowledge_status}\` / \`${c.verification_status}\` | **Version:** \`${c.version}\``);
    lines.push(`- **Definition:** ${c.definition}`);
    if (c.synonyms?.length) lines.push(`- **Synonyms:** ${c.synonyms.join(', ')}`);
    lines.push(`- **Data Owner:** ${c.data_owner || '*belum ditetapkan*'}`);
    lines.push(`- **Source of Truth:** \`${c.source_of_truth || 'belum dipetakan'}\``);
    if (c.derived_from?.length) lines.push(`- **Derived From:** ${c.derived_from.map((x) => `\`${x}\``).join(', ')}`);
    if (c.calculation_rule) lines.push(`- **Calculation Rule:** \`${c.calculation_rule}\``);
    if (c.lifecycle_states?.length) {
      lines.push(`- **Lifecycle:** ${c.lifecycle_states.map((s) => `\`${s}\``).join(' -> ')}`);
    }
    if (c.behavior) {
      lines.push('', '### Intended vs Actual vs Verified Behavior');
      lines.push(`- **Intended (Aturan Bisnis):** ${c.behavior.intended || '*belum dicatat*'}`);
      lines.push(`- **Actual (Implementasi):** ${c.behavior.actual || '*belum dicatat*'}`);
      lines.push(`- **Verified (Bukti Test):** ${c.behavior.verified || '*belum diverifikasi*'}`);
    }
    if (Array.isArray(c.attributes) && c.attributes.length > 0) {
      lines.push('', '| Attribute | Business Meaning | Constraints |', '| :--- | :--- | :--- |');
      for (const a of c.attributes) {
        lines.push(`| \`${escMd(a.name)}\` | ${escMd(a.meaning)} | ${escMd(a.constraints || '-')} |`);
      }
    }
    lines.push('');
  }
  return lines.join('\n');
}

function renderBusinessRules(ontologyDocs) {
  const lines = [
    '# Business Rules & Invariants',
    '',
    'Aturan bisnis yang wajib dijaga oleh implementasi dan divalidasi oleh pengujian otomatis.',
    '',
  ];
  let count = 0;
  for (const ont of ontologyDocs) {
    for (const r of ont.data.rules || []) {
      count++;
      lines.push(`## \`${r.id}\` (\`${ont.data.domain}\`, \`${r.knowledge_status}\`, v${r.version})`);
      lines.push(`> ${r.statement}`);
      lines.push('');
      lines.push(`- **Preconditions:** ${(r.preconditions || []).join('; ') || '-'}`);
      lines.push(`- **Postconditions:** ${(r.postconditions || []).join('; ') || '-'}`);
      lines.push(`- **Invariants:** ${(r.invariants || []).join('; ') || '-'}`);
      lines.push(`- **Enforced By:** ${(r.enforced_by || []).map((x) => `\`${x}\``).join(', ') || '*belum tertaut*'}`);
      lines.push(`- **Verified By (Tests):** ${(r.verified_by || []).map((x) => `\`${x}\``).join(', ') || '*belum ada test*'}`);
      lines.push('');
    }
  }
  if (count === 0) lines.push('*Belum ada aturan bisnis terdaftar.*\n');
  return lines.join('\n');
}

function renderWorkflows(workflowDocs) {
  const lines = [
    '# Business Workflows (Alur Wajib)',
    '',
    'Setiap fitur baru atau perubahan API/service **dilarang melewati langkah bertanda wajib (`mandatory`)**.',
    '',
  ];
  if (workflowDocs.length === 0) {
    lines.push('*Belum ada workflow terdaftar.*\n');
    return lines.join('\n');
  }
  for (const wf of workflowDocs) {
    const d = wf.data;
    lines.push(`## ${d.name} (\`${d.id}\`)`);
    if (d.description) lines.push(d.description);
    lines.push('');
    lines.push('```mermaid', 'flowchart LR');
    for (const s of d.steps || []) {
      const tag = s.mandatory ? ' [WAJIB]' : '';
      const app = s.approval_required ? ' (Approval)' : '';
      lines.push(`  ${s.id.replace(/[^a-zA-Z0-9_]/g, '_')}["${escMermaid(`${s.name}${tag}${app}`)}"]`);
    }
    for (const tr of d.transitions || []) {
      const a = tr.from.replace(/[^a-zA-Z0-9_]/g, '_');
      const b = tr.to.replace(/[^a-zA-Z0-9_]/g, '_');
      lines.push(tr.guard ? `  ${a} -->|"${escMermaid(tr.guard)}"| ${b}` : `  ${a} --> ${b}`);
    }
    lines.push('```', '');
    lines.push('| Step ID | Name | Mandatory | Approval | Permission | Writes To | Implemented By |');
    lines.push('| :--- | :--- | :---: | :---: | :--- | :--- | :--- |');
    for (const s of d.steps || []) {
      lines.push(
        `| \`${s.id}\` | ${escMd(s.name)} | ${s.mandatory ? 'Yes' : 'No'} | ${s.approval_required ? 'Yes' : 'No'} | \`${s.required_permission || '-'}\` | ${(s.writes_to || []).map((x) => `\`${x}\``).join(', ') || '-'} | ${(s.implemented_by || []).map((x) => `\`${x}\``).join(', ') || '-'} |`
      );
    }
    lines.push('');
  }
  return lines.join('\n');
}

function renderLineageAndMapping(ontologyDocs, graph) {
  const { outMap, inMap } = buildAdjacency(graph.nodes, graph.edges);
  const rows = [];
  for (const ont of ontologyDocs) {
    for (const c of ont.data.concepts || []) {
      const outs = (outMap.get(c.id) || []).map((e) => `${e.type} -> \`${e.to}\``).join('; ');
      const ins = (inMap.get(c.id) || []).map((e) => `\`${e.from}\` (${e.type})`).join('; ');
      rows.push(`| \`${c.id}\` | ${escMd(c.name)} | \`${c.source_of_truth || '-'}\` | ${outs || '-'} | ${ins || '-'} |`);
    }
  }
  return [
    '# Business-to-Technical Lineage & Mapping',
    '',
    'Peta keterkaitan konsep bisnis dengan tabel database, API, service, UI, dan test.',
    '',
    '| Concept ID | Name | Source of Truth | Outgoing Links | Incoming Consumers / Tests |',
    '| :--- | :--- | :--- | :--- | :--- |',
    ...(rows.length ? rows : ['| - | *Belum ada pemetaan* | - | - | - |']),
    '',
  ].join('\n');
}

function renderConflictsAndUnknowns(ontologyDocs, graph) {
  const unknowns = ontologyDocs.flatMap((o) => (o.data.concepts || []).filter((c) => c.knowledge_status === 'unknown'));
  const stales = graph.nodes.filter((n) => n.verification_status === 'stale');
  const conflicts = graph.edges.filter((e) => e.type === 'CONTRADICTS');

  return [
    '# Conflicts, Drift & Unknowns Register',
    '',
    '## 1. Conflicts (`CONTRADICTS`)',
    ...(conflicts.length
      ? conflicts.map((e) => `- \`${e.from}\` CONTRADICTS \`${e.to}\` (${e.evidence || 'no evidence note'})`)
      : ['- Tidak ada konflik tercatat.']),
    '',
    '## 2. Unknown Business Concepts (Menunggu Konfirmasi Manusia)',
    ...(unknowns.length
      ? unknowns.map((u) => `- \`${u.id}\` **${u.name}** (${u.bounded_context || 'general'}): ${u.definition}`)
      : ['- Semua konsep sudah terdefinisi.']),
    '',
    '## 3. Stale Items (File Sumber Berubah)',
    ...(stales.length
      ? stales.map((s) => `- \`${s.id}\` **${s.name}** (\`${s.path || '-'}\`)`)
      : ['- Tidak ada item stale.']),
    '',
  ].join('\n');
}

export function renderOntologyDocs(projectDir, { checkOnly = false } = {}) {
  const root = path.resolve(projectDir);
  const cfg = loadConfig(root);
  if (!cfg) throw new Error(`Project not initialized with .ei/config.json: ${root}`);

  const outBase = path.join(root, cfg.human_ontology_docs_dir || 'docs/ontology');
  const ontologyDocs = loadOntologyFiles(root, cfg);
  const workflowDocs = loadWorkflowFiles(root, cfg);
  const graph = loadGraph(root, cfg);

  const outputs = [
    { rel: 'INDEX.md', content: renderIndex(cfg, ontologyDocs, workflowDocs, graph) },
    { rel: 'glossary.md', content: renderGlossary(ontologyDocs) },
    { rel: 'business-rules.md', content: renderBusinessRules(ontologyDocs) },
    { rel: 'workflows.md', content: renderWorkflows(workflowDocs) },
    { rel: 'lineage-and-mapping.md', content: renderLineageAndMapping(ontologyDocs, graph) },
    { rel: 'conflicts-and-unknowns.md', content: renderConflictsAndUnknowns(ontologyDocs, graph) },
    ...ontologyDocs.map((ont) => ({
      rel: `entities/${ont.data.domain}.md`,
      content: renderDomainEntityDoc(ont),
    })),
  ];

  const outOfSync = [];
  for (const out of outputs) {
    const abs = path.join(outBase, out.rel);
    const current = fs.existsSync(abs) ? fs.readFileSync(abs, 'utf8').replace(/\r\n/g, '\n') : '';
    const next = out.content.replace(/\r\n/g, '\n');
    if (current !== next) {
      outOfSync.push(`${cfg.human_ontology_docs_dir}/${out.rel}`);
      if (!checkOnly) {
        ensureDir(path.dirname(abs));
        fs.writeFileSync(abs, next, 'utf8');
      }
    }
  }

  return {
    output_dir: cfg.human_ontology_docs_dir,
    files_total: outputs.length,
    out_of_sync: outOfSync,
  };
}
