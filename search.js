/* Search the complete catalogue, independent of the current page/category. */
(() => {
  const greek = {α:'a',β:'v',γ:'g',δ:'d',ε:'e',ζ:'z',η:'i',θ:'th',ι:'i',κ:'k',λ:'l',μ:'m',ν:'n',ξ:'x',ο:'o',π:'p',ρ:'r',σ:'s',ς:'s',τ:'t',υ:'y',φ:'f',χ:'ch',ψ:'ps',ω:'o'};
  const normalize = text => String(text ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[α-ω]/g, letter => greek[letter] || letter).replace(/[^a-z0-9]+/g, '');
  const categories = {
    coins: {key:'nav_coins', aliases:'Coins Coin Κέρματα Κέρμα Νομίσματα', url:'coins.html'},
    cards: {key:'nav_cards', aliases:'CoinCard CoinCards Coin Card Cards Κάρτες Νομισμάτων', url:'cards.html'},
    proof: {key:'nav_proof', aliases:'Proof Proofs Προοφ Προυφ', url:'proof.html'},
    photos: {key:'nav_coins', aliases:'Coins Coin Κέρματα Κέρμα Νομίσματα', url:'coins.html'}
  };
  document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('globalSearchResults');
    if (!container) return;
    container.dataset.i18nAria = 'search_title';
    const query = (new URLSearchParams(location.search).get('search') || '').trim();
    const tokens = query.split(/\s+/).map(normalize).filter(Boolean);
    const products = [
      ...coins.map(product => ({product, type:'coins'})),
      ...(window.ARKIANS_PHOTO_CATALOG || []).map(product => ({product, type:'photos'})),
      ...Object.entries(window.ARKIANS_CATALOGS || {}).flatMap(([type, list]) =>
        list.map(product => ({product, type})))
    ];
    const matches = tokens.length ? products.filter(({product, type}) => {
      const countryKey = `country_${product.country?.toLowerCase()}`;
      const fields = [product.name, product.nameEl, ...(product.searchAliases || []), product.country,
        window.ARKIANS_TRANSLATIONS.el[countryKey], product.year, categories[type]?.aliases].map(normalize);
      return tokens.every(token => fields.some(field => field.includes(token)));
    }) : [];
    const summary = document.getElementById('searchSummary');
    const renderSummary = () => {
      const strings = window.ARKIANS_TRANSLATIONS[document.documentElement.lang] || window.ARKIANS_TRANSLATIONS.en;
      summary.textContent = !tokens.length ? strings.search_empty : !matches.length
        ? `${strings.search_none} «${query}»` : `${matches.length} ${strings.search_found} «${query}»`;
    };
    // Language changes update the heading and summary without losing the search.
    new MutationObserver(renderSummary).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
    renderSummary();
    matches.sort((a, b) => Number(a.product.year) - Number(b.product.year));
    matches.forEach(({product,type}) => {
      const category = categories[type];
      const card = document.createElement('article');
      card.className = 'coin-card search-result';
      const href = type === 'photos' ? `coins.html#photo-${encodeURIComponent(product.id)}`
        : type === 'coins' ? window.arkiansProductUrl(product.id)
        : `${category.url}#product-${encodeURIComponent(product.id)}`;
      const imageLink = document.createElement('a');
      imageLink.className = 'coin-image-wrapper coin-product-link';
      imageLink.href = href;
      window.arkiansBindProductName(imageLink, product, 'aria-label');
      const image = document.createElement('img');
      image.className = 'coin-card-image'; window.arkiansBindProductName(image, product, 'alt');
      image.addEventListener('error', () => { image.src = 'PRODUCT PHOTOS/product-placeholder.svg'; }, {once:true});
      image.src = product.image;
      const title = document.createElement('a'); title.href = href; title.className = 'coin-card-title coin-product-link'; window.arkiansBindProductName(title, product);
      const label = document.createElement('span'); label.className = 'search-card-category'; label.dataset.i18n = category.key;
      const meta = document.createElement('div'); meta.className = 'coin-card-meta';
      const country = document.createElement('span');
      country.dataset.i18n = `country_${product.country.toLowerCase()}`;
      country.textContent = product.country;
      meta.append(country, ` · ${product.year}`);
      if ((type === 'coins' || type === 'photos') && typeof product.colored === 'boolean') {
        const variant = document.createElement('span'); variant.dataset.i18n = product.colored ? 'variant_colored' : 'variant_uncolored';
        meta.append(' · ', variant);
      }
      if (type === 'photos' && product.image_edit === 'ai-retouched') {
        const edited = document.createElement('span'); edited.dataset.i18n = 'photo_retouched';
        meta.append(' · ', edited);
      }
      const price = document.createElement('div'); price.className = 'coin-card-price';
      if (type === 'coins' && product.price !== null) price.textContent = `€${product.price.toFixed(2)}`;
      else if (type === 'coins' || type === 'photos') price.dataset.i18n = 'product_out_of_stock';
      else price.dataset.i18n = 'coming_soon';
      meta.append(label);
      imageLink.append(type === 'photos' ? window.arkiansCreatePhotoFrame(product) : image);
      card.append(imageLink, title, meta, price);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'add-cart-button';
      if (type === 'coins') {
        button.dataset.coinId = product.id;
        button.disabled = !window.ARKIANS_PRODUCT_SEO.canPurchase(product);
        button.dataset.i18n = 'add_cart';
      } else {
        button.disabled = true;
        button.dataset.i18n = type === 'photos' ? 'add_cart' : 'coming_soon';
        if (type === 'photos') button.dataset.i18nAria = 'product_out_of_stock';
      }
      card.append(button);
      container.appendChild(card);
    });
    window.arkiansTranslate?.();
  });
})();
