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
      details.forEach(item => { item.hidden = item !== article; });
      dialog.setAttribute('aria-labelledby', article.querySelector('h2').id);
      try { dialog.showModal(); } catch { return false; }
      origin = anchor;
      activeKey = key;
      if (origin) origin.setAttribute('aria-expanded', 'true');
      content.scrollTop = 0;
      lockPage(position);
      phase = 'opening';
      closeButton.focus({ preventScroll: true });
      reveal(bounds);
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
      if (openedFromFragment && location.hash === `#experience-${activeKey}`) {
        history.replaceState(history.state, '', `${location.pathname}${location.search}#interactive-featured`);
      }
      details.forEach(article => { article.hidden = true; });
      openedFromFragment = false;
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
      if (key && details.has(key) && !dialog.open) openedFromFragment = open(key, null);
    }
    openFragment();
    window.addEventListener('hashchange', openFragment);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
