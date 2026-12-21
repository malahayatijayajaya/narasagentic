import fs from 'node:fs';
import path from 'node:path';
import {
  EDGE_TYPES,
  NODE_TYPES,
  loadConfig,
  loadOntologyFiles,
  loadWorkflowFiles,
  normalizeTerm,
  readJson,
  sha256File,
  slugify,
} from './common.mjs';
import { buildAdjacency, loadGraph } from './graph.mjs';
import { renderOntologyDocs } from './render-docs.mjs';
import { stripComments } from './extractors.mjs';

function makeFinding(severity, dimension, code, message, whyItMatters, fix, target = null) {
  return { severity, dimension, code, message, why_it_matters: whyItMatters, fix, target };
}

export function validateProjectEi(projectDir, { strict = false, checkDocs = true } = {}) {
  const root = path.resolve(projectDir);
  const cfg = loadConfig(root);
  if (!cfg) {
    return {
      ok: false,
      exitCode: 1,
      project_id: null,
      errors: [
        makeFinding(
          'error',
          'knowledge',
          'EI_NOT_INITIALIZED',
          `Folder '${root}' belum memiliki .ei/config.json.`,
          'Agen dan validator belum memiliki peta bisnis/teknis terisolasi untuk project ini.',
          'Jalankan: node C:\\engineering-intelligence-home\\scripts\\ei\\cli.mjs init --project "<dir>"'
        ),
      ],
      warnings: [],
      summary: { total_nodes: 0, total_edges: 0 },
    };
  }

  const errors = [];
  const warnings = [];
  let graph;
  let ontologyDocs;
  let workflowDocs;
  let baseline;
  try {
    graph = loadGraph(root, cfg);
    ontologyDocs = loadOntologyFiles(root, cfg);
    workflowDocs = loadWorkflowFiles(root, cfg);
    baseline = readJson(path.join(root, cfg.baseline_file), null);
  } catch (err) {
    return {
      ok: false,
      exitCode: 1,
      project_id: cfg.project_id,
      strict,
      errors: [
        makeFinding(
          'error',
          'knowledge',
          'INVALID_JSON_SYNTAX',
          `Failed to parse .ei/ JSON or JSONL file: ${err.message}`,
          'File graph/ontologi yang rusak membuat seluruh retrieval dan validasi gagal berjalan.',
          'Perbaiki sintaks JSON/JSONL yang rusak atau jalankan `ei rebuild --project "<dir>"` untuk memulihkan graph.'
        ),
      ],
      warnings: [],
      summary: { total_nodes: 0, total_edges: 0, error_count: 1, warning_count: 0 },
    };
  }
  const { nodeMap, outMap, inMap } = buildAdjacency(graph.nodes, graph.edges);

  // ------------------------------------------------------------------
  // 1. KNOWLEDGE INTEGRITY (Isolation, schema, stale hashes)
  // ------------------------------------------------------------------
  const seenNodeIds = new Set();
  for (const n of graph.nodes) {
    if (seenNodeIds.has(n.id)) {
      errors.push(
        makeFinding(
          'error',
          'knowledge',
          'DUPLICATE_NODE_ID',
          `Duplicate graph node ID '${n.id}'.`,
          'ID node harus unik agar tracing dampak dan retrieval tidak ambigu.',
          'Hapus atau gabungkan duplikat di .ei/graph/nodes.jsonl.',
          n.id
        )
      );
    }
    seenNodeIds.add(n.id);

    if (n.project_id !== cfg.project_id) {
      errors.push(
        makeFinding(
          'error',
          'knowledge',
          'CROSS_PROJECT_LEAK',
          `Node '${n.id}' carries foreign project_id '${n.project_id}' (expected '${cfg.project_id}').`,
          'Mencampur aturan bisnis antar-repository berbahaya dan dapat menghasilkan logika salah.',
          `Hapus node milik project lain dari .ei/ atau perbaiki project_id menjadi '${cfg.project_id}'.`,
          n.id
        )
      );
    }
    if (!NODE_TYPES.has(n.type)) {
      errors.push(
        makeFinding('error', 'knowledge', 'INVALID_NODE_TYPE', `Node '${n.id}' has unknown type '${n.type}'.`, 'Graph schema mismatch.', 'Gunakan tipe node dari graph.schema.json.', n.id)
      );
    }

    // Drift detection via source_refs existence & SHA-256
    for (const ref of n.source_refs || []) {
      if (!ref.path) continue;
      const abs = path.join(root, ref.path);
      if (!fs.existsSync(abs)) {
        warnings.push(
          makeFinding(
            'warning',
            'knowledge',
            'STALE_MISSING_SOURCE',
            `Source file '${ref.path}' referenced by '${n.id}' no longer exists.`,
            'Pengetahuan ini mungkin sudah usang karena file sumber dihapus atau dipindah.',
            'Jalankan `ei update` dan perbarui referensi/status menjadi deprecated jika sudah tidak dipakai.',
            n.id
          )
        );
      } else if (ref.sha256) {
        let curHash = '';
        try {
          curHash = sha256File(abs);
        } catch {
          continue;
        }
        if (curHash !== ref.sha256) {
          warnings.push(
            makeFinding(
              'warning',
              'knowledge',
              'STALE_SOURCE_DRIFT',
              `File '${ref.path}' changed since '${n.id}' (${n.name}) was last verified.`,
              'Kode/dokumen berubah sehingga definisi bisnis atau pemetaan teknis bisa sudah tidak sinkron (drift).',
              `Review perubahan di '${ref.path}', perbarui '${n.id}' jika perlu, lalu jalankan \`ei update\`.`,
              n.id
            )
          );
        }
      }
    }
  }

  for (const e of graph.edges) {
    if (e.project_id !== cfg.project_id) {
      errors.push(
        makeFinding(
          'error',
          'knowledge',
          'CROSS_PROJECT_EDGE_LEAK',
          `Edge '${e.from} -${e.type}-> ${e.to}' has foreign project_id '${e.project_id}'.`,
          'Relasi antar-project melanggar isolasi repository.',
          'Hapus edge asing dari .ei/graph/edges.jsonl.',
          `${e.from}->${e.to}`
        )
      );
    }
    if (!EDGE_TYPES.has(e.type)) {
      errors.push(
        makeFinding('error', 'knowledge', 'INVALID_EDGE_TYPE', `Edge '${e.from} -> ${e.to}' has unknown type '${e.type}'.`, 'Vocabulary drift.', 'Gunakan tipe edge dari graph.schema.json.')
      );
    }
    if (e.type === 'CONTRADICTS') {
      errors.push(
        makeFinding(
          'error',
          'business',
          'CONTRADICTING_KNOWLEDGE',
          `Conflict detected: '${e.from}' CONTRADICTS '${e.to}' (${e.evidence || 'no note'}).`,
          'Dua aturan atau definisi saling bertentangan—berisiko menghasilkan logika bisnis salah.',
          'Konfirmasi aturan resmi bersama stakeholder, lalu tandai item lama sebagai deprecated.',
          e.from
        )
      );
    }
    if (!nodeMap.has(e.from) || !nodeMap.has(e.to)) {
      if (e.knowledge_status === 'confirmed') {
        errors.push(
          makeFinding(
            'error',
            'knowledge',
            'BROKEN_GRAPH_EDGE',
            `Confirmed edge '${e.from} -${e.type}-> ${e.to}' points to missing node(s).`,
            'Relasi yang rusak membuat analisis dampak kehilangan dependensi penting.',
            'Pastikan kedua node ada atau ubah/hapus edge yang usang.',
            `${e.from}->${e.to}`
          )
        );
      } else {
        warnings.push(
          makeFinding(
            'warning',
            'knowledge',
            'BROKEN_INFERRED_EDGE',
            `Inferred edge '${e.from} -${e.type}-> ${e.to}' references missing node(s) (${e.evidence || 'no evidence'}).`,
            'Relasi otomatis yang menggantung dapat menandakan file/tabel dihapus, diganti nama, atau referensi belum terpetakan.',
            'Jalankan `ei update` (atau `ei rebuild`), lalu periksa referensi di file sumber jika tetap muncul.',
            `${e.from}->${e.to}`
          )
        );
      }
    }
  }

  // ------------------------------------------------------------------
  // 2. BUSINESS INTEGRITY (Ontology completeness, synonyms, behaviors)
  // ------------------------------------------------------------------
  const synonymOwners = new Map(); // norm term -> [{ id, domain }]
  const sotOwners = new Map(); // norm sot -> concept id
  const allConcepts = [];

  for (const ont of ontologyDocs) {
    if (ont.data.project_id !== cfg.project_id) {
      errors.push(
        makeFinding(
          'error',
          'knowledge',
          'CROSS_PROJECT_ONTOLOGY_LEAK',
          `Ontology file '${ont.rel}' belongs to '${ont.data.project_id}', not '${cfg.project_id}'.`,
          'Ontologi bisnis project lain tidak boleh tercampur ke repository ini.',
          `Pindahkan atau hapus '${ont.rel}'.`
        )
      );
    }
    for (const c of ont.data.concepts || []) {
      allConcepts.push(c);
      if (c.knowledge_status === 'deprecated') continue;

      if (c.knowledge_status === 'confirmed' && (!c.definition || /^UNKNOWN:/i.test(c.definition))) {
        errors.push(
          makeFinding('error', 'business', 'MISSING_BUSINESS_DEFINITION', `Confirmed concept '${c.id}' (${c.name}) has no business definition.`, 'Tanpa definisi jelas, AI mudah salah memakai kolom/entitas.', `Lengkapi field 'definition' pada '${c.id}' di '${ont.rel}'.`, c.id)
        );
      }
      if (c.knowledge_status === 'unknown') {
        warnings.push(
          makeFinding('warning', 'business', 'UNKNOWN_CONCEPT', `Concept '${c.id}' (${c.name}) is marked UNKNOWN.`, 'Makna bisnis belum dikonfirmasi manusia; agen tidak boleh mengarang aturan untuk konsep ini.', `Konfirmasi definisi bisnis, owner, dan source_of_truth '${c.id}' bersama user.`, c.id)
        );
      }
      if (c.knowledge_status === 'confirmed' && !c.data_owner) {
        warnings.push(
          makeFinding('warning', 'business', 'MISSING_DATA_OWNER', `Confirmed concept '${c.id}' (${c.name}) has no data_owner.`, 'Tidak jelas service/modul mana yang bertanggung jawab memodifikasi data ini.', `Isi 'data_owner' pada '${c.id}'.`, c.id)
        );
      }

      // Check synonym collision within same bounded context
      const terms = [c.name, ...(c.synonyms || [])].map(normalizeTerm).filter(Boolean);
      for (const t of terms) {
        const key = `${c.bounded_context || 'general'}::${t}`;
        const prev = synonymOwners.get(key);
        if (prev && prev !== c.id) {
          errors.push(
            makeFinding(
              'error',
              'business',
              'DUPLICATE_CONCEPT_SYNONYM',
              `Term '${t}' is claimed by both '${prev}' and '${c.id}' in domain '${c.bounded_context || 'general'}'.`,
              'Istilah ganda menyebabkan AI dan tim memilih sumber data atau rumus yang berbeda.',
              `Gabungkan konsep duplikat atau bedakan bounded_context/sinonim antara '${prev}' dan '${c.id}'.`,
              c.id
            )
          );
        } else {
          synonymOwners.set(key, c.id);
        }
      }

      // Check duplicate Source of Truth
      if (c.source_of_truth && c.knowledge_status === 'confirmed') {
        const sotKey = normalizeTerm(c.source_of_truth);
        const prevSot = sotOwners.get(sotKey);
        if (prevSot && prevSot !== c.id) {
          errors.push(
            makeFinding(
              'error',
              'data',
              'DUPLICATE_SOURCE_OF_TRUTH',
              `Both '${prevSot}' and '${c.id}' claim '${c.source_of_truth}' as source_of_truth.`,
              'Satu kolom/tabel DB tidak boleh menjadi dua konsep bisnis berbeda di konteks yang sama.',
              `Tinjau kepemilikan '${c.source_of_truth}' dan perjelas entitas utama vs turunan.`,
              c.id
            )
          );
        } else {
          sotOwners.set(sotKey, c.id);
        }
      }

      // Derived metric must have derived_from provenance
      if (c.type === 'derived_metric' && (!Array.isArray(c.derived_from) || c.derived_from.length === 0)) {
        errors.push(
          makeFinding(
            'error',
            'data',
            'MISSING_DERIVED_PROVENANCE',
            `Derived metric '${c.id}' (${c.name}) does not declare 'derived_from' inputs.`,
            'Metrik turunan tanpa asal-usul (lineage) berisiko dihitung dari kolom yang salah.',
            `Tambahkan ID konsep sumber di 'derived_from' untuk '${c.id}'.`,
            c.id
          )
        );
      }

      // Three-behavior discrepancy check (intended vs actual vs verified)
      const b = c.behavior || {};
      if (b.intended && b.actual && /mismatch|conflict|differs|bypass/i.test(b.actual)) {
        warnings.push(
          makeFinding(
            'warning',
            'business',
            'BEHAVIOR_DISCREPANCY',
            `Concept '${c.id}' (${c.name}) shows possible divergence between intended and actual behavior.`,
            'Perilaku kode tidak selalu sama dengan aturan bisnis yang disetujui.',
            'Audit implementasi dan jangan diam-diam mengubah definisi bisnis untuk menutupi bug.',
            c.id
          )
        );
      }
      if (c.knowledge_status === 'confirmed' && b.intended && !b.verified) {
        warnings.push(
          makeFinding(
            'warning',
            'feature',
            'UNVERIFIED_BEHAVIOR',
            `Confirmed concept '${c.id}' (${c.name}) lacks verified test evidence.`,
            'Tidak ada jaminan deterministik bahwa kode saat ini memenuhi aturan bisnis tersebut.',
            `Tautkan test yang memvalidasi '${c.id}' dan isi 'behavior.verified'.`,
            c.id
          )
        );
      }
    }

    for (const r of ont.data.rules || []) {
      if (r.knowledge_status === 'confirmed' && (!r.verified_by || r.verified_by.length === 0)) {
        warnings.push(
          makeFinding(
            'warning',
            'feature',
            'RULE_MISSING_TEST',
            `Business rule '${r.id}' has no linked verification test (verified_by).`,
            'Jika aturan bisnis berubah atau rusak akibat refactor, tidak ada regression test yang menangkapnya.',
            `Buat test otomatis dan daftarkan ID test tersebut di '${r.id}.verified_by'.`,
            r.id
          )
        );
      }
    }
  }

  // ------------------------------------------------------------------
  // 3. DATA INTEGRITY (Duplicate candidate tables & SoT existence)
  // ------------------------------------------------------------------
  const dbTables = graph.nodes.filter((n) => n.type === 'db_table');
  const seenTableNorms = new Map();
  for (const t of dbTables) {
    const stem = normalizeTerm(t.name).replace(/s$/, '');
    const prev = seenTableNorms.get(stem);
    if (prev && prev.id !== t.id) {
      warnings.push(
        makeFinding(
          'warning',
          'data',
          'DUPLICATE_TABLE_CANDIDATE',
          `Tables '${prev.name}' and '${t.name}' appear semantically duplicated (normalized stem '${stem}').`,
          'Duplikasi tabel menyebabkan split source-of-truth dan inkonsistensi laporan.',
          `Verifikasi apakah '${t.name}' bisa memakai ulang '${prev.name}'.`,
          t.id
        )
      );
    } else {
      seenTableNorms.set(stem, t);
    }
  }

  for (const c of allConcepts) {
    if (c.knowledge_status !== 'confirmed' || !c.source_of_truth) continue;
    const isCol = c.source_of_truth.includes('.');
    const expectedId = isCol
      ? `COL-${slugify(c.source_of_truth.split('.')[0]).toUpperCase()}-${slugify(c.source_of_truth.split('.')[1]).toUpperCase()}`
      : `TBL-${slugify(c.source_of_truth).toUpperCase()}`;
    if (dbTables.length > 0 && !nodeMap.has(expectedId)) {
      errors.push(
        makeFinding(
          'error',
          'data',
          'MISSING_SOURCE_OF_TRUTH_TARGET',
          `Concept '${c.id}' declares source_of_truth '${c.source_of_truth}' but node '${expectedId}' does not exist in DB graph.`,
          'Pemetaan bisnis-ke-database terputus; risiko agen memilih tabel yang salah.',
          `Perbaiki 'source_of_truth' di ontologi atau tambahkan skema/migrasi yang sesuai.`,
          c.id
        )
      );
    }
  }

  // ------------------------------------------------------------------
  // 4. WORKFLOW INTEGRITY (Mandatory steps, approvals, bypass check)
  // ------------------------------------------------------------------
  for (const wf of workflowDocs) {
    const d = wf.data;
    const stepMap = new Map((d.steps || []).map((s) => [s.id, s]));
    const mandatorySteps = (d.steps || []).filter((s) => s.mandatory);
    const transitionsFrom = new Map();
    const transitionsTo = new Map();

    for (const tr of d.transitions || []) {
      if (!stepMap.has(tr.from) || !stepMap.has(tr.to)) {
        errors.push(
          makeFinding('error', 'workflow', 'BROKEN_WORKFLOW_TRANSITION', `Workflow '${d.id}' transition '${tr.from} -> ${tr.to}' references unknown step.`, 'Alur proses tidak valid.', `Perbaiki transitions di '${wf.rel}'.`, d.id)
        );
      }
      if (!transitionsFrom.has(tr.from)) transitionsFrom.set(tr.from, []);
      transitionsFrom.get(tr.from).push(tr.to);
      if (!transitionsTo.has(tr.to)) transitionsTo.set(tr.to, []);
      transitionsTo.get(tr.to).push(tr.from);
    }

    for (const s of d.steps || []) {
      if (s.approval_required && !s.required_permission) {
        errors.push(
          makeFinding(
            'error',
            'workflow',
            'APPROVAL_MISSING_PERMISSION',
            `Workflow step '${s.id}' (${s.name}) requires approval but declares no required_permission.`,
            'Tanpa permission eksplisit, endpoint approval rentan diakses role yang tidak berhak (BOLA/IDOR).',
            `Tambahkan 'required_permission' pada step '${s.id}'.`,
            s.id
          )
        );
      }
    }

    // Check reachability of mandatory steps & cycles via transitionsFrom/transitionsTo
    if ((d.transitions || []).length > 0 && (d.steps || []).length > 1) {
      const connectedSteps = (d.steps || []).filter(
        (s) => (transitionsFrom.get(s.id) || []).length > 0 || (transitionsTo.get(s.id) || []).length > 0
      );
      const entrySteps = connectedSteps
        .filter((s) => !(transitionsTo.get(s.id) || []).length)
        .map((s) => s.id);
      const startIds = entrySteps.length > 0 ? entrySteps : [connectedSteps[0]?.id || d.steps[0].id];
      const visited = new Set(startIds);
      const queue = [...startIds];
      while (queue.length > 0) {
        const cur = queue.shift();
        for (const nxt of transitionsFrom.get(cur) || []) {
          if (stepMap.has(nxt) && !visited.has(nxt)) {
            visited.add(nxt);
            queue.push(nxt);
          }
        }
      }
      for (const ms of mandatorySteps) {
        if (!visited.has(ms.id)) {
          errors.push(
            makeFinding(
              'error',
              'workflow',
              'WORKFLOW_UNREACHABLE_MANDATORY_STEP',
              `Mandatory step '${ms.id}' (${ms.name}) in workflow '${d.id}' is unreachable from entry step(s).`,
              'Langkah wajib yang tidak dapat dicapai berarti alur bisnis akan selalu terlewati atau macet.',
              `Tambahkan transisi yang valid menuju '${ms.id}' di '${wf.rel}'.`,
              ms.id
            )
          );
        }
      }

      // Cycle detection (3-color DFS) -> warning (may be intentional retry loop)
      const color = new Map();
      let hasCycle = false;
      const dfs = (id) => {
        color.set(id, 1);
        for (const nxt of transitionsFrom.get(id) || []) {
          if (!stepMap.has(nxt)) continue;
          const c = color.get(nxt) || 0;
          if (c === 1) {
            hasCycle = true;
            return;
          }
          if (c === 0) dfs(nxt);
        }
        color.set(id, 2);
      };
      for (const s of d.steps || []) {
        if ((color.get(s.id) || 0) === 0) dfs(s.id);
        if (hasCycle) break;
      }
      if (hasCycle) {
        warnings.push(
          makeFinding(
            'warning',
            'workflow',
            'WORKFLOW_CYCLE',
            `Workflow '${d.id}' contains a transition cycle.`,
            'Siklus tanpa kondisi keluar (guard) jelas dapat menyebabkan alur approval/proses berulang tanpa akhir.',
            `Verifikasi apakah loop di '${wf.rel}' disengaja (mis. retry/revisi) dan memiliki guard berhenti.`,
            d.id
          )
        );
      }
    }

    // Check workflow bypass: code/API node writing to a protected table must implement or depend on a MANDATORY step
    const protectedTargets = new Set();
    for (const ms of mandatorySteps) {
      for (const wt of ms.writes_to || []) protectedTargets.add(wt);
    }
    if (protectedTargets.size > 0) {
      const mandatoryImplementers = new Set();
      for (const ms of mandatorySteps) {
        for (const imp of ms.implemented_by || []) mandatoryImplementers.add(imp);
        for (const e of inMap.get(ms.id) || []) {
          if (e.type === 'IMPLEMENTS') mandatoryImplementers.add(e.from);
        }
      }
      for (const targetId of protectedTargets) {
        for (const e of inMap.get(targetId) || []) {
          if (e.type !== 'WRITES_TO') continue;
          const writer = nodeMap.get(e.from);
          if (!writer || writer.type === 'workflow_step') continue;
          if (!mandatoryImplementers.has(writer.id)) {
            const writerOut = outMap.get(writer.id) || [];
            const goesThroughWorkflow = writerOut.some(
              (oe) => (oe.type === 'DEPENDS_ON' || oe.type === 'REQUIRES' || oe.type === 'IMPLEMENTS') && mandatoryImplementers.has(oe.to)
            );
            if (!goesThroughWorkflow) {
              errors.push(
                makeFinding(
                  'error',
                  'workflow',
                  'WORKFLOW_BYPASS',
                  `Component '${writer.id}' (${writer.path || writer.name}) writes directly to '${targetId}' while bypassing mandatory workflow '${d.id}'.`,
                  'Menulis langsung ke tabel terlindungi melewati langkah wajib (validasi/approval/audit trail).',
                  `Arahkan '${writer.id}' melalui service/step wajib workflow '${d.id}' atau tautkan ke step wajib yang sah.`,
                  writer.id
                )
              );
            }
          }
        }
      }
    }
  }

  // ------------------------------------------------------------------
  // 5. ARCHITECTURE INTEGRITY (Baseline boundaries & API contracts)
  // ------------------------------------------------------------------
  if (baseline) {
    for (const rule of baseline.architecture_boundaries || []) {
      for (const e of graph.edges) {
        if (e.type !== rule.forbidden_edge) continue;
        const fromNode = nodeMap.get(e.from);
        const toNode = nodeMap.get(e.to);
        if (fromNode?.type === rule.from_type && toNode?.type === rule.to_type) {
          errors.push(
            makeFinding(
              'error',
              'architecture',
              `BOUNDARY_${rule.id}`,
              `Architecture violation [${rule.id}]: '${fromNode.id}' (${fromNode.type}) has forbidden edge '${e.type}' to '${toNode.id}' (${toNode.type}).`,
              rule.reason,
              `Refactor '${fromNode.id}' agar melewati layer API/service yang diizinkan.`,
              fromNode.id
            )
          );
        }
      }
    }

    const currentApiMap = new Map(graph.nodes.filter((n) => n.type === 'api_endpoint').map((n) => [n.name, n]));
    for (const contract of baseline.api_contracts || []) {
      const apiNode = currentApiMap.get(contract.method_path);
      if (!apiNode) {
        errors.push(
          makeFinding(
            'error',
            'architecture',
            'API_CONTRACT_MISSING',
            `Baseline API contract '${contract.method_path}' (${contract.id}) is no longer present in the graph.`,
            'Menghapus atau mengubah endpoint publik dapat memutus client/UI/integrasi eksternal.',
            'Kembalikan endpoint, sediakan versioning/deprecation path, atau perbarui baseline setelah persetujuan user.',
            contract.id
          )
        );
      } else if (Array.isArray(contract.required_fields) && contract.required_fields.length > 0 && apiNode.path) {
        const apiFile = path.join(root, apiNode.path);
        if (fs.existsSync(apiFile)) {
          const rawSrc = fs.readFileSync(apiFile, 'utf8');
          const src = stripComments(rawSrc, path.extname(apiFile).toLowerCase());
          for (const field of contract.required_fields) {
            if (!src.includes(String(field))) {
              errors.push(
                makeFinding(
                  'error',
                  'architecture',
                  'API_CONTRACT_MISSING_FIELD',
                  `API contract '${contract.method_path}' (${contract.id}) is missing required field '${field}' in '${apiNode.path}'.`,
                  'Perubahan payload/field API dapat memutus konsumen kontrak tanpa disadari.',
                  `Pastikan field '${field}' tetap disediakan atau perbarui kontrak di baseline dengan persetujuan user.`,
                  contract.id
                )
              );
            }
          }
        }
      }
    }
  }

  // ------------------------------------------------------------------
  // 6. HUMAN ONTOLOGY DOCS DRIFT CHECK
  // ------------------------------------------------------------------
  if (checkDocs && cfg.human_ontology_docs_dir) {
    const docCheck = renderOntologyDocs(root, { checkOnly: true });
    if (docCheck.out_of_sync.length > 0) {
      warnings.push(
        makeFinding(
          'warning',
          'knowledge',
          'HUMAN_ONTOLOGY_DOCS_DRIFT',
          `${docCheck.out_of_sync.length} human ontology doc file(s) out of sync: ${docCheck.out_of_sync.slice(0, 4).join(', ')}.`,
          'Dokumentasi ontologi untuk manusia tidak lagi mencerminkan data .ei/ terbaru.',
          'Jalankan: node C:\\engineering-intelligence-home\\scripts\\ei\\cli.mjs render-docs --project "<dir>"'
        )
      );
    }
  }

  const failed = errors.length > 0 || (strict && warnings.length > 0);
  return {
    ok: !failed,
    exitCode: failed ? 1 : 0,
    project_id: cfg.project_id,
    strict,
    errors,
    warnings,
    summary: {
      total_nodes: graph.nodes.length,
      total_edges: graph.edges.length,
      ontology_concepts: allConcepts.length,
      workflows: workflowDocs.length,
      error_count: errors.length,
      warning_count: warnings.length,
    },
  };
}

export function formatValidationReport(res) {
  const lines = [
    `EI INTEGRITY VALIDATION: ${res.ok ? 'PASS' : 'FAIL'} (${res.project_id || 'uninitialized'}${res.strict ? ', strict' : ''})`,
    `Nodes: ${res.summary.total_nodes} | Edges: ${res.summary.total_edges} | Concepts: ${res.summary.ontology_concepts ?? 0} | Workflows: ${res.summary.workflows ?? 0}`,
    `Errors: ${res.errors.length} | Warnings: ${res.warnings.length}`,
  ];
  if (res.errors.length > 0) {
    lines.push('', 'ERRORS (harus diperbaiki):');
    for (const e of res.errors) {
      lines.push(` - [${e.dimension.toUpperCase()} / ${e.code}] ${e.message}`);
      lines.push(`   Why it matters: ${e.why_it_matters}`);
      lines.push(`   Fix: ${e.fix}`);
    }
  }
  if (res.warnings.length > 0) {
    lines.push('', 'WARNINGS (perlu tinjauan manusia):');
    for (const w of res.warnings) {
      lines.push(` - [${w.dimension.toUpperCase()} / ${w.code}] ${w.message}`);
      lines.push(`   Why it matters: ${w.why_it_matters}`);
      lines.push(`   Fix: ${w.fix}`);
    }
  }
  return lines.join('\n');
}
