import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { checkInstalledSkills } from '../scripts/checks.js';

function tempHome() {
  return fs.mkdtempSync(path.join(os.tmpdir(), 'selected-skills-check-'));
}

function stateWith(slug) {
  return {
    schemaVersion: 2,
    repos: {},
    skills: {
      [slug]: {
        slug,
        name: slug,
        repo: 'acme/demo',
        path: `skills/${slug}`,
        kind: 'skill',
        platforms: {
          claude: [{ dir: `/tmp/${slug}`, scope: 'global', cwd: null, method: 'copy' }]
        }
      }
    }
  };
}

test('check reports missing and configured platform hooks', async () => {
  const home = tempHome();
  fs.mkdirSync(path.join(home, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(home, '.claude/settings.json'), JSON.stringify({ hooks: { PreToolUse: [] } }));
  fs.mkdirSync(path.join(home, '.pi/agent/extensions'), { recursive: true });
  fs.writeFileSync(path.join(home, '.pi/agent/extensions/meerkat-worktree-guard.ts'), '// guard\n');

  const result = await checkInstalledSkills(stateWith('coding-init'), {
    home,
    skills: ['coding-init']
  });
  const status = Object.fromEntries(result.platform.map((item) => [item.platform, item.status]));
  assert.equal(status.claude, 'configured');
  assert.equal(status.codex, 'missing');
  assert.equal(status.pi, 'configured');
});

test('check can filter platforms and report requested but uninstalled skills', async () => {
  const home = tempHome();
  fs.mkdirSync(path.join(home, '.claude'), { recursive: true });
  fs.writeFileSync(path.join(home, '.claude/settings.json'), JSON.stringify({ hooks: {} }));

  const result = await checkInstalledSkills(stateWith('coding-init'), {
    home,
    platforms: ['claude'],
    skills: ['coding-init', 'not-installed']
  });
  assert.deepEqual(result.platform.map((item) => item.platform), ['claude']);
  assert.deepEqual(result.missingInstalled, ['not-installed']);
});
