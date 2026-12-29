import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
function collect(dir = '') {
  const files = [];
  for (const entry of fs.readdirSync(join(root, dir), { withFileTypes: true })) {
    if (entry.name.startsWith('.') || ['node_modules', 'dist', 'offline', 'superpowers'].includes(entry.name))
      continue;
    const path = posix.join(dir, entry.name);
    if (entry.isDirectory()) files.push(...collect(path));
    else files.push(path);
  }
  return files;
}
const paths = fs.existsSync(join(root, '.git'))
  ? execFileSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean)
  : collect();
const known = new Set(paths);
for (const file of paths) {
  for (let dir = posix.dirname(file); dir !== '.'; dir = posix.dirname(dir)) known.add(dir);
}
const anchors = new Map();
function anchorSet(page) {
  if (!anchors.has(page)) {
    const src = fs.readFileSync(join(root, page), 'utf8');
    const names = new Set(
      Array.from(src.matchAll(/<(?:a|h[1-6]|section|div)\b[^>]*(?:id|name)=["']([^"']+)["']/g), (m) => m[1]),
    );
    for (const [, title] of src.matchAll(/^#{1,6}\s+(.+)$/gm)) {
      const id = title
        .trim()
        .toLowerCase()
        .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
        .replace(/[^\p{L}\p{M}\p{N} _-]/gu, '')
        .replaceAll(' ', '-');
      let slug = id;
      for (let i = 1; names.has(slug); i++) slug = id + '-' + i;
      names.add(slug);
    }
    anchors.set(page, names);
  }
  return anchors.get(page);
}
test('Documentation destinations are present with the exact filename and section', () => {
  const issues = new Set();
  let count = 0;
  for (const path of paths.filter(
    (p) =>
      p === 'README.md' ||
      p === 'catalog/README.md' ||
      /^(?:game\/)?docs\/[^/]+\.md$/.test(p) ||
      /^game\/(?:README|NOTICE)\.md$/.test(p),
  )) {
    const src = fs.readFileSync(join(root, path), 'utf8').replace(/^```[^]*?^```/gm, '');
    for (const m of src.matchAll(
      /\]\(([^)\s]+)(?: "[^"]*")?\)|<(?:img|a)\s+[^>]*?(?:src|href)=["']([^"']+)["']/g,
    )) {
      const url = m[1] || m[2];
      if (/^[a-z]+:|^\/\//i.test(url)) continue;
      count++;
      const [href, anchor] = url.split('#');
      let target = href ? posix.join(posix.dirname(path), decodeURIComponent(href.split('?')[0])) : path;
      target = target.replace(/\/$/, '');
      if ((!known.has(target) || anchor) && known.has(posix.join(target, 'README.md')))
        target = posix.join(target, 'README.md');
      if (!known.has(target)) issues.add(path + ' → ' + url);
      else if (anchor && target.endsWith('.md') && !anchorSet(target).has(decodeURIComponent(anchor)))
        issues.add(path + ' → ' + url);
    }
  }
  assert.ok(count >= 900, 'Expected the complete archive');
  assert.deepEqual([...issues], []);
  console.log(count, 'local links checked');
});
