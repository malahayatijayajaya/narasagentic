#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { HOME_REPO, isSharedMode, resolveWorkspaceMode } from './workspace-mode.mjs';

function main() {
  let raw = '';
  try {
    raw = fs.readFileSync(0, 'utf8');
  } catch {
    process.stdout.write('{}');
    return;
  }

  let input = {};
  try {
    input = raw.trim() ? JSON.parse(raw) : {};
  } catch {
    process.stdout.write('{}');
    return;
  }

  const ok = fs.existsSync(path.join(HOME_REPO, 'AGENTS.md'));
  const wsList = Array.isArray(input.workspacePaths) && input.workspacePaths.length > 0
    ? input.workspacePaths.filter(Boolean)
    : (input.cwd ? [input.cwd] : []);
  const workspace = wsList[0] || 'none';
  const modes = wsList.map((w) => ({ ws: w, info: resolveWorkspaceMode(w) }));
  const sharedHit = modes.find((m) => isSharedMode(m.info));
  const primary = sharedHit || modes[0] || { ws: workspace, info: { mode: 'unregistered', source: 'default', signals: [] } };
  const modeInfo = primary.info;
  let msg;
  if (!ok) {
    msg = `[HomeRepo Warning] ${HOME_REPO} not found.`;
  } else if (isSharedMode(modeInfo)) {
    const detail = modeInfo.projectId ? `${modeInfo.projectId}, ` : '';
    msg = `[HomeRepo Active] ${HOME_REPO} reachable from workspace '${primary.ws}'. [Shared Repo Mode: ${modeInfo.mode} via ${modeInfo.source} (${detail}signals=${modeInfo.signals.join(',') || 'none'})] Keep Home Repo skills/AISVS/quality principles; follow host repo rules & Mirror Nearest Neighbor for code/DB/docs; NO scaffolding (.ei/, docs/01..05, AGENTS.md, SPEC-CONTRACT, LOG.md, changes/) inside repo; keep personal overlays in .git/info/exclude or ~/.gemini/agent-overlays/<repo>/.`;
  } else {
    msg = `[HomeRepo Active] ${HOME_REPO} reachable from workspace '${workspace}' (mode=${modeInfo.mode}). Use progressive retrieval (INDEX.md first); draft changes only in 11-change-management/proposals/.`;
  }

  process.stdout.write(
    JSON.stringify({
      injectSteps: [
        {
          systemMessage: {
            systemMessage: msg,
          },
        },
      ],
    })
  );
}

try {
  main();
} catch {
  process.stdout.write('{}');
}
