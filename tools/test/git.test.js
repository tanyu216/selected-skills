import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { missingRequestedPaths } from '../scripts/git.js';

test('missingRequestedPaths detects skills absent from a cache', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'selected-skills-git-cache-'));
  assert.equal(missingRequestedPaths(root, ['skills/a']), true);

  fs.mkdirSync(path.join(root, 'skills/a'), { recursive: true });
  fs.writeFileSync(path.join(root, 'skills/a/SKILL.md'), '---\nname: a\n---\n');
  assert.equal(missingRequestedPaths(root, ['skills/a']), false);

  assert.equal(missingRequestedPaths(root, ['']), true);
  fs.writeFileSync(path.join(root, 'SKILL.md'), '---\nname: root\n---\n');
  assert.equal(missingRequestedPaths(root, ['']), false);
});
