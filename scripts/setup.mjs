#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');
const REPO_POSIX = REPO_ROOT.replace(/\\/g, '/');
const REPO_NO_DRIVE = REPO_POSIX.replace(/^[A-Za-z]:/, '');
const GEMINI_CONFIG = path.join(os.homedir(), '.gemini', 'config');
const CLI_DIR = path.join(os.homedir(), '.gemini', 'antigravity-cli');
const ADAPTER_DIR = path.join(REPO_ROOT, 'adapter', 'antigravity');
const DRY_RUN = process.argv.includes('--dry-run');

function renderTemplate(text) {
  return text
    .replaceAll('{{HOME_REPO_PATH}}', REPO_ROOT)
    .replaceAll('{{HOME_REPO_POSIX}}', REPO_POSIX)
    .replaceAll('{{HOME_REPO_NO_DRIVE}}', REPO_NO_DRIVE);
}

function backupAndWrite(destPath, content) {
  if (DRY_RUN) {
    console.log(`[dry-run] write ${destPath}`);
    return;
  }
  fs.mkdirSync(path.dirname(destPath), { recursive: true });
  if (fs.existsSync(destPath)) {
    const prev = fs.readFileSync(destPath, 'utf8');
    if (prev !== content) {
      fs.copyFileSync(destPath, `${destPath}.bak`);
    }
  }
  fs.writeFileSync(destPath, content, 'utf8');
  console.log(`installed: ${destPath}`);
}

function installTree(srcDir, destDir) {
  for (const entry of fs.readdirSync(srcDir, { withFileTypes: true })) {
    const srcPath = path.join(srcDir, entry.name);
    const destPath = path.join(destDir, entry.name);
    if (entry.isDirectory()) {
      installTree(srcPath, destPath);
    } else if (entry.isFile()) {
      if (entry.name === 'antigravity-cli-settings.json') continue;
      const rendered = renderTemplate(fs.readFileSync(srcPath, 'utf8'));
      backupAndWrite(destPath, rendered);
    }
  }
}

console.log(`NarasAgentic Setup`);
console.log(`- Home Repository : ${REPO_ROOT}`);
console.log(`- Antigravity Dir : ${GEMINI_CONFIG}`);

installTree(ADAPTER_DIR, GEMINI_CONFIG);

// Optional CLI read_file grant so headless/default `agy` can read Home Repo across workspaces
const cliSettingsPath = path.join(CLI_DIR, 'settings.json');
const cliTemplatePath = path.join(ADAPTER_DIR, 'antigravity-cli-settings.json');
if (fs.existsSync(cliTemplatePath)) {
  const renderedCli = JSON.parse(renderTemplate(fs.readFileSync(cliTemplatePath, 'utf8')));
  if (fs.existsSync(cliSettingsPath)) {
    try {
      const existing = JSON.parse(fs.readFileSync(cliSettingsPath, 'utf8'));
      existing.permissions = existing.permissions || {};
      existing.permissions.allow = Array.isArray(existing.permissions.allow) ? existing.permissions.allow : [];
      for (const rule of renderedCli.permissions.allow) {
        if (!existing.permissions.allow.includes(rule)) existing.permissions.allow.push(rule);
      }
      backupAndWrite(cliSettingsPath, JSON.stringify(existing, null, 2) + '\n');
    } catch {
      console.log(`skipped merging invalid JSON in ${cliSettingsPath}`);
    }
  } else {
    backupAndWrite(cliSettingsPath, JSON.stringify(renderedCli, null, 2) + '\n');
  }
}

console.log('\nDone! Next verification commands:');
console.log('  node scripts/validate-memory.mjs');
console.log('  node --test scripts/test-home-system.mjs');
