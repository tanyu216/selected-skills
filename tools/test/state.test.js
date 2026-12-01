import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { loadState, saveState, stateFile, stateBackupFile, recordInstall, removeInstallation } from '../scripts/state.js';
import { uninstall } from '../scripts/update.js';
import { hashDir } from '../scripts/util.js';

test('state is backed up and recovered from corruption', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'selected-skills-state-'));
  process.env.SELECTED_SKILLS_HOME = root;
  fs.mkdirSync(root, { recursive: true });
  const first = { schemaVersion: 1, skills: { a: { slug: 'a', platforms: {} } }, repos: {} };
  await saveState(first);
  const second = { schemaVersion: 1, skills: { a: first.skills.a, b: { slug: 'b', platforms: {} } }, repos: {} };
  await saveState(second);
  assert.ok(fs.existsSync(stateBackupFile()));
  fs.writeFileSync(stateFile(), '{broken');
  const recovered = loadState();
  assert.equal(recovered._recovered, true);
  assert.ok(recovered.skills.a);
});

test('v1 platform objects migrate to arrays with inferred scope', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'selected-skills-state-migrate-'));
  process.env.SELECTED_SKILLS_HOME = root;
  const state = {
    schemaVersion: 1,
    repos: {},
    skills: {
      a: {
        slug: 'a',
        name: 'A',
        platforms: {
          claude: { dir: '/tmp/project/.claude/skills/a', method: 'copy', sourceHash: 's', installedHash: 'i' }
        }
      }
    }
  };
  fs.writeFileSync(stateFile(), JSON.stringify(state));
  const loaded = loadState();
  assert.equal(loaded.schemaVersion, 2);
  assert.ok(Array.isArray(loaded.skills.a.platforms.claude));
  assert.equal(loaded.skills.a.platforms.claude[0].scope, 'project');
  assert.equal(loaded.skills.a.platforms.claude[0].method, 'copy');
});

test('multiple installations per platform coexist', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'selected-skills-state-multi-'));
  process.env.SELECTED_SKILLS_HOME = root;
  const state = { schemaVersion: 2, skills: {}, repos: {} };
  const spec = {
    slug: 'a',
    name: 'A',
    repo: 'acme/a',
    path: 'skills/a',
    kind: 'skill',
    source: 'https://github.com/acme/a',
    license: 'MIT'
  };
  recordInstall(state, spec, 'claude', { dir: '/g/a', scope: 'global', cwd: null, method: 'copy', sourceHash: 'g', installedHash: 'g' });
  recordInstall(state, spec, 'claude', { dir: '/p/a', scope: 'project', cwd: '/p', method: 'copy', sourceHash: 'p', installedHash: 'p' });
  recordInstall(state, spec, 'codex', { dir: '/c/a', scope: 'global', cwd: null, method: 'copy', sourceHash: 'c', installedHash: 'c' });
  assert.equal(state.skills.a.platforms.claude.length, 2);
  assert.equal(state.skills.a.platforms.codex.length, 1);

  recordInstall(state, spec, 'claude', { dir: '/p/a', scope: 'project', cwd: '/p', method: 'link', sourceHash: 'p2', installedHash: 'p2' });
  assert.equal(state.skills.a.platforms.claude.length, 2);
  assert.equal(state.skills.a.platforms.claude.find((item) => item.dir === '/p/a').method, 'link');

  removeInstallation(state, 'a', 'claude', '/g/a');
  assert.equal(state.skills.a.platforms.claude.length, 1);
  assert.equal(state.skills.a.platforms.claude[0].dir, '/p/a');
  removeInstallation(state, 'a', 'claude', '/p/a');
  removeInstallation(state, 'a', 'codex', '/c/a');
  assert.equal(state.skills.a, undefined);
});

test('uninstall filters by scope and keeps other installations', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'selected-skills-state-scope-'));
  process.env.SELECTED_SKILLS_HOME = root;
  const globalDir = path.join(root, 'global', 'a');
  const projectDir = path.join(root, 'project', 'a');
  for (const dir of [globalDir, projectDir]) {
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'SKILL.md'), '---\nname: a\n---\n');
  }
  const state = {
    schemaVersion: 2,
    repos: {},
    skills: {
      a: {
        slug: 'a',
        name: 'A',
        repo: 'acme/a',
        path: 'skills/a',
        kind: 'skill',
        platforms: {
          claude: [
            { dir: globalDir, scope: 'global', cwd: null, method: 'copy', installedHash: await hashDir(globalDir) },
            { dir: projectDir, scope: 'project', cwd: '/p', method: 'copy', installedHash: await hashDir(projectDir) }
          ]
        }
      }
    }
  };
  const result = await uninstall({ platforms: ['claude'], skills: ['a'], scope: 'global', state });
  assert.equal(result.removed.length, 1);
  assert.equal(result.removed[0].dir, globalDir);
  assert.equal(fs.existsSync(globalDir), false);
  assert.equal(fs.existsSync(projectDir), true);
  assert.equal(state.skills.a.platforms.claude.length, 1);
  assert.equal(state.skills.a.platforms.claude[0].dir, projectDir);
});
