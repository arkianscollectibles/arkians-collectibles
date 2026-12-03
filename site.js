/* Shared cookie controls and display-only catalogue templates. */
(() => {
  const consentKey = 'arkians-cookie-consent';
  let visitConsent;
  let returnFocus;
  function readConsent() {
    if (visitConsent) return visitConsent;
    try {
      const saved = JSON.parse(localStorage.getItem(consentKey));
      return saved?.version === 1 && typeof saved.optional === 'boolean' ? saved : null;
    } catch { return null; }
  }
  window.arkiansHasOptionalConsent = () => readConsent()?.optional === true;
  // A missing product photo gets a neutral placeholder, not another coin's design.
  document.addEventListener('error', event => {
    const image = event.target;
    if (!(image instanceof HTMLImageElement) || !image.matches('.coin-card-image, .cart-card-image, #productImage')) return;
    const placeholder = 'PRODUCT PHOTOS/product-placeholder.svg';
    const source = image.getAttribute('src');
    if (!source || source === placeholder) return;
    image.dataset.placeholderApplied = 'true';
    image.src = placeholder;
  }, true);
  document.addEventListener('DOMContentLoaded', () => {
    const banner = document.createElement('section');
    banner.className = 'cookie-banner';
    banner.setAttribute('role', 'region');
    banner.setAttribute('aria-labelledby', 'cookieTitle');
    banner.hidden = !!readConsent();
    banner.innerHTML = `
      <div class="cookie-copy"><h2 id="cookieTitle" data-i18n="cookie_title">Cookies & privacy</h2>
      <p data-i18n="cookie_message"></p>
      <a href="privacy.html" data-i18n="cookie_policy">Privacy policy</a></div>
      <div class="cookie-actions">
        <button type="button" data-consent="accept" data-i18n="cookie_accept">Accept all</button>
        <button type="button" data-consent="reject" data-i18n="cookie_reject">Necessary only</button>
      </div>`;
    document.body.appendChild(banner);
    window.arkiansTranslate?.();
    banner.querySelectorAll('[data-consent]').forEach(button => button.addEventListener('click', () => {
      const consent = {version: 1, necessary: true, optional: button.dataset.consent === 'accept', updatedAt: new Date().toISOString()};
      visitConsent = consent;
      try { localStorage.setItem(consentKey, JSON.stringify(consent)); } catch { /* Keep this visit usable without storage. */ }
      banner.hidden = true;
      window.dispatchEvent(new CustomEvent('arkians:cookie-consent', {detail: consent}));
      returnFocus?.focus();
    }));
    document.querySelectorAll('.cookie-settings').forEach(button => button.addEventListener('click', () => {
      returnFocus = button;
      banner.hidden = false;
      banner.querySelector('button').focus();
    }));
  });

  window.arkiansRenderTemplates = (container, products) => {
    container.replaceChildren();
    if (!products.length) {
      const message = document.createElement('p');
      message.setAttribute('data-i18n', 'no_products');
      container.appendChild(message);
    }
    products.forEach(product => {
      const card = document.createElement('div');
      card.className = 'coin-card template-product';
      card.dataset.sortName = window.arkiansProductName(product);
      card.dataset.sortYear = product.year;
      card.dataset.sortPrice = '';
      if (product.id) card.id = `product-${product.id}`;
      const image = document.createElement('img');
      image.className = 'coin-card-image';
      window.arkiansBindProductName(image, product, 'alt');
      image.addEventListener('error', () => { image.src = 'PRODUCT PHOTOS/product-placeholder.svg'; }, {once:true});
      image.src = product.image;
      const name = document.createElement('div');
      name.className = 'coin-card-title';
      window.arkiansBindProductName(name, product);
      const meta = document.createElement('div');
      meta.className = 'coin-card-meta';
      const country = document.createElement('span');
      country.setAttribute('data-i18n', `country_${product.country.toLowerCase()}`);
      country.textContent = product.country;
      meta.append(country, ` · ${product.year}`);
      const status = document.createElement('button');
      status.type = 'button';
      status.className = 'add-cart-button';
      status.disabled = true;
      status.setAttribute('data-i18n', 'coming_soon');
      card.append(image, name, meta, status);
      container.appendChild(card);
    });
    window.arkiansTranslate?.();
  };
})();
