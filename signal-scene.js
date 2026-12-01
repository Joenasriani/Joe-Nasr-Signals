/* Signal Scene — decorative WebGL backdrop for the Signals homepage.
   A gold wireframe signal landscape (masts, grid, cables, travelling data
   packets, bokeh) that the camera travels through as the page scrolls.
   Raw WebGL1, no dependencies. Purely visual: aria-hidden, pointer-events none.
   Reduced motion → a single still frame. No WebGL → canvas stays hidden. */
(() => {
  "use strict";
  const canvas = document.getElementById("signalScene");
  if (!canvas) return;
  const gl = canvas.getContext("webgl", { antialias: true, alpha: true, premultipliedAlpha: false, powerPreference: "low-power" });
  if (!gl) return;

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const AMBER = [0.941, 0.769, 0.541];

  /* ---------- shaders ---------- */
  const lineVS = `
    attribute vec3 a_pos; attribute vec3 a_center; attribute float a_phase;
    uniform mat4 u_mvp; uniform float u_time;
    varying float v_alpha;
    void main(){
      vec3 p = a_pos; float a = 1.0;
      if (a_phase >= 0.0) {               // expanding signal ring
        float t = fract(u_time * 0.18 + a_phase);
        p = a_center + (a_pos - a_center) * (0.15 + t * 1.6);
        a = (1.0 - t) * smoothstep(0.0, 0.08, t);
      }
      vec4 clip = u_mvp * vec4(p, 1.0);
      float d = clip.w;
      v_alpha = a * smoothstep(150.0, 18.0, d) * smoothstep(0.6, 6.0, d);
      gl_Position = clip;
    }`;
  const lineFS = `
    precision mediump float;
    uniform vec3 u_color; uniform float u_opacity; varying float v_alpha;
    void main(){ gl_FragColor = vec4(u_color, v_alpha * u_opacity); }`;

  const pointVS = `
    attribute vec3 a_pos; attribute float a_size; attribute vec3 a_color; attribute float a_seed;
    uniform mat4 u_mvp; uniform float u_time; uniform float u_px; uniform float u_mode;
    varying vec3 v_color; varying float v_alpha;
    void main(){
      vec3 p = a_pos; float a = 1.0;
      if (u_mode > 0.5) {                 // data packets travelling the signal line
        p.z = 30.0 - mod(a_seed * 320.0 + u_time * 7.0, 320.0);
        a = 0.85;
      } else {                            // drifting bokeh
        p.y += sin(u_time * 0.25 + a_seed * 6.283) * 0.35;
        p.x += cos(u_time * 0.18 + a_seed * 9.1) * 0.25;
        a = 0.55 + 0.45 * sin(u_time * 0.6 + a_seed * 20.0);
      }
      vec4 clip = u_mvp * vec4(p, 1.0);
      float d = max(clip.w, 0.1);
      v_alpha = a * smoothstep(170.0, 20.0, d) * smoothstep(0.5, 4.0, d);
      v_color = a_color;
      gl_PointSize = clamp(a_size * u_px / d, 1.0, 160.0);
      gl_Position = clip;
    }`;
  const pointFS = `
    precision mediump float;
    varying vec3 v_color; varying float v_alpha;
    void main(){
      vec2 c = gl_PointCoord - 0.5; float r = length(c) * 2.0;
      float soft = smoothstep(1.0, 0.0, r);
      float core = smoothstep(0.35, 0.0, r);
      gl_FragColor = vec4(v_color, (soft * 0.55 + core * 0.45) * v_alpha);
    }`;

  function program(vs, fs) {
    const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
    const p = gl.createProgram();
    gl.attachShader(p, make(gl.VERTEX_SHADER, vs));
    gl.attachShader(p, make(gl.FRAGMENT_SHADER, fs));
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("signal-scene: link failed");
    return p;
  }

  /* ---------- geometry ---------- */
  const L = []; // line segments: x,y,z, cx,cy,cz, phase  (7 floats per vertex)
  const seg = (a, b, center = null, phase = -1) => {
    const c1 = center || a, c2 = center || b;
    L.push(a[0], a[1], a[2], c1[0], c1[1], c1[2], phase, b[0], b[1], b[2], c2[0], c2[1], c2[2], phase);
  };
  const GROUND = -2;

  // Perspective grid
  for (let x = -60; x <= 60; x += 3) seg([x, GROUND, 24], [x, GROUND, -290]);
  for (let z = 24; z >= -290; z -= 3) seg([-60, GROUND, z], [60, GROUND, z]);
  const gridVerts = L.length / 7;

  // Lattice mast with bracing, antenna, side ring and pulsing signal rings
  const tops = [];
  function mast(x, z, h, base, top) {
    const levels = 9, pts = [];
    for (let i = 0; i <= levels; i++) {
      const t = i / levels, w = base + (top - base) * t, y = GROUND + h * t;
      pts.push([[x - w, y, z - w], [x + w, y, z - w], [x + w, y, z + w], [x - w, y, z + w]]);
    }
    for (let i = 0; i < levels; i++) {
      for (let k = 0; k < 4; k++) {
        const a = pts[i][k], b = pts[i][(k + 1) % 4], c = pts[i + 1][k], d = pts[i + 1][(k + 1) % 4];
        seg(a, c);           // leg
        seg(c, d);           // ring
        seg(a, d); seg(b, c); // X-brace
      }
    }
    for (let k = 0; k < 4; k++) seg(pts[0][k], pts[0][(k + 1) % 4]);
    const tip = [x, GROUND + h, z], ant = [x, GROUND + h + 4.5, z];
    seg(tip, ant);
    seg([x - top * 2.2, GROUND + h + 1.2, z], [x + top * 2.2, GROUND + h + 1.2, z]);
    // Dish ring facing the signal line
    const dy = GROUND + h * 0.72, dx = x - Math.sign(x) * (base * 0.6 + 0.9), r = 1.3;
    for (let i = 0; i < 28; i++) {
      const a1 = (i / 28) * Math.PI * 2, a2 = ((i + 1) / 28) * Math.PI * 2;
      seg([dx, dy + Math.sin(a1) * r, z + Math.cos(a1) * r], [dx, dy + Math.sin(a2) * r, z + Math.cos(a2) * r]);
    }
    // Expanding horizontal rings from the antenna tip
    for (let ring = 0; ring < 3; ring++) {
      const R = 7, n = 48;
      for (let i = 0; i < n; i++) {
        const a1 = (i / n) * Math.PI * 2, a2 = ((i + 1) / n) * Math.PI * 2;
        seg([ant[0] + Math.cos(a1) * R, ant[1], ant[2] + Math.sin(a1) * R], [ant[0] + Math.cos(a2) * R, ant[1], ant[2] + Math.sin(a2) * R], ant, ring / 3 + (Math.abs(z) % 7) / 7);
      }
    }
    tops.push([x + top * 2.2 * Math.sign(-x || 1), GROUND + h + 1.2, z]);
  }

  // One mast per stop: hero, 01 practice, 02 archive, 03 about, 04 clients, 05 collections
  const MASTS = [[8, -16, 17], [-9, -58, 15], [9, -100, 18], [-8, -142, 14], [9, -184, 16], [-9, -226, 19]];
  MASTS.forEach(([x, z, h]) => mast(x, z, h, 1.9, 0.45));

  // Catenary cables between consecutive masts
  for (let i = 0; i < tops.length - 1; i++) {
    const a = tops[i], b = tops[i + 1], n = 30, sag = 4;
    let prev = a;
    for (let s = 1; s <= n; s++) {
      const t = s / n;
      const p = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - Math.sin(Math.PI * t) * sag, a[2] + (b[2] - a[2]) * t];
      seg(prev, p); prev = p;
    }
  }

  // Wireframe globe at the final stop
  (() => {
    const c = [0, 7, -262], R = 6, lat = 9, lon = 18;
    for (let i = 1; i < lat; i++) {
      const phi = (i / lat) * Math.PI, y = Math.cos(phi) * R, r = Math.sin(phi) * R;
      for (let j = 0; j < lon * 2; j++) {
        const a1 = (j / (lon * 2)) * Math.PI * 2, a2 = ((j + 1) / (lon * 2)) * Math.PI * 2;
        seg([c[0] + Math.cos(a1) * r, c[1] + y, c[2] + Math.sin(a1) * r], [c[0] + Math.cos(a2) * r, c[1] + y, c[2] + Math.sin(a2) * r]);
      }
    }
    for (let j = 0; j < lon; j++) {
      const th = (j / lon) * Math.PI * 2;
      for (let i = 0; i < 24; i++) {
        const p1 = (i / 24) * Math.PI, p2 = ((i + 1) / 24) * Math.PI;
        seg([c[0] + Math.sin(p1) * Math.cos(th) * R, c[1] + Math.cos(p1) * R, c[2] + Math.sin(p1) * Math.sin(th) * R],
            [c[0] + Math.sin(p2) * Math.cos(th) * R, c[1] + Math.cos(p2) * R, c[2] + Math.sin(p2) * Math.sin(th) * R]);
      }
    }
  })();

  // Points: bokeh + dust + packets (x,y,z,size,r,g,b,seed)
  let seed = 83;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const TINTS = [AMBER, AMBER, AMBER, [0.61, 0.77, 0.89], [1.0, 0.62, 0.48], [0.71, 0.89, 0.63]];
  const bokeh = [];
  for (let i = 0; i < 150; i++) {
    const t = TINTS[Math.floor(rand() * TINTS.length)];
    bokeh.push((rand() - 0.5) * 70, -1 + rand() * 18, 18 - rand() * 290, 0.9 + rand() * 3.2, t[0], t[1], t[2], rand());
  }
  for (let i = 0; i < 420; i++) {
    bokeh.push((rand() - 0.5) * 80, GROUND + rand() * 22, 22 - rand() * 300, 0.1 + rand() * 0.16, AMBER[0], AMBER[1], AMBER[2], rand());
  }
  // Mast-top beacons
  MASTS.forEach(([x, z, h]) => bokeh.push(x, GROUND + h + 4.5, z, 2.4, 1, 0.84, 0.6, rand()));
  const packets = [];
  for (let i = 0; i < 70; i++) packets.push((rand() - 0.5) * 0.6, GROUND + 0.15, 0, 0.22 + rand() * 0.18, AMBER[0], AMBER[1], AMBER[2], rand());

  /* ---------- GPU setup ---------- */
  const lineProg = program(lineVS, lineFS);
  const pointProg = program(pointVS, pointFS);
  const buf = data => { const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW); return b; };
  const lineBuf = buf(L), lineCount = L.length / 7;
  const bokehBuf = buf(bokeh), bokehCount = bokeh.length / 8;
  const packetBuf = buf(packets), packetCount = packets.length / 8;

  const loc = (p, names) => Object.fromEntries(names.map(n => [n, n.startsWith("a_") ? gl.getAttribLocation(p, n) : gl.getUniformLocation(p, n)]));
  const LP = loc(lineProg, ["a_pos", "a_center", "a_phase", "u_mvp", "u_time", "u_color", "u_opacity"]);
  const PP = loc(pointProg, ["a_pos", "a_size", "a_color", "a_seed", "u_mvp", "u_time", "u_px", "u_mode"]);

  /* ---------- matrices ---------- */
  const FOV = 52 * Math.PI / 180;
  function perspective(aspect) {
    const f = 1 / Math.tan(FOV / 2), n = 0.1, fa = 400;
    return [f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (fa + n) / (n - fa), -1, 0, 0, (2 * fa * n) / (n - fa), 0];
  }
  function lookAt(e, c) {
    let zx = e[0] - c[0], zy = e[1] - c[1], zz = e[2] - c[2];
    let l = Math.hypot(zx, zy, zz); zx /= l; zy /= l; zz /= l;
    let xx = zz, xy = 0, xz = -zx; l = Math.hypot(xx, xy, xz); xx /= l; xz /= l; // up = (0,1,0)
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    return [xx, yx, zx, 0, xy, yy, zy, 0, xz, yz, zz, 0,
      -(xx * e[0] + xy * e[1] + xz * e[2]), -(yx * e[0] + yy * e[1] + yz * e[2]), -(zx * e[0] + zy * e[1] + zz * e[2]), 1];
  }
  function mul(a, b) {
    const o = new Array(16);
    for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) {
      o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
    }
    return o;
  }

  /* ---------- state ---------- */
  let width = 0, height = 0, dpr = 1, pxScale = 1, aspect = 1;
  let target = 0, progress = 0, mx = 0, my = 0, tmx = 0, tmy = 0;
  let running = true, last = performance.now(), time = 0;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    width = window.innerWidth; height = window.innerHeight;
    canvas.width = Math.round(width * dpr); canvas.height = Math.round(height * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    aspect = width / height;
    pxScale = (canvas.height / 2) / Math.tan(FOV / 2);
  }
  function readScroll() {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    target = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
  }

  function draw() {
    const narrow = aspect < 0.8;
    const z = 12 - progress * 262;
    const sway = Math.sin(progress * Math.PI * 6) * 2.2;
    const eye = [sway + mx * 1.6 + (narrow ? 0 : -1.2), 2.4 + my * 0.8 + progress * 1.5, z];
    const look = [sway * 0.4 + (narrow ? 1.5 : 3.5) + mx * 2.5, 3.2 + progress * 2, z - 30];
    const mvp = mul(perspective(aspect), lookAt(eye, look));

    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE);

    gl.useProgram(lineProg);
    gl.bindBuffer(gl.ARRAY_BUFFER, lineBuf);
    gl.enableVertexAttribArray(LP.a_pos); gl.vertexAttribPointer(LP.a_pos, 3, gl.FLOAT, false, 28, 0);
    gl.enableVertexAttribArray(LP.a_center); gl.vertexAttribPointer(LP.a_center, 3, gl.FLOAT, false, 28, 12);
    gl.enableVertexAttribArray(LP.a_phase); gl.vertexAttribPointer(LP.a_phase, 1, gl.FLOAT, false, 28, 24);
    gl.uniformMatrix4fv(LP.u_mvp, false, mvp);
    gl.uniform1f(LP.u_time, time);
    gl.uniform3fv(LP.u_color, AMBER);
    // Full strength in the hero, dimmer behind body copy further down.
    const dim = 1 - 0.4 * Math.min(1, Math.max(0, (progress - 0.02) / 0.08));
    gl.uniform1f(LP.u_opacity, 0.22 * dim);
    gl.drawArrays(gl.LINES, 0, gridVerts);
    gl.uniform1f(LP.u_opacity, 0.9 * dim);
    gl.drawArrays(gl.LINES, gridVerts, lineCount - gridVerts);
    gl.disableVertexAttribArray(LP.a_center); gl.disableVertexAttribArray(LP.a_phase);

    gl.useProgram(pointProg);
    gl.uniformMatrix4fv(PP.u_mvp, false, mvp);
    gl.uniform1f(PP.u_time, time);
    gl.uniform1f(PP.u_px, pxScale);
    [[bokehBuf, bokehCount, 0], [packetBuf, packetCount, 1]].forEach(([b, count, mode]) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.enableVertexAttribArray(PP.a_pos); gl.vertexAttribPointer(PP.a_pos, 3, gl.FLOAT, false, 32, 0);
      gl.enableVertexAttribArray(PP.a_size); gl.vertexAttribPointer(PP.a_size, 1, gl.FLOAT, false, 32, 12);
      gl.enableVertexAttribArray(PP.a_color); gl.vertexAttribPointer(PP.a_color, 3, gl.FLOAT, false, 32, 16);
      gl.enableVertexAttribArray(PP.a_seed); gl.vertexAttribPointer(PP.a_seed, 1, gl.FLOAT, false, 32, 28);
      gl.uniform1f(PP.u_mode, mode);
      gl.drawArrays(gl.POINTS, 0, count);
    });
    gl.disableVertexAttribArray(PP.a_size); gl.disableVertexAttribArray(PP.a_color); gl.disableVertexAttribArray(PP.a_seed);
  }

  function frame(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    time += dt;
    progress += (target - progress) * Math.min(1, dt * 3.2);
    mx += (tmx - mx) * Math.min(1, dt * 2.5);
    my += (tmy - my) * Math.min(1, dt * 2.5);
    draw();
    requestAnimationFrame(frame);
  }

  resize(); readScroll();
  canvas.classList.add("is-ready");
  window.addEventListener("resize", () => { resize(); readScroll(); if (reduceMotion) draw(); }, { passive: true });

  if (reduceMotion) {
    progress = 0; time = 2; draw();
    return;
  }
  progress = target;
  window.addEventListener("scroll", readScroll, { passive: true });
  window.addEventListener("pointermove", e => { tmx = e.clientX / width - 0.5; tmy = 0.5 - e.clientY / height; }, { passive: true });
  document.addEventListener("visibilitychange", () => {
    running = !document.hidden;
    if (running) { last = performance.now(); requestAnimationFrame(frame); }
  });
  requestAnimationFrame(frame);
})();

/* Stop rail: "you are here" progress through the five sections. */
(() => {
  const rail = document.querySelector(".stop-rail");
  if (!rail) return;
  const stops = [...rail.querySelectorAll("a[data-stop]")];
  const targets = stops.map(a => document.getElementById(a.dataset.stop));
  const fill = rail.querySelector(".stop-rail-fill");
  let ticking = false;
  function update() {
    ticking = false;
    const mid = window.innerHeight * 0.45;
    let active = -1;
    targets.forEach((t, i) => { if (t && t.getBoundingClientRect().top < mid) active = i; });
    stops.forEach((s, i) => {
      s.classList.toggle("is-passed", i < active);
      s.classList.toggle("is-current", i === active);
      if (i === active) s.setAttribute("aria-current", "step"); else s.removeAttribute("aria-current");
    });
    const max = document.documentElement.scrollHeight - window.innerHeight;
    const p = max > 0 ? Math.min(1, window.scrollY / max) : 0;
    if (fill) fill.style.transform = `scaleX(${p})`;
    rail.classList.toggle("is-start", active === -1);
  }
  // Header nav: highlight the link whose section is current.
  const navLinks = [...document.querySelectorAll(".header-nav a[href^='#']")].map(a => {
    const el = document.querySelector(a.getAttribute("href"));
    return { a, section: el ? el.closest("section") : null };
  });
  const syncNav = () => {
    const current = stops.find(s => s.classList.contains("is-current"));
    const id = current ? current.dataset.stop : null;
    navLinks.forEach(({ a, section }) => a.classList.toggle("is-active", !!(section && id && section.id === id && !a.getAttribute("href").includes("linkedin"))));
  };
  const run = () => { update(); syncNav(); };
  window.addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(run); } }, { passive: true });
  window.addEventListener("resize", run, { passive: true });
  run();
})();

/* Scroll reveals: masked heading wipes + staggered cards. Opt-in only, so
   content is never hidden without JS or for reduced-motion visitors. */
(() => {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  const groups = [".practice-grid", ".role-strip", ".client-bank-groups", ".collection-links", ".faq-list"];
  const items = [];
  groups.forEach(sel => document.querySelectorAll(sel).forEach(parent => {
    [...parent.querySelectorAll(":scope > *, :scope > .practice-column > *")].filter(el => !el.classList.contains("practice-column")).forEach((el, i) => {
      el.setAttribute("data-reveal", ""); el.style.setProperty("--i", String(i % 8)); items.push(el);
    });
  }));
  const headings = [...document.querySelectorAll("main h2")];
  // A fully clipped heading never "intersects" in Chrome, so headings are
  // revealed through their parent element instead.
  const proxy = new Map(headings.map(h => [h.parentElement, h]));
  const io = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    (proxy.get(e.target) || e.target).classList.add("in-view");
    io.unobserve(e.target);
  }), { rootMargin: "0px 0px -8% 0px", threshold: 0 });
  document.documentElement.classList.add("reveal-ready");
  [...proxy.keys(), ...items].forEach(el => io.observe(el));
  // Anything already above the fold (e.g. deep-link arrivals) shows at once.
  requestAnimationFrame(() => [...headings, ...items].forEach(el => { if (el.getBoundingClientRect().top < window.innerHeight) el.classList.add("in-view"); }));
})();
