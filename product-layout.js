/* Catalogue sorting never changes the chosen order to group title lengths.
 * Grid rows stretch their cards; CSS keeps each purchase control at the bottom. */
(() => {
  const modes = new Set(['default', 'price-asc', 'price-desc', 'year-desc', 'year-asc', 'name-asc']);
  const initial = new URLSearchParams(location.search).get('sort') || 'default';
  let selected = modes.has(initial) ? initial : 'default';
  let control;

  window.arkiansSortCatalogue = container => {
    const cards = [...container.children].filter(card => card.matches('.coin-card'));
    const ranked = cards.map((card, index) => ({card, index}));
    const byName = (a, b) => (a.card.dataset.sortName || '').localeCompare(b.card.dataset.sortName || '', document.documentElement.lang);
    ranked.sort((a, b) => {
      if (selected.startsWith('price-')) {
        const priceA = a.card.dataset.sortPrice;
        const priceB = b.card.dataset.sortPrice;
        // A missing price is never treated as zero, in either direction.
        if (!priceA || !priceB) return Number(!priceA) - Number(!priceB) || a.index - b.index;
        return (Number(priceA) - Number(priceB)) * (selected === 'price-asc' ? 1 : -1) || a.index - b.index;
      }
      if (selected.startsWith('year-')) return (Number(a.card.dataset.sortYear) - Number(b.card.dataset.sortYear)) * (selected === 'year-asc' ? 1 : -1) || a.index - b.index;
      if (selected === 'name-asc') return byName(a, b) || a.index - b.index;
      return a.index - b.index;
    });
    if (ranked.some((entry, index) => entry.card !== cards[index])) {
      const fragment = document.createDocumentFragment();
      ranked.forEach(({card}) => fragment.appendChild(card));
      container.appendChild(fragment);
    }
    const count = document.getElementById('catalogResultCount');
    if (count) count.textContent = String(cards.length);
  };

  function start() {
    const results = document.querySelector('.coins-results');
    const container = document.getElementById('allCoins');
    if (!results || !container) return;
    const toolbar = document.createElement('div');
    toolbar.className = 'catalog-toolbar';
    toolbar.innerHTML = `
      <p class="catalog-result-count" role="status" aria-live="polite" aria-atomic="true"><span id="catalogResultCount">0</span> <span data-i18n="catalog_products">products</span></p>
      <label class="catalog-sort" for="catalogSort">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16m-3-3 3 3 3-3M14 5h6M14 10h4M14 15h2"/></svg>
        <span data-i18n="sort_label">Sort by</span>
        <select id="catalogSort" name="sort">
          <option value="default" data-i18n="sort_default">Recommended</option>
          <option value="price-asc" data-i18n="sort_price_asc">Price: low to high</option>
          <option value="price-desc" data-i18n="sort_price_desc">Price: high to low</option>
          <option value="year-desc" data-i18n="sort_year_desc">Year: newest first</option>
          <option value="year-asc" data-i18n="sort_year_asc">Year: oldest first</option>
          <option value="name-asc" data-i18n="sort_name_asc">Name: A–Z</option>
        </select>
      </label>
      <button type="button" class="catalog-sort-mobile" aria-haspopup="dialog" aria-controls="catalogSortDialog"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4v16m-3-3 3 3 3-3M14 5h6M14 10h4M14 15h2"/></svg><span data-i18n="sort_label">Sort by</span></button>`;
    results.prepend(toolbar);
    control = toolbar.querySelector('select');
    control.value = selected;
    function choose(value) {
      selected = value;
      control.value = value;
      const url = new URL(location.href);
      if (selected === 'default') url.searchParams.delete('sort');
      else url.searchParams.set('sort', selected);
      history.replaceState(null, '', url);
      // Re-render in catalogue order first so Recommended restores the original order.
      if (typeof applyFilters === 'function') applyFilters();
    }
    control.addEventListener('change', () => choose(control.value));
    const dialog = document.createElement('dialog');
    dialog.id = 'catalogSortDialog';
    dialog.className = 'catalog-sort-dialog';
    dialog.setAttribute('aria-labelledby', 'catalogSortTitle');
    dialog.innerHTML = `<form method="dialog"><div class="catalog-sort-dialog-header"><h2 id="catalogSortTitle" data-i18n="sort_label">Sort by</h2><button class="catalog-sort-close" type="button" aria-label="Close" data-i18n-aria="sort_close">×</button></div><fieldset><legend class="catalog-visually-hidden" data-i18n="sort_label">Sort by</legend>${[...control.options].map(option => `<label class="catalog-sort-choice"><input type="radio" name="catalog-sort-choice" value="${option.value}"><span data-i18n="${option.dataset.i18n}">${option.textContent}</span></label>`).join('')}</fieldset><button type="submit" class="catalog-sort-apply" data-i18n="sort_apply">Apply</button></form>`;
    document.body.append(dialog);
    const openButton = toolbar.querySelector('.catalog-sort-mobile');
    openButton.addEventListener('click', () => {
      dialog.querySelector(`input[value="${selected}"]`).checked = true;
      dialog.showModal();
      document.body.classList.add('catalog-sort-open');
    });
    dialog.querySelector('.catalog-sort-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
    dialog.addEventListener('close', () => document.body.classList.remove('catalog-sort-open'));
    dialog.querySelector('form').addEventListener('submit', () => choose(dialog.querySelector('input:checked').value));
    window.arkiansTranslate?.();
    window.arkiansSortCatalogue(container);
    // Photo search links still point to the same IDs in the combined grid.
    if (location.hash.startsWith('#photo-')) requestAnimationFrame(() => {
      document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
    });
  }
  window.addEventListener('arkians:language-change', () => {
    const container = document.getElementById('allCoins');
    if (container) window.arkiansSortCatalogue(container);
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
