import test from 'node:test';
import assert from 'node:assert/strict';
import { loadScenarios, buildSelection } from '../scripts/scenarios.js';
import { buildSourceIndex } from '../scripts/sources.js';
import { loadCatalog } from '../scripts/catalog.js';

const catalog = loadCatalog();
const index = buildSourceIndex({ catalog });
const helpers = { index, catalog };

function selection(options) {
  return buildSelection({ includeCollections: false, ...options }, helpers);
}

test('there are ten scenarios with skill lists', () => {
  const scenarios = loadScenarios();
  assert.equal(scenarios.length, 10);
  for (const scenario of scenarios) assert.ok(scenario.skills.length > 0, `${scenario.slug} has no skills`);
});

test('--all selects 134 skills and 6 frameworks, no unresolved items', () => {
  const result = selection({ all: true });
  assert.equal(result.selected.filter((spec) => spec.kind === 'skill').length, 134);
  assert.equal(result.selected.filter((spec) => spec.kind === 'framework').length, 6);
  assert.equal(result.unresolved.length, 0);
  assert.equal(result.selected.filter((spec) => spec.kind === 'collection').length, 0);
});

test('scenario counts resolve completely', () => {
  const expectations = {
    'data-analysis': 19,
    quant: 31,
    'frontend-development': 14,
    development: 18,
    'agent-workflow': 14,
    'video-production': 12,
    general: 13,
    'product-prototype': 12,
    'game-development': 16,
    specialized: 4
  };
  for (const [name, count] of Object.entries(expectations)) {
    const result = selection({ scenarios: [name] });
    assert.equal(result.selected.filter((spec) => spec.kind === 'skill').length, count, name);
    assert.equal(result.unresolved.length, 0, name);
  }
});

test('quant scenario includes framework hints and the trading extras', () => {
  const result = selection({ scenarios: ['quant'] });
  const frameworks = result.selected.filter((spec) => spec.kind === 'framework').map((spec) => spec.slug).sort();
  assert.deepEqual(frameworks, ['alphalens-reloaded', 'optuna', 'qlib', 'tradingagents']);
  assert.ok(result.selected.some((spec) => spec.slug === 'backtest-expert' && spec.repo === 'tradermonty/claude-trading-skills'));
});

test('quant category has no standalone skills but surfaces its collection', () => {
  const result = selection({ categories: ['quant'] });
  const skills = result.selected.filter((spec) => spec.kind === 'skill' && spec.slug !== 'selected-skills');
  assert.equal(skills.length, 0);
  assert.ok(result.selected.some((spec) => spec.slug === 'selected-skills'));
  assert.equal(result.selected.filter((spec) => spec.kind === 'framework').length, 4);
  assert.deepEqual(result.collectionHints.map((spec) => spec.slug), ['claude-trading-skills']);
});

test('catalog statistical-analysis wins over the data plugin copy', () => {
  const result = selection({ skills: ['statistical-analysis'] });
  const spec = result.selected.find((item) => item.slug === 'statistical-analysis');
  assert.equal(spec.repo, 'K-Dense-AI/scientific-agent-skills');
});

test('scenario and category installs include selected-skills; explicit skills do not', () => {
  for (const options of [{ scenarios: ['general'] }, { categories: ['docs'] }]) {
    const result = selection(options);
    assert.ok(result.selected.some((spec) => spec.slug === 'selected-skills'), JSON.stringify(options));
  }
  const explicit = selection({ skills: ['pdf'] });
  assert.ok(!explicit.selected.some((spec) => spec.slug === 'selected-skills'));
});
