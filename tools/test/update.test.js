import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { syncCollections } from '../scripts/update.js';
import { hashDir } from '../scripts/util.js';

test('sync --prune protects user-modified collection members unless forced', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'selected-skills-sync-prune-'));
  process.env.SELECTED_SKILLS_HOME = root;
  const installDir = path.join(root, 'installed', 'fake');
  fs.mkdirSync(installDir, { recursive: true });
  fs.writeFileSync(path.join(installDir, 'SKILL.md'), '---\nname: fake\n---\nLOCAL\n');
  const changedHash = await hashDir(installDir);

  const state = {
    schemaVersion: 2,
    repos: {},
    skills: {
      fake: {
        slug: 'fake',
        name: 'fake',
        repo: 'acme/missing',
        path: 'skills/fake',
        kind: 'skill',
        collection: 'no-such-collection',
        platforms: {
          claude: [{
            dir: installDir,
            scope: 'global',
            cwd: null,
            method: 'copy',
            installedHash: 'not-the-current-hash'
          }]
        }
      }
    }
  };

  const protectedResult = await syncCollections({ prune: true, force: false, state });
  assert.equal(protectedResult.skipped.length, 1);
  assert.equal(protectedResult.removed.length, 0);
  assert.ok(fs.existsSync(installDir));
  assert.equal(state.skills.fake.platforms.claude.length, 1);

  const forcedResult = await syncCollections({ prune: true, force: true, state });
  assert.equal(forcedResult.removed.length, 1);
  assert.equal(forcedResult.removed[0].dryRun, undefined);
  assert.equal(fs.existsSync(installDir), false);
  assert.equal(state.skills.fake, undefined);
  assert.ok(changedHash);
});

test('sync --prune --dry-run plans removal without touching files or state', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'selected-skills-sync-dry-'));
  process.env.SELECTED_SKILLS_HOME = root;
  const installDir = path.join(root, 'installed', 'fake');
  fs.mkdirSync(installDir, { recursive: true });
  fs.writeFileSync(path.join(installDir, 'SKILL.md'), '---\nname: fake\n---\n');
  const state = {
    schemaVersion: 2,
    repos: {},
    skills: {
      fake: {
        slug: 'fake',
        name: 'fake',
        repo: 'acme/missing',
        path: 'skills/fake',
        kind: 'skill',
        collection: 'no-such-collection',
        platforms: {
          claude: [{ dir: installDir, scope: 'global', cwd: null, method: 'copy', installedHash: await hashDir(installDir) }]
        }
      }
    }
  };

  const result = await syncCollections({ prune: true, dryRun: true, state });
  assert.equal(result.removed.length, 1);
  assert.equal(result.removed[0].dryRun, true);
  assert.ok(fs.existsSync(installDir));
  assert.equal(state.skills.fake.platforms.claude.length, 1);
});
