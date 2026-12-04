/* Catalogue order is fixed: oldest issue year first, preserving ties. */
(() => {
  window.arkiansSortCatalogue = container => {
    const cards = [...container.children].filter(card => card.matches('.coin-card'));
    const ordered = cards.map((card, index) => ({card, index})).sort((a, b) =>
      Number(a.card.dataset.sortYear) - Number(b.card.dataset.sortYear) || a.index - b.index);
    if (ordered.some((entry, index) => entry.card !== cards[index])) {
      const fragment = document.createDocumentFragment();
      ordered.forEach(({card}) => fragment.appendChild(card));
      container.appendChild(fragment);
    }
    const count = document.getElementById('catalogResultCount');
    if (count && count.textContent !== String(cards.length)) count.textContent = String(cards.length);
  };
  function start() {
    const results = document.querySelector('.coins-results');
    const container = document.getElementById('allCoins');
    if (!results || !container) return;
    const url = new URL(location.href);
    if (url.searchParams.has('sort')) {
      url.searchParams.delete('sort');
      history.replaceState(null, '', url);
    }
    const toolbar = document.createElement('div');
    toolbar.className = 'catalog-toolbar';
    toolbar.innerHTML = '<p class="catalog-result-count" role="status" aria-live="polite" aria-atomic="true"><span id="catalogResultCount">0</span> <span data-i18n="catalog_products">products</span></p>';
    results.prepend(toolbar);
    window.arkiansTranslate?.();
    window.arkiansSortCatalogue(container);
    if (location.hash.startsWith('#photo-')) requestAnimationFrame(() => {
      document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView();
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
