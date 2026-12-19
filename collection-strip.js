/* Shared, source-fed continuation shelves. Each collection owns its detail view. */
(() => {
  'use strict';
  function safeURL(value) {
    if (!value) return null;
    try { const url = new URL(value, location.href); return ['https:', 'http:'].includes(url.protocol) ? url.href : null; }
    catch { return null; }
  }
  function node(tag, className, text) {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text != null) element.textContent = text;
    return element;
  }
  function mount(options) {
    const { container, id, title = 'Explore this collection', onSelect } = options;
    if (!container || !id) return null;
    const items = options.items || [];
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const section = node('section', 'oj-collection');
    section.id = id;
    section.setAttribute('aria-labelledby', `${id}-title`);
    const header = node('div', 'oj-collection-header');
    const headingGroup = node('div', 'oj-collection-heading');
    headingGroup.append(node('span', 'oj-collection-eyebrow', 'Continue exploring'));
    const heading = node('h2', 'oj-collection-title', title);
    heading.id = `${id}-title`;
    headingGroup.append(heading);
    const controls = node('div', 'oj-collection-controls');
    const count = node('span', 'oj-collection-count', `${items.length} items`);
    const previous = node('button', 'oj-collection-arrow', '←');
    const next = node('button', 'oj-collection-arrow', '→');
    [previous, next].forEach(button => { button.type = 'button'; button.setAttribute('aria-controls', `${id}-track`); });
    previous.setAttribute('aria-label', `Previous items in ${title}`);
    next.setAttribute('aria-label', `Next items in ${title}`);
    controls.append(count, previous, next);
    header.append(headingGroup, controls);
    section.append(header);
    let search;
    const status = node('p', 'oj-collection-status');
    status.setAttribute('role', 'status');
    if (items.length > 12) {
      const label = node('label', 'oj-collection-search');
      label.append(node('span', '', 'Find in this collection'));
      search = node('input');
      search.type = 'search';
      search.placeholder = 'Search titles';
      search.setAttribute('aria-controls', `${id}-track`);
      label.append(search);
      section.append(label);
    }
    const track = node('ul', 'oj-collection-track');
    track.id = `${id}-track`;
    track.setAttribute('aria-label', title);
    const buttons = new Map();
    const cards = [];
    let activeId = options.activeId == null ? null : String(options.activeId);
    items.forEach((item, index) => {
      const key = String(item.id);
      const card = node('li', 'oj-collection-item');
      card.dataset.format = ['portrait', 'document', 'artwork'].includes(item.format) ? item.format : 'landscape';
      const button = node(onSelect ? 'button' : 'a', 'oj-collection-select');
      if (onSelect) button.type = 'button';
      else button.href = safeURL(item.href) || '#';
      button.dataset.collectionItem = key;
      button.setAttribute('aria-label', `Select ${item.title}`);
      button.title = item.title;
      const art = node('span', 'oj-collection-art');
      const url = safeURL(item.image);
      const fallback = node('span', 'oj-collection-type');
      fallback.append(node('span', '', item.shortTitle || item.title.split(':')[0]));
      art.append(fallback);
      if (url) {
        const image = node('img');
        image.alt = ''; image.loading = 'lazy'; image.decoding = 'async';
        // Set loading before src so a detached shelf does not start every request.
        if (new URL(url).pathname.startsWith('/assets/media-thumbnails/')) { image.width = 480; image.height = 270; }
        image.src = url;
        fallback.hidden = true;
        image.addEventListener('error', () => { image.remove(); fallback.hidden = false; }, { once: true });
        art.append(image);
      }
      const position = node('span', 'oj-collection-position', String(index + 1).padStart(2, '0'));
      const selected = node('span', 'oj-collection-current', 'Viewing');
      selected.setAttribute('aria-hidden', 'true');
      art.append(position, selected);
      button.append(art, node('span', 'oj-collection-name', item.title));
      if (item.meta) button.append(node('span', 'oj-collection-meta', item.meta));
      button.addEventListener('click', async event => {
        if (!onSelect || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const result = await onSelect(item, button);
        if (result !== false) setActive(key);
      });
      button.addEventListener('keydown', event => {
        const visible = cards.filter(entry => !entry.card.hidden).map(entry => entry.button);
        const current = visible.indexOf(button);
        const target = event.key === 'ArrowRight' ? visible[Math.min(current + 1, visible.length - 1)]
          : event.key === 'ArrowLeft' ? visible[Math.max(current - 1, 0)]
          : event.key === 'Home' ? visible[0] : event.key === 'End' ? visible.at(-1) : null;
        if (!target) return;
        event.preventDefault();
        event.stopPropagation();
        target.focus({ preventScroll: true });
        revealCard(target);
      });
      card.append(button); track.append(card);
      buttons.set(key, button);
      cards.push({ card, button, search: `${item.title} ${item.meta || ''}`.toLocaleLowerCase() });
    });
    section.append(track, status);
    if (options.archiveHref && safeURL(options.archiveHref)) {
      const footer = node('div', 'oj-collection-footer');
      const archive = node('a', '', options.archiveLabel || 'Open the complete collection ↗');
      archive.href = safeURL(options.archiveHref);
      footer.append(archive); section.append(footer);
    }
    function updateControls() {
      const maximum = Math.max(0, track.scrollWidth - track.clientWidth);
      previous.disabled = track.scrollLeft <= 2;
      next.disabled = track.scrollLeft >= maximum - 2;
    }
    function revealCard(button) {
      const card = button.closest('li');
      const box = card.getBoundingClientRect(), rail = track.getBoundingClientRect();
      const offset = box.left < rail.left ? box.left - rail.left : box.right > rail.right ? box.right - rail.right : 0;
      if (offset) track.scrollBy({ left: offset, behavior: reduced.matches ? 'auto' : 'smooth' });
    }
    function move(direction) {
      const visible = cards.filter(entry => !entry.card.hidden);
      if (!visible.length) return;
      const rail = track.getBoundingClientRect();
      const style = getComputedStyle(track);
      const padding = parseFloat(style.paddingLeft) || 0;
      const gap = parseFloat(style.columnGap) || 0;
      const width = visible[0].card.getBoundingClientRect().width;
      const available = track.clientWidth - padding - (parseFloat(style.paddingRight) || 0);
      const pageSize = Math.max(1, Math.floor((available + gap + 1) / (width + gap)));
      const start = rail.left + padding;
      // Move by whole visible cards. A percentage of the rail left neighboring
      // cards clipped on phones and made subsequent arrow presses drift.
      let current = 0;
      visible.forEach((entry, index) => {
        if (Math.abs(entry.card.getBoundingClientRect().left - start) <
            Math.abs(visible[current].card.getBoundingClientRect().left - start)) current = index;
      });
      const target = visible[Math.max(0, Math.min(visible.length - 1, current + direction * pageSize))].card;
      track.scrollBy({ left: target.getBoundingClientRect().left - start,
        behavior: reduced.matches ? 'auto' : 'smooth' });
    }
    function setActive(value) {
      activeId = value == null ? null : String(value);
      buttons.forEach((button, key) => {
        if (key === activeId) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
      });
    }
    previous.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));
    track.addEventListener('scroll', updateControls, { passive: true });
    search?.addEventListener('input', () => {
      const query = search.value.trim().toLocaleLowerCase();
      let visible = 0;
      cards.forEach(entry => { entry.card.hidden = !entry.search.includes(query); if (!entry.card.hidden) visible++; });
      count.textContent = query ? `${visible} / ${items.length} items` : `${items.length} items`;
      status.textContent = query && !visible ? 'No matching items. Try another title.' : '';
      track.scrollLeft = 0;
      updateControls();
    });
    search?.addEventListener('keydown', event => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) event.stopPropagation();
    });
    container.append(section);
    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(updateControls) : null;
    observer?.observe(track);
    setActive(activeId); updateControls();
    return { element: section, setActive, destroy() { observer?.disconnect(); section.remove(); } };
  }
  window.OneJoeCollectionStrip = { mount };
})();
