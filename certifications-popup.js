/* Homepage entry points open the existing credential archive without leaving Signals. */
(() => {
  'use strict';

  function init() {
    const dialog = document.getElementById('certifications-gallery');
    if (!document.body.classList.contains('nw-home') || !dialog || typeof dialog.showModal !== 'function') return;
    const frame = dialog.querySelector('[data-certifications-frame]');
    const closeButton = dialog.querySelector('[data-certifications-close]');
    const loading = dialog.querySelector('[data-certifications-loading]');
    const loadingText = loading?.querySelector('p');
    const fallback = dialog.querySelector('[data-certifications-fallback]');
    if (!frame || !closeButton || !loading || !loadingText || !fallback) return;

    const root = document.documentElement;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let phase = 'closed';
    let origin = null;
    let scrollState = null;
    let transitions = [];
    let transitionToken = 0;
    let openedFromFragment = false;
    let started = false;
    let ready = false;
    let detailOpen = false;
    let loadingTimer = 0;

    function archiveLink(anchor) {
      if (!anchor || !anchor.closest('#learning') || anchor.closest('dialog') || anchor.hasAttribute('download') || anchor.hasAttribute('data-certifications-fallback')) return false;
      const target = anchor.getAttribute('target');
      if (target && target !== '_self') return false;
      try {
        const url = new URL(anchor.getAttribute('href'), location.href);
        return url.origin === location.origin && ['/certifications/', '/certifications'].includes(url.pathname) && !url.search && !url.hash;
      } catch {
        return false;
      }
    }

    document.querySelectorAll('a[href]').forEach(anchor => {
      if (!archiveLink(anchor)) return;
      anchor.setAttribute('aria-haspopup', 'dialog');
      anchor.setAttribute('aria-controls', dialog.id);
      anchor.setAttribute('aria-expanded', 'false');
    });

    function clearTransitions() {
      transitions.forEach(animation => animation.cancel());
      transitions = [];
      dialog.removeAttribute('data-transition');
      dialog.style.removeProperty('--certifications-backdrop-opacity');
    }

    function visibleBounds(element) {
      if (!element?.isConnected) return null;
      const rect = element.getBoundingClientRect();
      const width = window.innerWidth;
      const height = window.innerHeight;
      if (!rect.width || !rect.height || rect.bottom <= 0 || rect.top >= height || rect.right <= 0 || rect.left >= width) return null;
      return {
        top: Math.max(0, rect.top),
        right: Math.max(0, width - rect.right),
        bottom: Math.max(0, height - rect.bottom),
        left: Math.max(0, rect.left)
      };
    }

    function inset(bounds) {
      return `inset(${bounds.top}px ${bounds.right}px ${bounds.bottom}px ${bounds.left}px)`;
    }

    function contentElements() {
      // The independent outer Close control remains available above the iframe.
      return [frame, loading];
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
        contentElements().forEach(element => {
          transitions.push(element.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: 340, delay: 140, easing: 'ease-out', fill: 'both'
          }));
        });
        await Promise.allSettled(transitions.map(animation => animation.finished));
      } catch {
        // Optional animation never blocks the native modal or its Close control.
      }
      if (token === transitionToken && phase === 'opening') {
        clearTransitions();
        phase = 'open';
      }
    }

    function postToArchive(type) {
      if (!started || !frame.contentWindow) return;
      frame.contentWindow.postMessage({ type }, location.origin);
    }

    function prepareFrame() {
      clearTimeout(loadingTimer);
      if (ready) {
        loading.hidden = true;
        return;
      }
      loading.hidden = false;
      loadingText.textContent = 'Loading certifications…';
      frame.setAttribute('aria-busy', 'true');
      frame.setAttribute('aria-hidden', 'true');
      frame.setAttribute('inert', '');
      frame.tabIndex = -1;
      if (!started) {
        started = true;
        frame.src = '/certifications/?view=popup';
      }
      loadingTimer = window.setTimeout(() => {
        if (!ready) loadingText.textContent = 'The collection is taking longer to load. You can open it directly below.';
      }, 12000);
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

    function open(anchor) {
      if (phase !== 'closed' || dialog.open || document.querySelector('dialog[open]')) return false;
      const position = { x: window.scrollX, y: window.scrollY };
      const bounds = visibleBounds(anchor);
      try { dialog.showModal(); } catch { return false; }
      origin = anchor;
      if (origin) origin.setAttribute('aria-expanded', 'true');
      dialog.scrollTop = 0;
      lockPage(position);
      phase = 'opening';
      closeButton.focus({ preventScroll: true });
      prepareFrame();
      reveal(bounds);
      return true;
    }

    async function close() {
      if (!dialog.open || phase === 'closing') return;
      phase = 'closing';
      const token = ++transitionToken;
      const bounds = visibleBounds(origin);
      const clip = getComputedStyle(dialog).clipPath;
      const backdrop = getComputedStyle(dialog, '::backdrop').opacity;
      const content = contentElements().map(element => ({ element, opacity: getComputedStyle(element).opacity }));
      postToArchive('onejoe:certifications-reset-detail');
      detailOpen = false;
      dialog.removeAttribute('data-detail-open');
      clearTimeout(loadingTimer);
      clearTransitions();
      if (reduced.matches || typeof dialog.animate !== 'function') {
        dialog.close();
        return;
      }
      dialog.style.setProperty('--certifications-backdrop-opacity', backdrop);
      dialog.dataset.transition = 'closing';
      try {
        transitions.push(dialog.animate(bounds ? [
          { clipPath: clip === 'none' ? 'inset(0px 0px 0px 0px)' : clip },
          { clipPath: inset(bounds) }
        ] : [{ opacity: 1 }, { opacity: 0 }], {
          duration: bounds ? 340 : 180, easing: 'cubic-bezier(.55,0,.8,.45)', fill: 'both'
        }));
        content.forEach(({ element, opacity }) => {
          transitions.push(element.animate([{ opacity }, { opacity: 0 }], { duration: 140, fill: 'both' }));
        });
        await Promise.allSettled(transitions.map(animation => animation.finished));
      } catch {
        // Always release the native modal and its scroll lock.
      }
      if (token === transitionToken && dialog.open && phase === 'closing') dialog.close();
    }

    function cleanUp() {
      ++transitionToken;
      clearTransitions();
      clearTimeout(loadingTimer);
      phase = 'closed';
      detailOpen = false;
      dialog.removeAttribute('data-detail-open');
      postToArchive('onejoe:certifications-reset-detail');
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
        if (origin?.isConnected) {
          const menuToggle = document.querySelector('.nw-menu-toggle');
          const target = origin.getClientRects().length ? origin : menuToggle?.getClientRects().length ? menuToggle : null;
          target?.focus({ preventScroll: true });
        }
        if (behavior) root.style.setProperty('scroll-behavior', behavior, priority);
        else root.style.removeProperty('scroll-behavior');
      }
      origin = null;
      if (openedFromFragment && location.hash === '#certifications-gallery') history.replaceState(history.state, '', `${location.pathname}${location.search}`);
      openedFromFragment = false;
      // The iframe remains loaded; pan, zoom, filter and List/Explore state survive.
    }

    document.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!archiveLink(anchor)) return;
      if (open(anchor)) event.preventDefault();
    });
    closeButton.addEventListener('click', close);
    dialog.addEventListener('cancel', event => {
      event.preventDefault();
      if (detailOpen && document.activeElement === frame) {
        // Child Escape normally handles this itself; this also guards native bubbling.
        postToArchive('onejoe:certifications-reset-detail');
        return;
      }
      close();
    });
    dialog.addEventListener('close', cleanUp);
    window.addEventListener('message', event => {
      if (event.origin !== location.origin || event.source !== frame.contentWindow || !event.data || typeof event.data !== 'object' || Array.isArray(event.data)) return;
      if (event.data.type === 'onejoe:certifications-ready') {
        ready = true;
        clearTimeout(loadingTimer);
        loading.hidden = true;
        frame.setAttribute('aria-busy', 'false');
        frame.removeAttribute('aria-hidden');
        frame.removeAttribute('inert');
        frame.tabIndex = 0;
      } else if (event.data.type === 'onejoe:certifications-detail' && typeof event.data.open === 'boolean') {
        detailOpen = event.data.open;
        dialog.toggleAttribute('data-detail-open', detailOpen);
      } else if (event.data.type === 'onejoe:certifications-close' && dialog.open) {
        close();
      }
    });
    frame.addEventListener('error', () => {
      ready = false;
      started = false;
      clearTimeout(loadingTimer);
      loading.hidden = false;
      loadingText.textContent = 'Open the collection directly to explore the certifications.';
    });
    reduced.addEventListener('change', event => {
      if (event.matches) transitions.forEach(animation => { try { animation.finish(); } catch { /* Already completed. */ } });
    });
    function openLegacyFragment() {
      if (location.hash !== '#certifications-gallery' || dialog.open) return;
      // Normalize the old entry URL before dialog-navigation creates its history step.
      // Otherwise Back returns to the legacy opening fragment and reopens the modal.
      history.replaceState(history.state, '', `${location.pathname}${location.search}`);
      open(null);
    }
    openLegacyFragment();
    window.addEventListener('hashchange', openLegacyFragment);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
