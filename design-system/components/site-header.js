/* Site header behaviour — compact menu and scroll progress. Used on every page with the shared header.
   Moved unchanged from newwebsite-motion.js so pages without that script behave the same. */
(() => {
  'use strict';
  const root = document.documentElement;

  const menuToggle = document.querySelector('[data-menu-toggle]');
  if (menuToggle) {
    const navigation = document.getElementById(menuToggle.getAttribute('aria-controls') || 'nw-navigation');
    const header = menuToggle.closest('.site-header') || menuToggle.parentElement;
    if (navigation && header) {
      header.classList.add('nw-menu-ready');
      menuToggle.setAttribute('aria-expanded', 'false');

      const setMenu = (open, returnFocus = false) => {
        menuToggle.setAttribute('aria-expanded', String(open));
        header.classList.toggle('nw-menu-open', open);
        if (returnFocus) menuToggle.focus({ preventScroll: true });
      };

      menuToggle.addEventListener('click', () => setMenu(menuToggle.getAttribute('aria-expanded') !== 'true'));
      navigation.addEventListener('click', event => {
        if (event.target instanceof Element && event.target.closest('a')) setMenu(false);
      });
      document.addEventListener('keydown', event => {
        if (event.key === 'Escape' && menuToggle.getAttribute('aria-expanded') === 'true') setMenu(false, true);
      });
      window.addEventListener('resize', () => {
        if (!menuToggle.getClientRects().length) setMenu(false);
      }, { passive: true });
    }
  }

  const progress = document.querySelector('[data-scroll-progress]');
  if (progress) {
    let progressFrame = 0;
    progress.setAttribute('aria-hidden', 'true');
    progress.style.transformOrigin = 'left center';
    const updateProgress = () => {
      progressFrame = 0;
      const range = Math.max(0, root.scrollHeight - window.innerHeight);
      const amount = range ? Math.max(0, Math.min(1, window.scrollY / range)) : 0;
      progress.style.transform = `scaleX(${amount})`;
    };
    const requestProgress = () => {
      if (!progressFrame) progressFrame = requestAnimationFrame(updateProgress);
    };
    window.addEventListener('scroll', requestProgress, { passive: true });
    window.addEventListener('resize', requestProgress, { passive: true });
    window.addEventListener('load', requestProgress, { once: true });
    if ('ResizeObserver' in window) new ResizeObserver(requestProgress).observe(document.body);
    updateProgress();
  }
})();
