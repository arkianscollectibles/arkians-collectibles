/* Photo-only entries use the same result grid and sorting as purchasable items.
 * They have no checkout IDs and must always remain unavailable. */
(() => {
  const photographs = window.ARKIANS_PHOTO_CATALOG || [];
  let filtered = photographs;
  window.arkiansFilterPhotoGallery = ({ countries, years, colours, query }) => {
    filtered = photographs.filter(photo => (!countries.length || countries.includes(photo.country)) &&
      (!years.length || years.includes(photo.year)) &&
      (!colours.length || colours.includes(photo.colored ? 'yes' : 'no')) &&
      (!query || [photo.name, photo.nameEl, ...(photo.searchAliases || []), photo.country, photo.year]
        .some(value => String(value ?? '').toLowerCase().includes(query))));
    const gallery = document.querySelector('.coin-gallery');
    if (gallery) {
      gallery.hidden = true;
      // Remove the static fallback cards before creating the combined results:
      // search anchors and image IDs must occur only once in the document.
      if (gallery.children.length) gallery.replaceChildren();
    }
    return filtered.length;
  };
  window.arkiansCreatePhotoFrame = photo => {
    const frame = document.createElement('span');
    frame.className = 'coin-gallery-image';
    if (photo.image_edit === 'ai-retouched') frame.classList.add('coin-gallery-image-retouched');
    if (photo.image_edit === 'official-original') frame.classList.add('coin-gallery-image-official');
    for (const [key, value] of Object.entries(photo.display)) frame.style.setProperty(`--gallery-image-${key}`, `${value}%`);
    const image = document.createElement('img');
    image.className = 'coin-card-image';
    image.src = photo.image;
    window.arkiansBindProductName(image, photo, 'alt');
    image.width = photo.pixels[0];
    image.height = photo.pixels[1];
    image.loading = 'lazy';
    frame.append(image);
    return frame;
  };
  function translated(tag, className, key, fallback) {
    const node = document.createElement(tag);
    node.className = className;
    node.dataset.i18n = key;
    node.textContent = fallback;
    return node;
  }
  window.arkiansAppendPhotoCards = container => {
    for (const photo of filtered) {
      const card = document.createElement('article');
      card.className = 'coin-card coin-card-photo';
      card.id = `photo-${photo.id}`;
      card.dataset.galleryCoin = photo.id;
      card.dataset.sortName = window.arkiansProductName(photo);
      card.dataset.sortYear = photo.year;
      card.dataset.sortPrice = '';
      const link = document.createElement('a');
      link.className = 'coin-image-wrapper';
      link.href = photo.image;
      window.arkiansBindProductName(link, photo, 'aria-label');
      link.append(window.arkiansCreatePhotoFrame(photo));
      const name = document.createElement('h3');
      name.className = 'coin-card-title';
      window.arkiansBindProductName(name, photo);
      const meta = document.createElement('p');
      meta.className = 'coin-card-meta';
      meta.append(translated('span', '', `country_${photo.country.toLowerCase()}`, photo.country), ` · ${photo.year} · `,
        translated('span', '', photo.colored ? 'variant_colored' : 'variant_uncolored', photo.colored ? 'Coloured' : 'Uncoloured'));
      const price = translated('div', 'coin-card-price coin-stock-status', 'product_out_of_stock', 'Out of stock');
      card.append(link, name, meta, price);
      if (photo.image_edit === 'ai-retouched') {
        const note = document.createElement('p');
        note.className = 'coin-photo-note';
        const original = translated('a', '', 'photo_original', 'Original photo');
        original.href = photo.image_original;
        note.append(translated('span', '', 'photo_retouched', 'AI retouch'), ' · ', original);
        card.append(note);
      }
      if (photo.image_credit && photo.image_edit !== 'ai-retouched') {
        const note = document.createElement('p'); note.className = 'coin-photo-note';
        const credit = document.createElement('a'); credit.href = photo.image_source_page; credit.textContent = photo.image_credit;
        note.append(credit); card.append(note);
      }
      const button = translated('button', 'add-cart-button', 'add_cart', 'Add to Cart');
      button.type = 'button';
      button.disabled = true;
      button.dataset.i18nAria = 'product_out_of_stock';
      button.setAttribute('aria-label', 'Out of stock');
      card.append(button);
      container.append(card);
    }
  };
})();
