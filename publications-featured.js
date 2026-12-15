/* ONEJOE spatial reading room. Reuses proven native modal accessibility behavior and adds edition switching. */
(() => {
  'use strict';

  function init() {
    const dialog = document.getElementById('publication-gallery');
    if (!document.body.classList.contains('nw-home') || !dialog || typeof dialog.showModal !== 'function') return;
    const content = dialog.querySelector('[data-publication-content]');
    const closeButton = dialog.querySelector('[data-publication-close]');
    const details = new Map(Array.from(dialog.querySelectorAll('[data-publication-detail]'), article => [article.dataset.publicationDetail, article]));
    const openers = Array.from(document.querySelectorAll('a[data-publication-open]')).filter(anchor => details.has(anchor.dataset.publicationOpen));
    const switchers = Array.from(dialog.querySelectorAll('[data-publication-switch]')).filter(button => details.has(button.dataset.publicationSwitch));
    if (!content || !closeButton || !details.size || !openers.length) return;

    const stage = document.querySelector('[data-publication-stage]');
    if (stage) {
      if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(entries => {
          if (entries.some(entry => entry.isIntersecting)) {
            stage.classList.add('is-visible');
            observer.disconnect();
          }
        }, { threshold: 0.18 });
        observer.observe(stage);
      }
      if (window.matchMedia('(pointer:fine) and (hover:hover)').matches) {
        stage.addEventListener('pointermove', event => {
          if (window.matchMedia('(prefers-reduced-motion:reduce)').matches) return;
          const rect = stage.getBoundingClientRect();
          const x = ((event.clientX - rect.left) / rect.width - .5) * 14;
          const y = ((event.clientY - rect.top) / rect.height - .5) * 10;
          stage.style.setProperty('--pub-move-x', x.toFixed(1) + 'px');
          stage.style.setProperty('--pub-move-y', y.toFixed(1) + 'px');
        }, { passive: true });
        stage.addEventListener('pointerleave', () => {
          stage.style.setProperty('--pub-move-x', '0px');
          stage.style.setProperty('--pub-move-y', '0px');
        });
      }
    }

    // The opening is deliberately a brief, accessible cinematic transition:
    // an existing book cover, a blank paper leaf and a cut into the factual reading room.
    // No imaginary book pages or invented publication imagery.
    const opening = document.createElement('div');
    opening.className = 'nw-pub-opening';
    opening.setAttribute('aria-hidden', 'true');
    opening.hidden = true;
    opening.innerHTML = '<div class="nw-pub-opening-light"></div><div class="nw-pub-opening-scene"><span class="nw-pub-opening-pages" aria-hidden="true"></span><div class="nw-pub-opening-front" aria-hidden="true"></div><span class="nw-pub-opening-leaf" aria-hidden="true"></span></div><div class="nw-pub-opening-caption"><span>THE READING ROOM</span><span data-pub-opening-label></span></div>';
    dialog.append(opening);
    const openingFront = opening.querySelector('.nw-pub-opening-front');
    const openingLeaf = opening.querySelector('.nw-pub-opening-leaf');
    const openingScene = opening.querySelector('.nw-pub-opening-scene');
    const openingCaption = opening.querySelector('[data-pub-opening-label]');
    let openingToken = 0;
    let openingAnimations = [];

    function stopOpening() {
      ++openingToken;
      openingAnimations.forEach(animation => { try { animation.cancel(); } catch { /* Already ended */ } });
      openingAnimations = [];
      opening.hidden = true;
      openingFront.replaceChildren();
    }

    async function playOpening(article, anchor) {
      stopOpening();
      if (!anchor || reduced.matches || typeof opening.animate !== 'function') return;
      const source = article.querySelector('.nw-pub-detail-cover > img, .nw-pub-detail-cover > .nw-pub-report-sheet');
      if (!source) return;
      const cover = source.cloneNode(true);
      cover.removeAttribute('loading');
      cover.removeAttribute('decoding');
      if (cover.tagName === 'IMG') cover.alt = '';
      openingFront.replaceChildren(cover);
      const index = publicationOrder.indexOf(article.dataset.publicationDetail) + 1;
      openingCaption.textContent = 'VOLUME ' + String(index).padStart(2, '0') + ' / ' + String(publicationOrder.length).padStart(2, '0');
      opening.hidden = false;
      const token = ++openingToken;
      const duration = 1220;
      const ease = 'cubic-bezier(.22,1,.36,1)';
      openingAnimations = [
        opening.animate([{ opacity: 1, offset: 0 }, { opacity: 1, offset: .71 }, { opacity: 0, offset: 1 }], { duration, fill: 'both' }),
        openingScene.animate([
          { transform: 'translateY(26px) rotateX(8deg) rotateY(-17deg) scale(.86)', opacity: 0 },
          { transform: 'translateY(0px) rotateX(0deg) rotateY(-9deg) scale(1)', opacity: 1, offset: .32 },
          { transform: 'translateY(-3px) rotateX(1deg) rotateY(7deg) scale(1.07)', opacity: 1, offset: .72 },
          { transform: 'translateY(-5px) rotateY(15deg) scale(1.12)', opacity: 1 }
        ], { duration, easing: ease, fill: 'both' }),
        openingLeaf.animate([
          { transform: 'rotateY(0deg)', opacity: 0 },
          { transform: 'rotateY(0deg)', opacity: 0, offset: .15 },
          { transform: 'rotateY(-8deg)', opacity: .98, offset: .35 },
          { transform: 'rotateY(-160deg)', opacity: .85, offset: .82 },
          { transform: 'rotateY(-178deg)', opacity: .1 }
        ], { duration: 770, delay: 340, easing: 'cubic-bezier(.35,.07,.2,1)', fill: 'both' })
      ];
      try { await Promise.allSettled(openingAnimations.map(animation => animation.finished)); }
      catch { /* Optional cinematic motion never blocks the native dialog. */ }
      if (token === openingToken && dialog.open && phase !== 'closing') stopOpening();
    }

    const root = document.documentElement;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let phase = 'closed';
    let origin = null;
    let activeKey = null;
    let scrollState = null;
    let transitions = [];
    let transitionToken = 0;
    let openedFromFragment = false;
    let fragmentOnOpen = null;
    let collectionStrip = null;
    let collectionPromise = null;
    let publicationOrder = Array.from(details.keys());
    const catalogueHost = document.createElement('div');
    catalogueHost.className = 'nw-publication-catalogue';
    content.append(catalogueHost);

    function node(tag, className, text) {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text) element.textContent = text;
      return element;
    }

    function publicationKey(row) {
      const links = Array.from(row.querySelectorAll('a[href]'), link => decodeURIComponent(link.getAttribute('href'))).join(' ');
      const known = [
        ['23689714', 'composers'], ['26EuEgAAQBAJ', 'manipulation'], ['cy4nEgAAQBAJ', 'dorking'],
        ['23592679', 'mpi-air'], ['23552640', 'quest-mfts'], ['23538919', 'quest-xsa'],
        ['23504055', 'icf-ai'], ['23622202', 'tongue-as-trackpad']
      ];
      return known.find(([identifier]) => links.includes(identifier))?.[1];
    }

    function canonicalLink(value) {
      try { return decodeURIComponent(new URL(value, location.href).href).replace(/\/$/, ''); }
      catch { return ''; }
    }

    function addPublicationRecord(row) {
      const key = publicationKey(row);
      const title = row.querySelector('h3')?.textContent.trim();
      if (!key || !title) throw new Error('Unrecognized publication record');
      const meta = row.querySelector('.meta')?.textContent.trim() || '';
      const reference = row.querySelector('.doi')?.textContent.trim() || '';
      const description = row.querySelector('.intro')?.textContent.trim() || '';
      let article = details.get(key);
      if (!article) {
        article = node('article', 'nw-publication-detail nw-publication-catalogue-detail');
        article.dataset.publicationDetail = key;
        article.hidden = true;
        const head = node('div', 'nw-pub-detail-head');
        head.append(node('span', 'nw-pub-eyebrow', meta), node('span', 'nw-pub-detail-count'));
        const main = node('div', 'nw-pub-detail-main');
        const figure = node('figure', 'nw-pub-detail-cover');
        const sheet = node('div', 'nw-pub-report-sheet');
        sheet.append(node('span', 'nw-pub-report-kicker', 'RESEARCH / PUBLICATION'));
        sheet.append(node('strong', 'nw-pub-report-hero', title.split(':')[0]));
        sheet.append(node('span', 'nw-pub-report-footer', reference));
        figure.append(sheet, node('figcaption', '', 'Publication index card. Open the linked DOI for the original work.'));
        const copy = node('div', 'nw-pub-detail-copy');
        copy.append(node('p', 'nw-pub-overline', meta));
        const heading = node('h2', '', title);
        heading.id = 'nw-publication-' + key + '-title';
        copy.append(heading);
        if (description) copy.append(node('p', 'nw-pub-description', description));
        copy.append(node('div', 'nw-pub-reference', reference), node('div', 'nw-pub-actions'));
        main.append(figure, copy);
        article.append(head, main);
        dialog.querySelector('.nw-pub-dialog-articles').append(article);
        details.set(key, article);
      }
      // Keep each existing selected edition's richer copy and artwork. Add source
      // links missing from that detail without splitting one book into editions.
      const actions = article.querySelector('.nw-pub-actions');
      const existing = new Set(Array.from(article.querySelectorAll('a[href]'), link => canonicalLink(link.getAttribute('href'))));
      row.querySelectorAll('.actions a[href]').forEach(source => {
        const href = source.getAttribute('href');
        const normalized = canonicalLink(href);
        if (!normalized || existing.has(normalized) || !/^https?:/.test(normalized)) return;
        const label = normalized.includes('10.7910/DVN/') ? 'Related Harvard Dataverse dataset ↗' : source.textContent.trim();
        const link = node('a', actions.children.length ? 'nw-pub-action-secondary' : 'nw-pub-action-primary', label);
        link.href = href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        actions.append(link);
        existing.add(normalized);
      });
      return {
        id: key, title, meta,
        image: article.querySelector('.nw-pub-detail-cover > img')?.getAttribute('src'),
        href: row.querySelector('.actions a[href]')?.getAttribute('href'), format: 'portrait'
      };
    }

    function loadCollection() {
      if (collectionPromise || !window.OneJoeCollectionStrip) return;
      catalogueHost.replaceChildren(node('p', 'nw-publication-collection-status', 'Loading the publication collection…'));
      collectionPromise = fetch('/publications/', { credentials: 'same-origin' })
        .then(response => { if (!response.ok) throw new Error('Collection unavailable'); return response.text(); })
        .then(html => {
          const source = new DOMParser().parseFromString(html, 'text/html');
          const rows = Array.from(source.querySelectorAll('article.pub'));
          if (!rows.length) throw new Error('Invalid publication collection');
          const items = rows.map(addPublicationRecord);
          if (new Set(items.map(item => item.id)).size !== items.length) throw new Error('Duplicate publication record');
          publicationOrder = items.map(item => item.id);
          publicationOrder.forEach((key, index) => {
            details.get(key).querySelector('.nw-pub-detail-count').textContent = String(index + 1).padStart(2, '0') + ' / ' + String(items.length).padStart(2, '0');
          });
          catalogueHost.replaceChildren();
          collectionStrip = window.OneJoeCollectionStrip.mount({
            container: catalogueHost, id: 'publication-continuation', title: 'Continue through the reading room.',
            items, activeId: activeKey, archiveHref: '/publications/', archiveLabel: 'Complete publication archive',
            onSelect(item) {
              if (!dialog.open || phase === 'closing') return;
              stopOpening();
              selectPublication(item.id, true);
            }
          });
          dialog.classList.add('has-collection-strip');
          dialog.querySelector('.nw-publication-dialog-header small').textContent = '/ COMPLETE COLLECTION';
          if (!opening.hidden) openingCaption.textContent = 'VOLUME ' + String(publicationOrder.indexOf(activeKey) + 1).padStart(2, '0') + ' / ' + String(items.length).padStart(2, '0');
        })
        .catch(() => {
          collectionPromise = null;
          const message = node('p', 'nw-publication-collection-status', 'The publication collection could not be loaded. ');
          const link = node('a', '', 'Open the complete publication archive ↗');
          link.href = '/publications/';
          message.append(link);
          catalogueHost.replaceChildren(message);
        });
    }

    openers.forEach(anchor => {
      anchor.setAttribute('aria-haspopup', 'dialog');
      anchor.setAttribute('aria-controls', dialog.id);
      anchor.setAttribute('aria-expanded', 'false');
    });

    function clearTransitions() {
      transitions.forEach(animation => animation.cancel());
      transitions = [];
      dialog.removeAttribute('data-transition');
      dialog.style.removeProperty('--publication-backdrop-opacity');
    }

    function visibleBounds(element) {
      if (!element?.isConnected) return null;
      const rect = element.getBoundingClientRect();
      const width = window.innerWidth;
      const height = window.innerHeight;
      if (!rect.width || !rect.height || rect.bottom <= 0 || rect.top >= height || rect.right <= 0 || rect.left >= width) return null;
      return {
        top: Math.max(0, rect.top), right: Math.max(0, width - rect.right),
        bottom: Math.max(0, height - rect.bottom), left: Math.max(0, rect.left)
      };
    }

    function inset(bounds) {
      return `inset(${bounds.top}px ${bounds.right}px ${bounds.bottom}px ${bounds.left}px)`;
    }

    function lockPage(position) {
      const body = document.body;
      const scrollbar = Math.max(0, window.innerWidth - root.clientWidth);
      scrollState = {
        ...position,
        overflow: body.style.getPropertyValue('overflow'),
        overflowPriority: body.style.getPropertyPriority('overflow'),
        padding: body.style.getPropertyValue('padding-right'),
        paddingPriority: body.style.getPropertyPriority('padding-right')
      };
      if (scrollbar) body.style.setProperty('padding-right', `${(parseFloat(getComputedStyle(body).paddingRight) || 0) + scrollbar}px`);
      body.style.setProperty('overflow', 'hidden');
      root.classList.add('nw-dialog-open');
    }

    async function reveal(bounds) {
      const token = ++transitionToken;
      if (reduced.matches || typeof dialog.animate !== 'function' || !bounds) {
        phase = 'open';
        return;
      }
      dialog.dataset.transition = 'opening';
      try {
        transitions.push(dialog.animate([
          { clipPath: inset(bounds) }, { clipPath: 'inset(0px 0px 0px 0px)' }
        ], { duration: 520, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' }));
        transitions.push(content.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 340, delay: 140, easing: 'ease-out', fill: 'both'
        }));
        await Promise.allSettled(transitions.map(animation => animation.finished));
      } catch {
        // The native dialog stays usable if optional animation is unavailable.
      }
      if (token === transitionToken && phase === 'opening') {
        clearTransitions();
        phase = 'open';
      }
    }

    function selectPublication(key, focus = false) {
      const article = details.get(key);
      if (!article) return false;
      details.forEach(item => { item.hidden = item !== article; });
      dialog.setAttribute('aria-labelledby', article.querySelector('h2').id);
      switchers.forEach(button => {
        if (button.dataset.publicationSwitch === key) button.setAttribute('aria-current', 'true');
        else button.removeAttribute('aria-current');
      });
      activeKey = key;
      collectionStrip?.setActive(key);
      content.scrollTop = 0;
      if (focus) {
        const heading = article.querySelector('h2');
        heading.tabIndex = -1;
        heading.focus({ preventScroll: true });
      }
      return true;
    }

    function open(key, anchor) {
      const article = details.get(key);
      if (!article || phase !== 'closed' || dialog.open || document.querySelector('dialog[open]')) return false;
      const position = { x: window.scrollX, y: window.scrollY };
      const bounds = visibleBounds(anchor);
      selectPublication(key);
      try { dialog.showModal(); } catch { return false; }
      origin = anchor;
      activeKey = key;
      if (origin) origin.setAttribute('aria-expanded', 'true');
      content.scrollTop = 0;
      lockPage(position);
      phase = 'opening';
      closeButton.focus({ preventScroll: true });
      // Run the cover-to-pages opening alongside the standard viewport expansion.
      // Deep-linked dialogs and reduced-motion settings skip it.
      playOpening(article, anchor);
      reveal(bounds);
      loadCollection();
      return true;
    }

    async function close() {
      if (!dialog.open || phase === 'closing') return;
      phase = 'closing';
      stopOpening();
      const token = ++transitionToken;
      const bounds = visibleBounds(origin);
      const clip = getComputedStyle(dialog).clipPath;
      const opacity = getComputedStyle(content).opacity;
      const backdrop = getComputedStyle(dialog, '::backdrop').opacity;
      clearTransitions();
      if (reduced.matches || typeof dialog.animate !== 'function') {
        dialog.close();
        return;
      }
      dialog.style.setProperty('--publication-backdrop-opacity', backdrop);
      dialog.dataset.transition = 'closing';
      try {
        transitions.push(dialog.animate(bounds ? [
          { clipPath: clip === 'none' ? 'inset(0px 0px 0px 0px)' : clip }, { clipPath: inset(bounds) }
        ] : [{ opacity: 1 }, { opacity: 0 }], {
          duration: bounds ? 340 : 180, easing: 'cubic-bezier(.55,0,.8,.45)', fill: 'both'
        }));
        transitions.push(content.animate([{ opacity }, { opacity: 0 }], { duration: 140, fill: 'both' }));
        await Promise.allSettled(transitions.map(animation => animation.finished));
      } catch {
        // Always release modal focus and the underlying page scroll lock.
      }
      if (token === transitionToken && dialog.open && phase === 'closing') dialog.close();
    }

    function cleanUp() {
      stopOpening();
      ++transitionToken;
      clearTransitions();
      phase = 'closed';
      if (origin) origin.setAttribute('aria-expanded', 'false');
      root.classList.remove('nw-dialog-open');
      if (scrollState) {
        const state = scrollState;
        scrollState = null;
        const body = document.body;
        if (state.overflow) body.style.setProperty('overflow', state.overflow, state.overflowPriority);
        else body.style.removeProperty('overflow');
        if (state.padding) body.style.setProperty('padding-right', state.padding, state.paddingPriority);
        else body.style.removeProperty('padding-right');
        const behavior = root.style.getPropertyValue('scroll-behavior');
        const priority = root.style.getPropertyPriority('scroll-behavior');
        root.style.setProperty('scroll-behavior', 'auto');
        window.scrollTo(state.x, state.y);
        if (origin?.isConnected && origin.getClientRects().length) origin.focus({ preventScroll: true });
        if (behavior) root.style.setProperty('scroll-behavior', behavior, priority);
        else root.style.removeProperty('scroll-behavior');
      }
      if (openedFromFragment && location.hash === fragmentOnOpen) {
        history.replaceState(history.state, '', `${location.pathname}${location.search}#featured-publications`);
      }
      details.forEach(article => { article.hidden = true; });
      openedFromFragment = false;
      fragmentOnOpen = null;
      origin = null;
      activeKey = null;
    }

    openers.forEach(anchor => anchor.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (open(anchor.dataset.publicationOpen, anchor)) event.preventDefault();
    }));
    switchers.forEach(button => button.addEventListener('click', () => {
      if (!dialog.open || phase === 'closing') return;
      stopOpening();
      selectPublication(button.dataset.publicationSwitch);
    }));
    closeButton.addEventListener('click', close);
    dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
    dialog.addEventListener('close', cleanUp);
    reduced.addEventListener('change', event => {
      if (event.matches) {
        stopOpening();
        transitions.forEach(animation => { try { animation.finish(); } catch { /* Already completed. */ } });
      }
    });

    function openFragment() {
      const key = location.hash.startsWith('#publication-') ? location.hash.slice('#publication-'.length) : null;
      if (key && details.has(key) && !dialog.open) {
        openedFromFragment = open(key, null);
        if (openedFromFragment) fragmentOnOpen = location.hash;
      }
    }
    openFragment();
    window.addEventListener('hashchange', openFragment);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
