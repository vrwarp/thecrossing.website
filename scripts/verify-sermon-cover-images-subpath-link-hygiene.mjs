// Mirrors the CI step "Verify sermon cover images & subpath link hygiene".
import fs from 'node:fs';
import path from 'node:path';

let failed = false;

// 1. Verify every sermon coverImage exists in public/
const sermonsDir = 'src/content/sermons';
for (const file of fs.readdirSync(sermonsDir)) {
  if (!file.endsWith('.json')) continue;
  const data = JSON.parse(fs.readFileSync(path.join(sermonsDir, file), 'utf8'));
  const imgPath = path.join('public', String(data.coverImage ?? '').replace(/^\/+/, ''));
  if (!data.coverImage || !fs.existsSync(imgPath)) {
    console.error(`Missing coverImage for ${file}: ${imgPath}`);
    failed = true;
  }
}

// 2. Verify no hardcoded root-relative href="/..." or src="/..." in .astro files (must use url())
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.astro')) {
      const content = fs.readFileSync(full, 'utf8');
      const bad = content.match(/(?:href|src)=["']\/(?!\/)[^"']*["']/g);
      if (bad) {
        console.error(`Hardcoded root-relative path in ${full}: ${bad.join(', ')}. Use url() instead.`);
        failed = true;
      }
    }
  }
}
walk('src');

if (failed) process.exit(1);
console.log('All sermon assets and subpath link checks passed!');
