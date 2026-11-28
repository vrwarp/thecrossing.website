// Source-level content checks. Runs in CI and, as a `verify:*` script, in Halley's pre-publish
// checks, so both gates enforce the same rules.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const errors = [];

// 1. Every sermon coverImage must exist in public/
const sermonsDir = 'src/content/sermons';
for (const file of fs.readdirSync(sermonsDir)) {
  if (!file.endsWith('.json')) continue;
  const data = JSON.parse(fs.readFileSync(path.join(sermonsDir, file), 'utf8'));
  const imgPath = path.join('public', String(data.coverImage ?? '').replace(/^\/+/, ''));
  if (!data.coverImage || !fs.existsSync(imgPath)) {
    errors.push(`Missing coverImage for ${file}: ${imgPath}`);
  }
}

// 2. No hardcoded root-relative href="/..." or src="/..." in .astro files (must use url())
const ROOT_RELATIVE_RE = /(?:href|src)=["']\/(?!\/)[^"']*["']/g;
function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full);
    else if (entry.name.endsWith('.astro')) {
      const bad = fs.readFileSync(full, 'utf8').match(ROOT_RELATIVE_RE);
      if (bad) errors.push(`Hardcoded root-relative path in ${full}: ${bad.join(', ')}. Use url() instead.`);
    }
  }
}
walk('src');

// 3. The local reference backup must never be committed
try {
  const tracked = execFileSync('git', ['ls-files', '--', 'thecrossing-website-original'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  });
  if (tracked.trim()) errors.push('thecrossing-website-original must not be committed to git');
} catch {
  // not a git checkout (or git unavailable): nothing can be tracked from here
}

if (errors.length > 0) {
  for (const e of errors) console.error(e);
  process.exit(1);
}
console.log('All sermon asset, subpath link and tracked-file checks passed!');
