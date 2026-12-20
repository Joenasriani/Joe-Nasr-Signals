/* A static experience overview opens in place; native links remain the fallback. */
(() => {
  'use strict';

  function init() {
    const dialog = document.getElementById('experience-gallery');
    if (!document.body.classList.contains('nw-home') || !dialog || typeof dialog.showModal !== 'function') return;
    const content = dialog.querySelector('[data-experience-content]');
    const closeButton = dialog.querySelector('[data-experience-close]');
    const details = new Map(Array.from(dialog.querySelectorAll('[data-experience-detail]'), article => [article.dataset.experienceDetail, article]));
    const openers = Array.from(document.querySelectorAll('a[data-experience-open]')).filter(anchor => details.has(anchor.dataset.experienceOpen));
    if (!content || !closeButton || !details.size || !openers.length) return;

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
    let collectionArtwork = new Map();
    let unavailableLinks = new Map();
    const catalogueKeys = { 'brick-xr-builder': 'brick-xr', 'ar-tetris-xr': 'spatial-tetris' };
    const catalogueHost = document.createElement('div');
    catalogueHost.className = 'nw-experience-catalogue';
    content.append(catalogueHost);

    function node(tag, className, text) {
      const element = document.createElement(tag);
      if (className) element.className = className;
      if (text) element.textContent = text;
      return element;
    }

    function sourceLink(record) {
      try {
        const url = new URL(record.url, location.href);
        if (!['https:', 'http:'].includes(url.protocol)) return null;
        const unavailable = unavailableLinks.get(record.url);
        const link = node('a', 'nw-experience-secondary', (unavailable ? 'Recorded demo URL' : record.label));
        link.insertAdjacentHTML('beforeend', ' <svg aria-hidden="true" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M5 19 19 5M5 5h14v14"/></svg>');
        link.href = url.href;
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        return link;
      } catch { return null; }
    }

    function recordFacts(record) {
      const facts = node('dl', 'nw-experience-record-facts');
      const fact = (label, value) => {
        if (Array.isArray(value)) value = value.join(' · ');
        if (value) facts.append(node('dt', '', label), node('dd', '', value));
      };
      const statusLabels = {
        'In development / public itch.io listing': 'In development',
        'Prototype / source documented': 'Prototype',
        'Prototype / development archive': 'Prototype',
        'Private-source / public demo': 'Public demo'
      };
      fact('Project status', statusLabels[record.status]);
      fact('Format', record.type);
      fact('Disciplines', record.disciplines);
      fact('Also listed as', record.alternate_titles);
      if (record.id === 'brick-xr-builder') fact('WebXR', 'Beta');
      if (record.id === 'robosim') fact('Related project', 'RoboWebSim');
      if (record.id === 'robowebsim') fact('Related release', 'RoboSim on itch.io');
      if (record.id === 'zip-it') fact('Attribution', 'Independent puzzle project');
      // Verification provenance stays in the catalogue; display only device and project facts.
      (record.platform_modes || []).forEach(mode => {
        fact(mode.platform, [mode.experience, mode.technical_mode].filter(Boolean).join('. '));
      });
      return facts;
    }

    function addCatalogueDetail(record) {
      const key = catalogueKeys[record.id] || record.id;
      let article = details.get(key);
      if (!article) {
        article = node('article', 'nw-experience-detail nw-experience-catalogue-detail');
        article.dataset.experienceDetail = key;
        article.hidden = true;
        const copy = node('div', 'nw-experience-copy');
        copy.append(node('span', 'nw-kicker', record.category));
        const heading = node('h2', '', record.title);
        heading.id = 'experience-catalogue-' + key;
        copy.append(heading, node('p', '', record.id === 'ai-millionaire-studio' ? 'Quiz studio prototype.' : record.description));
        const links = record.links || [];
        const unavailableDemo = links.find(link => unavailableLinks.has(link.url));
        if (unavailableDemo) {
          copy.append(node('p', 'nw-experience-availability', 'Public demo unavailable when checked on 15 December 2026. The original URL is retained in the project record.'));
        }
        const primary = links.find(link => !unavailableLinks.has(link.url));
        if (primary) {
          const link = sourceLink(primary);
          if (link) { link.className = 'nw-experience-site'; copy.append(link); }
        }
        const artwork = collectionArtwork.get(record.id);
        const intro = node('div', 'nw-experience-intro');
        intro.append(copy);
        if (artwork) {
          const figure = node('figure', 'nw-experience-screenshot');
          const image = node('img');
          image.alt = artwork.alt || record.title + ' project artwork';
          image.loading = 'lazy';
          image.decoding = 'async';
          if (artwork.size) [image.width, image.height] = artwork.size;
          image.src = '/' + artwork.path;
          image.addEventListener('error', () => figure.remove(), { once: true });
          figure.append(image);
          if (artwork.caption && !/^published .*cover[.]?$/i.test(artwork.caption)) figure.append(node('figcaption', '', artwork.caption));
          intro.append(figure);
        }
        article.append(artwork ? intro : copy);
        content.insertBefore(article, catalogueHost);
        details.set(key, article);
      }
      // Rich selected project narratives and their approved artwork remain intact.
      // The source record adds the rest of its factual metadata and original links.
      const source = node('details', 'nw-experience-record');
      source.append(node('summary', '', 'Project details & links'));
      source.append(recordFacts(record));
      const links = node('div', 'nw-experience-links');
      const displayed = new Set(Array.from(article.querySelectorAll('a[href]'), a => a.href.replace(/\/$/, '')));
      (record.links || []).forEach(item => { const link = sourceLink(item); if (link && !displayed.has(link.href.replace(/\/$/, ''))) { links.append(link); displayed.add(link.href.replace(/\/$/, '')); } });
      source.append(links);
      // Supporting evidence stays collapsed until requested.
      article.append(source);
      return {
        id: key, title: record.title, meta: record.category,
        // Keep exploring uses each project's square thumbnail, the same one the archive page shows,
        // so every cover is square, the same size and aligned (Joe, 19 Dec). The popup keeps the original artwork.
        image: '/assets/interactive-thumbs/' + record.id + '-512.webp',
        href: '/interactive-projects/', format: 'artwork'
      };
    }

    function selectExperience(key, focus = false) {
      const article = details.get(key);
      if (!article) return false;
      details.forEach(item => { item.hidden = item !== article; });
      const heading = article.querySelector('h2');
      dialog.setAttribute('aria-labelledby', heading.id);
      activeKey = key;
      collectionStrip?.setActive(key);
      content.scrollTop = 0;
      if (focus) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
      return true;
    }

    function loadCollection() {
      if (collectionPromise || !window.OneJoeCollectionStrip) return;
      catalogueHost.replaceChildren(node('p', 'nw-experience-collection-status', 'Loading the project collection…'));
      const readJSON = url => fetch(url, { credentials: 'same-origin' })
        .then(response => { if (!response.ok) throw new Error('Collection unavailable'); return response.json(); });
      collectionPromise = Promise.all([
        readJSON('/interactive-projects/projects.json'),
        readJSON('/assets/interactive-featured/manifest.json').catch(() => ({}))
      ])
        .then(([data, media]) => {
          if (!Array.isArray(data.projects)) throw new Error('Invalid project collection');
          collectionArtwork = new Map((media.collectionArtwork || [])
            .filter(item => item.id && /^assets\/[\w./-]+$/.test(item.path) && !item.path.includes('..'))
            .map(item => [item.id, item]));
          unavailableLinks = new Map((media.linkAvailability || [])
            .filter(item => item.http_status === 404)
            .map(item => [item.url, item]));
          const records = data.projects.filter(record => record.visible_in_collection !== false);
          if (!records.length || new Set(records.map(record => record.id)).size !== records.length) throw new Error('Invalid project records');
          const items = records.map(addCatalogueDetail);
          catalogueHost.replaceChildren();
          collectionStrip = window.OneJoeCollectionStrip.mount({
            container: catalogueHost, id: 'experience-continuation', title: 'More projects',
            items, activeId: activeKey, archiveHref: '/interactive-projects/', archiveLabel: 'Complete project archive',
            onSelect(item) { if (dialog.open && phase !== 'closing') selectExperience(item.id, true); }
          });
          dialog.querySelector('.nw-experience-bar > span').textContent = 'Interactive experiences / project collection';
        })
        .catch(() => {
          collectionPromise = null;
          const message = node('p', 'nw-experience-collection-status', 'The project collection could not be loaded. ');
          const link = node('a', '', 'Open the complete project archive ->');
          link.href = '/interactive-projects/';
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
      dialog.style.removeProperty('--experience-backdrop-opacity');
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

    function open(key, anchor) {
      const article = details.get(key);
      if (!article || phase !== 'closed' || dialog.open || document.querySelector('dialog[open]')) return false;
      const position = { x: window.scrollX, y: window.scrollY };
      const bounds = visibleBounds(anchor);
      selectExperience(key);
      try { dialog.showModal(); } catch { return false; }
      origin = anchor;
      activeKey = key;
      if (origin) origin.setAttribute('aria-expanded', 'true');
      content.scrollTop = 0;
      lockPage(position);
      phase = 'opening';
      closeButton.focus({ preventScroll: true });
      reveal(bounds);
      loadCollection();
      return true;
    }

    async function close() {
      if (!dialog.open || phase === 'closing') return;
      phase = 'closing';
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
      dialog.style.setProperty('--experience-backdrop-opacity', backdrop);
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
        history.replaceState(history.state, '', `${location.pathname}${location.search}#interactive-featured`);
      }
      details.forEach(article => { article.hidden = true; });
      openedFromFragment = false;
      fragmentOnOpen = null;
      origin = null;
      activeKey = null;
    }

    openers.forEach(anchor => anchor.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (open(anchor.dataset.experienceOpen, anchor)) event.preventDefault();
    }));
    closeButton.addEventListener('click', close);
    dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
    dialog.addEventListener('close', cleanUp);
    reduced.addEventListener('change', event => {
      if (event.matches) transitions.forEach(animation => { try { animation.finish(); } catch { /* Already completed. */ } });
    });

    function openFragment() {
      const key = location.hash.startsWith('#experience-') ? location.hash.slice('#experience-'.length) : null;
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
