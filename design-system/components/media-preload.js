/* Image arrival: reserve the existing image geometry, request ahead of scrolling,
   and display a cold thumbnail only after its pixels have decoded. No scroll
   handlers, repeated reveals, layout-changing placeholders or idle-time starvation.
   Native lazy loading and normal image rendering remain the no-script fallback. */
(() => {
  'use strict';
  if (!('IntersectionObserver' in window)) return;

  const imageSelector = 'img[loading="lazy"], .music-wall-poster img, img[data-oj-media-state]';
  const railSelector = '.oj-collection-track, .cinema-strip, .nw-playlist-track, .anim-feature-reel.spatial-reel';
  const fieldSelector = '[data-music-wall-viewport], .ca-viewport';
  const watched = new WeakMap();
  const groups = new Map();
  const requests = new Set();
  const decodes = [];
  let requestTimer = 0;
  let decoding = 0;
  const maxRequestsPerBatch = 6;
  const maxDecodes = 4;
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

  function scheduleRequests() {
    if (requestTimer || !requests.size) return;
    requestTimer = setTimeout(() => {
      requestTimer = 0;
      let count = 0;
      for (const img of requests) {
        requests.delete(img);
        if (!img.isConnected || img.loading !== 'lazy' || img.complete && img.naturalWidth) continue;
        // Network work is paced, but is not dependent on a user stopping scrolling.
        img.loading = 'eager';
        if (++count >= maxRequestsPerBatch) break;
      }
      scheduleRequests();
    }, 24);
  }

  function queueRequest(img) {
    if (img.loading === 'lazy' && !(img.complete && img.naturalWidth)) {
      requests.add(img);
      scheduleRequests();
    }
  }

  const visible = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const state = watched.get(entry.target);
      if (state) state.visible = entry.isIntersecting;
    }
  });

  function settle(img, state, ok) {
    if (watched.get(img) !== state) return;
    visible.unobserve(img);
    viewport.unobserve(img);
    requests.delete(img);
    if (state.load) img.removeEventListener('load', state.load);
    if (state.error) img.removeEventListener('error', state.error);
    if (!ok || !img.isConnected || !img.naturalWidth) {
      // Never conceal a failed image or leave a stale pending state.
      delete img.dataset.ojMediaState;
      return;
    }
    if (state.visible && !reducedMotion.matches) {
      img.dataset.ojMediaState = 'arriving';
      setTimeout(() => {
        if (img.dataset.ojMediaState === 'arriving') delete img.dataset.ojMediaState;
      }, 240);
    } else delete img.dataset.ojMediaState;
  }

  function pumpDecodes() {
    while (decoding < maxDecodes && decodes.length) {
      // A visible image should not wait behind a long offscreen shelf.
      const index = decodes.findIndex(item => item.state.visible);
      const { img, state } = decodes.splice(index < 0 ? 0 : index, 1)[0];
      if (!img.isConnected || watched.get(img) !== state) continue;
      decoding++;
      Promise.resolve().then(() => img.decode ? img.decode() : undefined)
        .then(() => settle(img, state, true), () => settle(img, state, false))
        .finally(() => { decoding--; pumpDecodes(); });
    }
  }

  function onLoaded(img, state) {
    if (state.queued) return;
    state.queued = true;
    decodes.push({ img, state });
    pumpDecodes();
  }

  function activateGroup(group, state) {
    if (state.active) return;
    state.active = true;
    if (state.field) {
      // Transformed photo/certificate fields do not have a logical native
      // horizontal scrollbar. Prepare their small local previews in batches.
      state.images.forEach(queueRequest);
      return;
    }
    state.observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        state.observer.unobserve(entry.target);
        queueRequest(entry.target);
      }
    }, { root: group, rootMargin: '0px 1400px 0px 1400px' });
    state.images.forEach(img => state.observer.observe(img));
  }

  const viewport = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      viewport.unobserve(entry.target);
      if (entry.target.tagName === 'IMG') queueRequest(entry.target);
      else {
        const state = groups.get(entry.target);
        if (state) activateGroup(entry.target, state);
      }
    }
  }, { rootMargin: '2800px 0px 2800px 0px' });

  function watch(root) {
    const images = root.matches?.(imageSelector) ? [root] : root.querySelectorAll?.(imageSelector) || [];
    for (const img of images) {
      if (watched.has(img)) continue;
      const state = { visible: false, queued: false, group: null };
      watched.set(img, state);
      // Do not hide a warm cache image that may already have been painted.
      if (img.complete && img.naturalWidth) {
        delete img.dataset.ojMediaState;
        continue;
      }
      // A source-less clone or failed request retains its normal fallback.
      if (!img.getAttribute('src') && !img.getAttribute('srcset')) {
        delete img.dataset.ojMediaState;
        continue;
      }
      if (img.complete && !img.naturalWidth) {
        delete img.dataset.ojMediaState;
        continue;
      }
      img.dataset.ojMediaState = 'pending';
      img.decoding = 'async';
      visible.observe(img);
      state.load = () => onLoaded(img, state);
      state.error = () => settle(img, state, false);
      img.addEventListener('load', state.load, { once: true });
      img.addEventListener('error', state.error, { once: true });
      // The load event can have finished before the observer was installed.
      if (img.complete && img.naturalWidth) onLoaded(img, state);
      const group = img.closest(fieldSelector) || img.closest(railSelector);
      if (!group) { viewport.observe(img); continue; }
      state.group = group;
      if (!groups.has(group)) {
        groups.set(group, { images: new Set(), active: false, observer: null, field: group.matches(fieldSelector) });
        viewport.observe(group);
      }
      const groupState = groups.get(group);
      groupState.images.add(img);
      if (groupState.active) {
        if (groupState.field) queueRequest(img);
        else groupState.observer.observe(img);
      }
    }
  }

  function unwatch(root) {
    const images = root.matches?.('img') ? [root] : root.querySelectorAll?.('img') || [];
    for (const img of images) {
      if (img.isConnected) continue;
      const state = watched.get(img);
      if (!state) continue;
      viewport.unobserve(img);
      visible.unobserve(img);
      requests.delete(img);
      if (state.load) img.removeEventListener('load', state.load);
      if (state.error) img.removeEventListener('error', state.error);
      if (state.group) {
        const groupState = groups.get(state.group);
        groupState?.observer?.unobserve(img);
        groupState?.images.delete(img);
      }
      watched.delete(img);
    }
  }

  function start() {
    watch(document);
    new MutationObserver(records => {
      let removed = false;
      for (const record of records) {
        for (const node of record.removedNodes) if (node.nodeType === 1 && !node.isConnected) {
          removed = true;
          unwatch(node);
        }
        for (const node of record.addedNodes) if (node.nodeType === 1) watch(node);
      }
      if (removed) for (const [group, state] of groups) if (!group.isConnected) {
        viewport.unobserve(group);
        state.observer?.disconnect();
        groups.delete(group);
      }
    }).observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
