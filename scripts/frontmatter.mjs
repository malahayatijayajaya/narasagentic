export function parseFrontmatter(content) {
  const normalized = String(content || '').replace(/\r\n/g, '\n');
  if (!normalized.startsWith('---\n')) return null;
  const end = normalized.indexOf('\n---\n', 4);
  if (end === -1) return null;
  const block = normalized.slice(4, end);
  const meta = {};
  let currentListKey = null;
  for (const rawLine of block.split('\n')) {
    const line = rawLine.trimEnd();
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
    if (val === '' || val === '[]') {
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
  return meta;
}
