export function parseFrontmatter(content) {
  const normalized = String(content || '').replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) return null;
  const end = normalized.indexOf('\n---\n', 4);
  if (end === -1) return null;
  const block = normalized.slice(4, end);
  const meta = {};
  let currentListKey = null;
  let blockKey = null;
  let blockFold = false;
  let blockIndent = null;
  let blockLines = [];
  const flushBlock = () => {
    if (!blockKey) return;
    if (blockFold) {
      const paras = [];
      let cur = [];
      for (const l of blockLines) {
        if (!l.trim()) {
          if (cur.length) { paras.push(cur.join(' ')); cur = []; }
        } else {
          cur.push(l.trim());
        }
      }
      if (cur.length) paras.push(cur.join(' '));
      meta[blockKey] = paras.join('\n');
    } else {
      meta[blockKey] = blockLines.join('\n').trimEnd();
    }
    blockKey = null;
    blockIndent = null;
    blockLines = [];
  };
  for (const rawLine of block.split('\n')) {
    const line = rawLine.trimEnd();
    if (blockKey) {
      if (!line.trim()) {
        blockLines.push('');
        continue;
      }
      const indentMatch = line.match(/^([ \t]+)/);
      if (indentMatch) {
        if (blockIndent === null) blockIndent = indentMatch[1].length;
        blockLines.push(line.slice(Math.min(blockIndent, indentMatch[1].length)));
        continue;
      }
      flushBlock();
    }
    if (!line.trim() || line.trim().startsWith('#')) continue;
    if (line.startsWith('  - ') || line.startsWith('- ')) {
      if (currentListKey) {
        if (!Array.isArray(meta[currentListKey])) meta[currentListKey] = [];
        meta[currentListKey].push(line.replace(/^\s*-\s*/, '').replace(/^["']|["']$/g, '').trim());
      }
      continue;
    }
    const colon = line.indexOf(':');
    if (colon === -1) continue;
    const key = line.slice(0, colon).trim();
    const val = line.slice(colon + 1).trim();
    currentListKey = null;
    if (val === '>' || val === '>-' || val === '|' || val === '|-') {
      blockKey = key;
      blockFold = val.startsWith('>');
      blockLines = [];
    } else if (val === '' || val === '[]') {
      meta[key] = [];
      if (val === '') currentListKey = key;
    } else if (val.startsWith('[') && val.endsWith(']')) {
      meta[key] = val
        .slice(1, -1)
        .split(',')
        .map((s) => s.trim().replace(/^["']|["']$/g, ''))
        .filter(Boolean);
    } else {
      meta[key] = val.replace(/^["']|["']$/g, '');
    }
  }
  flushBlock();
  return meta;
}
