import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { loadState, saveState, backupPath, eachInstallation, recordInstall, removeInstallation } from './state.js';
import { repoDir, updateRepo, repoCommit, repoDirty } from './git.js';
import { hashDir, runCapture, localSkillDir } from './util.js';
import { refreshSkillCopy, expandCollection } from './install.js';
import { buildSourceIndex } from './sources.js';

function isLocalRecord(record) {
  return record.repo === 'local' || record.local === true;
}

function recordSourceDir(record) {
  if (isLocalRecord(record)) return localSkillDir(record.path);
  return record.path ? path.join(repoDir(record.repo), record.path) : repoDir(record.repo);
}

function matchesFilters(info, { scope, cwd, dest }) {
  if (scope && info.scope !== scope) return false;
  if (cwd && path.resolve(info.cwd || '') !== path.resolve(cwd)) return false;
  if (dest && path.resolve(path.dirname(info.dir)) !== path.resolve(dest)) return false;
  return true;
}

function filteredInstallations(record, { platforms, scope, cwd, dest }) {
  return eachInstallation(record).filter(({ platform, info }) => {
    if (platforms && !platforms.includes(platform)) return false;
    return matchesFilters(info, { scope, cwd, dest });
  });
}

export async function checkUpdates(state = loadState(), { offline = false } = {}) {
  if (offline) return [];
  const repos = [...new Set(Object.values(state.skills).map((item) => item.repo).filter((repo) => repo && repo !== 'local'))];
  const updates = [];
  for (const repo of repos) {
    const dir = repoDir(repo);
    if (!fs.existsSync(path.join(dir, '.git'))) continue;
    const fetch = await runCapture('git', ['-C', dir, 'fetch', '--depth=1', 'origin', 'HEAD']);
    if (!fetch.ok) continue;
    const local = await repoCommit(repo);
    const remote = await runCapture('git', ['-C', dir, 'rev-parse', 'FETCH_HEAD']);
    if (remote.ok && local !== remote.stdout.trim()) {
      updates.push({ repo, local, remote: remote.stdout.trim() });
    }
  }
  return updates;
}

export async function updateInstallations({
  platforms = null,
  scope = null,
  cwd = null,
  dest = null,
  check = false,
  dryRun = false,
  force = false,
  repair = false,
  prune = false,
  offline = false,
  keepLocal = false,
  state = loadState()
} = {}) {
  const result = { dryRun, updated: [], skipped: [], failed: [], broken: [], removed: [], userModified: [], repos: [], updates: [] };
  const skippedRepos = new Set();
  const repos = [...new Set(Object.values(state.skills).map((item) => item.repo).filter((repo) => repo && repo !== 'local'))];

  if (check) {
    if (!dryRun) result.updates = await checkUpdates(state, { offline });
    return result;
  }

  const failedRepos = new Set();
  if (!dryRun) {
    // A dry run plans from the current cache and must not fetch or reset it.
    for (const repo of repos) {
      const dirty = await repoDirty(repo);
      if (dirty) {
        result.repos.push({ repo, warning: '源缓存有本地改动，reset --hard 会丢弃' });
        if (keepLocal) {
          skippedRepos.add(repo);
          result.repos.push({ repo, skipped: '--keep-local' });
          continue;
        }
      }
      try {
        const updated = await updateRepo(repo, { offline });
        if (updated.recloned) result.repos.push({ repo, recloned: true });
        const commit = await repoCommit(repo);
        if (commit) state.repos[repo] = { commit, updatedAt: new Date().toISOString() };
      } catch (error) {
        failedRepos.add(repo);
        result.failed.push({ slug: repo, error: error.message });
      }
    }
  }

  for (const record of Object.values(state.skills)) {
    const installations = filteredInstallations(record, { platforms, scope, cwd, dest });
    if (installations.length === 0) continue;

    if (failedRepos.has(record.repo)) {
      for (const { platform, info } of installations) {
        result.failed.push({ slug: record.slug, platform, dir: info.dir, error: '源仓库更新失败，已跳过（未执行 prune）' });
      }
      continue;
    }
    if (skippedRepos.has(record.repo)) {
      for (const { platform, info } of installations) {
        result.skipped.push({ slug: record.slug, platform, dir: info.dir, reason: '源仓库被 --keep-local 跳过' });
      }
      continue;
    }

    const sourceDir = recordSourceDir(record);
    if (!fs.existsSync(path.join(sourceDir, 'SKILL.md'))) {
      result.broken.push({ slug: record.slug, repo: record.repo, path: record.path, installations: installations.map(({ platform, info }) => ({ platform, dir: info.dir })) });
      if (prune) {
        for (const { platform, info } of installations) {
          if (fs.existsSync(info.dir)) {
            const current = await hashDir(info.dir).catch(() => '');
            if (!force && info.installedHash && current !== info.installedHash) {
              result.userModified.push({ slug: record.slug, platform, dir: info.dir });
              continue;
            }
          }
          if (dryRun) {
            result.removed.push({ slug: record.slug, platform, dir: info.dir, dryRun: true });
            continue;
          }
          if (fs.existsSync(info.dir)) {
            const target = backupPath(platform, record.slug, info.dir);
            try {
              await fsp.mkdir(path.dirname(target), { recursive: true });
              await fsp.rename(info.dir, target);
            } catch (error) {
              result.failed.push({ slug: record.slug, platform, error: `prune 备份失败: ${error.message}` });
              continue;
            }
          }
          removeInstallation(state, record.slug, platform, info.dir);
          result.removed.push({ slug: record.slug, platform, dir: info.dir });
        }
      }
      continue;
    }

    const sourceHash = await hashDir(sourceDir).catch(() => '');
    for (const { platform, info } of installations) {
      if (!fs.existsSync(info.dir)) {
        if (!repair) {
          result.skipped.push({ slug: record.slug, platform, dir: info.dir, reason: '目标不存在（--repair 重建）' });
          continue;
        }
      } else if (info.method === 'link') {
        if (sourceHash && sourceHash === info.sourceHash && !force) {
          result.skipped.push({ slug: record.slug, platform, dir: info.dir, reason: '未变化' });
        } else if (dryRun) {
          result.updated.push({ slug: record.slug, platform, dir: info.dir, dryRun: true });
        } else {
          info.sourceHash = sourceHash;
          info.installedHash = sourceHash;
          info.installedAt = new Date().toISOString();
          result.updated.push({ slug: record.slug, platform, dir: info.dir });
        }
        continue;
      } else {
        const current = await hashDir(info.dir).catch(() => '');
        if (info.installedHash && current !== info.installedHash && !force) {
          result.userModified.push({ slug: record.slug, platform, dir: info.dir });
          continue;
        }
        const unchanged = sourceHash && sourceHash === info.sourceHash && !force;
        if (unchanged) {
          result.skipped.push({ slug: record.slug, platform, dir: info.dir, reason: '未变化' });
          continue;
        }
      }

      if (dryRun) {
        result.updated.push({ slug: record.slug, platform, dir: info.dir, dryRun: true });
        continue;
      }

      try {
        const copy = await refreshSkillCopy({
          sourceDir,
          destDir: info.dir,
          platformName: platform,
          slug: record.slug,
          summary: '',
          root: !record.path,
          method: info.method,
          force: true,
          repoRoot: isLocalRecord(record) ? null : repoDir(record.repo)
        });
        info.sourceHash = sourceHash;
        info.installedHash = copy.installedHash || '';
        info.installedAt = new Date().toISOString();
        result.updated.push({ slug: record.slug, platform, dir: info.dir });
      } catch (error) {
        result.failed.push({ slug: record.slug, platform, dir: info.dir, error: error.message });
      }
    }
  }

  if (!dryRun) await saveState(state);
  return result;
}

export async function syncCollections({ platforms = null, prune = false, force = false, dryRun = false, state = loadState() } = {}) {
  const result = { dryRun, added: [], removed: [], skipped: [], failed: [] };
  const collections = new Map();
  for (const record of Object.values(state.skills)) {
    if (!record.collection) continue;
    if (!collections.has(record.collection)) collections.set(record.collection, []);
    collections.get(record.collection).push(record);
  }

  const sourceIndex = buildSourceIndex();
  for (const [collectionSlug, members] of collections) {
    const collectionSpec = sourceIndex.get(collectionSlug);
    if (!collectionSpec || collectionSpec.kind !== 'collection') continue;
    let expanded = [];
    try {
      expanded = await expandCollection(collectionSpec);
    } catch (error) {
      result.failed.push({ slug: collectionSlug, error: error.message });
      continue;
    }

    // 同一合集可能同时装在 global、多个项目或多个平台；按实际目标根目录补齐。
    const destRoots = new Map();
    const knownByRoot = new Set();
    for (const member of members) {
      for (const { platform, info } of eachInstallation(member)) {
        if (platforms && !platforms.includes(platform)) continue;
        const root = path.dirname(info.dir);
        const key = `${platform}::${root}`;
        if (!destRoots.has(key)) destRoots.set(key, { platform, root, scope: info.scope, cwd: info.cwd });
        knownByRoot.add(`${member.slug}::${root}`);
      }
    }

    for (const child of expanded) {
      const sourceDir = path.join(repoDir(child.repo), child.path);
      for (const { platform, root, scope, cwd } of destRoots.values()) {
        if (knownByRoot.has(`${child.slug}::${root}`)) continue;
        try {
          const destDir = path.join(root, child.slug);
          if (dryRun) {
            if (fs.existsSync(destDir)) {
              result.skipped.push({ slug: child.slug, platform, dir: destDir, reason: '目标已存在' });
            } else {
              result.added.push({ slug: child.slug, platform, dir: destDir, dryRun: true });
            }
            continue;
          }
          const copy = await refreshSkillCopy({
            sourceDir,
            destDir,
            platformName: platform,
            slug: child.slug,
            summary: '',
            root: false,
            method: 'copy',
            force: false,
            repoRoot: repoDir(child.repo)
          });
          if (copy.skipped) {
            result.skipped.push({ slug: child.slug, platform, dir: destDir, reason: '目标已存在' });
          } else {
            recordInstall(state, {
              slug: child.slug,
              name: child.name || child.slug,
              repo: child.repo,
              path: child.path,
              kind: 'skill',
              source: `https://github.com/${child.repo}`,
              license: child.license || 'unknown',
              collection: collectionSlug
            }, platform, {
              dir: destDir,
              scope,
              cwd,
              method: 'copy',
              sourceHash: await hashDir(sourceDir).catch(() => ''),
              installedHash: copy.installedHash || '',
              collection: collectionSlug,
              slug: child.slug,
              path: child.path
            });
            state.skills[child.slug].collection = collectionSlug;
            result.added.push({ slug: child.slug, platform, dir: destDir });
          }
        } catch (error) {
          result.failed.push({ slug: child.slug, platform, error: error.message });
        }
      }
    }
  }

  if (prune) {
    for (const record of [...Object.values(state.skills)]) {
      if (!record.collection) continue;
      const sourceDir = recordSourceDir(record);
      if (fs.existsSync(path.join(sourceDir, 'SKILL.md'))) continue;
      for (const { platform, info } of eachInstallation(record)) {
        if (platforms && !platforms.includes(platform)) continue;
        if (fs.existsSync(info.dir)) {
          const current = await hashDir(info.dir).catch(() => '');
          if (!force && info.installedHash && current !== info.installedHash) {
            result.skipped.push({ slug: record.slug, platform, dir: info.dir, reason: '目标被修改过（--force 移除）' });
            continue;
          }
        }
        if (dryRun) {
          result.removed.push({ slug: record.slug, platform, dir: info.dir, dryRun: true });
          continue;
        }
        if (fs.existsSync(info.dir)) {
          const target = backupPath(platform, record.slug, info.dir);
          try {
            await fsp.mkdir(path.dirname(target), { recursive: true });
            await fsp.rename(info.dir, target);
          } catch (error) {
            result.failed.push({ slug: record.slug, platform, error: `prune 备份失败: ${error.message}` });
            continue;
          }
        }
        removeInstallation(state, record.slug, platform, info.dir);
        result.removed.push({ slug: record.slug, platform, dir: info.dir });
      }
    }
  }

  if (!dryRun) await saveState(state);
  return result;
}

export async function uninstall({ platforms = null, skills = null, all = false, force = false, dryRun = false, scope = null, cwd = null, dest = null, state = loadState() } = {}) {
  const result = { dryRun, removed: [], skipped: [], failed: [] };
  const wanted = all ? null : new Set(skills || []);
  for (const record of [...Object.values(state.skills)]) {
    if (wanted && !wanted.has(record.slug)) continue;
    const installations = filteredInstallations(record, { platforms, scope, cwd, dest });
    for (const { platform, info } of installations) {
      if (!fs.existsSync(info.dir)) {
        if (dryRun) result.removed.push({ slug: record.slug, platform, dir: info.dir, dryRun: true });
        else removeInstallation(state, record.slug, platform, info.dir);
        continue;
      }
      if (!force && info.method !== 'link') {
        const current = await hashDir(info.dir).catch(() => '');
        if (info.installedHash && current !== info.installedHash) {
          result.skipped.push({ slug: record.slug, platform, dir: info.dir, reason: '目标被修改过（--force 删除）' });
          continue;
        }
      }
      if (dryRun) {
        result.removed.push({ slug: record.slug, platform, dir: info.dir, dryRun: true });
        continue;
      }
      try {
        await fsp.rm(info.dir, { recursive: true, force: true });
        removeInstallation(state, record.slug, platform, info.dir);
        result.removed.push({ slug: record.slug, platform, dir: info.dir });
      } catch (error) {
        result.failed.push({ slug: record.slug, platform, dir: info.dir, error: error.message });
      }
    }
  }
  if (!dryRun) await saveState(state);
  if (result.removed.length === 0 && result.skipped.length === 0 && result.failed.length === 0 && wanted) {
    result.failed.push({ slug: null, error: '没有找到匹配的已安装 skill' });
  }
  return result;
}
