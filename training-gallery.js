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
    const root = document.documentElement;
    const expected = [
      'S53', 'S46', 'S48', 'S42', 'S49', 'S51', 'S40', 'S09', 'S39',
      'S02', 'S03', 'S06', 'S07', 'S21', 'S05', 'S56', 'S57', 'S35',
      'S30', 'S31', 'S33', 'S55', 'S24', 'S10', 'S23', 'S54', 'S36',
      'S41', 'S50', 'S29', 'S04', 'S52', 'S12', 'S47', 'S37', 'S19', 'S16', 'S17'
    ];
    const collection = {
      expected,
      manifest: '/assets/training-monochrome/photos.json',
      sourceRoots: ['/assets/training-monochrome/']
    };
    let origin = null;
    let scrollState = null;
    let session = 0;
    let controller = null;
    let photos = [];
    let active = 0;
    let manifestPromise;
    let scenePromise;
    let openedFromFragment = false;
    let scrubber = null;
    let collectionShelf = null;
    let phase = 'closed';
    let transitions = [];
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    function clearTransitions() {
      transitions.forEach(animation => animation.cancel());
      transitions = [];
      dialog.removeAttribute('data-transition');
      dialog.style.removeProperty('--training-backdrop-opacity');
    }

    function visibleBounds(element) {
      if (!element || !element.isConnected) return null;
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

    async function reveal(bounds) {
      if (reducedMotion.matches || typeof dialog.animate !== 'function' || !bounds) {
        phase = 'open';
        return;
      }
      dialog.dataset.transition = 'opening';
      try {
        transitions.push(dialog.animate([
          { clipPath: inset(bounds) }, { clipPath: 'inset(0px 0px 0px 0px)' }
        ], { duration: 520, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'both' }));
        Array.from(dialog.children).forEach(element => {
          transitions.push(element.animate([{ opacity: 0 }, { opacity: 1 }], {
            duration: 340, delay: 140, easing: 'ease-out', fill: 'both'
          }));
        });
        await Promise.allSettled(transitions.map(animation => animation.finished));
      } catch {
        // The complete native dialog remains usable if animation is unsupported.
      }
      if (phase === 'opening') {
        clearTransitions();
        phase = 'open';
      }
    }

    async function close() {
      if (!dialog.open || phase === 'closing') return;
      phase = 'closing';
      const bounds = visibleBounds(origin);
      const clipPath = getComputedStyle(dialog).clipPath;
      const backdropOpacity = getComputedStyle(dialog, '::backdrop').opacity;
      const content = Array.from(dialog.children).map(element => ({ element, opacity: getComputedStyle(element).opacity }));
      clearTransitions();
      if (reducedMotion.matches || typeof dialog.animate !== 'function') {
        dialog.close();
        return;
      }
      dialog.style.setProperty('--training-backdrop-opacity', backdropOpacity);
      dialog.dataset.transition = 'closing';
      try {
        transitions.push(dialog.animate(bounds ? [
          { clipPath: clipPath === 'none' ? 'inset(0px 0px 0px 0px)' : clipPath }, { clipPath: inset(bounds) }
        ] : [{ opacity: 1 }, { opacity: 0 }], {
          duration: bounds ? 340 : 180, easing: 'cubic-bezier(.55,0,.8,.45)', fill: 'both'
        }));
        content.forEach(({ element, opacity }) => {
          transitions.push(element.animate([{ opacity }, { opacity: 0 }], { duration: 140, fill: 'both' }));
        });
        await Promise.allSettled(transitions.map(animation => animation.finished));
      } catch {
        // Always release the modal and scroll lock, even if a transition fails.
      }
      if (dialog.open && phase === 'closing') dialog.close();
    }

    function sourcePath(value) {
      if (typeof value !== 'string') throw new Error('Missing photo source');
      const url = new URL(value, window.location.href);
      if (url.origin !== window.location.origin || !collection.sourceRoots.some(path => url.pathname.startsWith(path))) {
        throw new Error('Unexpected photo source');
      }
      return url.href;
    }

    function loadManifest() {
      if (!manifestPromise) {
        manifestPromise = fetch(collection.manifest, { credentials: 'same-origin' })
          .then(response => {
            if (!response.ok) throw new Error('Photo collection unavailable');
            return response.json();
          })
          .then(data => {
            if (!Array.isArray(data.photos) || data.photos.length !== collection.expected.length) throw new Error('Unexpected photo collection');
            return collection.expected.map(id => {
              const photo = data.photos.find(item => item.id === id);
              if (!photo || typeof photo.title !== 'string' || typeof photo.alt !== 'string' ||
                  ![photo.width, photo.height].every(value => Number.isFinite(value) && value > 0)) {
                throw new Error('Incomplete photo information');
              }
              return { ...photo, src: sourcePath(photo.src), src_small: photo.src_small ? sourcePath(photo.src_small) : undefined };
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
      if (scrubber) {
        scrubber.value = String(active);
        scrubber.setAttribute('aria-valuetext', `${active + 1} of ${photos.length}: ${photo.title}`);
        scrubber.style.setProperty('--training-progress', `${active / Math.max(1, photos.length - 1) * 100}%`);
      }
      stage.setAttribute('aria-label', `${photo.title}. Use Left and Right Arrow keys to browse.`);
      stage.dataset.activePhoto = photo.id;
      collectionShelf?.setActive(photo.id);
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
      clearTransitions();
      phase = 'closed';
      if (origin && origin.hasAttribute('aria-expanded')) origin.setAttribute('aria-expanded', 'false');
      session += 1;
      if (controller) controller.dispose();
      controller = null;
      stage.querySelectorAll('canvas, .nw-training-fallback, .nw-training-field').forEach(element => element.remove());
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
      if (scrubber) scrubber.disabled = true;
      try {
        if (!scenePromise) scenePromise = import('/training-gallery-scene.js').catch(error => { scenePromise = null; throw error; });
        const [items, module] = await Promise.all([loadManifest(), scenePromise]);
        if (!dialog.open || session !== currentSession) return;
        photos = items;
        active = 0;
        if (!collectionShelf && window.OneJoeCollectionStrip) {
          const shelfContainer = document.createElement('div');
          shelfContainer.className = 'nw-training-collection';
          dialog.querySelector('.nw-training-photos').append(shelfContainer);
          collectionShelf = window.OneJoeCollectionStrip.mount({
            container: shelfContainer,
            id: 'training-photo-collection',
            title: 'Explore the photographs',
            items: photos.map(photo => ({
              id: photo.id, title: photo.title, meta: photo.alt,
              image: photo.src_small || photo.src, href: photo.src, format: 'landscape'
            })),
            activeId: photos[0].id,
            onSelect(item) {
              const number = photos.findIndex(photo => photo.id === item.id);
              if (number < 0) return false;
              select(number);
              stage.scrollIntoView({ block: 'start', behavior: 'instant' });
              stage.focus({ preventScroll: true });
            }
          });
        }
        scrubber = document.createElement('input');
        scrubber.type = 'range';
        scrubber.className = 'nw-training-scrubber';
        scrubber.min = '0';
        scrubber.max = String(photos.length - 1);
        scrubber.step = '1';
        scrubber.value = '0';
        scrubber.disabled = true;
        scrubber.setAttribute('aria-label', 'Browse the photographic collection');
        scrubber.setAttribute('aria-controls', stage.id);
        scrubber.addEventListener('input', () => select(Number(scrubber.value)));
        index.replaceChildren(scrubber);
        const view = await module.createTrainingScene(stage, photos, number => select(number), () => dialog.open && session === currentSession);
        if (!dialog.open || session !== currentSession) { view.dispose(); return; }
        controller = view;
        controller.select(active);
        scrubber.disabled = false;
        loading.hidden = true;
        updateControls();
      } catch {
        if (!dialog.open || session !== currentSession) return;
        loading.textContent = 'The photographs could not be loaded. The full training history is available on this page.';
      } finally {
        if (session === currentSession) stage.setAttribute('aria-busy', 'false');
      }
    }

    function open(anchor) {
      if (dialog.open || phase !== 'closed') return false;
      const position = { x: window.scrollX, y: window.scrollY };
      const bounds = visibleBounds(anchor);
      try { dialog.showModal(); } catch { return false; }
      dialog.scrollTop = 0;
      origin = anchor;
      if (origin && origin.hasAttribute('aria-expanded')) origin.setAttribute('aria-expanded', 'true');
      lockPage(position);
      phase = 'opening';
      reveal(bounds);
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

    dialog.querySelector('[data-training-close]').addEventListener('click', close);
    dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
    dialog.addEventListener('close', cleanUp);
    reducedMotion.addEventListener('change', event => {
      if (event.matches) transitions.forEach(animation => { try { animation.finish(); } catch { /* Already finished. */ } });
    });
    previous.addEventListener('click', () => select(active - 1));
    next.addEventListener('click', () => select(active + 1));
    stage.addEventListener('keydown', event => {
      if (!controller || event.altKey || event.ctrlKey || event.metaKey) return;
      const target = { ArrowLeft: active - 1, ArrowRight: active + 1, Home: 0, End: photos.length - 1 }[event.key];
      if (target === undefined) return;
      event.preventDefault();
      select(target);
    });

    // Direct preview links may open this native dialog; catalogue URLs remain intact.
    if (window.location.hash === '#training-gallery') openedFromFragment = open(null);
    window.addEventListener('hashchange', () => {
      if (window.location.hash === '#training-gallery' && !dialog.open) openedFromFragment = open(null);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
