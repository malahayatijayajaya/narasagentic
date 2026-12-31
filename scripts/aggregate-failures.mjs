#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { isExpectedCancellation } from './hooks/failure-collector.mjs';

const DEFAULT_BRAIN_DIR = path.join(os.homedir(), '.gemini', 'antigravity', 'brain');

function parseArgs(argv) {
  let brainDir = DEFAULT_BRAIN_DIR;
  let threshold = 2;
  let json = false;
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--brain-dir' && argv[i + 1]) brainDir = argv[++i];
    else if (argv[i] === '--threshold' && argv[i + 1]) threshold = Math.max(1, Number(argv[++i]) || 2);
    else if (argv[i] === '--json') json = true;
  }
  return { brainDir, threshold, json };
}

function normalizeSignature(cmd, err) {
  const cleanCmd = String(cmd || '').trim().replace(/\s+/g, ' ').slice(0, 80);
  const cleanErr = String(err || '')
    .replace(/\b\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?\b/g, '<TS>')
    .replace(/:(\d+):(\d+)/g, ':<LINE>:<COL>')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 140);
  return `${cleanCmd || '<no-cmd>'} :: ${cleanErr || '<no-err>'}`;
}

function collectSessionLogs(brainDir, filename) {
  if (!fs.existsSync(brainDir)) return [];
  const files = [];
  for (const entry of fs.readdirSync(brainDir, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue;
    const candidate = path.join(brainDir, entry.name, 'scratch', filename);
    if (fs.existsSync(candidate)) files.push({ sessionId: entry.name, file: candidate });
  }
  return files;
}

function summarizeUnverifiedStops(brainDir) {
  const files = collectSessionLogs(brainDir, 'unverified_stops.jsonl');
  const bySession = [];
  let totalStops = 0;
  for (const { sessionId, file } of files) {
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean);
    let count = 0;
    for (const line of lines) {
      try {
        JSON.parse(line);
        count++;
      } catch {
        // ignore corrupt line
      }
    }
    if (count > 0) {
      totalStops += count;
      bySession.push({ sessionId, count });
    }
  }
  return { totalStops, sessionsWithStops: bySession.length, bySession };
}

function main() {
  const { brainDir, threshold, json } = parseArgs(process.argv.slice(2));
  const logs = collectSessionLogs(brainDir, 'session_failures.jsonl');
  const unverifiedStops = summarizeUnverifiedStops(brainDir);
  const groups = new Map();
  let totalEvents = 0;

  for (const { sessionId, file } of logs) {
    const lines = fs.readFileSync(file, 'utf8').split(/\r?\n/).filter(Boolean);
    for (const line of lines) {
      let rec;
      try {
        rec = JSON.parse(line);
      } catch {
        continue;
      }
      if (isExpectedCancellation(String(rec.command || ''), String(rec.error || ''))) continue;
      totalEvents++;
      const sig = normalizeSignature(rec.command, rec.error);
      const existing = groups.get(sig) || {
        signature: sig,
        count: 0,
        sessions: new Set(),
        cwds: new Set(),
        lastSeen: '',
      };
      existing.count++;
      existing.sessions.add(sessionId);
      if (rec.cwd) existing.cwds.add(rec.cwd);
      if (rec.timestamp && rec.timestamp > existing.lastSeen) existing.lastSeen = rec.timestamp;
      groups.set(sig, existing);
    }
  }

  const summary = Array.from(groups.values())
    .map((g) => ({
      signature: g.signature,
      count: g.count,
      sessionCount: g.sessions.size,
      cwds: Array.from(g.cwds),
      lastSeen: g.lastSeen,
      promoteCandidate: g.count >= threshold,
    }))
    .sort((a, b) => b.count - a.count);

  const candidates = summary.filter((s) => s.promoteCandidate);

  if (json) {
    process.stdout.write(JSON.stringify({ sessionsScanned: logs.length, totalEvents, threshold, unverifiedStops, candidates, summary }, null, 2) + '\n');
    return;
  }

  console.log(`FAILURE AGGREGATION: ${logs.length} session log(s), ${totalEvents} event(s), ${candidates.length} recurrence candidate(s) (threshold >= ${threshold}), ${unverifiedStops.totalStops} unverified stop(s) across ${unverifiedStops.sessionsWithStops} session(s).`);
  for (const c of candidates) {
    console.log(` - [${c.count}x across ${c.sessionCount} session(s)] ${c.signature}`);
  }
}

main();
