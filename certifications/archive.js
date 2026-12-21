/* The certificate archive progressively enhances the complete, source-linked list. */
(() => {
  'use strict';

  async function init() {
    if (document.documentElement.dataset.credentialArchiveState === 'fallback') return false;
    const host = document.getElementById('ca-archive');
    const recordsList = document.getElementById('records');
    const search = document.getElementById('search');
    const category = document.getElementById('category');
    const clear = document.getElementById('clear');
    const nativeEmpty = document.getElementById('empty');
    const cards = Array.from(document.querySelectorAll('.credential-card'));
    if (!host || !recordsList || !search || !category || !clear || !cards.length) return;

    const dialog = document.createElement('dialog');
    if (typeof dialog.showModal !== 'function') return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const abort = new AbortController();
    const listen = (target, type, callback, options = {}) => target.addEventListener(type, callback, { ...options, signal: abort.signal });
    const node = (tag, className, text) => {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text !== undefined) element.textContent = text;
      return element;
    };
    const button = (className, text, label) => {
      const element = node('button', className, text);
      element.type = 'button';
      if (label) element.setAttribute('aria-label', label);
      return element;
    };
    const asset = (value, pdf = false) => {
      if (typeof value !== 'string' || !value) throw new Error('Missing archive source');
      const url = new URL(value, location.href);
      if (![location.origin, 'https://joenasr.me'].includes(url.origin) || !url.pathname.startsWith('/certifications/') || (pdf && !url.pathname.toLowerCase().endsWith('.pdf'))) throw new Error('Unexpected archive source');
      return new URL(url.pathname, location.origin).href;
    };

    let records;
    const manifestRequest = new AbortController();
    const manifestTimer = setTimeout(() => manifestRequest.abort(), 8000);
    try {
      const response = await fetch('/certifications/archive-manifest.json', { credentials: 'same-origin', signal: manifestRequest.signal });
      if (!response.ok) return;
      const manifest = await response.json();
      if (document.documentElement.dataset.credentialArchiveState === 'fallback') return false;
      if (manifest.version !== 1 || !Array.isArray(manifest.records) || manifest.records.length !== cards.length) return;
      const usedCards = new Set();
      records = manifest.records.map((record, index) => {
        if (!record.id || !record.title || !record.issuer || ![record.width, record.height].every(value => Number.isFinite(value) && value > 0)) throw new Error('Incomplete archive record');
        const card = cards.find(item => !usedCards.has(item) && item.querySelector('.credential-title')?.textContent.trim() === record.title && item.textContent.includes(record.issuer));
        if (!card) throw new Error('Archive and documented list differ');
        usedCards.add(card);
        return { ...record, ordinal: index + 1, card, source: asset(record.source, true), thumbnail: asset(record.thumbnail), image: asset(record.image) };
      });
      if (new Set(records.map(record => record.id)).size !== records.length) return;
    } catch {
      return false; // The complete HTML list and its filters remain the fallback.
    } finally {
      clearTimeout(manifestTimer);
    }

    const toolbar = node('div', 'ca-toolbar');
    const modes = node('div', 'ca-view-switch');
    modes.setAttribute('role', 'group');
    modes.setAttribute('aria-label', 'Archive view');
    const explore = button('ca-mode', 'Explore');
    const list = button('ca-mode', 'List');
    explore.dataset.mode = 'explore';
    list.dataset.mode = 'list';
    modes.append(explore, list);
    const zoomControls = node('div', 'ca-zoom-controls');
    zoomControls.setAttribute('role', 'group');
    zoomControls.setAttribute('aria-label', 'Archive zoom');
    const zoomOut = button('ca-zoom-out', '−', 'Zoom out of archive');
    const zoomLevel = node('output', 'ca-zoom-level', '100%');
    zoomLevel.setAttribute('aria-label', 'Archive zoom level');
    const zoomIn = button('ca-zoom-in', '+', 'Zoom into archive');
    const reset = button('ca-reset', 'Reset view');
    zoomControls.append(zoomOut, zoomLevel, zoomIn, reset);
    toolbar.append(modes, zoomControls);

    const stageWrap = node('div', 'ca-stage-wrap');
    const hint = node('p', 'ca-hint', 'Drag to explore. Select a certificate to read it.');
    hint.id = 'ca-hint';
    const viewport = node('div', 'ca-viewport');
    viewport.tabIndex = 0;
    viewport.setAttribute('role', 'group');
    viewport.setAttribute('aria-label', 'Certificate archive. Arrow keys move the view. Tab to a certificate, then use arrow keys to select another. Enter opens it.');
    viewport.setAttribute('aria-describedby', hint.id);
    const field = node('div', 'ca-field');
    const intro = node('div', 'ca-intro');
    intro.setAttribute('aria-hidden', 'true');
    intro.append(node('strong', '', 'Credentials.'), node('small', '', 'Drag to explore'));
    viewport.append(field, intro);
    const empty = node('p', 'ca-empty', 'No credentials match these filters. Clear the filters to explore the collection.');
    empty.hidden = true;
    const status = node('p', 'ca-status');
    status.setAttribute('role', 'status');
    status.setAttribute('aria-live', 'polite');
    stageWrap.append(hint, viewport, empty);
    host.append(toolbar, stageWrap, status);

    dialog.className = 'ca-dialog';
    dialog.setAttribute('aria-labelledby', 'ca-detail-title');
    const shell = node('div', 'ca-detail-shell');
    const closeButton = button('ca-close', 'Back to collection', 'Back to credentials collection');
    closeButton.autofocus = true;
    const details = node('aside', 'ca-details');
    const detailKicker = node('p', 'ca-detail-kicker ca-kicker');
    const detailTitle = node('h2', '', '');
    detailTitle.id = 'ca-detail-title';
    const issuer = node('p', 'ca-detail-issuer ca-issuer');
    const facts = node('dl', 'ca-detail-facts');
    const source = node('a', 'ca-source', 'Open original PDF ->');
    source.target = '_blank';
    source.rel = 'noopener noreferrer';
    details.append(detailKicker, detailTitle, issuer, facts, source);
    const documentPanel = node('div', 'ca-document');
    const documentControls = node('div', 'ca-document-controls');
    const documentZoom = button('ca-document-zoom', 'Zoom certificate');
    documentZoom.setAttribute('aria-pressed', 'false');
    documentControls.append(documentZoom);
    const documentViewport = node('div', 'ca-document-viewport');
    documentViewport.tabIndex = 0;
    documentViewport.setAttribute('aria-label', 'Certificate image');
    const detailImage = node('img', 'ca-detail-image');
    detailImage.decoding = 'async';
    documentViewport.append(detailImage);
    const caption = node('p', 'ca-detail-caption');
    const detailNavigation = node('div', 'ca-detail-navigation');
    const previous = button('ca-previous', '<- Previous', 'Previous certificate');
    const position = node('output', 'ca-detail-position');
    position.setAttribute('aria-live', 'polite');
    const next = button('ca-next', 'Next ->', 'Next certificate');
    detailNavigation.append(previous, position, next);
    documentPanel.append(documentControls, documentViewport, caption, detailNavigation);
    const index = node('nav', 'ca-index');
    index.setAttribute('aria-label', 'Credentials in this selection');
    const indexList = node('div', 'ca-index-list');
    index.append(node('p', 'ca-index-heading', 'In this selection'), indexList);
    shell.append(closeButton, details, documentPanel, index);
    dialog.append(shell);
    document.body.append(dialog);

    const tiles = new Map();
    let filtered = records.slice();
    let view = 'explore';
    let focusId = records[0].id;
    let columns = 1;
    let world = { width: 1, height: 1 };
    let pan = { x: 0, y: 0, scale: 1 };
    let inertiaFrame = 0;
    let resizeFrame = 0;
    let initializedLayout = false;
    let active = null;
    let origin = null;
    let pageState = null;
    let phase = 'closed';
    let detailToken = 0;
    let motionToken = 0;
    let animations = [];
    let movingImage = null;
    let zoomed = false;
    let suppressClickUntil = 0;
    let restoringFocus = false;
    let collectionShelf = null;
    let drag = null;
    let pinch = null;
    const pointers = new Map();
    const minimumZoom = .65;
    const maximumZoom = 2.2;
    const dismissIntro = () => { viewport.dataset.explored = 'true'; };

    if (window.OneJoeCollectionStrip) {
      collectionShelf = window.OneJoeCollectionStrip.mount({
        container: shell,
        id: 'credential-collection',
        title: 'More credentials',
        items: records.map(record => ({
          id: record.id, title: record.title, meta: record.issuer,
          image: record.thumbnail, href: record.source, format: 'document'
        })),
        onSelect(item) {
          finishOpening();
          if (phase !== 'open') return false;
          const record = records.find(record => record.id === item.id);
          if (!record) return false;
          renderDetail(record);
          dialog.scrollTo({ top: 0, behavior: 'instant' });
          detailTitle.focus({ preventScroll: true });
        }
      });
      shell.dataset.collectionShelf = 'true';
      index.hidden = true;
      detailTitle.tabIndex = -1;
    }

    function detailRecords() {
      return collectionShelf ? records : filtered;
    }

    function stopMotion() {
      cancelAnimationFrame(inertiaFrame);
      inertiaFrame = 0;
    }

    function limitPan() {
      const width = viewport.clientWidth;
      const height = viewport.clientHeight;
      const scaledWidth = world.width * pan.scale;
      const scaledHeight = world.height * pan.scale;
      pan.x = scaledWidth <= width ? (width - scaledWidth) / 2 : Math.min(24, Math.max(width - scaledWidth - 24, pan.x));
      pan.y = scaledHeight <= height ? (height - scaledHeight) / 2 : Math.min(24, Math.max(height - scaledHeight - 24, pan.y));
    }

    function paint() {
      limitPan();
      field.style.transform = `translate3d(${pan.x}px,${pan.y}px,0) scale(${pan.scale})`;
      zoomLevel.textContent = `${Math.round(pan.scale * 100)}%`;
      zoomOut.disabled = pan.scale <= minimumZoom + .001 || !filtered.length;
      zoomIn.disabled = pan.scale >= maximumZoom - .001 || !filtered.length;
      reset.disabled = !filtered.length;
    }

    function setScale(value, point, fixedWorldPoint) {
      const local = point || { x: viewport.clientWidth / 2, y: viewport.clientHeight / 2 };
      const anchor = fixedWorldPoint || { x: (local.x - pan.x) / pan.scale, y: (local.y - pan.y) / pan.scale };
      pan.scale = Math.max(minimumZoom, Math.min(maximumZoom, value));
      pan.x = local.x - anchor.x * pan.scale;
      pan.y = local.y - anchor.y * pan.scale;
      paint();
    }

    function layout(resetPosition = false) {
      if (view !== 'explore' || !viewport.clientWidth || !viewport.clientHeight || !filtered.length) return;
      stopMotion();
      const previousCenter = { x: (viewport.clientWidth / 2 - pan.x) / (pan.scale * world.width), y: (viewport.clientHeight / 2 - pan.y) / (pan.scale * world.height) };
      const narrow = viewport.clientWidth < 600;
      const width = narrow ? 180 : 240;
      const gap = narrow ? 16 : 22;
      const padding = narrow ? 20 : 32;
      columns = Math.min(8, Math.max(1, Math.ceil(Math.sqrt(filtered.length * 1.1))));
      const heights = Array.from({ length: columns }, (_, i) => padding + (filtered.length > columns ? [0, 30, 12, 44, 18, 4, 36, 22][i] : 0));
      filtered.forEach(record => {
        const column = heights.indexOf(Math.min(...heights));
        const height = width * record.height / record.width;
        const tile = tiles.get(record.id);
        tile.rect = { x: padding + column * (width + gap), y: heights[column], width, height };
        Object.assign(tile.button.style, { left: `${tile.rect.x}px`, top: `${tile.rect.y}px`, width: `${width}px`, height: `${height}px` });
        heights[column] += height + gap;
      });
      world = { width: padding * 2 + columns * width + (columns - 1) * gap, height: Math.max(...heights) - gap + padding };
      field.style.width = `${world.width}px`;
      field.style.height = `${world.height}px`;
      if (resetPosition || !initializedLayout) {
        pan.scale = 1;
        pan.x = (viewport.clientWidth - world.width) / 2;
        pan.y = -Math.min(160, Math.max(0, world.height - viewport.clientHeight) * .12);
      } else {
        pan.x = viewport.clientWidth / 2 - previousCenter.x * world.width * pan.scale;
        pan.y = viewport.clientHeight / 2 - previousCenter.y * world.height * pan.scale;
      }
      initializedLayout = true;
      paint();
    }

    function ensureVisible(record) {
      const tile = tiles.get(record.id);
      if (!tile?.rect || view !== 'explore') return;
      stopMotion();
      const rect = tile.rect;
      const left = pan.x + rect.x * pan.scale;
      const top = pan.y + rect.y * pan.scale;
      const right = left + rect.width * pan.scale;
      const bottom = top + rect.height * pan.scale;
      if (left < 24 || right > viewport.clientWidth - 24) pan.x = viewport.clientWidth / 2 - (rect.x + rect.width / 2) * pan.scale;
      if (top < 24 || bottom > viewport.clientHeight - 24) pan.y = viewport.clientHeight / 2 - (rect.y + rect.height / 2) * pan.scale;
      paint();
    }

    function focusRecord(record) {
      focusId = record.id;
      tiles.forEach((tile, id) => { tile.button.tabIndex = id === focusId ? 0 : -1; });
      ensureVisible(record);
      tiles.get(record.id).button.focus({ preventScroll: true });
    }

    records.forEach(record => {
      const tile = button('ca-tile', undefined, `${record.title}. ${record.issuer}. ${record.dateLabel || 'Date not recorded'}. Open certificate.`);
      tile.dataset.id = record.id;
      tile.setAttribute('aria-haspopup', 'dialog');
      tile.setAttribute('aria-controls', 'ca-certificate-dialog');
      tile.tabIndex = record.id === focusId ? 0 : -1;
      const image = node('img');
      image.alt = '';
      image.width = record.width;
      image.height = record.height;
      image.loading = 'lazy';
      image.decoding = 'async';
      image.src = record.thumbnail;
      image.draggable = false;
      const label = node('span', 'ca-tile-label');
      label.append(node('strong', '', record.title), node('small', '', record.issuer));
      const number = node('span', 'ca-tile-number', String(record.ordinal).padStart(2, '0'));
      number.setAttribute('aria-hidden', 'true');
      tile.append(image, label, number);
      field.append(tile);
      tiles.set(record.id, { button: tile, image, rect: null, record });
      listen(tile, 'focus', () => {
        focusId = record.id;
        tiles.forEach((item, id) => { item.button.tabIndex = id === focusId ? 0 : -1; });
        if (!restoringFocus && !pointers.size && tile.matches(':focus-visible')) ensureVisible(record);
      });
      listen(tile, 'click', event => {
        if (event.detail !== 0 && performance.now() < suppressClickUntil) { event.preventDefault(); return; }
        openDetail(record, tile);
      });
    });
    dialog.id = 'ca-certificate-dialog';

    function buildIndex() {
      indexList.replaceChildren();
      filtered.forEach(record => {
        const entry = button('ca-index-item');
        entry.dataset.id = record.id;
        entry.append(node('span', '', record.title), node('small', '', record.issuer));
        listen(entry, 'click', () => { finishOpening(); if (phase === 'open') renderDetail(record); });
        indexList.append(entry);
      });
    }

    function applyFilters() {
      filtered = records.filter(record => !record.card.hidden);
      const visible = new Set(filtered.map(record => record.id));
      tiles.forEach((tile, id) => { tile.button.hidden = !visible.has(id); });
      if (!visible.has(focusId)) focusId = filtered[0]?.id || '';
      tiles.forEach((tile, id) => { tile.button.tabIndex = id === focusId ? 0 : -1; });
      empty.hidden = filtered.length > 0;
      viewport.hidden = !filtered.length;
      hint.hidden = !filtered.length;
      if (nativeEmpty) nativeEmpty.hidden = view === 'explore' || filtered.length > 0;
      status.textContent = `${filtered.length} of ${records.length} credentials in the archive.`;
      buildIndex();
      layout(true);
      paint();
    }

    function setView(nextView) {
      stopMotion();
      view = nextView;
      host.dataset.view = view;
      explore.setAttribute('aria-pressed', String(view === 'explore'));
      list.setAttribute('aria-pressed', String(view === 'list'));
      stageWrap.hidden = view !== 'explore';
      zoomControls.hidden = view !== 'explore';
      recordsList.hidden = view === 'explore';
      if (nativeEmpty) nativeEmpty.hidden = view === 'explore' || filtered.length > 0;
      if (view === 'explore') requestAnimationFrame(() => layout(!initializedLayout));
    }

    function clearMotion() {
      animations.forEach(animation => animation.cancel());
      animations = [];
      if (movingImage) movingImage.remove();
      movingImage = null;
      detailImage.style.visibility = '';
      dialog.removeAttribute('data-transition');
    }

    function finishOpening() {
      if (phase !== 'opening') return;
      ++motionToken;
      phase = 'open';
      clearMotion();
    }

    function visibleRect(element) {
      if (!element?.isConnected) return null;
      const rect = element.getBoundingClientRect();
      if (rect.width < 1 || rect.height < 1 || rect.bottom < 0 || rect.top > innerHeight || rect.right < 0 || rect.left > innerWidth) return null;
      return rect;
    }

    function visibleTileRect(element) {
      const rect = visibleRect(element);
      const boundary = viewport.getBoundingClientRect();
      if (!rect || rect.right <= boundary.left || rect.left >= boundary.right || rect.bottom <= boundary.top || rect.top >= boundary.bottom) return null;
      return rect;
    }

    async function transition(from, to, closing) {
      const token = ++motionToken;
      const backgroundBefore = getComputedStyle(dialog).backgroundColor;
      const content = [details, index, closeButton, documentControls, detailNavigation, caption, documentViewport, collectionShelf?.element].filter(Boolean).map(element => ({ element, opacity: getComputedStyle(element).opacity }));
      const paper = getComputedStyle(document.body).getPropertyValue('--ca-paper').trim() || '#f1efea';
      clearMotion();
      if (reduced.matches || typeof detailImage.animate !== 'function') return;
      dialog.dataset.transition = closing ? 'closing' : 'opening';
      const duration = closing ? 380 : 620;
      try {
        animations.push(dialog.animate([
          { backgroundColor: closing ? backgroundBefore : 'transparent' },
          { backgroundColor: closing ? 'transparent' : paper }
        ], { duration, easing: 'ease', fill: 'both' }));
        if (from && to) {
          movingImage = node('img', 'ca-transition-image ca-flight');
          movingImage.src = detailImage.currentSrc || detailImage.src;
          movingImage.alt = '';
          movingImage.setAttribute('aria-hidden', 'true');
          Object.assign(movingImage.style, { position: 'fixed', left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px`, maxWidth: 'none', maxHeight: 'none', margin: '0', zIndex: '10', pointerEvents: 'none', objectFit: 'contain', transformOrigin: '0 0' });
          dialog.append(movingImage); // Native modal top layer contains the moving image.
          detailImage.style.visibility = 'hidden';
          animations.push(movingImage.animate([
            { transform: 'translate(0px,0px) scale(1,1)' },
            { transform: `translate(${to.left - from.left}px,${to.top - from.top}px) scale(${to.width / from.width},${to.height / from.height})` }
          ], { duration, easing: closing ? 'cubic-bezier(.55,0,.8,.45)' : 'cubic-bezier(.22,1,.36,1)', fill: 'both' }));
        }
        content.forEach(({ element, opacity }) => {
          animations.push(element.animate(closing ? [{ opacity }, { opacity: 0 }] : [{ opacity: 0 }, { opacity: 1 }], { duration: closing ? 160 : 340, delay: closing ? 0 : 180, fill: 'both' }));
        });
        await Promise.allSettled(animations.map(animation => animation.finished));
      } catch {
        // Native dialog navigation remains usable without optional animation.
      }
      if (token === motionToken && !closing) clearMotion();
    }

    function fitDocument() {
      if (!active || zoomed || !dialog.open) return;
      const style = getComputedStyle(documentViewport);
      const width = documentViewport.clientWidth - (parseFloat(style.paddingLeft) || 0) - (parseFloat(style.paddingRight) || 0);
      const height = documentViewport.clientHeight - (parseFloat(style.paddingTop) || 0) - (parseFloat(style.paddingBottom) || 0);
      if (width <= 0 || height <= 0) return;
      const fitWidth = Math.min(width, height * active.width / active.height);
      detailImage.style.width = `${fitWidth}px`;
      detailImage.style.height = `${fitWidth * active.height / active.width}px`;
    }

    function setDocumentZoom(value) {
      const rect = detailImage.getBoundingClientRect();
      zoomed = value;
      documentViewport.dataset.zoomed = String(value);
      documentZoom.setAttribute('aria-pressed', String(value));
      documentZoom.textContent = value ? 'Fit certificate' : 'Zoom certificate';
      if (value) {
        Object.assign(detailImage.style, { width: `${rect.width * 2}px`, height: `${rect.height * 2}px`, maxWidth: 'none', maxHeight: 'none' });
        documentViewport.style.display = 'block';
        documentViewport.scrollLeft = Math.max(0, (rect.width * 2 - documentViewport.clientWidth) / 2);
        documentViewport.scrollTop = Math.max(0, (rect.height * 2 - documentViewport.clientHeight) / 2);
      } else {
        ['width', 'height', 'max-width', 'max-height'].forEach(property => detailImage.style.removeProperty(property));
        documentViewport.style.removeProperty('display');
        documentViewport.scrollLeft = 0;
        documentViewport.scrollTop = 0;
        fitDocument();
      }
    }

    function revealIndexSelection() {
      const currentEntry = indexList.querySelector('[aria-current="true"]');
      if (!currentEntry || !dialog.open) return;
      const entryBox = currentEntry.getBoundingClientRect();
      const indexBox = indexList.getBoundingClientRect();
      if (entryBox.top < indexBox.top) indexList.scrollTop -= indexBox.top - entryBox.top;
      else if (entryBox.bottom > indexBox.bottom) indexList.scrollTop += entryBox.bottom - indexBox.bottom;
    }

    function renderDetail(record) {
      active = record;
      const token = ++detailToken;
      setDocumentZoom(false);
      detailKicker.textContent = record.category;
      detailTitle.textContent = record.title;
      issuer.textContent = record.issuer;
      facts.replaceChildren();
      const fact = (label, value) => { if (value) facts.append(node('dt', '', label), node('dd', '', value)); };
      const types = { course_completion: 'Course completion', academic_degree: 'Academic qualification', degree: 'Academic qualification', recognition: 'Professional recognition', professional_recognition: 'Professional recognition' };
      fact('Credential type', types[record.relationship] || String(record.relationship || 'Credential').replaceAll('_', ' '));
      if (record.completionDate) fact('Completed', record.completionDate);
      if (record.awardDate) fact('Awarded', record.awardDate);
      if (!record.completionDate && !record.awardDate) fact('Date', record.dateLabel || 'Date not recorded');
      if (record.credentialId) fact('Credential ID', record.credentialId);
      source.href = record.source;
      detailImage.width = record.width;
      detailImage.height = record.height;
      detailImage.alt = `${record.title} — ${record.issuer}. Certificate preview.`;
      detailImage.src = record.thumbnail;
      fitDocument();
      caption.textContent = record.pages > 1 ? `Page 1 of ${record.pages}. Open the original PDF for every page.` : 'Document preview';
      const sequence = detailRecords();
      const number = sequence.findIndex(item => item.id === record.id);
      position.textContent = `${number + 1} / ${sequence.length}`;
      previous.disabled = number <= 0;
      next.disabled = number >= sequence.length - 1;
      collectionShelf?.setActive(record.id);
      indexList.querySelectorAll('button').forEach(entry => {
        if (entry.dataset.id === record.id) entry.setAttribute('aria-current', 'true');
        else entry.removeAttribute('aria-current');
      });
      revealIndexSelection();
      const fullImage = new Image();
      fullImage.decoding = 'async';
      fullImage.onload = () => { if (token === detailToken && active?.id === record.id) detailImage.src = record.image; };
      fullImage.src = record.image;
    }

    async function openDetail(record, trigger) {
      if (phase !== 'closed') return;
      stopMotion();
      dismissIntro();
      origin = trigger;
      const from = visibleTileRect(trigger.querySelector('img'));
      pageState = { x: scrollX, y: scrollY, overflow: document.body.style.overflow, padding: document.body.style.paddingRight };
      const gutter = Math.max(0, innerWidth - document.documentElement.clientWidth);
      if (gutter) document.body.style.paddingRight = `${(parseFloat(getComputedStyle(document.body).paddingRight) || 0) + gutter}px`;
      document.body.style.overflow = 'hidden';
      phase = 'opening';
      renderDetail(record);
      dialog.showModal();
      dialog.scrollTop = 0;
      fitDocument();
      revealIndexSelection();
      closeButton.focus({ preventScroll: true });
      const to = visibleRect(detailImage);
      await transition(from, to, false);
      if (phase === 'opening') phase = 'open';
    }

    async function closeDetail() {
      if (!dialog.open || phase === 'closing') return;
      phase = 'closing';
      const from = visibleRect(movingImage || detailImage);
      const target = active && tiles.get(active.id)?.image;
      const to = visibleTileRect(target);
      await transition(from, to, true);
      if (dialog.open && phase === 'closing') dialog.close();
    }

    function cleanDetail() {
      ++motionToken;
      ++detailToken;
      clearMotion();
      phase = 'closed';
      active = null;
      setDocumentZoom(false);
      if (pageState) {
        document.body.style.overflow = pageState.overflow;
        document.body.style.paddingRight = pageState.padding;
        window.scrollTo({ left: pageState.x, top: pageState.y, behavior: 'instant' });
      }
      restoringFocus = true;
      if (origin?.isConnected && !origin.hidden) origin.focus({ preventScroll: true });
      else explore.focus({ preventScroll: true });
      restoringFocus = false;
      origin = null;
      pageState = null;
    }

    function changeDetail(offset) {
      finishOpening();
      if (phase !== 'open' || !active) return;
      const sequence = detailRecords();
      const nextRecord = sequence[sequence.findIndex(record => record.id === active.id) + offset];
      if (nextRecord) renderDetail(nextRecord);
    }

    function coast(vx, vy) {
      if (reduced.matches || Math.hypot(vx, vy) < .02) return;
      let previousTime = performance.now();
      const tick = time => {
        const dt = Math.min(32, time - previousTime);
        previousTime = time;
        const old = { x: pan.x, y: pan.y };
        pan.x += vx * dt;
        pan.y += vy * dt;
        paint();
        if (Math.abs(pan.x - old.x) < .01) vx = 0;
        if (Math.abs(pan.y - old.y) < .01) vy = 0;
        const friction = Math.pow(.9, dt / 16);
        vx *= friction;
        vy *= friction;
        if (Math.hypot(vx, vy) > .015 && view === 'explore' && !dialog.open) inertiaFrame = requestAnimationFrame(tick);
        else inertiaFrame = 0;
      };
      inertiaFrame = requestAnimationFrame(tick);
    }

    function beginPinch() {
      const [first, second] = Array.from(pointers.values());
      const rect = viewport.getBoundingClientRect();
      const midpoint = { x: (first.x + second.x) / 2 - rect.left, y: (first.y + second.y) / 2 - rect.top };
      pinch = { distance: Math.max(1, Math.hypot(first.x - second.x, first.y - second.y)), scale: pan.scale, anchor: { x: (midpoint.x - pan.x) / pan.scale, y: (midpoint.y - pan.y) / pan.scale } };
      if (drag) drag.moved = true;
    }

    listen(viewport, 'pointerdown', event => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      stopMotion();
      dismissIntro();
      const now = performance.now();
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      viewport.setPointerCapture(event.pointerId);
      if (pointers.size === 1) drag = { x: event.clientX, y: event.clientY, panX: pan.x, panY: pan.y, lastX: event.clientX, lastY: event.clientY, time: now, vx: 0, vy: 0, moved: false, target: event.target.closest('.ca-tile') };
      else if (pointers.size === 2) beginPinch();
    });

    listen(viewport, 'pointermove', event => {
      if (!pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size >= 2 && pinch) {
        const [first, second] = Array.from(pointers.values());
        const rect = viewport.getBoundingClientRect();
        const middle = { x: (first.x + second.x) / 2 - rect.left, y: (first.y + second.y) / 2 - rect.top };
        setScale(pinch.scale * Math.hypot(first.x - second.x, first.y - second.y) / pinch.distance, middle, pinch.anchor);
        viewport.dataset.dragging = 'true';
      } else if (drag) {
        const dx = event.clientX - drag.x;
        const dy = event.clientY - drag.y;
        if (Math.hypot(dx, dy) > 7) drag.moved = true;
        if (drag.moved) {
          const now = performance.now();
          const dt = Math.max(8, now - drag.time);
          drag.vx = .55 * drag.vx + .45 * Math.max(-2, Math.min(2, (event.clientX - drag.lastX) / dt));
          drag.vy = .55 * drag.vy + .45 * Math.max(-2, Math.min(2, (event.clientY - drag.lastY) / dt));
          drag.lastX = event.clientX;
          drag.lastY = event.clientY;
          drag.time = now;
          pan.x = drag.panX + dx;
          pan.y = drag.panY + dy;
          viewport.dataset.dragging = 'true';
          paint();
        }
      }
    });

    function endPointer(event, cancelled = false) {
      if (!pointers.has(event.pointerId)) return;
      pointers.delete(event.pointerId);
      if (viewport.hasPointerCapture(event.pointerId)) viewport.releasePointerCapture(event.pointerId);
      if (pointers.size === 1) {
        const point = Array.from(pointers.values())[0];
        drag = { x: point.x, y: point.y, panX: pan.x, panY: pan.y, lastX: point.x, lastY: point.y, time: performance.now(), vx: 0, vy: 0, moved: true, target: null };
        pinch = null;
        return;
      }
      if (pointers.size) return;
      viewport.removeAttribute('data-dragging');
      suppressClickUntil = performance.now() + 400;
      if (!cancelled && drag) {
        if (drag.moved) {
          if (performance.now() - drag.time < 100) coast(drag.vx, drag.vy);
        } else if (drag.target) {
          const record = tiles.get(drag.target.dataset.id)?.record;
          if (record) openDetail(record, drag.target);
        }
      }
      drag = null;
      pinch = null;
    }
    listen(viewport, 'pointerup', event => endPointer(event));
    listen(viewport, 'pointercancel', event => endPointer(event, true));
    listen(viewport, 'lostpointercapture', event => endPointer(event, true));

    listen(viewport, 'wheel', event => {
      if (event.ctrlKey || event.metaKey) return;
      dismissIntro();
      stopMotion();
      const multiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? viewport.clientHeight : 1;
      const dx = (event.shiftKey ? event.deltaY + event.deltaX : event.deltaX) * multiplier;
      const dy = (event.shiftKey ? 0 : event.deltaY) * multiplier;
      const oldX = pan.x, oldY = pan.y;
      pan.x -= dx;
      pan.y -= dy;
      paint();
      if (pan.x !== oldX || pan.y !== oldY) event.preventDefault();
    }, { passive: false });

    listen(viewport, 'keydown', event => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      dismissIntro();
      stopMotion();
      if (['+', '=', '-', '_'].includes(event.key)) {
        event.preventDefault();
        setScale(pan.scale * (['+', '='].includes(event.key) ? 1.2 : 1 / 1.2));
        return;
      }
      const tile = event.target.closest('.ca-tile');
      const offsets = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns };
      if (tile && (event.key in offsets || ['Home', 'End'].includes(event.key))) {
        event.preventDefault();
        const current = filtered.findIndex(record => record.id === tile.dataset.id);
        const target = event.key === 'Home' ? 0 : event.key === 'End' ? filtered.length - 1 : Math.max(0, Math.min(filtered.length - 1, current + offsets[event.key]));
        if (filtered[target]) focusRecord(filtered[target]);
      } else if (event.key in offsets) {
        event.preventDefault();
        if (event.key === 'ArrowLeft') pan.x += 100;
        if (event.key === 'ArrowRight') pan.x -= 100;
        if (event.key === 'ArrowUp') pan.y += 100;
        if (event.key === 'ArrowDown') pan.y -= 100;
        paint();
      } else if (event.key === 'Home') {
        event.preventDefault(); layout(true);
      }
    });

    listen(explore, 'click', () => setView('explore'));
    listen(list, 'click', () => setView('list'));
    listen(zoomOut, 'click', () => { dismissIntro(); stopMotion(); setScale(pan.scale / 1.2); });
    listen(zoomIn, 'click', () => { dismissIntro(); stopMotion(); setScale(pan.scale * 1.2); });
    listen(reset, 'click', () => { dismissIntro(); layout(true); });
    listen(search, 'input', () => queueMicrotask(applyFilters));
    listen(category, 'change', () => queueMicrotask(applyFilters));
    listen(clear, 'click', () => queueMicrotask(applyFilters));
    listen(window, 'hashchange', () => { if (location.hash === '#records') setView('list'); });
    listen(document, 'click', event => {
      const anchor = event.target.closest('a[href]');
      if (!anchor || event.button !== 0 || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey) return;
      const url = new URL(anchor.href, location.href);
      if (url.origin !== location.origin || url.pathname !== location.pathname || url.hash !== '#records') return;
      event.preventDefault();
      setView('list');
      if (location.hash !== '#records') history.pushState(null, '', '#records');
      requestAnimationFrame(() => recordsList.scrollIntoView({ block: 'start', behavior: reduced.matches ? 'instant' : 'smooth' }));
    });
    listen(closeButton, 'click', closeDetail);
    listen(dialog, 'cancel', event => { event.preventDefault(); closeDetail(); });
    listen(dialog, 'close', cleanDetail);
    listen(previous, 'click', () => changeDetail(-1));
    listen(next, 'click', () => changeDetail(1));
    listen(documentZoom, 'click', () => { finishOpening(); if (phase === 'open') setDocumentZoom(!zoomed); });
    listen(dialog, 'keydown', event => {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || collectionShelf?.element.contains(event.target) || event.target.matches('input, textarea, select') || (zoomed && documentViewport.contains(event.target))) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault(); changeDetail(event.key === 'ArrowLeft' ? -1 : 1);
      }
    });
    listen(reduced, 'change', () => {
      if (reduced.matches) {
        stopMotion();
        animations.forEach(animation => { try { animation.finish(); } catch { /* Already completed. */ } });
      }
    });

    const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(() => {
      cancelAnimationFrame(resizeFrame);
      resizeFrame = requestAnimationFrame(() => { layout(false); fitDocument(); });
    }) : null;
    if (observer) { observer.observe(viewport); observer.observe(documentViewport); }
    else listen(window, 'resize', () => { cancelAnimationFrame(resizeFrame); resizeFrame = requestAnimationFrame(() => { layout(false); fitDocument(); }); });
    listen(window, 'pagehide', event => {
      stopMotion();
      pointers.clear();
      drag = null;
      pinch = null;
      if (!event.persisted) {
        cancelAnimationFrame(resizeFrame);
        observer?.disconnect();
        clearMotion();
        abort.abort();
      }
    });
    host.hidden = false;
    applyFilters();
    setView(location.hash === '#records' ? 'list' : 'explore');
    if (location.hash === '#records') requestAnimationFrame(() => recordsList.scrollIntoView({ block: 'start', behavior: 'instant' }));
    document.body.dataset.credentialArchive = 'ready';
    return true;
  }

  async function start() {
    let enhanced = false;
    try { enhanced = await init(); } catch { /* Preserve the original source-linked list. */ }
    const mode = enhanced ? 'ready' : 'fallback';
    if (!enhanced) {
      const host = document.getElementById('ca-archive');
      const records = document.getElementById('records');
      if (host) host.hidden = true;
      if (records) records.hidden = false;
      document.body.dataset.credentialArchive = 'fallback';
    }
    window.dispatchEvent(new CustomEvent('onejoe:credential-archive-settled', { detail: mode }));
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
