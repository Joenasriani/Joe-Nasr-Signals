/* Progressive enhancement for the homepage's existing training links. */
(() => {
  'use strict';

  function init() {
    const dialog = document.querySelector('.nw-training-dialog');
    if (!document.body.classList.contains('nw-home') || !dialog || typeof dialog.showModal !== 'function') return;

    const stage = dialog.querySelector('[data-training-stage]');
    const loading = dialog.querySelector('[data-training-loading]');
    const title = dialog.querySelector('[data-training-caption]');
    const description = dialog.querySelector('[data-training-description]');
    const count = dialog.querySelector('[data-training-count]');
    const index = dialog.querySelector('[data-training-index]');
    const previous = dialog.querySelector('[data-training-previous]');
    const next = dialog.querySelector('[data-training-next]');
    const versions = [...dialog.querySelectorAll('[data-training-version]')];
    const root = document.documentElement;
    const expected = ['S53', 'S48', 'S22', 'S10', 'S55'];
    let origin = null;
    let scrollState = null;
    let session = 0;
    let controller = null;
    let photos = [];
    let active = 0;
    let version = 'graded';
    let manifestPromise;
    let scenePromise;
    let openedFromFragment = false;

    function sourcePath(value) {
      if (typeof value !== 'string') throw new Error('Missing photo source');
      const url = new URL(value, window.location.href);
      if (url.origin !== window.location.origin || !url.pathname.startsWith('/assets/training-trial/')) {
        throw new Error('Unexpected photo source');
      }
      return url.href;
    }

    function loadManifest() {
      if (!manifestPromise) {
        manifestPromise = fetch('/assets/training-trial/photos.json', { credentials: 'same-origin' })
          .then(response => {
            if (!response.ok) throw new Error('Photo collection unavailable');
            return response.json();
          })
          .then(data => {
            if (!Array.isArray(data.photos) || data.photos.length !== expected.length) throw new Error('Unexpected photo collection');
            return expected.map(id => {
              const photo = data.photos.find(item => item.id === id);
              if (!photo || typeof photo.title !== 'string' || typeof photo.alt !== 'string' ||
                  ![photo.width, photo.height, photo.originalWidth, photo.originalHeight].every(value => Number.isFinite(value) && value > 0)) {
                throw new Error('Incomplete photo information');
              }
              return { ...photo, src: sourcePath(photo.src), originalSrc: sourcePath(photo.originalSrc) };
            });
          })
          .catch(error => { manifestPromise = null; throw error; });
      }
      return manifestPromise;
    }

    function updateControls() {
      if (!photos.length) return;
      const photo = photos[active];
      title.textContent = photo.title;
      description.textContent = photo.alt;
      count.textContent = `${String(active + 1).padStart(2, '0')} / ${String(photos.length).padStart(2, '0')}`;
      previous.disabled = active === 0;
      next.disabled = active === photos.length - 1;
      [...index.children].forEach((button, number) => button.setAttribute('aria-pressed', String(number === active)));
      versions.forEach(button => {
        button.disabled = !controller;
        button.setAttribute('aria-pressed', String(button.dataset.trainingVersion === version));
      });
      stage.setAttribute('aria-label', `${photo.title}. ${version === 'graded' ? 'Graded photograph' : 'Original photograph'}. Use Left and Right Arrow keys to browse.`);
      stage.dataset.activePhoto = photo.id;
      stage.dataset.version = version;
    }

    function select(number) {
      active = Math.max(0, Math.min(photos.length - 1, number));
      if (controller) controller.select(active);
      updateControls();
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

    function cleanUp() {
      session += 1;
      if (controller) controller.dispose();
      controller = null;
      stage.querySelectorAll('canvas, .nw-training-fallback').forEach(element => element.remove());
      stage.removeAttribute('data-renderer');
      stage.removeAttribute('data-dragging');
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
        if (origin && origin.isConnected) origin.focus({ preventScroll: true });
        if (behavior) root.style.setProperty('scroll-behavior', behavior, priority);
        else root.style.removeProperty('scroll-behavior');
      }
      origin = null;
      if (openedFromFragment && window.location.hash === '#training-gallery') {
        history.replaceState(history.state, '', `${window.location.pathname}${window.location.search}`);
      }
      openedFromFragment = false;
    }

    async function prepare(currentSession) {
      loading.hidden = false;
      loading.textContent = 'Loading photographs…';
      stage.setAttribute('aria-busy', 'true');
      previous.disabled = next.disabled = true;
      versions.forEach(button => { button.disabled = true; });
      try {
        if (!scenePromise) scenePromise = import('/training-gallery-scene.js').catch(error => { scenePromise = null; throw error; });
        const [items, module] = await Promise.all([loadManifest(), scenePromise]);
        if (!dialog.open || session !== currentSession) return;
        photos = items;
        active = 0;
        version = 'graded';
        const buttons = document.createDocumentFragment();
        photos.forEach((photo, number) => {
          const button = document.createElement('button');
          button.type = 'button';
          button.textContent = String(number + 1).padStart(2, '0');
          button.setAttribute('aria-label', `${number + 1}. ${photo.title}`);
          button.setAttribute('aria-controls', stage.id);
          button.addEventListener('click', () => select(number));
          buttons.append(button);
        });
        index.replaceChildren(buttons);
        const view = await module.createTrainingScene(stage, photos, number => select(number), () => dialog.open && session === currentSession);
        if (!dialog.open || session !== currentSession) { view.dispose(); return; }
        controller = view;
        loading.hidden = true;
        updateControls();
      } catch {
        if (!dialog.open || session !== currentSession) return;
        loading.textContent = 'The photographs could not be loaded. The full training history is available below.';
      } finally {
        if (session === currentSession) stage.setAttribute('aria-busy', 'false');
      }
    }

    function open(anchor) {
      if (dialog.open) return false;
      const position = { x: window.scrollX, y: window.scrollY };
      try { dialog.showModal(); } catch { return false; }
      dialog.scrollTop = 0;
      origin = anchor;
      lockPage(position);
      const currentSession = ++session;
      prepare(currentSession);
      return true;
    }

    document.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!anchor || anchor.closest('dialog') || anchor.hasAttribute('download') || (anchor.target && anchor.target !== '_self')) return;
      const url = new URL(anchor.href, window.location.href);
      if (url.origin !== window.location.origin || url.pathname !== '/training-workshops-lectures/' || url.search || url.hash) return;
      if (open(anchor)) event.preventDefault();
    });

    dialog.querySelector('[data-training-close]').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', cleanUp);
    previous.addEventListener('click', () => select(active - 1));
    next.addEventListener('click', () => select(active + 1));
    stage.addEventListener('keydown', event => {
      if (!controller || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = { ArrowLeft: active - 1, ArrowRight: active + 1, Home: 0, End: photos.length - 1 }[event.key];
      if (target === undefined) return;
      event.preventDefault();
      select(target);
    });
    versions.forEach(button => button.addEventListener('click', () => {
      if (!controller) return;
      version = button.dataset.trainingVersion;
      controller.setVersion(version);
      updateControls();
    }));

    // Direct preview links may open this native dialog; catalogue URLs remain intact.
    if (window.location.hash === '#training-gallery') openedFromFragment = open(null);
    window.addEventListener('hashchange', () => {
      if (window.location.hash === '#training-gallery' && !dialog.open) openedFromFragment = open(null);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
