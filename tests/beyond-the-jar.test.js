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
assert.equal(recipes.length, 68);
assert.equal(new Set(recipes.map(r => r.id)).size, 68);
assert.equal(categories.length, 6);
assert.equal(types.length, 4);
assert.equal(types.find(type => type.id === 'meat').image, 'assets/meat-baby-food-photo.webp');
assert.ok(fs.existsSync(path.join(root, types.find(type => type.id === 'meat').image)));
for (const category of categories) {
  assert.equal(recipes.filter(r => r.category === category.id).length, category.id === 'dips' ? 18 : 10);
}
for (const type of types) {
  assert.ok(recipes.some(r => r.types.includes(type.id)));
  assert.ok(recipes.some(r => r.category === 'dips' && r.types.includes(type.id) && /\bDip\b/.test(r.title)), `Expected a dip for ${type.name}`);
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
assert.doesNotMatch(html, /For ages 12 months and older\./); // age guidance stays with each recipe
assert.doesNotMatch(html, /<aside class="btj-safety"/);
assert.match(html, /food safety/i); // compact footer link
assert.match(js, /Ages 12 months and older/); // recipe-specific guidance is preserved

// Exercise the view logic in a small DOM harness, without relying on a browser package.
const elements = new Map();
const make = () => ({
  innerHTML: '', textContent: '', hidden: false, value: '', handlers: {}, style: {}, attrs: {},
  addEventListener(name, cb) { this.handlers[name] = cb; },
  setAttribute(name, value) { this.attrs[name] = value; },
  focus() { this.focused = true; },
  showModal() { this.open = true; },
  close() { this.open = false; }
});
function get(id) {
  if (!elements.has(id)) elements.set(id, make());
  return elements.get(id);
}
const window = {
  BEYOND_THE_JAR: { recipes, categories, types },
  location: { hash: '' },
  history: { pushState(_state, _title, hash) { window.location.hash = hash; } },
  handlers: {},
  addEventListener(name, cb) { this.handlers[name] = cb; },
  scrollTo() { this.scrolledToTop = true; }
};
const document = { getElementById: get, querySelectorAll: () => [] };
vm.runInNewContext(js, { window, document, navigator: {} });
const count = () => get('btj-count').textContent;
function click(id, dataset = {}) {
  get(id).handlers.click({ preventDefault() {}, target: { closest: () => ({ dataset }) } });
}
function search(value) { get('btj-search').handlers.input({ target: { value } }); }
const screens = ['btj-landing', 'baby-foods', 'recipe-categories', 'recipe-results'];
function visibleStep(step) {
  assert.deepEqual(screens.filter(id => !get(id).hidden), [screens[step]]);
  assert.equal(get('btj-wizard').hidden, step === 0);
  if (step) {
    assert.equal(get('btj-step-count').textContent, 'Step ' + step + ' of 3');
    assert.equal(get('btj-progress').attrs['aria-valuenow'], String(step));
  }
}
visibleStep(0);
click('btj-start');
visibleStep(1);
assert.equal(window.location.hash, '#baby-foods');
assert.ok(window.scrolledToTop);
click('btj-foods', { btjType: 'meat' });
click('btj-next-categories');
visibleStep(2);
click('btj-categories', { btjCategory: 'pasta' });
click('btj-back-foods');
visibleStep(1);
click('btj-next-categories');
visibleStep(2);
click('btj-show-recipes');
visibleStep(3);
assert.equal(window.location.hash, '#recipe-results');
assert.equal(count(), 'Showing 3 of 3 recipes');
assert.match(get('btj-selection-summary').textContent, /Meat purées.*Pasta & Sauces/);
assert.match(get('btj-recipes').innerHTML, /Chicken &amp; Squash Pasta Sauce/);
assert.match(get('btj-recipes').innerHTML, /Beef &amp; Tomato Pasta Sauce/);
assert.match(get('btj-recipes').innerHTML, /Creamy Turkey &amp; Pea Noodles/);
click('btj-recipes', { btjRecipe: 'chicken-pasta' });
assert.equal(get('btj-modal').open, true);
assert.match(get('btj-modal-content').innerHTML, /Chicken &amp; Squash Pasta Sauce/);
assert.match(get('btj-modal-content').innerHTML, /Ingredients/);
click('btj-close');
assert.equal(get('btj-modal').open, false);
click('btj-edit');
visibleStep(1);
click('btj-next-categories');
click('btj-show-recipes');
assert.equal(count(), 'Showing 3 of 3 recipes');
window.location.hash = '#recipe-categories';
window.handlers.popstate();
visibleStep(2);
window.location.hash = '#recipe-results';
window.handlers.popstate();
visibleStep(3);
assert.equal(count(), 'Showing 3 of 3 recipes');
click('btj-reset');
assert.equal(count(), 'Showing 12 of 68 recipes');
click('btj-more');
assert.equal(count(), 'Showing 24 of 68 recipes');
click('btj-more');
assert.equal(count(), 'Showing 36 of 68 recipes');
click('btj-more');
assert.equal(count(), 'Showing 48 of 68 recipes');
click('btj-more');
assert.equal(count(), 'Showing 60 of 68 recipes');
click('btj-more');
assert.equal(count(), 'Showing 68 of 68 recipes');
assert.equal(get('btj-more').hidden, true);
for (const recipe of recipes) {
  click('btj-recipes', { btjRecipe: recipe.id });
  assert.equal(get('btj-modal').open, true);
  assert.match(get('btj-modal-content').innerHTML, /Ingredients/);
  click('btj-close');
}
// Verify actual dips appear after choosing any baby food type.
for (const type of types) {
  click('btj-restart-results');
  click('btj-start');
  click('btj-foods', { btjType: type.id });
  click('btj-next-categories');
  click('btj-categories', { btjCategory: 'dips' });
  click('btj-show-recipes');
  assert.match(get('btj-recipes').innerHTML, /Dip/);
}
click('btj-reset');
search('sweet potato');
assert.match(get('btj-recipes').innerHTML, /Sweet Potato/);
search('not-a-recipe-xyz');
assert.equal(count(), 'No matching recipes');
assert.equal(get('btj-empty').hidden, false);
click('btj-empty-edit');
visibleStep(1);
click('btj-next-categories');
click('btj-show-recipes');
assert.equal(get('btj-empty').hidden, true);
assert.equal(count(), 'Showing 12 of 68 recipes');
click('btj-restart-results');
visibleStep(0);
click('btj-start');
click('btj-next-categories');
click('btj-show-recipes');
visibleStep(3);
assert.equal(count(), 'Showing 12 of 68 recipes');
console.log('PASS: 68 recipes, original finder isolation, guided steps, back/forward, persistent selections, filtering, recipe details, search, pagination and start over.');
