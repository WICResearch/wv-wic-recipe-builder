(function () {
  'use strict';
  const { categories, types, recipes } = window.BEYOND_THE_JAR;
  const byId = id => document.getElementById(id);
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const typeName = id => types.find(type => type.id === id).name;
  const categoryName = id => categories.find(category => category.id === id).name;
  const selected = new Set();
  let category = '';
  let query = '';
  let limit = 12;
  let lastTrigger = null;
  const dialog = byId('btj-modal');
  function filter(items, selectedTypes, categoryId, search) {
    const words = search.toLocaleLowerCase().trim().split(/\s+/).filter(Boolean);
    return items.filter(recipe => {
      if (selectedTypes.size && !recipe.types.some(type => selectedTypes.has(type))) return false;
      if (categoryId && recipe.category !== categoryId) return false;
      const text = [recipe.title, categoryName(recipe.category), ...recipe.types.map(typeName), ...recipe.ingredients, ...recipe.steps, recipe.tip].join(' ').toLocaleLowerCase();
      return words.every(word => text.includes(word));
    });
  }
  byId('btj-foods').innerHTML = types.map(type =>
    `<button class="btj-food" type="button" data-btj-type="${esc(type.id)}" aria-pressed="false">
      ${type.image ? `<img src="${esc(type.image)}" alt="" loading="lazy">` : '<span class="btj-food-placeholder" aria-hidden="true">🍗</span>'}
      <span class="btj-option-copy"><strong>${esc(type.name)}</strong><span>${esc(type.examples)}</span></span>
    </button>`).join('');
  byId('btj-categories').innerHTML = categories.map(item =>
    `<button class="btj-category" type="button" data-btj-category="${esc(item.id)}" aria-pressed="false">
      <img src="${esc(item.image)}" alt="" loading="lazy">
      <span class="btj-option-copy"><strong>${esc(item.name)}</strong><span>${esc(item.description)}</span></span>
    </button>`).join('');
  function refreshControls() {
    document.querySelectorAll('[data-btj-type]').forEach(button =>
      button.setAttribute('aria-pressed', String(selected.has(button.dataset.btjType))));
    document.querySelectorAll('[data-btj-category]').forEach(button =>
      button.setAttribute('aria-pressed', String(category === button.dataset.btjCategory)));
  }
  function formatTime(minutes) {
    if (minutes < 60) return minutes + ' min';
    return Math.floor(minutes / 60) + ' hr' + (minutes % 60 ? ' ' + minutes % 60 + ' min' : '');
  }
  function render() {
    const matches = filter(recipes, selected, category, query);
    const visible = matches.slice(0, limit);
    byId('btj-count').textContent = matches.length ? `Showing ${visible.length} of ${matches.length} recipe${matches.length === 1 ? '' : 's'}` : 'No matching recipes';
    byId('btj-empty').hidden = matches.length > 0;
    byId('btj-more').hidden = matches.length <= limit;
    byId('btj-more').textContent = `Show ${Math.min(12, matches.length - visible.length)} more recipes`;
    byId('btj-recipes').innerHTML = visible.map(recipe => `
      <article class="recipe-card">
        <div class="recipe-body">
          <span class="btj-tag">${esc(categoryName(recipe.category))}</span>
          <h3>${esc(recipe.title)}</h3>
          <div class="recipe-meta"><span>${esc(formatTime(recipe.minutes))} total</span><span>·</span><span>${esc(recipe.yieldText)}</span></div>
          <div class="btj-used">${recipe.types.map(type => `<span>${esc(typeName(type))}</span>`).join('')}</div>
          <button class="button secondary" type="button" data-btj-recipe="${esc(recipe.id)}">View recipe</button>
        </div>
      </article>`).join('');
    refreshControls();
  }
  function openRecipe(recipe) {
    byId('btj-modal-content').innerHTML = `
      <div class="modal-inner">
        <span class="eyebrow">${esc(categoryName(recipe.category))}</span>
        <h2 id="btj-modal-title">${esc(recipe.title)}</h2>
        <div class="recipe-meta"><span>${esc(formatTime(recipe.minutes))} total</span><span>${esc(recipe.yieldText)}</span></div>
        <div class="btj-used">${recipe.types.map(type => `<span>${esc(typeName(type))}</span>`).join('')}</div>
        <h3>Ingredients</h3>
        <ul class="ingredient-list">${recipe.ingredients.map(item => `<li>${esc(item)}</li>`).join('')}</ul>
        <h3>Directions</h3>
        <ol class="direction-list">${recipe.steps.map(item => `<li>${esc(item)}</li>`).join('')}</ol>
        <div class="btj-modal-note">
          <p><strong>Serving tip:</strong> ${esc(recipe.tip)}</p>
          <p><strong>Ages 12 months and older:</strong> Adjust the texture and portion for your child's eating skills; supervise while eating. Use only safely stored baby food that has not touched a feeding spoon or mouth.</p>
        </div>
        <p class="microcopy"><strong>Shopping note:</strong> Choose products allowed by your current WV WIC benefits and Approved Product List. Your benefit package may not include every ingredient shown.</p>
        <div class="modal-actions">
          <button class="button primary" type="button" id="btj-print">Print recipe</button>
          <button class="button ghost" type="button" id="btj-copy">Copy recipe</button>
          <p id="btj-copy-status" role="status" aria-live="polite"></p>
        </div>
      </div>`;
    byId('btj-print').addEventListener('click', () => window.print());
    byId('btj-copy').addEventListener('click', async () => {
      const content = [recipe.title, formatTime(recipe.minutes) + ' total · ' + recipe.yieldText,
        'Ingredients:', ...recipe.ingredients.map(item => '• ' + item),
        'Directions:', ...recipe.steps.map((item, index) => (index + 1) + '. ' + item),
        'Serving tip: ' + recipe.tip,
        'Family recipe for ages 12 months and older. Adjust texture and supervise young children. Use only safely stored, uncontaminated baby food.'
      ].join('\n');
      try {
        await navigator.clipboard.writeText(content);
        byId('btj-copy-status').textContent = 'Recipe copied!';
      } catch (error) {
        byId('btj-copy-status').textContent = 'Copy unavailable. You can select the recipe text or print it.';
      }
    });
    dialog.showModal();
  }
  byId('btj-foods').addEventListener('click', event => {
    const button = event.target.closest('[data-btj-type]');
    if (!button) return;
    const id = button.dataset.btjType;
    selected.has(id) ? selected.delete(id) : selected.add(id);
    limit = 12;
    render();
  });
  byId('btj-categories').addEventListener('click', event => {
    const button = event.target.closest('[data-btj-category]');
    if (!button) return;
    category = category === button.dataset.btjCategory ? '' : button.dataset.btjCategory;
    limit = 12;
    render();
  });
  byId('btj-search').addEventListener('input', event => { query = event.target.value; limit = 12; render(); });
  byId('btj-reset').addEventListener('click', () => {
    selected.clear(); category = ''; query = ''; limit = 12;
    byId('btj-search').value = '';
    render();
  });
  byId('btj-more').addEventListener('click', () => { limit += 12; render(); });
  byId('btj-recipes').addEventListener('click', event => {
    const button = event.target.closest('[data-btj-recipe]');
    if (!button) return;
    const recipe = recipes.find(item => item.id === button.dataset.btjRecipe);
    if (recipe) { lastTrigger = button; openRecipe(recipe); }
  });
  byId('btj-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => { if (lastTrigger?.isConnected) lastTrigger.focus(); });
  render();
})();
