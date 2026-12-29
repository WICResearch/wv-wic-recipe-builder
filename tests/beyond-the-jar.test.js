// Run with: node tests/beyond-the-jar.test.js
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const { recipes, categories, types } = require('../data/beyond-the-jar.js');
const home = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const html = fs.readFileSync(path.join(root, 'beyond-the-jar.html'), 'utf8');
const js = fs.readFileSync(path.join(root, 'beyond-the-jar.js'), 'utf8');
assert.equal(recipes.length, 30);
assert.equal(new Set(recipes.map(r => r.id)).size, 30);
assert.equal(categories.length, 6);
assert.equal(types.length, 4);
for (const category of categories) {
  assert.equal(recipes.filter(r => r.category === category.id).length, 5);
}
for (const type of types) {
  assert.ok(recipes.some(r => r.types.includes(type.id)));
}
for (const recipe of recipes) {
  assert.ok(categories.some(c => c.id === recipe.category));
  assert.ok(recipe.types.length > 0 && recipe.types.every(t => types.some(type => type.id === t)));
  assert.ok(recipe.minutes > 0 && recipe.yieldText && recipe.tip && recipe.ingredients.length >= 2 && recipe.steps.length >= 2);
  assert.ok(recipe.ingredients.some(i => /baby food|infant oatmeal cereal/i.test(i)));
}
assert.match(home, /href="beyond-the-jar.html"/);
assert.match(html, /href="index.html"/);
assert.doesNotMatch(home, /data\/beyond-the-jar.js/); // separate from original finder
assert.doesNotMatch(html, /src="app.js|src="data\/recipes.js/);
assert.match(html, /12 months and older/);
assert.doesNotMatch(html, /<aside class="btj-safety"/);
assert.match(html, /food safety/i); // compact footer link
assert.match(js, /Ages 12 months and older/); // recipe-specific guidance is preserved

// Exercise the view logic in a small DOM harness, without relying on a browser package.
const elements = new Map();
const make = () => ({
  innerHTML: '', textContent: '', hidden: false, value: '', handlers: {},
  addEventListener(name, cb) { this.handlers[name] = cb; },
  showModal() { this.open = true; },
  close() { this.open = false; }
});
function get(id) {
  if (!elements.has(id)) elements.set(id, make());
  return elements.get(id);
}
const window = { BEYOND_THE_JAR: { recipes, categories, types } };
const document = { getElementById: get, querySelectorAll: () => [] };
vm.runInNewContext(js, { window, document, navigator: {} });
const count = () => get('btj-count').textContent;
function click(id, dataset = {}) {
  get(id).handlers.click({ target: { closest: () => ({ dataset }) } });
}
function search(value) { get('btj-search').handlers.input({ target: { value } }); }
assert.equal(count(), 'Showing 12 of 30 recipes');
click('btj-more');
assert.equal(count(), 'Showing 24 of 30 recipes');
click('btj-more');
assert.equal(count(), 'Showing 30 of 30 recipes');
assert.equal(get('btj-more').hidden, true);
click('btj-foods', { btjType: 'meat' });
assert.equal(count(), 'Showing 3 of 3 recipes');
click('btj-categories', { btjCategory: 'pasta' });
assert.equal(count(), 'Showing 1 of 1 recipe');
assert.match(get('btj-recipes').innerHTML, /Chicken &amp; Squash Pasta Sauce/);
click('btj-recipes', { btjRecipe: 'chicken-pasta' });
assert.equal(get('btj-modal').open, true);
assert.match(get('btj-modal-content').innerHTML, /Chicken &amp; Squash Pasta Sauce/);
assert.match(get('btj-modal-content').innerHTML, /Ingredients/);
click('btj-close');
assert.equal(get('btj-modal').open, false);
click('btj-reset');
assert.equal(count(), 'Showing 12 of 30 recipes');
search('sweet potato');
assert.match(get('btj-recipes').innerHTML, /Sweet Potato/);
search('not-a-recipe-xyz');
assert.equal(count(), 'No matching recipes');
assert.equal(get('btj-empty').hidden, false);
click('btj-reset');
assert.equal(get('btj-empty').hidden, true);
assert.equal(count(), 'Showing 12 of 30 recipes');
console.log('PASS: 30 recipe records, categories, food types, recipe isolation, homepage link, filtering, pagination, detail view, search, and reset.');
