// Mirrors the CI step "Ensure reference backup is not tracked".
import { spawnSync } from 'node:child_process';

const result = spawnSync('git', ['ls-files', '--error-unmatch', 'thecrossing-website-original'], {
  stdio: 'ignore',
});

if (result.status === 0) {
  console.error('ERROR: thecrossing-website-original must not be committed to git');
  process.exit(1);
}
console.log('Reference backup is not tracked by git.');
