import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';

const repository = new URL('../', import.meta.url);
const sourceDirectories = ['client', 'chrome-helper', 'tests'];
const lineLimit = 600;

test('authored source files stay within the 600-line review limit', () => {
  const oversized = [];
  for (const directory of sourceDirectories) {
    for (const name of readdirSync(new URL(directory + '/', repository), { recursive: true })) {
      if (!/\.(?:[cm]?js|css|html|json)$/.test(name)) continue;
      const path = directory + '/' + name;
      const source = readFileSync(new URL(path, repository), 'utf8');
      const lines = source ? source.replace(/\r?\n$/, '').split(/\r?\n/).length : 0;
      if (lines > lineLimit) oversized.push(path + ' (' + lines + ' lines)');
    }
  }
  assert.deepEqual(oversized, [], 'Split oversized source files by responsibility.');
});
