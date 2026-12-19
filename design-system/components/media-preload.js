/* Advance thumbnail requests without decoding an entire collection during a scroll.
   Native lazy loading remains the fallback for every image. The viewport observer
   looks ahead vertically; nearby horizontal shelves get their own small lookahead.
   Never synchronously measure the ancestors of every thumbnail or decode a full rail. */
(() => {
  'use strict';
  if (!('IntersectionObserver' in window)) return;

  const railSelector = '.oj-collection-track, .cinema-strip, .nw-playlist-track, .anim-feature-reel.spatial-reel';
  const seen = new WeakSet();
  const owners = new WeakMap();
  const rails = new Map();
  const pending = new Set();
  let scheduled = false;
  const MAX_BATCH = 3;
  const BATCH_GAP = 48;

  function schedule(delay = 0) {
    if (scheduled || !pending.size) return;
    scheduled = true;
    setTimeout(() => {
      if ('requestIdleCallback' in window) requestIdleCallback(flush, { timeout: 150 });
      else flush();
    }, delay);
  }

  function flush() {
    scheduled = false;
    let promoted = 0;
    for (const img of pending) {
      pending.delete(img);
      if (!img.isConnected || img.loading !== 'lazy' || (img.complete && img.naturalWidth)) continue;
      // Leave asynchronous decoding to the browser; forcing decode() on offscreen
      // images was causing avoidable contention with scrolling and rendering.
      img.decoding = 'async';
      img.loading = 'eager';
      if (++promoted >= MAX_BATCH) break;
    }
    schedule(BATCH_GAP);
  }

  function queue(img) {
    if (img.loading !== 'lazy' || (img.complete && img.naturalWidth)) return;
    pending.add(img);
    schedule();
  }

  function registerRail(rail) {
    if (rails.has(rail)) return rails.get(rail);
    const state = { images: new Set(), active: false, observer: null };
    rails.set(rail, state);
    viewport.observe(rail);
    return state;
  }

  function activateRail(rail, state) {
    if (state.active) return;
    state.active = true;
    // A few neighboring cards only, in both horizontal directions. This observer
    // is activated near the page viewport, not on every hidden popup at startup.
    state.observer = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) {
        state.observer.unobserve(entry.target);
        queue(entry.target);
      }
    }, { root: rail, rootMargin: '0px 900px 0px 900px' });
    state.images.forEach(img => state.observer.observe(img));
  }

  const viewport = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      viewport.unobserve(entry.target);
      if (entry.target.tagName === 'IMG') queue(entry.target);
      else {
        const state = rails.get(entry.target);
        if (state) activateRail(entry.target, state);
      }
    }
  }, { rootMargin: '1600px 0px 1600px 0px' });

  function watch(root) {
    const images = root.matches?.('img[loading="lazy"]')
      ? [root] : root.querySelectorAll?.('img[loading="lazy"]') || [];
    for (const img of images) {
      if (seen.has(img)) continue;
      seen.add(img);
      // The perspective wall controls its own poster priority and geometry.
      if (img.closest('.music-wall-poster')) continue;
      img.decoding = 'async';
      const rail = img.closest(railSelector);
      if (!rail) {
        viewport.observe(img);
        continue;
      }
      const state = registerRail(rail);
      owners.set(img, state);
      state.images.add(img);
      if (state.active) state.observer.observe(img);
    }
  }

  function unwatch(root) {
    const images = root.matches?.('img') ? [root] : root.querySelectorAll?.('img') || [];
    for (const img of images) {
      if (img.isConnected) continue;
      viewport.unobserve(img);
      pending.delete(img);
      seen.delete(img);
      const state = owners.get(img);
      state?.observer?.unobserve(img);
      state?.images.delete(img);
      owners.delete(img);
    }
  }

  function start() {
    watch(document);
    // Dynamic collections may replace rows or append another shelf after the
    // first intersection. Observe new images even if that rail is already active.
    new MutationObserver(records => {
      let removed = false;
      for (const record of records) {
        for (const node of record.removedNodes) if (node.nodeType === 1 && !node.isConnected) {
          removed = true;
          unwatch(node);
        }
        for (const node of record.addedNodes) if (node.nodeType === 1) watch(node);
      }
      if (removed) for (const [rail, state] of rails) if (!rail.isConnected) {
        viewport.unobserve(rail);
        state.observer?.disconnect();
        rails.delete(rail);
      }
    }).observe(document.body, { childList: true, subtree: true });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
