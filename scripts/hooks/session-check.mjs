#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const HOME_REPO = path.resolve(import.meta.dirname, '..', '..');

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
  const workspace = (Array.isArray(input.workspacePaths) && input.workspacePaths[0]) || input.cwd || 'none';
  const msg = ok
    ? `[HomeRepo Active] ${HOME_REPO} reachable from workspace '${workspace}'. Use progressive retrieval (INDEX.md first); draft changes only in 11-change-management/proposals/.`
    : `[HomeRepo Warning] ${HOME_REPO} not found.`;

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
