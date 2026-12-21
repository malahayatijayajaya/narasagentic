#!/usr/bin/env node
import fs from 'node:fs';
import { processFailureEvent } from './failure-collector.mjs';
import { processTestWitnessEvent } from './test-witness.mjs';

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

  if (input.toolCall?.name === 'run_command') {
    processFailureEvent(input);
  }
  const witnessOut = processTestWitnessEvent(input);
  process.stdout.write(JSON.stringify(witnessOut || {}));
}

try {
  main();
} catch {
  process.stdout.write('{}');
}
