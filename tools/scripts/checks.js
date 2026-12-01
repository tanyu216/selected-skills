import fs from 'node:fs';
import path from 'node:path';
import { expandHome } from './util.js';
import {
  checkDependency,
  collectDependencies,
  collectKeys,
  hintsForSkills,
  loadDependencyManifest
} from './deps.js';
import { checkKey, pendingKeysLocation } from './keys.js';
import { eachInstallation } from './state.js';

export function loadPlatformChecks(manifest = loadDependencyManifest()) {
  return manifest.platformChecks || {};
}

function readJsonFile(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function hasValueAtPath(file, jsonPath = []) {
  if (!fs.existsSync(file)) return false;
  if (jsonPath.length === 0) {
    try { return fs.statSync(file).size > 0; } catch { return false; }
  }
  const data = readJsonFile(file);
  if (data === null || typeof data !== 'object') return false;
  let current = data;
  for (const key of jsonPath) {
    if (current === null || typeof current !== 'object' || !(key in current)) return false;
    current = current[key];
  }
  if (Array.isArray(current)) return current.length > 0;
  if (current && typeof current === 'object') return Object.keys(current).length > 0;
  return Boolean(current);
}

function resolveSpecFile(file, { home, cwd }) {
  if (!file) return null;
  const expanded = expandHome(file, home);
  if (path.isAbsolute(expanded)) return expanded;
  return cwd ? path.resolve(cwd, expanded) : null;
}

function checkPlatformSpec(spec, { home, cwd }) {
  if (!spec || typeof spec !== 'object') return null;
  const files = [];
  for (const [scope, item] of Object.entries(spec)) {
    if (!item?.file) continue;
    const file = resolveSpecFile(item.file, { home, cwd });
    if (!file) continue;
    files.push({
      scope,
      file,
      present: hasValueAtPath(file, Array.isArray(item.jsonPath) ? item.jsonPath : [])
    });
  }
  if (files.length === 0) return null;
  const found = files.find((item) => item.present);
  return {
    status: found ? 'configured' : 'missing',
    files,
    matched: found || null
  };
}

function matchesFilters(info, { scope, cwd, dest }) {
  if (scope && info.scope !== scope) return false;
  if (cwd && path.resolve(info.cwd || '') !== path.resolve(cwd)) return false;
  if (dest && path.resolve(path.dirname(info.dir)) !== path.resolve(dest)) return false;
  return true;
}

export async function checkInstalledSkills(state, {
  platforms = null,
  scope = null,
  cwd = null,
  dest = null,
  skills = null,
  home = process.env.HOME || process.env.USERPROFILE
} = {}) {
  const wanted = skills && skills.length ? new Set(skills) : null;
  const selected = new Map();

  for (const record of Object.values(state.skills)) {
    if (wanted && !wanted.has(record.slug)) continue;
    for (const { platform, info } of eachInstallation(record)) {
      if (platforms && !platforms.includes(platform)) continue;
      if (!matchesFilters(info, { scope, cwd, dest })) continue;
      if (!selected.has(record.slug)) {
        selected.set(record.slug, { record, project: info.cwd || null });
      } else if (info.cwd && !selected.get(record.slug).project) {
        selected.get(record.slug).project = info.cwd;
      }
    }
  }

  const missingInstalled = wanted
    ? [...wanted].filter((slug) => !selected.has(slug))
    : [];
  const skillSpecs = [...selected.values()].map(({ record }) => ({ slug: record.slug }));

  const dependencyResults = [];
  for (const dep of collectDependencies(skillSpecs)) {
    const project = (dep.kind === 'project' || dep.kind === 'project-pip')
      ? (cwd || [...selected.values()].find((item) => item.project)?.project)
      : undefined;
    const check = await checkDependency(dep, { project });
    dependencyResults.push({
      id: dep.id,
      label: dep.label,
      kind: dep.kind,
      status: check.status,
      detail: check.detail
    });
  }

  const keyResults = [];
  for (const key of collectKeys(skillSpecs)) {
    const present = await checkKey(key);
    keyResults.push({
      id: key.id,
      label: key.label,
      env: key.env,
      status: present ? 'present' : 'missing'
    });
  }

  const platformManifest = loadPlatformChecks();
  const platformResults = [];
  for (const { record } of selected.values()) {
    for (const check of platformManifest[record.slug] || []) {
      for (const [platform, spec] of Object.entries(check.platforms || {})) {
        if (platforms && !platforms.includes(platform)) continue;
        const result = checkPlatformSpec(spec, { home, cwd });
        if (!result) continue;
        platformResults.push({
          slug: record.slug,
          id: check.id,
          label: check.label,
          platform,
          status: result.status,
          matched: result.matched,
          files: result.files,
          note: check.note || ''
        });
      }
    }
  }

  return {
    dataHome: process.env.SELECTED_SKILLS_HOME || null,
    skills: [...selected.keys()],
    missingInstalled,
    dependencies: dependencyResults,
    keys: keyResults,
    hints: hintsForSkills(skillSpecs),
    platform: platformResults,
    pendingKeys: pendingKeysLocation()
  };
}
