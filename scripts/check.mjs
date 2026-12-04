// Run the same fast source checks locally before a commit and in GitHub CI.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

// Git paths are NUL-delimited so names containing whitespace are handled correctly.
function changedPaths(args) {
  return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).split('\0').filter(Boolean);
}

// The staged patch and working copy must agree for files included in this commit.
function checkStagedPatch() {
  const staged = changedPaths(['diff', '--cached', '--name-only', '-z']);
  if (!staged.length) throw Error('Stage the intended files before running the pre-commit check.');
  const unstaged = new Set(changedPaths(['diff', '--name-only', '-z']));
  const partial = staged.filter(path => unstaged.has(path));
  if (partial.length) {
    throw Error('Staged files also have untested working-copy edits:\n' + partial.join('\n'));
  }
  execFileSync('git', ['diff', '--cached', '--check'], { cwd: root, stdio: 'inherit' });
}

try {
  if (process.argv.includes('--staged')) checkStagedPatch();
  const sources = changedPaths(['ls-files', '-z', 'client', 'chrome-helper', 'packaging', 'scripts', 'browser-tests', 'playwright.config.mjs']);
  for (const path of sources.filter(path => /\.(?:js|mjs)$/.test(path))) {
    execFileSync(process.execPath, ['--check', path], { cwd: root, stdio: 'inherit' });
  }
  execFileSync(process.execPath, ['--test'], { cwd: root, stdio: 'inherit' });
} catch (error) {
  if (error.status === undefined) console.error(error.message);
  process.exitCode = error.status || 1;
}
