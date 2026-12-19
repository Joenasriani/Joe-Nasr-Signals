/* A finite photographic field. Native images and WebGL use the same world. */
import { trainingLayout, focusFrames, selectionOffset, nearestFrame, interpolateFrames } from './training-gallery-layout.js';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const DECODE_LIMIT = 22;
const TEXTURE_LIMIT = 18;
const LOAD_CONCURRENCY = 3;

async function webglView(stage, isCurrent, onContextLost) {
  let renderer;
  let geometry;
  let canvas;
  let disposed = false;
  const records = new Map();
  function dispose() {
    if (disposed) return;
    disposed = true;
    if (canvas) canvas.removeEventListener('webglcontextlost', lost);
    records.forEach(record => { record.material.dispose(); record.texture.dispose(); });
    records.clear();
    if (geometry) geometry.dispose();
    if (renderer) { renderer.dispose(); renderer.forceContextLoss(); }
    if (canvas) canvas.remove();
  }
  function lost(event) {
    event.preventDefault();
    canvas.hidden = true;
    onContextLost();
  }
  try {
    const THREE = await import('/assets/vendor/three/three.module.js');
    if (!isCurrent()) return null;
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.toneMappingExposure = 1;
    renderer.setClearColor(0x11171b, 0);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    canvas = renderer.domElement;
    canvas.setAttribute('aria-hidden', 'true');
    canvas.addEventListener('webglcontextlost', lost);
    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 2000);
    camera.position.z = 1000;
    geometry = new THREE.PlaneGeometry(1, 1);
    if (!isCurrent()) { dispose(); return null; }
    stage.prepend(canvas);
    let width = 0;
    let height = 0;
    return {
      resize(nextWidth, nextHeight) {
        width = nextWidth;
        height = nextHeight;
        camera.left = -width / 2; camera.right = width / 2;
        camera.top = height / 2; camera.bottom = -height / 2;
        camera.updateProjectionMatrix();
        renderer.setSize(width, height, false);
      },
      ensure(index, image) {
        if (disposed || records.has(index)) return;
        const texture = new THREE.Texture(image);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 1;
        texture.needsUpdate = true;
        const material = new THREE.MeshBasicMaterial({
          map: texture, color: 0xffffff, transparent: true,
          opacity: 1, toneMapped: false, depthWrite: false
        });
        const mesh = new THREE.Mesh(geometry, material);
        scene.add(mesh);
        records.set(index, { texture, material, mesh });
      },
      retain(indices) {
        records.forEach((record, index) => {
          if (indices.has(index)) return;
          scene.remove(record.mesh);
          record.material.dispose();
          record.texture.dispose();
          records.delete(index);
        });
      },
      has(index) { return records.has(index); },
      size() { return records.size; },
      draw(frames, active, offset) {
        if (disposed || canvas.hidden) return;
        camera.position.x = offset;
        records.forEach((record, index) => {
          const frame = frames[index];
          record.mesh.position.set(frame.x + frame.width / 2 - width / 2, height / 2 - frame.y - frame.height / 2, frame.z);
          record.mesh.scale.set(frame.width, frame.height, 1);
          record.mesh.renderOrder = index === active ? 100 : index;
        });
        renderer.render(scene, camera);
      },
      dispose
    };
  } catch {
    dispose();
    return null;
  }
}

export async function createTrainingScene(stage, photos, onSelect, isCurrent = () => true) {
  const empty = { select() {}, dispose() {} };
  if (!isCurrent()) return empty;
  const field = document.createElement('div');
  const hostDialog = stage.closest('dialog');
  field.className = 'nw-training-field';
  field.setAttribute('role', 'group');
  field.setAttribute('aria-label', 'Training photographs');
  const entries = photos.map((photo, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'nw-training-frame';
    button.dataset.photo = photo.id;
    button.dataset.number = String(index);
    button.setAttribute('aria-label', photo.title + '. ' + photo.alt);
    button.setAttribute('aria-pressed', String(index === 0));
    button.tabIndex = index === 0 ? 0 : -1;
    const image = document.createElement('img');
    image.alt = '';
    image.width = photo.width;
    image.height = photo.height;
    image.draggable = false;
    image.decoding = 'async';
    const number = document.createElement('span');
    number.className = 'nw-training-frame-number';
    number.setAttribute('aria-hidden', 'true');
    number.textContent = String(index + 1).padStart(2, '0');
    const status = document.createElement('span');
    status.className = 'nw-training-image-status';
    status.textContent = 'Image unavailable';
    status.hidden = true;
    button.append(image, number, status);
    field.append(button);
    return { index, photo, button, image, status, state: 'idle', version: 0, promise: null, resolve: null, drawn: null };
  });

  let active = 0;
  let disposed = false;
  let ready = false;
  let gpu = null;
  let gpuAvailable = false;
  let visible = false;
  let frameRequest = 0;
  let poseAnimation = null;
  let panAnimation = null;
  let inertia = null;
  let drag = null;
  let wheelTimer = 0;
  let suppressClickUntil = 0;
  let layout = trainingLayout(photos, stage.clientWidth);
  let frames = focusFrames(layout, active);
  let offset = 0;
  let positionsDirty = true;
  let lastResourceOffset = -Infinity;
  let desired = new Set();
  let priority = [];
  let queue = [];
  let loadingCount = 0;
  let resize = null;
  let intersection = null;
  stage.style.height = layout.height + 'px';
  field.style.width = layout.worldWidth + 'px';
  stage.dataset.renderer = 'images';
  stage.dataset.composition = 'equal-height-field';
  stage.append(field);

  function current() { return !disposed && isCurrent(); }
  function requestPaint() {
    if (!disposed && !frameRequest) frameRequest = requestAnimationFrame(tick);
  }

  function syncTextures() {
    if (!gpu || !gpuAvailable || disposed) return;
    const resident = priority.filter(index => entries[index].state === 'ready').slice(0, TEXTURE_LIMIT);
    gpu.retain(new Set(resident));
    resident.forEach(index => gpu.ensure(index, entries[index].image));
    entries.forEach(entry => {
      if (!gpu.has(entry.index) && entry.button.hasAttribute('data-gpu-ready')) delete entry.button.dataset.gpuReady;
    });
    stage.dataset.textureCount = String(gpu.size());
  }

  function evict(entry) {
    if (entry.state !== 'ready') return;
    entry.version += 1;
    entry.state = 'idle';
    entry.promise = null;
    entry.image.removeAttribute('src');
    delete entry.button.dataset.loaded;
    delete entry.button.dataset.gpuReady;
  }

  function imageSource(entry) {
    const frame = frames[entry.index];
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
    return entry.photo.src_small && Math.max(frame.width, frame.height) * pixelRatio <= 512
      ? entry.photo.src_small : entry.photo.src;
  }

  function pump() {
    while (!disposed && loadingCount < LOAD_CONCURRENCY && queue.length) {
      const entry = queue.shift();
      if (entry.state !== 'queued') continue;
      if (!desired.has(entry.index)) {
        entry.state = 'idle';
        if (entry.resolve) entry.resolve(null);
        entry.resolve = null;
        entry.promise = null;
        continue;
      }
      loadingCount += 1;
      entry.state = 'loading';
      const version = ++entry.version;
      entry.image.src = imageSource(entry);
      entry.image.decode().then(() => {
        if (!current()) { dispose(); return; }
        if (entry.version !== version) return;
        entry.state = 'ready';
        entry.button.dataset.loaded = 'true';
        entry.status.hidden = true;
        if (entry.resolve) entry.resolve(entry);
      }).catch(() => {
        if (!current()) { dispose(); return; }
        if (entry.version !== version) return;
        entry.state = 'error';
        entry.status.hidden = false;
        entry.button.dataset.loaded = 'error';
        if (entry.resolve) entry.resolve(null);
      }).finally(() => {
        loadingCount -= 1;
        if (entry.version === version) entry.resolve = null;
        if (!disposed) {
          if (!desired.has(entry.index)) evict(entry);
          syncTextures();
          stage.dataset.decodedCount = String(entries.filter(item => item.state === 'ready').length);
          stage.dataset.failedImages = String(entries.filter(item => item.state === 'error').length);
          requestPaint();
          pump();
        }
      });
    }
  }

  function requestImage(index, retry = false) {
    const entry = entries[index];
    if (entry.state === 'ready') return Promise.resolve(entry);
    if (entry.state === 'queued' || entry.state === 'loading') return entry.promise;
    if (entry.state === 'error' && !retry) return Promise.resolve(null);
    entry.state = 'queued';
    entry.status.hidden = true;
    entry.promise = new Promise(resolve => { entry.resolve = resolve; });
    queue.push(entry);
    pump();
    return entry.promise;
  }

  function updateResources(force = false) {
    if (disposed || (!force && Math.abs(offset - lastResourceOffset) < 90)) return;
    lastResourceOffset = offset;
    const center = offset + layout.width / 2;
    const radius = Math.max(600, layout.width * 1.2);
    priority = frames.map((frame, index) => {
      const distance = Math.max(offset - frame.x - frame.width, frame.x - offset - layout.width, 0);
      return { index, distance, score: index === active ? -1 : distance * 4 + Math.abs(frame.x + frame.width / 2 - center) * .01 };
    }).filter(item => item.index === active || item.distance <= radius)
      .sort((a, b) => a.score - b.score)
      .slice(0, DECODE_LIMIT)
      .map(item => item.index);
    desired = new Set(priority);
    entries.forEach(entry => { if (!desired.has(entry.index)) evict(entry); });
    queue.sort((a, b) => priority.indexOf(a.index) - priority.indexOf(b.index));
    priority.forEach(index => requestImage(index));
    queue.sort((a, b) => priority.indexOf(a.index) - priority.indexOf(b.index));
    pump();
    syncTextures();
  }

  function paint() {
    if (disposed) return;
    if (positionsDirty) {
      frames.forEach((frame, index) => {
        const entry = entries[index];
        const last = entry.drawn;
        if (!last || last.width !== frame.width || last.height !== frame.height) {
          entry.button.style.width = frame.width + 'px';
          entry.button.style.height = frame.height + 'px';
        }
        if (!last || last.x !== frame.x || last.y !== frame.y) {
          entry.button.style.transform = 'translate3d(' + frame.x.toFixed(3) + 'px,' + frame.y.toFixed(3) + 'px,0)';
        }
        if (!last || last.active !== (index === active)) {
          entry.button.style.zIndex = index === active ? '100' : String(index + 1);
          entry.button.setAttribute('aria-pressed', String(index === active));
          entry.button.tabIndex = index === active ? 0 : -1;
        }
        entry.drawn = { ...frame, active: index === active };
      });
      positionsDirty = false;
    }
    // Dragging only translates this common world and moves the orthographic camera.
    field.style.transform = 'translate3d(' + (-offset).toFixed(3) + 'px,0,0)';
    const selected = frames[active];
    stage.style.setProperty('--training-light-x', (selected.x + selected.width / 2 - offset) + 'px');
    stage.style.setProperty('--training-light-y', (selected.y + selected.height / 2) + 'px');
    stage.dataset.photoWidth = selected.width.toFixed(3);
    stage.dataset.photoHeight = selected.height.toFixed(3);
    stage.dataset.worldOffset = offset.toFixed(2);
    stage.dataset.maxOffset = layout.maxOffset.toFixed(2);
    if (visible && document.visibilityState !== 'hidden') {
      updateResources();
      if (gpu && gpuAvailable) {
        try {
          gpu.draw(frames, active, offset);
          entries.forEach(entry => { if (gpu.has(entry.index) && entry.button.dataset.gpuReady !== 'true') entry.button.dataset.gpuReady = 'true'; });
        }
        catch { contextLost(); }
      }
    }
  }

  function cancelTravel() {
    panAnimation = null;
    inertia = null;
    clearTimeout(wheelTimer);
    wheelTimer = 0;
  }

  function settleSelection() {
    if (disposed || !ready) return;
    const next = nearestFrame(frames, offset, layout.width, frames[active].course);
    onSelect(next);
    updateResources(true);
  }

  function tick(time) {
    frameRequest = 0;
    if (disposed) return;
    let settled = false;
    if (poseAnimation) {
      const progress = Math.min(1, (time - poseAnimation.started) / poseAnimation.duration);
      frames = interpolateFrames(poseAnimation.from, poseAnimation.to, progress, active, poseAnimation.duration);
      positionsDirty = true;
      if (progress === 1) poseAnimation = null;
    }
    if (panAnimation) {
      const progress = Math.min(1, (time - panAnimation.started) / panAnimation.duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      offset = panAnimation.from + (panAnimation.to - panAnimation.from) * eased;
      if (progress === 1) panAnimation = null;
    }
    if (inertia) {
      const dt = Math.min(40, Math.max(0, time - inertia.last));
      inertia.last = time;
      const next = clamp(offset + inertia.velocity * dt, 0, layout.maxOffset);
      const atBoundary = next === offset && Math.abs(inertia.velocity) > 0;
      offset = next;
      inertia.velocity *= Math.exp(-dt / 260);
      if (Math.abs(inertia.velocity) < .025 || atBoundary) { inertia = null; settled = true; }
    }
    paint();
    if (settled) settleSelection();
    if (poseAnimation || panAnimation || inertia) requestPaint();
  }

  function animateFrames(targets) {
    if (reducedMotion.matches || !visible || document.visibilityState === 'hidden') {
      poseAnimation = null;
      frames = targets;
      positionsDirty = true;
    } else {
      poseAnimation = { from: frames.map(frame => ({ ...frame })), to: targets, started: performance.now(), duration: 440 };
    }
    requestPaint();
  }

  function panTo(target) {
    const next = clamp(target, 0, layout.maxOffset);
    if (Math.abs(next - offset) < .25) return;
    if (reducedMotion.matches || !visible || document.visibilityState === 'hidden') offset = next;
    else panAnimation = { from: offset, to: next, started: performance.now(), duration: 480 };
    requestPaint();
  }

  function select(index) {
    if (disposed) return;
    const next = clamp(index, 0, photos.length - 1);
    cancelTravel();
    active = next;
    const targets = focusFrames(layout, active);
    animateFrames(targets);
    panTo(selectionOffset(layout, targets, active, offset));
    positionsDirty = true;
    updateResources(true);
  }

  function measure() {
    if (disposed) return;
    cancelDrag(false);
    cancelTravel();
    poseAnimation = null;
    layout = trainingLayout(photos, stage.clientWidth);
    frames = focusFrames(layout, active);
    offset = selectionOffset(layout, frames, active, clamp(offset, 0, layout.maxOffset));
    stage.style.height = layout.height + 'px';
    field.style.width = layout.worldWidth + 'px';
    if (gpu) gpu.resize(layout.width, layout.height);
    positionsDirty = true;
    updateResources(true);
    paint();
  }

  function contextLost() {
    if (disposed) return;
    gpuAvailable = false;
    stage.dataset.renderer = 'images';
    entries.forEach(entry => delete entry.button.dataset.gpuReady);
    cancelDrag(false);
    requestPaint();
  }

  function clicked(event) {
    const button = event.target.closest('.nw-training-frame');
    if (!ready || !button || !field.contains(button)) return;
    if (event.detail > 0 && performance.now() < suppressClickUntil) { event.preventDefault(); return; }
    const index = Number(button.dataset.number);
    if (entries[index].state === 'error') { desired.add(index); requestImage(index, true); }
    onSelect(index);
  }

  function down(event) {
    if (!ready || event.button !== 0 || !event.isPrimary) return;
    cancelTravel();
    drag = {
      id: event.pointerId, x: event.clientX, y: event.clientY, offset,
      moved: false, lastX: event.clientX, lastTime: performance.now(), velocity: 0
    };
  }

  function pointerMove(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (!drag.moved && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2) {
      drag.moved = true;
      stage.setPointerCapture(event.pointerId);
      stage.dataset.dragging = 'true';
      stage.focus({ preventScroll: true });
    }
    if (!drag.moved) return;
    const time = performance.now();
    const dt = Math.max(8, time - drag.lastTime);
    const velocity = -(event.clientX - drag.lastX) / dt;
    drag.velocity = clamp(drag.velocity * .55 + velocity * .45, -2.5, 2.5);
    drag.lastX = event.clientX;
    drag.lastTime = time;
    offset = clamp(drag.offset - dx, 0, layout.maxOffset);
    requestPaint();
  }

  function release(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const state = drag;
    drag = null;
    stage.removeAttribute('data-dragging');
    if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
    if (!state.moved) return;
    suppressClickUntil = performance.now() + 320;
    if (event.type !== 'pointercancel' && !reducedMotion.matches && performance.now() - state.lastTime < 100 && Math.abs(state.velocity) > .06) {
      inertia = { velocity: state.velocity, last: performance.now() };
      requestPaint();
    } else settleSelection();
  }

  function cancelDrag(settle = true) {
    if (!drag) return;
    const state = drag;
    drag = null;
    stage.removeAttribute('data-dragging');
    if (stage.hasPointerCapture(state.id)) stage.releasePointerCapture(state.id);
    if (settle && state.moved) settleSelection();
  }

  function leave() { if (drag && !drag.moved) cancelDrag(false); }
  function lostCapture(event) {
    // Touch buttons lose their implicit capture when the stage takes over.
    // Only losing the stage's own capture should end the horizontal gesture.
    if (event.target === stage && drag && event.pointerId === drag.id) cancelDrag();
  }
  function wheel(event) {
    if (!ready || (!event.shiftKey && Math.abs(event.deltaX) <= Math.abs(event.deltaY))) return;
    const factor = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? layout.width : 1;
    const delta = (event.shiftKey && Math.abs(event.deltaX) < Math.abs(event.deltaY) ? event.deltaY : event.deltaX) * factor;
    const next = clamp(offset + delta, 0, layout.maxOffset);
    if (next === offset) return;
    event.preventDefault();
    cancelTravel();
    offset = next;
    requestPaint();
    wheelTimer = setTimeout(settleSelection, 160);
  }

  function motionChanged() {
    cancelDrag(false);
    cancelTravel();
    poseAnimation = null;
    frames = focusFrames(layout, active);
    positionsDirty = true;
    paint();
  }
  function visibilityChanged() {
    if (document.visibilityState === 'hidden') {
      cancelDrag(false);
      cancelTravel();
      cancelAnimationFrame(frameRequest);
      frameRequest = 0;
      poseAnimation = null;
      frames = focusFrames(layout, active);
      positionsDirty = true;
    } else requestPaint();
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    cancelAnimationFrame(frameRequest);
    clearTimeout(wheelTimer);
    if (resize) resize.disconnect();
    if (intersection) intersection.disconnect();
    field.removeEventListener('click', clicked);
    stage.removeEventListener('pointerdown', down);
    stage.removeEventListener('pointermove', pointerMove);
    stage.removeEventListener('pointerup', release);
    stage.removeEventListener('pointercancel', release);
    stage.removeEventListener('lostpointercapture', lostCapture);
    stage.removeEventListener('pointerleave', leave);
    stage.removeEventListener('wheel', wheel);
    if (drag && stage.hasPointerCapture(drag.id)) stage.releasePointerCapture(drag.id);
    drag = null;
    reducedMotion.removeEventListener('change', motionChanged);
    document.removeEventListener('visibilitychange', visibilityChanged);
    if (hostDialog) hostDialog.removeEventListener('close', dispose);
    if (gpu) gpu.dispose();
    entries.forEach(entry => {
      entry.version += 1;
      if (entry.resolve) entry.resolve(null);
      entry.resolve = null;
      entry.image.removeAttribute('src');
    });
    queue = [];
    field.remove();
    ['renderer', 'composition', 'dragging', 'photoWidth', 'photoHeight', 'worldOffset', 'maxOffset', 'textureCount', 'decodedCount', 'failedImages'].forEach(key => delete stage.dataset[key]);
    stage.style.removeProperty('--training-light-x');
    stage.style.removeProperty('--training-light-y');
  }

  resize = new ResizeObserver(() => {
    if (Math.abs(stage.clientWidth - layout.width) > .5) measure();
  });
  resize.observe(stage);
  intersection = new IntersectionObserver(observerEntries => {
    visible = observerEntries[0].isIntersecting;
    if (!visible) {
      cancelTravel();
      cancelAnimationFrame(frameRequest);
      frameRequest = 0;
      poseAnimation = null;
      frames = focusFrames(layout, active);
      positionsDirty = true;
    } else { updateResources(true); requestPaint(); }
  }, { threshold: .01 });
  intersection.observe(stage);
  field.addEventListener('click', clicked);
  stage.addEventListener('pointerdown', down);
  stage.addEventListener('pointermove', pointerMove);
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);
  stage.addEventListener('lostpointercapture', lostCapture);
  stage.addEventListener('pointerleave', leave);
  stage.addEventListener('wheel', wheel, { passive: false });
  reducedMotion.addEventListener('change', motionChanged);
  document.addEventListener('visibilitychange', visibilityChanged);
  if (hostDialog) hostDialog.addEventListener('close', dispose);
  paint();
  updateResources(true);

  try {
    const initial = frames.map((frame, index) => ({ frame, index }))
      .filter(({ frame }) => frame.x + frame.width > 0 && frame.x < layout.width)
      .map(({ index }) => requestImage(index));
    await Promise.all(initial);
    if (!current()) { dispose(); return empty; }
    if (!entries.some(entry => entry.state === 'ready')) throw new Error('Photographs unavailable');
    ready = true;
    paint();
    // The native field is already usable while the optional GPU renderer starts.
    webglView(stage, current, contextLost).then(view => {
      if (!current()) { if (view) view.dispose(); return; }
      gpu = view;
      gpuAvailable = Boolean(view);
      stage.dataset.renderer = gpuAvailable ? 'three' : 'images';
      if (gpu) { gpu.resize(layout.width, layout.height); syncTextures(); }
      requestPaint();
    }).catch(() => { if (current()) contextLost(); });
    return { select, dispose };
  } catch (error) {
    dispose();
    throw error;
  }
}
