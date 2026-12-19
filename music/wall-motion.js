/* Shared-perspective music cylinder. The archive remains the source of every card. */
(() => {
  'use strict';

  window.OneJoeMusicWall = function OneJoeMusicWall(viewport, rail, controls = {}) {
    const buttons = Array.from(rail?.querySelectorAll('.music-wall-poster') || []);
    if (!viewport || !rail || !buttons.length) {
      return { reveal() {}, pause() {}, destroy() {} };
    }

    const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
    const wrap = (value, period) => ((value + period / 2) % period + period) % period - period / 2;
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const listeners = [];
    const listen = (node, event, handler, options) => {
      if (!node) return;
      node.addEventListener(event, handler, options);
      listeners.push(() => node.removeEventListener(event, handler, options));
    };
    const originalViewportStyle = viewport.getAttribute('style');
    const originalRailStyle = rail.getAttribute('style');
    const originalViewportTabIndex = viewport.getAttribute('tabindex');
    const originals = buttons.map(button => ({
      style: button.getAttribute('style'),
      tabindex: button.getAttribute('tabindex'),
      hidden: button.getAttribute('aria-hidden')
    }));

    let width = 0;
    let height = 0;
    let rows = 4;
    let columns = Math.ceil(buttons.length / rows);
    let cardWidth = 110;
    let cardHeight = 154;
    let pitch = 118;
    let rowPitch = 162;
    let radius = 680;
    let perspective = 1250;
    let angleStep = .18;
    let visibleAngle = 1.25;
    let verticalLimit = 0;
    let phase = 0;
    let targetPhase = 0;
    let vertical = 0;
    let targetVertical = 0;
    let velocityX = 0;
    let velocityY = 0;
    let focusIndex = Math.max(0, buttons.findIndex(button => button.getAttribute('aria-current') === 'true'));
    let drag = null;
    let clickBlockedUntil = 0;
    let raf = 0;
    let previousTime = 0;
    let paused = false;
    let onscreen = true;
    let destroyed = false;

    viewport.style.touchAction = 'pan-y';
    viewport.style.overflow = 'hidden';
    viewport.style.perspectiveOrigin = '50% 50%';
    viewport.style.perspective = 'var(--wall-perspective)';
    if (!viewport.hasAttribute('tabindex')) viewport.tabIndex = 0;
    rail.style.position = 'relative';
    rail.style.width = '100%';
    rail.style.height = '100%';
    rail.style.transformStyle = 'preserve-3d';
    buttons.forEach(button => {
      button.style.position = 'absolute';
      button.style.left = '50%';
      button.style.top = '50%';
      button.style.width = 'var(--wall-card-width)';
      button.style.height = 'var(--wall-card-height)';
      button.style.marginLeft = 'calc(var(--wall-card-width) / -2)';
      button.style.marginTop = 'calc(var(--wall-card-height) / -2)';
      button.style.transformOrigin = '50% 50%';
      button.style.backfaceVisibility = 'hidden';
    });

    function draw() {
      if (!width || destroyed) return;
      buttons.forEach((button, index) => {
        const column = Math.floor(index / rows);
        const row = index % rows;
        // Wrapping happens outside the visible arc. There are no cloned buttons.
        const theta = wrap(column - phase, columns) * angleStep;
        const x = radius * Math.sin(theta);
        const z = radius * (Math.cos(theta) - 1);
        const y = (row - (rows - 1) / 2) * rowPitch + vertical;
        const visible = Math.abs(theta) <= visibleAngle;
        const focusable = index === focusIndex;
        button.style.transform = `translate3d(${x.toFixed(2)}px,${y.toFixed(2)}px,${z.toFixed(2)}px) rotateY(${theta.toFixed(5)}rad)`;
        button.style.visibility = visible || focusable ? 'visible' : 'hidden';
        button.style.opacity = visible ? '1' : '0';
        button.style.pointerEvents = visible ? 'auto' : 'none';
        button.tabIndex = focusable ? 0 : -1;
        // A pending keyboard target stays focusable while it moves into view.
        if (visible || focusable) button.removeAttribute('aria-hidden');
        else button.setAttribute('aria-hidden', 'true');
      });
    }

    function cancelFrame() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      previousTime = 0;
      delete viewport.dataset.moving;
    }

    function requestFrame() {
      if (!raf && !paused && onscreen && !destroyed) raf = requestAnimationFrame(tick);
    }

    function tick(time) {
      raf = 0;
      const elapsed = previousTime ? clamp(time - previousTime, 1, 40) : 16.67;
      previousTime = time;
      if (!drag?.active && !motion.matches) {
        targetPhase += velocityX * elapsed;
        const nextY = targetVertical + velocityY * elapsed;
        targetVertical = clamp(nextY, -verticalLimit, verticalLimit);
        if (nextY !== targetVertical) velocityY = 0;
        const damping = Math.exp(-elapsed / 225);
        velocityX *= damping;
        velocityY *= damping;
      }
      if (Math.abs(velocityX) < .000025) velocityX = 0;
      if (Math.abs(velocityY) < .003) velocityY = 0;
      const follow = motion.matches ? 1 : 1 - Math.exp(-elapsed / (drag?.active ? 38 : 90));
      phase += (targetPhase - phase) * follow;
      vertical += (targetVertical - vertical) * follow;
      if (Math.abs(targetPhase - phase) < .0005) phase = targetPhase;
      if (Math.abs(targetVertical - vertical) < .04) vertical = targetVertical;
      draw();
      const moving = phase !== targetPhase || vertical !== targetVertical || (!drag?.active && (velocityX !== 0 || velocityY !== 0));
      if (moving) {
        viewport.dataset.moving = 'true';
        requestFrame();
      } else {
        // Bound the numbers after long browsing sessions without changing the view.
        if (!drag) phase = targetPhase = wrap(phase, columns);
        previousTime = 0;
        delete viewport.dataset.moving;
      }
    }

    function reveal(button, instant = false) {
      const index = buttons.indexOf(button);
      if (index < 0 || destroyed) return;
      focusIndex = index;
      velocityX = velocityY = 0;
      targetPhase += wrap(Math.floor(index / rows) - targetPhase, columns);
      targetVertical = clamp(-((index % rows) - (rows - 1) / 2) * rowPitch, -verticalLimit, verticalLimit);
      if (instant || motion.matches || paused || !onscreen) {
        phase = targetPhase;
        vertical = targetVertical;
        draw();
      } else {
        // Apply the new roving tabindex before a caller attempts button.focus().
        draw();
        requestFrame();
      }
    }

    function measure() {
      if (destroyed) return;
      const nextWidth = viewport.clientWidth;
      const nextHeight = viewport.clientHeight;
      if (!nextWidth || !nextHeight) return;
      const nextRows = nextWidth <= 760 ? 3 : 4;
      const rowsChanged = nextRows !== rows;
      width = nextWidth;
      height = nextHeight;
      rows = nextRows;
      columns = Math.ceil(buttons.length / rows);
      cardWidth = width <= 760 ? clamp(width / 3.15, 106, 150) : clamp(width / 7, 130, 190);
      cardHeight = width <= 760 ? Math.min(cardWidth * 1.25, (height - 30) / rows) : cardWidth * .98;
      const gap = clamp(cardWidth * .065, 7, 11);
      pitch = cardWidth + gap;
      rowPitch = cardHeight + gap;
      radius = width * .68;
      perspective = width * 1.25;
      angleStep = 2 * Math.asin(Math.min(.95, pitch / (2 * radius)));
      // Stop before the cylinder turns back into itself in projection.
      visibleAngle = Math.acos(radius / (radius + perspective)) + angleStep * .42;
      verticalLimit = Math.max(0, (rows * cardHeight + (rows - 1) * gap - height) / 2 + 12);
      viewport.style.setProperty('--wall-card-width', `${cardWidth.toFixed(2)}px`);
      viewport.style.setProperty('--wall-card-height', `${cardHeight.toFixed(2)}px`);
      viewport.style.setProperty('--wall-perspective', `${perspective.toFixed(2)}px`);
      viewport.style.setProperty('--wall-radius', `${radius.toFixed(2)}px`);
      viewport.dataset.wallRows = String(rows);
      if (rowsChanged) {
        phase = targetPhase = Math.floor(focusIndex / rows);
        vertical = targetVertical = 0;
        velocityX = velocityY = 0;
      }
      vertical = clamp(vertical, -verticalLimit, verticalLimit);
      targetVertical = clamp(targetVertical, -verticalLimit, verticalLimit);
      draw();
    }

    function endDrag(cancelled = false) {
      if (!drag) return;
      const wasActive = drag.active;
      if (viewport.hasPointerCapture?.(drag.id)) viewport.releasePointerCapture(drag.id);
      if (wasActive) {
        clickBlockedUntil = performance.now() + 450;
        // A held pointer should not fling using an old movement sample.
        if (cancelled || motion.matches || performance.now() - drag.lastTime > 110) velocityX = velocityY = 0;
      } else velocityX = velocityY = 0;
      drag = null;
      delete viewport.dataset.dragging;
      if (wasActive && !cancelled) requestFrame();
    }

    // A transformed side poster can paint behind the rail's own hit plane.
    // Resolve the visible card once, before focus or scrolling can move it.
    function posterAt(event) {
      const direct = event.target.closest('.music-wall-poster');
      if (direct && buttons.includes(direct)) return direct;
      let best = null;
      let distance = Infinity;
      for (const button of buttons) {
        if (button.style.pointerEvents === 'none') continue;
        const rect = button.getBoundingClientRect();
        const dx = event.clientX - rect.left - rect.width / 2;
        const dy = event.clientY - rect.top - rect.height / 2;
        if (!rect.width || !rect.height || Math.abs(dx) > rect.width / 2 || Math.abs(dy) > rect.height / 2) continue;
        const score = Math.hypot(dx / rect.width, dy / rect.height);
        if (score < distance) { best = button; distance = score; }
      }
      return best;
    }

    listen(viewport, 'pointerdown', event => {
      if (paused || !event.isPrimary || (event.pointerType !== 'touch' && event.button !== 0)) return;
      if (event.target.closest('a,input,select,textarea,[contenteditable="true"]')) return;
      clickBlockedUntil = 0;
      velocityX = velocityY = 0;
      targetPhase = phase;
      targetVertical = vertical;
      drag = {
        poster: posterAt(event), tolerance: event.pointerType === 'touch' ? 12 : 7,
        id: event.pointerId, touch: event.pointerType === 'touch', active: false,
        x: event.clientX, y: event.clientY, startPhase: phase, startVertical: vertical,
        lastX: event.clientX, lastY: event.clientY, lastTime: performance.now()
      };
    });

    listen(window, 'pointermove', event => {
      if (!drag || event.pointerId !== drag.id || paused) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.active) {
        if (Math.hypot(dx, dy) < drag.tolerance) return;
        if (drag.touch && Math.abs(dy) > Math.abs(dx)) {
          // Let the browser continue the page's normal vertical touch scroll.
          endDrag(true);
          return;
        }
        drag.active = true;
        viewport.setPointerCapture?.(drag.id);
        viewport.dataset.dragging = 'true';
      }
      if (event.cancelable) event.preventDefault();
      const now = performance.now();
      const elapsed = Math.max(8, now - drag.lastTime);
      targetPhase = drag.startPhase - dx / pitch;
      targetVertical = drag.touch ? drag.startVertical : clamp(drag.startVertical + dy, -verticalLimit, verticalLimit);
      velocityX = motion.matches ? 0 : velocityX * .35 + clamp(-(event.clientX - drag.lastX) / pitch / elapsed, -.025, .025) * .65;
      velocityY = motion.matches || drag.touch ? 0 : velocityY * .35 + clamp((event.clientY - drag.lastY) / elapsed, -2.5, 2.5) * .65;
      drag.lastX = event.clientX;
      drag.lastY = event.clientY;
      drag.lastTime = now;
      requestFrame();
    }, { passive: false });

    listen(window, 'pointerup', event => {
      if (event.pointerId !== drag?.id) return;
      const { poster, active, x, y, tolerance } = drag;
      endDrag();
      if (active || paused || !poster || Math.hypot(event.clientX - x, event.clientY - y) >= tolerance) return;
      // Use the existing player within this user gesture. Ignore the subsequent
      // compatibility click, but keep keyboard and assistive clicks available.
      clickBlockedUntil = performance.now() + 450;
      focusIndex = buttons.indexOf(poster);
      poster.click();
    });
    listen(window, 'pointercancel', event => { if (event.pointerId === drag?.id) endDrag(true); });
    listen(viewport, 'dragstart', event => event.preventDefault());
    listen(viewport, 'click', event => {
      if (event.detail !== 0 && performance.now() < clickBlockedUntil) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);

    listen(viewport, 'wheel', event => {
      if (paused || drag || event.ctrlKey || event.metaKey) return;
      if (!event.shiftKey && Math.abs(event.deltaX) <= Math.abs(event.deltaY)) return;
      const units = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? width : 1;
      const amount = (event.shiftKey && Math.abs(event.deltaY) > Math.abs(event.deltaX) ? event.deltaY : event.deltaX) * units;
      if (!amount) return;
      event.preventDefault();
      velocityX = velocityY = 0;
      targetPhase += amount / pitch;
      if (motion.matches) { phase = targetPhase; draw(); }
      else requestFrame();
    }, { passive: false });

    function nudge(direction) {
      if (paused) return;
      velocityX = velocityY = 0;
      targetPhase += direction * Math.max(1, Math.round(width / pitch * .48));
      if (motion.matches) { phase = targetPhase; draw(); }
      else requestFrame();
    }
    listen(controls.back, 'click', () => nudge(-1));
    listen(controls.next, 'click', () => nudge(1));
    listen(rail, 'focusin', event => {
      const button = event.target.closest('.music-wall-poster');
      if (!button || !buttons.includes(button)) return;
      if (drag || paused || buttons.indexOf(button) === focusIndex) {
        // Pointer focus must not start recentering underneath a click or drag.
        focusIndex = buttons.indexOf(button);
        draw();
      } else reveal(button);
    });
    listen(viewport, 'keydown', event => {
      if (paused || event.altKey || event.ctrlKey || event.metaKey) return;
      let index = buttons.indexOf(event.target.closest('.music-wall-poster'));
      if (index < 0) index = focusIndex;
      const row = index % rows;
      const column = Math.floor(index / rows);
      let next;
      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
        const direction = event.key === 'ArrowRight' ? 1 : -1;
        const nextColumn = (column + direction + columns) % columns;
        next = Math.min(nextColumn * rows + row, buttons.length - 1);
      } else if (event.key === 'ArrowDown') next = Math.min(column * rows + (row + 1) % rows, buttons.length - 1);
      else if (event.key === 'ArrowUp') next = Math.min(column * rows + (row - 1 + rows) % rows, buttons.length - 1);
      else if (event.key === 'Home') next = 0;
      else if (event.key === 'End') next = buttons.length - 1;
      else return;
      event.preventDefault();
      reveal(buttons[next]);
      buttons[next].focus({ preventScroll: true });
    });

    function pause(value) {
      paused = Boolean(value);
      if (paused) {
        endDrag(true);
        velocityX = velocityY = 0;
        targetPhase = phase;
        targetVertical = vertical;
        cancelFrame();
      } else {
        measure();
        draw();
      }
    }

    listen(motion, 'change', () => {
      velocityX = velocityY = 0;
      phase = targetPhase;
      vertical = targetVertical;
      cancelFrame();
      draw();
    });
    const resizeObserver = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    resizeObserver?.observe(viewport);
    if (!resizeObserver) listen(window, 'resize', measure, { passive: true });
    const intersectionObserver = typeof IntersectionObserver === 'function' ? new IntersectionObserver(entries => {
      onscreen = entries[0]?.isIntersecting !== false;
      if (!onscreen) {
        endDrag(true);
        velocityX = velocityY = 0;
        targetPhase = phase;
        targetVertical = vertical;
        cancelFrame();
      } else measure();
    }, { rootMargin: '80px' }) : null;
    intersectionObserver?.observe(viewport);

    function restoreAttribute(node, name, value) {
      if (value === null) node.removeAttribute(name);
      else node.setAttribute(name, value);
    }
    function destroy() {
      if (destroyed) return;
      endDrag(true);
      destroyed = true;
      cancelFrame();
      listeners.forEach(remove => remove());
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      restoreAttribute(viewport, 'style', originalViewportStyle);
      restoreAttribute(rail, 'style', originalRailStyle);
      restoreAttribute(viewport, 'tabindex', originalViewportTabIndex);
      delete viewport.dataset.dragging;
      delete viewport.dataset.wallRows;
      buttons.forEach((button, index) => {
        restoreAttribute(button, 'style', originals[index].style);
        restoreAttribute(button, 'tabindex', originals[index].tabindex);
        restoreAttribute(button, 'aria-hidden', originals[index].hidden);
      });
    }

    measure();
    reveal(buttons[focusIndex], true);
    return { reveal, pause, destroy };
  };
})();
