/* One authored photo field, rendered by Three.js or the same native-image scene. */
import { trainingLayout, interpolateFrames } from './training-gallery-layout.js';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

async function webglView(stage, images, isCurrent, onContextLost) {
  let renderer;
  let geometry;
  const textures = [];
  const materials = [];
  let canvas;
  function dispose() {
    if (canvas) canvas.removeEventListener('webglcontextlost', lost);
    materials.forEach(material => material.dispose());
    textures.forEach(texture => texture.dispose());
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
    const meshes = images.map(image => {
      const texture = new THREE.Texture(image);
      texture.colorSpace = THREE.SRGBColorSpace;
      texture.anisotropy = 1;
      texture.needsUpdate = true;
      textures.push(texture);
      const material = new THREE.MeshBasicMaterial({
        map: texture, color: 0xffffff, transparent: true,
        opacity: 1, toneMapped: false, depthWrite: false
      });
      materials.push(material);
      const mesh = new THREE.Mesh(geometry, material);
      scene.add(mesh);
      return mesh;
    });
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
      draw(frames, active) {
        if (canvas.hidden) return;
        frames.forEach((frame, index) => {
          const mesh = meshes[index];
          mesh.position.set(frame.x + frame.width / 2 - width / 2, height / 2 - frame.y - frame.height / 2, frame.z);
          // Front-facing planes: depth and motion never alter the full photograph.
          mesh.scale.set(frame.width, frame.height, 1);
          mesh.renderOrder = index === active ? 10 : index;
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
  field.className = 'nw-training-field';
  field.setAttribute('aria-label', 'Training photographs');
  const images = [];
  const buttons = photos.map((photo, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'nw-training-frame';
    button.dataset.photo = photo.id;
    button.dataset.number = String(index);
    button.setAttribute('aria-label', photo.title + '. ' + photo.alt);
    button.setAttribute('aria-pressed', String(index === 0));
    const image = document.createElement('img');
    image.src = photo.src;
    image.alt = '';
    image.width = photo.width;
    image.height = photo.height;
    image.draggable = false;
    image.decoding = 'async';
    images.push(image);
    const number = document.createElement('span');
    number.className = 'nw-training-frame-number';
    number.setAttribute('aria-hidden', 'true');
    number.textContent = String(index + 1).padStart(2, '0');
    button.append(image, number);
    field.append(button);
    return button;
  });
  let active = 0;
  let disposed = false;
  let gpu = null;
  let gpuAvailable = false;
  let visible = false;
  let arrived = false;
  let frameRequest = 0;
  let animation = null;
  let drag = null;
  let suppressClickUntil = 0;
  let layout = trainingLayout(photos, stage.clientWidth, active);
  let frames = layout.frames.map(frame => ({ ...frame }));
  stage.style.height = layout.height + 'px';
  stage.dataset.renderer = 'images';
  stage.dataset.composition = 'equal-height-field';
  stage.append(field);

  function paint() {
    if (disposed) return;
    frames.forEach((frame, index) => {
      const button = buttons[index];
      button.style.width = frame.width + 'px';
      button.style.height = frame.height + 'px';
      button.style.transform = 'translate3d(' + frame.x.toFixed(3) + 'px,' + frame.y.toFixed(3) + 'px,0)';
      button.style.zIndex = index === active ? '10' : String(index + 1);
      button.setAttribute('aria-pressed', String(index === active));
    });
    const selected = frames[active];
    stage.style.setProperty('--training-light-x', (selected.x + selected.width / 2) + 'px');
    stage.style.setProperty('--training-light-y', (selected.y + selected.height / 2) + 'px');
    stage.dataset.photoWidth = selected.width.toFixed(3);
    stage.dataset.photoHeight = selected.height.toFixed(3);
    if (gpu && gpuAvailable && visible && document.visibilityState !== 'hidden') gpu.draw(frames, active);
  }

  function stop() {
    cancelAnimationFrame(frameRequest);
    frameRequest = 0;
    animation = null;
  }

  function tick(time) {
    frameRequest = 0;
    if (disposed || !animation) return;
    const progress = Math.min(1, (time - animation.started) / animation.duration);
    frames = interpolateFrames(animation.from, animation.to, progress, active, animation.duration);
    paint();
    if (progress < 1) frameRequest = requestAnimationFrame(tick);
    else animation = null;
  }

  function moveTo(targets, duration = 640) {
    stop();
    if (reducedMotion.matches || !visible || document.visibilityState === 'hidden') {
      frames = targets.map(frame => ({ ...frame }));
      paint();
      return;
    }
    animation = { from: frames.map(frame => ({ ...frame })), to: targets, started: performance.now(), duration };
    frameRequest = requestAnimationFrame(tick);
  }

  function measure(animate = false) {
    if (disposed) return;
    layout = trainingLayout(photos, stage.clientWidth, active);
    stage.style.height = layout.height + 'px';
    if (gpu) gpu.resize(layout.width, layout.height);
    if (animate) moveTo(layout.frames);
    else { stop(); frames = layout.frames.map(frame => ({ ...frame })); paint(); }
  }

  function contextLost() {
    gpuAvailable = false;
    stage.dataset.renderer = 'images';
    cancelDrag();
    paint();
  }

  try {
    await Promise.all(images.map(image => image.decode()));
    if (!isCurrent()) { field.remove(); return empty; }
    paint();
    gpu = await webglView(stage, images, isCurrent, contextLost);
    if (!isCurrent()) { if (gpu) gpu.dispose(); field.remove(); return empty; }
    gpuAvailable = Boolean(gpu);
    stage.dataset.renderer = gpuAvailable ? 'three' : 'images';
    measure();
  } catch (error) {
    field.remove();
    if (gpu) gpu.dispose();
    throw error;
  }

  function select(index) {
    const next = clamp(index, 0, photos.length - 1);
    if (next === active) return;
    active = next;
    measure(true);
  }

  function clicked(event) {
    const button = event.target.closest('.nw-training-frame');
    if (!button || !field.contains(button)) return;
    if (event.detail > 0 && performance.now() < suppressClickUntil) { event.preventDefault(); return; }
    onSelect(Number(button.dataset.number));
  }

  function down(event) {
    if (event.button !== 0 || !event.isPrimary) return;
    stop();
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, moved: false, frames: frames.map(frame => ({ ...frame })) };
  }

  function pointerMove(event) {
    if (drag) {
      if (event.pointerId !== drag.id) return;
      const dx = event.clientX - drag.x;
      const dy = event.clientY - drag.y;
      if (!drag.moved && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        drag.moved = true;
        stage.setPointerCapture(event.pointerId);
        stage.dataset.dragging = 'true';
        stage.focus({ preventScroll: true });
      }
      if (!drag.moved || reducedMotion.matches) return;
      frames = drag.frames.map((frame, index) => ({
        ...frame,
        x: clamp(frame.x + clamp(dx, -110, 110) * [.36, .22, .42, .3][index], 10, layout.width - frame.width - 10)
      }));
      paint();
      return;
    }
    if (event.pointerType !== 'mouse' || reducedMotion.matches || animation || !visible) return;
    const box = stage.getBoundingClientRect();
    const x = ((event.clientX - box.left) / box.width - .5) * 5;
    const y = ((event.clientY - box.top) / box.height - .5) * 4;
    frames = layout.frames.map((frame, index) => ({
      ...frame,
      x: frame.x + x * (index === active ? .15 : .5 + index * .12),
      y: frame.y + y * (index === active ? .15 : .45 + index * .12)
    }));
    paint();
  }

  function release(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const state = drag;
    drag = null;
    stage.removeAttribute('data-dragging');
    if (stage.hasPointerCapture(event.pointerId)) stage.releasePointerCapture(event.pointerId);
    const dx = event.clientX - state.x;
    if (state.moved) {
      suppressClickUntil = performance.now() + 300;
      if (event.type !== 'pointercancel' && Math.abs(dx) > 44) {
        const next = clamp(active + (dx < 0 ? 1 : -1), 0, photos.length - 1);
        if (next !== active) onSelect(next);
        else moveTo(layout.frames);
      } else moveTo(layout.frames);
    } else moveTo(layout.frames, 320);
  }

  function cancelDrag() {
    if (!drag) return;
    const id = drag.id;
    drag = null;
    stage.removeAttribute('data-dragging');
    if (stage.hasPointerCapture(id)) stage.releasePointerCapture(id);
    moveTo(layout.frames, 320);
  }

  function leave() {
    if (drag && !drag.moved) cancelDrag();
    else if (!drag) moveTo(layout.frames, 320);
  }
  function lostCapture() { cancelDrag(); }
  function motionChanged() { cancelDrag(); measure(); }
  function visibilityChanged() {
    if (document.visibilityState === 'hidden') { cancelDrag(); stop(); frames = layout.frames.map(frame => ({ ...frame })); }
    else paint();
  }

  const resize = new ResizeObserver(() => {
    if (Math.abs(stage.clientWidth - layout.width) > .5) measure();
  });
  resize.observe(stage);
  const intersection = new IntersectionObserver(entries => {
    visible = entries[0].isIntersecting;
    if (!visible) { stop(); frames = layout.frames.map(frame => ({ ...frame })); paint(); return; }
    if (!arrived) {
      arrived = true;
      if (!reducedMotion.matches) {
        const offsets = [[-18, 16], [16, -10], [20, 18], [-16, 22]];
        frames = layout.frames.map((frame, index) => ({
          ...frame,
          x: clamp(frame.x + offsets[index][0], 12, layout.width - frame.width - 12),
          y: clamp(frame.y + offsets[index][1], 12, layout.height - frame.height - 32)
        }));
        paint();
        moveTo(layout.frames, 800);
      } else paint();
    } else paint();
  }, { threshold: .12 });
  intersection.observe(stage);

  field.addEventListener('click', clicked);
  stage.addEventListener('pointerdown', down);
  stage.addEventListener('pointermove', pointerMove);
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);
  stage.addEventListener('lostpointercapture', lostCapture);
  stage.addEventListener('pointerleave', leave);
  reducedMotion.addEventListener('change', motionChanged);
  document.addEventListener('visibilitychange', visibilityChanged);

  return {
    select,
    dispose() {
      if (disposed) return;
      disposed = true;
      stop();
      resize.disconnect();
      intersection.disconnect();
      field.removeEventListener('click', clicked);
      stage.removeEventListener('pointerdown', down);
      stage.removeEventListener('pointermove', pointerMove);
      stage.removeEventListener('pointerup', release);
      stage.removeEventListener('pointercancel', release);
      stage.removeEventListener('lostpointercapture', lostCapture);
      stage.removeEventListener('pointerleave', leave);
      if (drag && stage.hasPointerCapture(drag.id)) stage.releasePointerCapture(drag.id);
      drag = null;
      reducedMotion.removeEventListener('change', motionChanged);
      document.removeEventListener('visibilitychange', visibilityChanged);
      if (gpu) gpu.dispose();
      field.remove();
      ['renderer', 'composition', 'dragging', 'photoWidth', 'photoHeight'].forEach(key => delete stage.dataset[key]);
      stage.style.removeProperty('--training-light-x');
      stage.style.removeProperty('--training-light-y');
    }
  };
}
