/* Anticipatory media loading.
   Lazy thumbnails start loading and decoding a few screens before they scroll into view, in
   either direction, so they are ready when they appear. Thumbnails inside a horizontal strip load
   together when the strip comes near. Images far from the reader stay lazy, so the page never
   loads everything at once. Nothing here changes how an image looks or animates. */
(() => {
  'use strict';
  if (!('IntersectionObserver' in window)) return;

  const ready = img => {
    if (img.loading === 'lazy') img.loading = 'eager';
    if (img.decode) img.decode().catch(() => {});
  };
  const strips = new WeakSet();

  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      observer.unobserve(entry.target);
      if (entry.target.tagName === 'IMG') ready(entry.target);
      else entry.target.querySelectorAll('img[loading="lazy"]').forEach(ready);
    }
  }, { rootMargin: '250% 0px 250% 0px' });

  // The nearest horizontal scroller: images it hides sideways never intersect the viewport.
  const stripOf = img => {
    for (let el = img.parentElement; el && el !== document.body; el = el.parentElement) {
      if (el.scrollWidth > el.clientWidth + 1) {
        const x = getComputedStyle(el).overflowX;
        if (x === 'auto' || x === 'scroll') return el;
      }
    }
    return null;
  };

  const watch = root => {
    const images = root.matches?.('img[loading="lazy"]') ? [root] : root.querySelectorAll?.('img[loading="lazy"]') || [];
    for (const img of images) {
      if (img.dataset.ojPreload) continue;
      img.dataset.ojPreload = '';
      const strip = stripOf(img);
      if (strip) { if (!strips.has(strip)) { strips.add(strip); observer.observe(strip); } }
      else observer.observe(img);
    }
  };

  const start = () => {
    watch(document);
    // Collections that render their records with script (Video, Music) add images later.
    new MutationObserver(records => {
      for (const record of records) for (const node of record.addedNodes) if (node.nodeType === 1) watch(node);
    }).observe(document.body, { childList: true, subtree: true });
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start, { once: true });
  else start();
})();
