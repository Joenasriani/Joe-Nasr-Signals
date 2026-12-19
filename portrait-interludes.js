/* Scroll depth is confined to the photographs; content stays in normal flow. */
(() => {
  'use strict';
  const scenes = Array.from(document.querySelectorAll('[data-portrait-scene]'));
  if (!scenes.length) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const desktop = matchMedia('(min-width: 901px) and (pointer: fine)');
  const visible = new Set();
  let frame = 0;
  let hasOffsets = false;
  const enabled = () => !reduced.matches && desktop.matches && !document.hidden && !document.querySelector('dialog[open]');
  function reset() {
    if (frame) cancelAnimationFrame(frame);
    frame = 0;
    if (hasOffsets) scenes.forEach(scene => scene.style.setProperty('--portrait-offset', '0px'));
    hasOffsets = false;
  }
  function render() {
    frame = 0;
    if (!enabled()) { if (frame || hasOffsets) reset(); return; }
    hasOffsets = true;
    visible.forEach(scene => {
      const image = scene.querySelector('[data-portrait-image]');
      const viewport = image.parentElement.getBoundingClientRect();
      const progress = Math.max(-1, Math.min(1, (innerHeight / 2 - (viewport.top + viewport.height / 2)) / ((innerHeight + viewport.height) / 2)));
      // The whole illustrated scene moves as one layer; keep travel inside overscan.
      const maxTravel = Math.min(8, viewport.height * .015);
      scene.style.setProperty('--portrait-offset', (progress * maxTravel).toFixed(2) + 'px');
    });
  }
  function schedule() {
    if (!enabled()) { if (frame || hasOffsets) reset(); return; }
    if (!frame && visible.size) frame = requestAnimationFrame(render);
  }
  if (!('IntersectionObserver' in window)) return; // Static composition is the fallback.
  const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const scene = entry.target.closest('[data-portrait-scene]');
      if (entry.isIntersecting) visible.add(scene);
      else { visible.delete(scene); scene.style.setProperty('--portrait-offset', '0px'); }
    });
    schedule();
  });
  scenes.forEach(scene => observer.observe(scene.querySelector('.nw-portrait-window')));
  window.addEventListener('scroll', schedule, {passive:true});
  window.addEventListener('resize', () => { reset(); schedule(); }, {passive:true});
  document.addEventListener('visibilitychange', () => { reset(); schedule(); });
  [reduced, desktop].forEach(query => query.addEventListener('change', () => { reset(); schedule(); }));
})();
