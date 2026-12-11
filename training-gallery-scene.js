/* Lazy-loaded, on-demand Three.js photo composition. No image processing occurs here. */
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

function dimensions(photo, version) {
  return version === 'original'
    ? { width: photo.originalWidth, height: photo.originalHeight }
    : { width: photo.width, height: photo.height };
}

function photoWidth(photo, version, selected, viewport) {
  const size = dimensions(photo, version);
  const portrait = size.height > size.width;
  const medium = viewport >= 780 && selected;
  const desired = portrait ? (medium ? 250 : 180) : (medium ? 330 : 220);
  return Math.min(desired, viewport - 48, size.width);
}

function stageHeight(photos, viewport) {
  // Reserve enough space for either state and every selected photograph, so no
  // room, projection, participant or transparent rotation corner is clipped.
  const tallest = Math.max(...photos.flatMap(photo => ['original', 'graded'].map(version => {
    const size = dimensions(photo, version);
    return photoWidth(photo, version, true, viewport) * size.height / size.width;
  })));
  return Math.ceil(Math.max(300, tallest + 100));
}

function imageFallback(stage, photos, onSelect) {
  let active = 0;
  let version = 'graded';
  const figure = document.createElement('figure');
  figure.className = 'nw-training-fallback';
  const image = document.createElement('img');
  image.decoding = 'async';
  figure.append(image);
  stage.append(figure);
  stage.dataset.renderer = 'images';

  function update() {
    const photo = photos[active];
    const size = dimensions(photo, version);
    const viewport = stage.clientWidth;
    stage.style.height = `${stageHeight(photos, viewport)}px`;
    image.src = version === 'original' ? photo.originalSrc : photo.src;
    image.alt = photo.alt;
    image.width = size.width;
    image.height = size.height;
    image.style.width = `${photoWidth(photo, version, true, viewport)}px`;
  }
  const resize = new ResizeObserver(update);
  resize.observe(stage);
  let start;
  function down(event) { start = { x: event.clientX, y: event.clientY }; }
  function up(event) {
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    start = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) onSelect(Math.max(0, Math.min(photos.length - 1, active + (dx < 0 ? 1 : -1))));
  }
  stage.addEventListener('pointerdown', down);
  stage.addEventListener('pointerup', up);
  update();
  return {
    select(number) { active = number; update(); },
    setVersion(value) { version = value; update(); },
    dispose() { resize.disconnect(); stage.removeEventListener('pointerdown', down); stage.removeEventListener('pointerup', up); figure.remove(); }
  };
}

export async function createTrainingScene(stage, photos, onSelect, isCurrent = () => true) {
  const empty = { select() {}, setVersion() {}, dispose() {} };
  let THREE;
  let renderer;
  try {
    THREE = await import('/assets/vendor/three/three.module.js');
    if (!isCurrent()) return empty;
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'low-power' });
  } catch {
    return isCurrent() ? imageFallback(stage, photos, onSelect) : empty;
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.toneMappingExposure = 1;
  renderer.setClearColor(0x11171b, 0);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const canvas = renderer.domElement;
  canvas.setAttribute('aria-hidden', 'true');
  canvas.style.touchAction = 'pan-y';
  const scene = new THREE.Scene();
  // CSS-pixel orthographic units keep the full selected photograph within the
  // agreed 220–330 px landscape / 180–250 px portrait envelope at every depth.
  const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, .1, 2000);
  camera.position.z = 1000;
  const geometry = new THREE.PlaneGeometry(1, 1);
  const loader = new THREE.TextureLoader();
  const textures = [];
  const meshes = [];
  let active = 0;
  let version = 'graded';
  let frame = 0;
  let disposed = false;
  let targets = [];
  let starts = [];
  let started = 0;
  let viewport = 0;
  let height = 0;
  let drag = null;

  try {
    const loaded = await Promise.allSettled(photos.flatMap(photo => [photo.src, photo.originalSrc]).map(async source => {
        const texture = await loader.loadAsync(source);
        texture.colorSpace = THREE.SRGBColorSpace;
        texture.anisotropy = 1;
        textures.push(texture);
        return texture;
    }));
    if (loaded.some(item => item.status === 'rejected') || !isCurrent()) throw new Error('Photo loading stopped');
    photos.forEach((photo, number) => {
      const pair = { graded: loaded[number * 2].value, original: loaded[number * 2 + 1].value };
      const material = new THREE.MeshBasicMaterial({
        map: pair.graded, color: 0xffffff, transparent: true,
        opacity: 1, toneMapped: false, depthWrite: false
      });
      const mesh = new THREE.Mesh(geometry, material);
      mesh.userData = { index: number, textures: pair };
      meshes.push(mesh);
      scene.add(mesh);
    });
  } catch {
    textures.forEach(texture => texture.dispose());
    geometry.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    return isCurrent() ? imageFallback(stage, photos, onSelect) : empty;
  }

  stage.append(canvas);
  stage.dataset.renderer = 'three';

  function render() {
    if (!disposed && document.visibilityState !== 'hidden') renderer.render(scene, camera);
  }

  function pose(mesh) {
    return { x: mesh.position.x, y: mesh.position.y, z: mesh.position.z, width: mesh.scale.x, height: mesh.scale.y, angle: mesh.rotation.y };
  }

  function apply(mesh, target) {
    mesh.position.set(target.x, target.y, target.z);
    mesh.scale.set(target.width, target.height, 1);
    mesh.rotation.y = target.angle;
  }

  function calculate() {
    const widths = photos.map((photo, number) => photoWidth(photo, version, number === active, viewport));
    const gap = viewport >= 780 ? 32 : 28;
    const total = widths.reduce((sum, width) => sum + width, 0) + gap * (photos.length - 1);
    let cursor = -total / 2;
    const centers = widths.map(width => { const x = cursor + width / 2; cursor += width + gap; return x; });
    const offset = total > viewport - 64 ? -centers[active] : 0;
    const stagger = [-16, 20, 0, -20, 16];
    return photos.map((photo, number) => {
      const size = dimensions(photo, version);
      const selected = number === active;
      return {
        x: centers[number] + offset,
        y: selected ? 0 : stagger[number],
        z: selected ? 80 : -20 - Math.abs(number - active) * 8,
        width: widths[number], height: widths[number] * size.height / size.width,
        angle: selected ? 0 : (number < active ? .055 : -.055)
      };
    });
  }

  function tick(time) {
    frame = 0;
    if (disposed) return;
    const progress = Math.min(1, (time - started) / 420);
    const eased = 1 - Math.pow(1 - progress, 3);
    meshes.forEach((mesh, number) => {
      const value = {};
      Object.keys(targets[number]).forEach(key => { value[key] = starts[number][key] + (targets[number][key] - starts[number][key]) * eased; });
      apply(mesh, value);
    });
    render();
    if (progress < 1) frame = requestAnimationFrame(tick);
  }

  function layout(animate = false) {
    if (disposed) return;
    cancelAnimationFrame(frame);
    frame = 0;
    viewport = stage.clientWidth;
    height = stageHeight(photos, viewport);
    stage.style.height = `${height}px`;
    camera.left = -viewport / 2; camera.right = viewport / 2;
    camera.top = height / 2; camera.bottom = -height / 2;
    camera.updateProjectionMatrix();
    renderer.setSize(viewport, height, false);
    targets = calculate();
    // One published size is useful for checking the gallery in a real browser.
    stage.dataset.photoWidth = String(Math.round(targets[active].width));
    stage.dataset.photoHeight = String(Math.round(targets[active].height));
    if (animate && !reducedMotion.matches && document.visibilityState !== 'hidden') {
      starts = meshes.map(pose);
      started = performance.now();
      frame = requestAnimationFrame(tick);
    } else {
      meshes.forEach((mesh, number) => apply(mesh, targets[number]));
      render();
    }
  }

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  function hit(event) {
    const box = canvas.getBoundingClientRect();
    pointer.set(((event.clientX - box.left) / box.width) * 2 - 1, -((event.clientY - box.top) / box.height) * 2 + 1);
    raycaster.setFromCamera(pointer, camera);
    const intersection = raycaster.intersectObjects(meshes)[0];
    return intersection ? intersection.object.userData.index : null;
  }

  function down(event) {
    if (event.button !== 0 || !event.isPrimary) return;
    cancelAnimationFrame(frame);
    frame = 0;
    drag = { pointer: event.pointerId, x: event.clientX, y: event.clientY, positions: meshes.map(mesh => mesh.position.x), moved: false };
    canvas.setPointerCapture(event.pointerId);
    stage.dataset.dragging = 'true';
    stage.focus({ preventScroll: true });
  }

  function move(event) {
    if (!drag || event.pointerId !== drag.pointer) return;
    const dx = event.clientX - drag.x;
    const dy = event.clientY - drag.y;
    if (Math.abs(dx) > 6 && Math.abs(dx) > Math.abs(dy)) drag.moved = true;
    if (!drag.moved || reducedMotion.matches) return;
    meshes.forEach((mesh, number) => { mesh.position.x = drag.positions[number] + Math.max(-120, Math.min(120, dx * .6)); });
    render();
  }

  function release(event) {
    if (!drag || event.pointerId !== drag.pointer) return;
    const state = drag;
    drag = null;
    stage.removeAttribute('data-dragging');
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    const dx = event.clientX - state.x;
    const dy = event.clientY - state.y;
    if (event.type !== 'pointercancel' && Math.abs(dx) > 36 && Math.abs(dx) > Math.abs(dy)) {
      onSelect(Math.max(0, Math.min(photos.length - 1, active + (dx < 0 ? 1 : -1))));
    } else if (!state.moved && event.type !== 'pointercancel') {
      const number = hit(event);
      if (number !== null) onSelect(number);
      else layout(true);
    } else layout(true);
  }

  function contextLost(event) {
    event.preventDefault();
    // A lost GPU context keeps native browsing available without reloading.
    cancelAnimationFrame(frame);
    canvas.hidden = true;
    if (!stage.querySelector('.nw-training-fallback')) {
      lostFallback = imageFallback(stage, photos, onSelect);
      lostFallback.select(active);
      lostFallback.setVersion(version);
    }
  }
  let lostFallback = null;
  canvas.addEventListener('pointerdown', down);
  canvas.addEventListener('pointermove', move);
  canvas.addEventListener('pointerup', release);
  canvas.addEventListener('pointercancel', release);
  canvas.addEventListener('webglcontextlost', contextLost);
  const resize = new ResizeObserver(() => { if (Math.abs(stage.clientWidth - viewport) > .5) layout(); });
  resize.observe(stage);
  function motionChanged() { layout(); }
  function visibilityChanged() {
    if (document.visibilityState === 'hidden') { cancelAnimationFrame(frame); frame = 0; }
    else layout();
  }
  reducedMotion.addEventListener('change', motionChanged);
  document.addEventListener('visibilitychange', visibilityChanged);
  layout();

  return {
    select(number) { active = number; if (lostFallback) lostFallback.select(number); else layout(true); },
    setVersion(value) {
      version = value;
      if (lostFallback) lostFallback.setVersion(value);
      else {
        meshes.forEach(mesh => { mesh.material.map = mesh.userData.textures[value]; });
        // Switching the comparison is immediate; each full frame keeps its own proportions.
        layout();
      }
    },
    dispose() {
      disposed = true;
      cancelAnimationFrame(frame);
      resize.disconnect();
      reducedMotion.removeEventListener('change', motionChanged);
      document.removeEventListener('visibilitychange', visibilityChanged);
      canvas.removeEventListener('pointerdown', down);
      canvas.removeEventListener('pointermove', move);
      canvas.removeEventListener('pointerup', release);
      canvas.removeEventListener('pointercancel', release);
      canvas.removeEventListener('webglcontextlost', contextLost);
      if (lostFallback) lostFallback.dispose();
      textures.forEach(texture => texture.dispose());
      meshes.forEach(mesh => mesh.material.dispose());
      geometry.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      canvas.remove();
    }
  };
}
