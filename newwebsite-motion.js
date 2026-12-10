/* Progressive enhancement: artwork, category links and catalogues also work without JS. */
(() => {
  'use strict';

  function init() {
    const root = document.documentElement;
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const runningAnimations = new Set();
    let reducedMotion = motionQuery.matches;
    let resetHero = () => {};

    function listenToQuery(query, listener) {
      if (query.addEventListener) query.addEventListener('change', listener);
      else if (query.addListener) query.addListener(listener);
    }

    function updateMotionPreference() {
      reducedMotion = motionQuery.matches;
      root.classList.toggle('nw-reduced-motion', reducedMotion);
      if (reducedMotion) {
        runningAnimations.forEach(animation => animation.cancel());
        runningAnimations.clear();
        resetHero();
      }
    }

    function animate(element, frames, options) {
      if (reducedMotion || typeof element.animate !== 'function') return;
      const animation = element.animate(frames, options);
      runningAnimations.add(animation);
      animation.finished.then(
        () => runningAnimations.delete(animation),
        () => runningAnimations.delete(animation)
      );
      return animation;
    }

    listenToQuery(motionQuery, updateMotionPreference);
    updateMotionPreference();

    function readData(id) {
      const element = document.getElementById(id);
      if (!element) return [];
      try {
        const data = JSON.parse(element.textContent);
        return Array.isArray(data) ? data.filter(item => item && typeof item.id === 'string') : [];
      } catch {
        return [];
      }
    }

    function safeURL(value) {
      if (typeof value !== 'string' || !value.trim()) return null;
      try {
        const url = new URL(value, document.baseURI);
        return ['https:', 'http:'].includes(url.protocol) ? value : null;
      } catch {
        return null;
      }
    }

    function setText(container, selector, value) {
      const element = container.querySelector(selector);
      if (element) element.textContent = typeof value === 'string' ? value : '';
      return element;
    }

    // The photograph stays still. Only the decorative sketch inherits these offsets.
    const heroMedia = document.querySelector('.nw-hero-media');
    if (heroMedia) {
      let heroVisible = !('IntersectionObserver' in window);
      let frame = 0;
      let pointerX = 0;
      let pointerY = 0;
      let entered = false;
      const heroAnimations = new Set();

      resetHero = () => {
        if (frame) cancelAnimationFrame(frame);
        frame = 0;
        heroMedia.style.setProperty('--pointer-x', '0px');
        heroMedia.style.setProperty('--pointer-y', '0px');
      };

      function enterHero() {
        if (entered) return;
        entered = true;
        heroMedia.classList.add('nw-entered');
        heroMedia.querySelectorAll('.nw-sketch path').forEach((path, index) => {
          if (typeof path.getTotalLength !== 'function') return;
          let length = 0;
          try { length = path.getTotalLength(); } catch { return; }
          if (!length) return;
          const animation = animate(path, [
            { strokeDasharray: String(length), strokeDashoffset: length },
            { strokeDasharray: String(length), strokeDashoffset: 0 }
          ], {
            duration: 900,
            delay: Math.min(index * 65, 325),
            easing: 'cubic-bezier(.2,.75,.2,1)',
            fill: 'backwards'
          });
          if (animation) {
            heroAnimations.add(animation);
            animation.finished.then(
              () => heroAnimations.delete(animation),
              () => heroAnimations.delete(animation)
            );
          }
        });
      }

      heroMedia.addEventListener('pointermove', event => {
        if (reducedMotion || !finePointerQuery.matches || !heroVisible || event.pointerType === 'touch') return;
        const rect = heroMedia.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        pointerX = Math.max(-10, Math.min(10, ((event.clientX - rect.left) / rect.width - .5) * 20));
        pointerY = Math.max(-10, Math.min(10, ((event.clientY - rect.top) / rect.height - .5) * 20));
        if (!frame) {
          frame = requestAnimationFrame(() => {
            frame = 0;
            heroMedia.style.setProperty('--pointer-x', `${pointerX.toFixed(2)}px`);
            heroMedia.style.setProperty('--pointer-y', `${pointerY.toFixed(2)}px`);
          });
        }
      }, { passive: true });
      heroMedia.addEventListener('pointerleave', resetHero);
      window.addEventListener('blur', resetHero);
      listenToQuery(finePointerQuery, () => { if (!finePointerQuery.matches) resetHero(); });

      if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(entries => {
          heroVisible = entries[0].isIntersecting;
          if (heroVisible) {
            enterHero();
            if (!reducedMotion) heroAnimations.forEach(animation => {
              if (animation.playState === 'paused') animation.play();
            });
          } else {
            resetHero();
            heroAnimations.forEach(animation => {
              if (animation.playState === 'running') animation.pause();
            });
          }
        }, { threshold: 0 });
        observer.observe(heroMedia);
      } else {
        enterHero();
      }
    }

    // Nothing starts hidden, so unsupported browsers retain all content.
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          observer.unobserve(entry.target);
          animate(entry.target, [
            { opacity: .7, transform: 'translateY(18px)' },
            { opacity: 1, transform: 'translateY(0)' }
          ], { duration: 600, easing: 'cubic-bezier(.2,.75,.2,1)' });
        });
      }, { threshold: .12 });
      document.querySelectorAll('.nw-reveal').forEach(element => observer.observe(element));
    }

    // Desktop SVG links and touch controls share the same selected category.
    const map = document.querySelector('.nw-map');
    const signals = readData('nw-signal-data');
    if (map && signals.length) {
      const byId = new Map(signals.map(signal => [signal.id, signal]));
      map.querySelectorAll('a[data-signal-mobile]').forEach(anchor => {
        const id = anchor.dataset.signalMobile;
        if (!byId.has(id)) return;
        const button = document.createElement('button');
        button.type = 'button';
        button.dataset.signal = id;
        button.className = anchor.className;
        button.textContent = anchor.textContent;
        button.setAttribute('aria-pressed', 'false');
        if (anchor.hasAttribute('aria-label')) button.setAttribute('aria-label', anchor.getAttribute('aria-label'));
        anchor.replaceWith(button);
      });
      const nodes = [...map.querySelectorAll('[data-signal]')];
      const preview = map.querySelector('.nw-signal-preview');
      let activeId = null;

      function selectSignal(id) {
        const signal = byId.get(id);
        if (!signal || id === activeId) return;
        activeId = id;
        nodes.forEach(node => {
          const active = node.dataset.signal === id;
          node.classList.toggle('nw-active', active);
          if (node.tagName.toLowerCase() === 'button') node.setAttribute('aria-pressed', String(active));
        });
        map.setAttribute('data-active-signal', id);
        if (!preview) return;
        preview.setAttribute('data-signal-key', id);
        setText(preview, '[data-signal-title]', signal.title);
        setText(preview, '[data-signal-description]', signal.description);
        const image = preview.querySelector('[data-signal-image]');
        const source = safeURL(signal.image);
        if (image) {
          image.hidden = !source;
          if (source) image.setAttribute('src', source);
          image.setAttribute('alt', signal.alt || '');
        }
        const link = preview.querySelector('[data-signal-link]');
        const href = safeURL(signal.href);
        if (link && href) {
          link.setAttribute('href', href);
          if (signal.cta) link.textContent = signal.cta;
        }
      }

      nodes.forEach(node => {
        node.addEventListener('pointerenter', event => {
          if (event.pointerType !== 'touch') selectSignal(node.dataset.signal);
        });
        node.addEventListener('focus', () => selectSignal(node.dataset.signal));
        if (node.tagName.toLowerCase() === 'button') {
          node.addEventListener('click', () => selectSignal(node.dataset.signal));
        }
      });
      const initial = nodes.find(node => node.classList.contains('nw-active'));
      selectSignal(initial ? initial.dataset.signal : signals[0].id);
    }

    // Catalogue anchors remain the fallback and retain modified-click behavior.
    const dialog = document.querySelector('.nw-project-dialog');
    const projects = readData('nw-project-data');
    if (dialog && typeof dialog.showModal === 'function' && projects.length) {
      const byId = new Map(projects.map(project => [project.id, project]));
      const media = dialog.querySelector('[data-project-media]');
      let origin = null;
      let scrollState = null;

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
        if (scrollbar) {
          const padding = parseFloat(getComputedStyle(body).paddingRight) || 0;
          body.style.setProperty('padding-right', `${padding + scrollbar}px`);
        }
        body.style.setProperty('overflow', 'hidden');
        root.classList.add('nw-dialog-open');
      }

      function cleanUpDialog() {
        if (media) media.replaceChildren();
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
      }

      function fillDialog(project) {
        setText(dialog, '[data-project-title]', project.title);
        setText(dialog, '[data-project-category]', project.category);
        setText(dialog, '[data-project-description]', project.description);
        const role = setText(dialog, '[data-project-role]', project.role);
        if (role) role.hidden = !project.role;
        const link = dialog.querySelector('[data-project-link]');
        const href = safeURL(project.href);
        if (link && href) {
          link.setAttribute('href', href);
          link.textContent = project.cta || 'Explore the project';
        }
        if (!media) return;
        media.replaceChildren();
        const source = safeURL(project.image);
        if (source) {
          const image = document.createElement('img');
          image.src = source;
          image.alt = project.alt || '';
          image.decoding = 'async';
          image.className = 'nw-dialog-image';
          media.append(image);
        }
        if (Array.isArray(project.images)) {
          project.images.forEach(detail => {
            const source = detail && safeURL(detail.src);
            if (!source) return;
            const image = document.createElement('img');
            image.src = source;
            image.alt = typeof detail.alt === 'string' ? detail.alt : '';
            image.decoding = 'async';
            image.loading = 'lazy';
            image.className = 'nw-dialog-image nw-dialog-detail';
            media.append(image);
          });
        }
        if (typeof project.videoId === 'string' && /^[A-Za-z0-9_-]{11}$/.test(project.videoId)) {
          if (project.videoMode === 'external') {
            const watch = document.createElement('a');
            watch.className = 'nw-play-video';
            watch.href = `https://www.youtube.com/watch?v=${project.videoId}`;
            watch.target = '_blank';
            watch.rel = 'noopener noreferrer';
            watch.textContent = 'Watch on YouTube ↗';
            media.append(watch);
            return;
          }
          const play = document.createElement('button');
          play.type = 'button';
          play.className = 'nw-play-video';
          play.textContent = 'Play video';
          play.addEventListener('click', () => {
            const frame = document.createElement('iframe');
            frame.src = `https://www.youtube-nocookie.com/embed/${project.videoId}?autoplay=1&rel=0&playsinline=1`;
            frame.title = `${project.title || 'Project'} – video`;
            frame.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share';
            frame.allowFullscreen = true;
            frame.referrerPolicy = 'strict-origin-when-cross-origin';
            frame.width = '1280';
            frame.height = '720';
            const stage = document.createElement('div');
            stage.className = 'nw-video-frame';
            stage.append(frame);
            media.replaceChildren(stage);
            frame.focus();
          }, { once: true });
          media.append(play);
        }
      }

      document.addEventListener('click', event => {
        if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const anchor = event.target instanceof Element ? event.target.closest('a[data-project]') : null;
        if (!anchor || anchor.hasAttribute('download') || (anchor.target && anchor.target !== '_self')) return;
        const project = byId.get(anchor.dataset.project);
        if (!project || dialog.open) return;
        const position = { x: window.scrollX, y: window.scrollY };
        fillDialog(project);
        try {
          dialog.showModal();
          dialog.scrollTop = 0;
        } catch {
          if (media) media.replaceChildren();
          return;
        }
        event.preventDefault();
        origin = anchor;
        lockPage(position);
      });

      dialog.querySelectorAll('.nw-dialog-close').forEach(button => {
        button.addEventListener('click', event => {
          event.preventDefault();
          dialog.close();
        });
      });
      dialog.addEventListener('click', event => {
        if (event.target !== dialog) return;
        const bounds = dialog.getBoundingClientRect();
        const outside = event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom;
        if (outside) dialog.close();
      });
      dialog.addEventListener('close', cleanUpDialog);
    }

    const menuToggle = document.querySelector('[data-menu-toggle]');
    if (menuToggle) {
      const navigation = document.getElementById(menuToggle.getAttribute('aria-controls') || 'nw-navigation');
      const header = menuToggle.closest('.site-header') || menuToggle.parentElement;
      if (navigation && header) {
        header.classList.add('nw-menu-ready');
        menuToggle.setAttribute('aria-expanded', 'false');

        function setMenu(open, returnFocus = false) {
          menuToggle.setAttribute('aria-expanded', String(open));
          header.classList.toggle('nw-menu-open', open);
          if (returnFocus) menuToggle.focus({ preventScroll: true });
        }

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
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, { once: true });
  else init();
})();
