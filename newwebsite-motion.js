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

    function readData(id, key = 'id') {
      const element = document.getElementById(id);
      if (!element) return [];
      try {
        const data = JSON.parse(element.textContent);
        return Array.isArray(data) ? data.filter(item => item && typeof item[key] === 'string') : [];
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

    // Catalogue anchors remain the fallback and retain modified-click behavior.
    const dialog = document.querySelector('.nw-project-dialog');
    const projects = readData('nw-project-data');
    if (dialog && typeof dialog.showModal === 'function' && projects.length) {
      const byId = new Map(projects.map(project => [project.id, project]));
      const media = dialog.querySelector('[data-project-media]');
      const playlist = dialog.querySelector('[data-project-playlist]');
      let collection = null;
      let selectedVideoId = null;
      let videoRecords = new Map();
      let origin = null;
      let scrollState = null;
      let activeVideo = null;

      function isVideoId(value) {
        return typeof value === 'string' && /^[A-Za-z0-9_-]{11}$/.test(value);
      }

      function stopActiveVideo() {
        if (!activeVideo) return;
        const previous = activeVideo;
        activeVideo = null;
        previous.reset();
      }

      // Every player, including the featured film, shares this one playback slot.
      function playVideo(video, container, reset) {
        if (!isVideoId(video.videoId)) return;
        stopActiveVideo();
        const frame = document.createElement('iframe');
        frame.src = `https://www.youtube-nocookie.com/embed/${video.videoId}?autoplay=1&rel=0&playsinline=1`;
        frame.title = `${video.title || 'Project'} – video`;
        frame.allow = 'accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share';
        frame.allowFullscreen = true;
        frame.referrerPolicy = 'strict-origin-when-cross-origin';
        frame.width = '1280';
        frame.height = '720';
        const stage = document.createElement('div');
        stage.className = 'nw-video-frame';
        stage.append(frame);
        activeVideo = { reset };
        if (container === media) {
          stage.classList.add('nw-main-video-frame');
          if (Number.isFinite(video.width) && video.width > 0 && Number.isFinite(video.height) && video.height > 0) {
            stage.style.aspectRatio = `${video.width} / ${video.height}`;
          }
          const stop = document.createElement('button');
          stop.type = 'button';
          stop.className = 'nw-play-video';
          stop.textContent = 'Stop video';
          stop.setAttribute('aria-label', `Stop ${video.title || 'video'}`);
          stop.addEventListener('click', () => {
            stopActiveVideo();
            const play = media.querySelector('.nw-play-video');
            if (play) play.focus({ preventScroll: true });
          });
          container.replaceChildren(stage, stop);
        } else {
          container.replaceChildren(stage);
        }
        frame.focus({ preventScroll: true });
      }

      function videoControl(video, container, reset, className) {
        const external = video.embeddable === false;
        const control = document.createElement(external ? 'a' : 'button');
        control.className = className;
        if (className !== 'nw-playlist-play') {
          const label = document.createElement('span');
          label.textContent = external ? 'Watch on YouTube ↗' : 'Play video';
          control.append(label);
        }
        if (external) {
          control.href = `https://www.youtube.com/watch?v=${video.videoId}`;
          control.target = '_blank';
          control.rel = 'noopener noreferrer';
          control.setAttribute('aria-label', `Watch ${video.title || 'video'} on YouTube (opens in a new tab)`);
          control.addEventListener('click', stopActiveVideo);
        } else {
          control.type = 'button';
          control.setAttribute('aria-label', `Play ${video.title || 'video'}`);
          control.addEventListener('click', () => playVideo(video, container, reset));
        }
        return control;
      }

      const playlistVideos = readData('nw-brand-playlist-data', 'videoId').filter(video => isVideoId(video.videoId));
      const featuredByVideo = new Map(projects.map(project => [project.videoId, project]));
      function selectFilm(video, focus = true) {
        const original = featuredByVideo.get(video.videoId);
        const record = videoRecords.get(video.videoId);
        const project = original || {
          title: record?.displayTitle || video.title,
          category: record?.categories?.join(' / ') || 'Creative Brand Advertising Projects',
          description: record?.description || '',
          href: record?.url || `https://www.youtube.com/watch?v=${video.videoId}`,
          cta: 'Original video ↗',
          image: featuredByVideo.get(video.videoId)?.image || `/assets/media-thumbnails/${video.videoId}.webp`,
          alt: `${video.title} – original video thumbnail`,
          videoId: video.videoId,
          videoMode: video.embeddable === false ? 'external' : 'inline',
          links: record?.additionalSources || []
        };
        fillDialog(project);
        if (focus) {
          dialog.scrollTo({ top: 0, behavior: 'auto' });
          const heading = dialog.querySelector('[data-project-title]');
          heading.tabIndex = -1;
          heading.focus({ preventScroll: true });
        }
      }
      if (playlist && playlistVideos.length && window.OneJoeCollectionStrip) {
        // The 60-film brand collection retains its supplied order and source links.
        playlist.replaceChildren();
        playlist.classList.add('nw-project-collection-host');
        collection = window.OneJoeCollectionStrip.mount({
          container: playlist, id: 'brand-film-collection', title: 'More brand films.',
          items: playlistVideos.map(video => ({
            id: video.videoId, title: video.title, image: featuredByVideo.get(video.videoId)?.image || `/assets/media-thumbnails/${video.videoId}.webp`,
            format: 'landscape', href: `https://www.youtube.com/watch?v=${video.videoId}`,
            meta: 'Creative Brand Advertising Projects', video
          })),
          onSelect: item => selectFilm(item.video),
          archiveHref: '/video-campaigns/', archiveLabel: 'Explore all campaigns & video productions ↗'
        });
        const source = document.createElement('a');
        source.href = 'https://www.youtube.com/playlist?list=PLA_K3WfiOwlcblEA_biSc1_CWyohy_d9h';
        source.target = '_blank'; source.rel = 'noopener noreferrer';
        source.textContent = 'Original brand playlist ↗';
        collection.element.querySelector('.oj-collection-footer').prepend(source);
        fetch('/video-campaigns/videos.json').then(response => {
          if (!response.ok) throw new Error('Catalogue unavailable');
          return response.json();
        }).then(data => {
          videoRecords = new Map((data.videos || []).map(record => [record.videoId, record]));
          if (dialog.open && selectedVideoId && !featuredByVideo.has(selectedVideoId) && !activeVideo) {
            const video = playlistVideos.find(item => item.videoId === selectedVideoId);
            if (video) selectFilm(video, false);
          }
        }).catch(() => { /* The embedded playlist remains fully usable offline. */ });
      } else if (playlist) {
        playlist.hidden = true;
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
        if (scrollbar) {
          const padding = parseFloat(getComputedStyle(body).paddingRight) || 0;
          body.style.setProperty('padding-right', `${padding + scrollbar}px`);
        }
        body.style.setProperty('overflow', 'hidden');
        root.classList.add('nw-dialog-open');
      }

      function cleanUpDialog() {
        stopActiveVideo();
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

      function renderProjectMedia(project) {
        if (!media) return;
        media.replaceChildren();
        const source = safeURL(project.image);
        if (source) {
          const image = document.createElement('img');
          image.src = source;
          image.alt = project.alt || '';
          image.decoding = 'async';
          image.className = 'nw-dialog-image';
          if (Number.isFinite(project.width) && project.width > 0 && Number.isFinite(project.height) && project.height > 0) {
            image.width = project.width;
            image.height = project.height;
          }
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
        if (isVideoId(project.videoId)) {
          const video = { ...project, embeddable: project.videoMode === 'external' ? false : null };
          media.append(videoControl(video, media, () => renderProjectMedia(project), 'nw-play-video'));
        }
      }

      function fillDialog(project) {
        dialog.dataset.panelItem=project.videoId||project.id;
        stopActiveVideo();
        setText(dialog, '[data-project-title]', project.title);
        setText(dialog, '[data-project-category]', project.category);
        setText(dialog, '[data-project-description]', project.description);
        const role = setText(dialog, '[data-project-role]', project.role);
        if (role) role.hidden = !project.role;
        const link = dialog.querySelector('[data-project-link]');
        const href = safeURL(project.href);
        if (link) link.hidden = !href || new URL(href, location.href).pathname === '/video-campaigns/';
        if (link && href) {
          link.setAttribute('href', href);
          link.textContent = project.cta || 'Explore the project';
        }
        let sources = dialog.querySelector('.nw-project-source-links');
        if (!sources) {
          sources = document.createElement('div');
          sources.className = 'nw-project-source-links';
          dialog.querySelector('.nw-dialog-info').append(sources);
        }
        sources.replaceChildren();
        (project.links || []).forEach(item => {
          const url = safeURL(item.url);
          if (!url) return;
          const anchor = document.createElement('a');
          anchor.href = url; anchor.textContent = item.label || url;
          anchor.target = '_blank'; anchor.rel = 'noopener noreferrer';
          sources.append(anchor);
        });
        selectedVideoId = project.videoId;
        collection?.setActive(selectedVideoId);
        renderProjectMedia(project);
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
          collection?.setActive(project.videoId);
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
