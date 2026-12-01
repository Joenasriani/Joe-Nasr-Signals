/* Signals Line — scroll-driven 3D metro ride through Dubai for the homepage.
 *
 * The camera rides the elevated metro along Sheikh Zayed Road. Every homepage
 * section is a station with its own landmark, light colour and platform sign:
 *   00 Dubai Creek · 01 Dubai Frame · 02 Museum of the Future / Emirates Towers
 *   03 Burj Khalifa · 04 Marina (Cayan Tower, Ain Dubai) · 05 Burj Al Arab
 *
 * Scroll is mapped to "story time": the train holds at a station while that
 * section is read and travels during the transit gaps between sections.
 * The 3D layer is decorative (aria-hidden). Reduced motion → no living
 * animation, no snapping, camera jumps. No WebGL → the page simply has no scene.
 */
const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const ss = t => t * t * (3 - 2 * t);

const STATIONS = [
  { id: null,          x: 0,    name: "Dubai Creek",          ar: "خور دبي",             color: 0xf0c48a, css: "#f0c48a" },
  { id: "practice",    x: 1000, name: "Dubai Frame",          ar: "إطار دبي",             color: 0xf5d27a, css: "#f5d27a" },
  { id: "archive",     x: 2000, name: "Museum of the Future", ar: "متحف المستقبل",        color: 0x9cc4e4, css: "#9cc4e4" },
  { id: "questions",   x: 3000, name: "Burj Khalifa",         ar: "برج خليفة",            color: 0xffe2b8, css: "#ffe2b8" },
  { id: "client-bank", x: 4000, name: "Dubai Marina",         ar: "مرسى دبي",             color: 0xff9f7a, css: "#ff9f7a" },
  { id: "method",      x: 5000, name: "Burj Al Arab",         ar: "برج العرب",            color: 0x8fd4c1, css: "#8fd4c1" },
  { id: "finale",      x: 9400, name: "Abu Dhabi",            ar: "أبوظبي",               color: 0xf4efe6, css: "#f4efe6" },
];
// Sights announced as the flight passes them (transit only).
const SIGHTS = [];
const TRACK_Y = 10, EYE = 14;
const zc = x => 30 * Math.sin(x / 640);            // gentle S-curves in the guideway
const dzc = x => (30 / 640) * Math.cos(x / 640);

/* ======================================================================
   DOM layer: works with or without WebGL
   ====================================================================== */
const ride = { speed: 0, alt: 0, site: 0, dwell: true };
window.__RIDE = ride;

// Departure board: split-flap destination + live Dubai time.
(() => {
  const board = document.querySelector(".departure-board");
  if (!board) return;
  const clock = board.querySelector("[data-clock]");
  const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dubai", hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false });
  const tickClock = () => { if (clock) clock.textContent = fmt.format(new Date()); };
  tickClock(); setInterval(tickClock, 1000);

  const cells = [...board.querySelectorAll("[data-flap] span")];
  const words = ["PRACTICE", "ARCHIVE", "ABOUT", "CLIENTS", "COLLECTIONS"];
  const plat = board.querySelector("[data-platform]");
  const CH = "ABCDEFGHIJKLMNOPRSTUVWXYZ";
  const pad = w => w.padEnd(cells.length, " ");
  let k = 0, busy = false;
  const set = w => pad(w).split("").forEach((c, i) => { cells[i].textContent = c; });
  set(words[0]);
  if (RM || !cells.length) return;
  const flip = w => {
    busy = true; const target = pad(w); let done = 0;
    cells.forEach((el, i) => {
      let n = 4 + Math.floor(Math.random() * 6) + i;
      const step = () => {
        if (n-- > 0) { el.textContent = CH[Math.floor(Math.random() * CH.length)]; el.classList.add("is-flip"); setTimeout(() => { el.classList.remove("is-flip"); step(); }, 45); }
        else { el.textContent = target[i]; if (++done === cells.length) busy = false; }
      };
      step();
    });
  };
  setInterval(() => {
    const r = board.getBoundingClientRect();
    if (busy || r.bottom < 0 || r.top > innerHeight || document.hidden) return;
    k = (k + 1) % words.length; flip(words[k]); if (plat) plat.textContent = String(k + 1).padStart(2, "0");
  }, 3200);
})();

// Stop rail + header nav state + HUD.
(() => {
  const rail = document.querySelector(".stop-rail");
  const stops = rail ? [...rail.querySelectorAll("a[data-stop]")] : [];
  const targets = stops.map(a => document.getElementById(a.dataset.stop));
  const fill = rail && rail.querySelector(".stop-rail-fill");
  const navLinks = [...document.querySelectorAll(".header-nav a[href^='#']")].map(a => {
    const el = document.querySelector(a.getAttribute("href"));
    return { a, section: el ? el.closest("section") : null };
  });
  const hud = document.querySelector(".ride-hud");
  const hk = hud && hud.querySelector("[data-hud-km]"), hs = hud && hud.querySelector("[data-hud-speed]"), hd = hud && hud.querySelector("[data-hud-door]"), hn = hud && hud.querySelector("[data-hud-next]");
  let ticking = false;
  function update() {
    ticking = false;
    const mid = innerHeight * 0.45; let active = -1;
    targets.forEach((t, i) => { if (t && t.getBoundingClientRect().top < mid) active = i; });
    stops.forEach((s, i) => {
      s.classList.toggle("is-passed", i < active);
      s.classList.toggle("is-current", i === active);
      if (i === active) s.setAttribute("aria-current", "step"); else s.removeAttribute("aria-current");
    });
    if (rail) rail.classList.toggle("is-start", active === -1);
    const max = document.documentElement.scrollHeight - innerHeight;
    if (fill) fill.style.transform = `scaleX(${max > 0 ? clamp(scrollY / max) : 0})`;
    const id = active >= 0 ? stops[active].dataset.stop : null;
    navLinks.forEach(({ a, section }) => a.classList.toggle("is-active", !!(section && id && section.id === id && !a.getAttribute("href").includes("linkedin"))));
    if (hud) hud.classList.toggle("is-visible", scrollY > innerHeight * 0.6);
  }
  const run = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener("scroll", run, { passive: true });
  addEventListener("resize", run, { passive: true });
  update();
  ride.hud = () => {
    if (!hud) return;
    if (hk) hk.textContent = `ALT ${Math.round(ride.alt || 0)} m`;
    if (hs) hs.textContent = `${Math.round(ride.speed)} km/h`;
    if (hd) hd.textContent = ride.dwell ? "Holding" : "In flight";
    if (hn) hn.textContent = STATIONS[Math.min(STATIONS.length - 1, ride.site || 0)].name;
  };
})();

// "Now passing" caption.
(() => {
  const el = document.querySelector(".sight-caption"); if (!el) return;
  const en = el.querySelector("[data-sight-en]"), ar = el.querySelector("[data-sight-ar]");
  let cur = null;
  ride.caption = sg => {
    if (sg === cur) return; cur = sg;
    if (!sg) { el.classList.remove("is-on"); return; }
    el.classList.remove("is-on"); void el.offsetWidth;
    en.textContent = sg.en; ar.textContent = sg.ar; el.classList.add("is-on");
  };
})();

// Scroll reveals (opt-in, never hides content without JS / for reduced motion).
(() => {
  if (RM || !("IntersectionObserver" in window)) return;
  const groups = [".practice-grid", ".role-strip", ".client-bank-groups", ".collection-links", ".faq-list"];
  const items = [];
  groups.forEach(sel => document.querySelectorAll(sel).forEach(parent => {
    [...parent.querySelectorAll(":scope > *, :scope > .practice-column > *")].filter(el => !el.classList.contains("practice-column")).forEach((el, i) => {
      el.setAttribute("data-reveal", ""); el.style.setProperty("--i", String(i % 8)); items.push(el);
    });
  }));
  document.querySelectorAll(".transit-announce, .station-tag").forEach(el => { el.setAttribute("data-reveal", ""); items.push(el); });
  const headings = [...document.querySelectorAll("main h2")];
  const proxy = new Map(headings.map(h => [h.parentElement, h])); // clipped headings never "intersect" in Chrome
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    (proxy.get(e.target) || e.target).classList.add("in-view"); io.unobserve(e.target);
  }), { rootMargin: "0px 0px -8% 0px", threshold: 0 });
  document.documentElement.classList.add("reveal-ready");
  [...proxy.keys(), ...items].forEach(el => io.observe(el));
  requestAnimationFrame(() => [...headings, ...items].forEach(el => { if (el.getBoundingClientRect().top < innerHeight) el.classList.add("in-view"); }));
})();

/* ======================================================================
   Scroll → flight phases
   Phases alternate: dwell (slow orbit at a site while its section is read)
   and transit (eased flight to the next site through the transit gap).
   [hero dwell, T1, D1, T2, D2, T3, D3, T4, D4, T5, D5]
   ====================================================================== */
let BOUNDS = null;
function buildKeys() {
  const vh = innerHeight, Y = el => el.getBoundingClientRect().top + scrollY;
  const max = Math.max(1, document.documentElement.scrollHeight - vh);
  const transits = [...document.querySelectorAll(".transit")];
  const b = [0];
  const push = v => b.push(Math.min(max, Math.max(b[b.length - 1] + 1, v)));
  push(transits[0] ? Y(transits[0]) - vh * 0.45 : vh);                // hero dwell ends
  STATIONS.slice(1).forEach((st, i) => {
    const el = document.getElementById(st.id);
    const arr = el ? Y(el) - vh * 0.32 : b[b.length - 1] + vh;
    push(st.id === "finale" ? Math.min(arr, max - vh * 0.6) : arr);     // arrive (end of transit)
    const next = transits[i + 1];
    push(next ? Y(next) - vh * 0.2 : max);                             // leave once the section has scrolled away
  });
  BOUNDS = b;
  ride.snaps = STATIONS.slice(1).map(st => { const el = document.getElementById(st.id); return el ? Y(el) - vh * 0.32 : null; }).filter(v => v !== null);
}
function phaseAt(y) {
  const B = BOUNDS || [0, 1];
  for (let k = 0; k < B.length - 1; k++) if (y < B[k + 1] || k === B.length - 2) return { k, p: clamp((y - B[k]) / Math.max(1, B[k + 1] - B[k])) };
  return { k: 0, p: 0 };
}

// Snap gently onto a station when the visitor stops scrolling near one.
(() => {
  if (RM) return;
  let t = 0, lastInput = 0;
  ["wheel", "touchmove", "keydown"].forEach(e => addEventListener(e, () => { lastInput = performance.now(); }, { passive: true }));
  addEventListener("scroll", () => {
    clearTimeout(t);
    t = setTimeout(() => {
      if (performance.now() - lastInput > 900 || !ride.snaps) return;
      const vh = innerHeight; let best = null;
      ride.snaps.forEach(p => { const d = p - scrollY; if (Math.abs(d) < vh * 0.32 && Math.abs(d) > 4 && (best === null || Math.abs(d) < Math.abs(best - scrollY))) best = p; });
      if (best !== null) scrollTo({ top: best, behavior: "smooth" });
    }, 160);
  }, { passive: true });
})();

/* ======================================================================
   WebGL scene
   ====================================================================== */
const canvas = document.getElementById("signalScene");
if (canvas) {
  const start = () => init().catch(() => { canvas.remove(); });
  if ("requestIdleCallback" in window) requestIdleCallback(start, { timeout: 1200 }); else setTimeout(start, 200);
}

async function init() {
  const T = await import("three");
  const test = document.createElement("canvas").getContext("webgl2") || document.createElement("canvas").getContext("webgl");
  if (!test) throw new Error("no webgl");
  const low = innerWidth < 760 || (navigator.hardwareConcurrency || 8) <= 4 || (navigator.connection && navigator.connection.saveData);

  const R = new T.WebGLRenderer({ canvas, antialias: !low, alpha: true, powerPreference: "high-performance" });
  R.setPixelRatio(low ? Math.min(1.25, devicePixelRatio || 1) : Math.min(1.75, devicePixelRatio || 1));
  R.setClearColor(0x000000, 0);
  const scene = new T.Scene();
  scene.fog = new T.Fog(0x07080b, 300, 2300);
  const cam = new T.PerspectiveCamera(56, 1, 0.5, 6000);

  /* ---------- builders ---------- */
  const layers = {};
  const L = (name) => layers[name] || (layers[name] = []);
  const seg = (a, p, q) => a.push(p[0], p[1], p[2], q[0], q[1], q[2]);
  const poly = (a, pts, closed) => { for (let i = 0; i < pts.length - 1; i++) seg(a, pts[i], pts[i + 1]); if (closed) seg(a, pts[pts.length - 1], pts[0]); };
  const W = []; const WC = []; // window points + colours
  const winCols = [[1, 0.86, 0.62], [1, 0.93, 0.8], [0.95, 0.78, 0.55], [0.8, 0.88, 1]];
  let seed = 971;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const addWin = (p, c) => { W.push(p[0], p[1], p[2]); const col = c || winCols[Math.floor(rnd() * winCols.length)]; WC.push(col[0], col[1], col[2]); };

  // Extrude a footprint: outline rings at levels, verticals at vertices, windows on faces.
  function prism(main, detail, pts, y0, y1, { floor = 0, win = 0, winStep = 6, rings = true } = {}) {
    const top = pts.map(p => [p[0], y1, p[1]]), bot = pts.map(p => [p[0], y0, p[1]]);
    if (rings) { poly(main, top, true); poly(main, bot, true); }
    pts.forEach((p, i) => seg(main, bot[i], top[i]));
    if (floor) for (let y = y0 + floor; y < y1 - 0.5; y += floor) poly(detail, pts.map(p => [p[0], y, p[1]]), true);
    if (win) for (let i = 0; i < pts.length; i++) {
      const a = pts[i], b = pts[(i + 1) % pts.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(len / winStep);
      for (let y = y0 + 3; y < y1 - 2; y += floor || 4) for (let j = 1; j < n; j++) if (rnd() < win) addWin([lerp(a[0], b[0], j / n), y, lerp(a[1], b[1], j / n)]);
    }
  }
  const rect = (cx, cz, w, d, rot = 0) => [[-w, -d], [w, -d], [w, d], [-w, d]].map(([x, z]) => [cx + x * Math.cos(rot) - z * Math.sin(rot), cz + x * Math.sin(rot) + z * Math.cos(rot)]);
  const ngon = (cx, cz, r, n, rot = 0) => Array.from({ length: n }, (_, i) => [cx + Math.cos(rot + i / n * Math.PI * 2) * r, cz + Math.sin(rot + i / n * Math.PI * 2) * r]);
  const ringV = (a, c, r, n, axis = "y", a0 = 0, a1 = Math.PI * 2) => { // circle in a plane
    const pts = []; const full = a1 - a0 >= Math.PI * 2 - 1e-6, N = full ? n : n + 1;
    for (let i = 0; i < N; i++) { const t = a0 + i / n * (a1 - a0), u = Math.cos(t) * r, v = Math.sin(t) * r; pts.push(axis === "y" ? [c[0] + u, c[1], c[2] + v] : axis === "z" ? [c[0] + u, c[1] + v, c[2]] : [c[0], c[1] + v, c[2] + u]); }
    poly(a, pts, full); return pts;
  };
  const palm = (a, x, z, h = 11) => {
    const top = [x, h, z]; seg(a, [x, 0, z], [x + 0.6, h * 0.5, z + 0.3]); seg(a, [x + 0.6, h * 0.5, z + 0.3], top);
    for (let i = 0; i < 7; i++) { const ang = i / 7 * Math.PI * 2, pts = []; for (let s = 0; s <= 4; s++) { const r = s * 1.5; pts.push([x + Math.cos(ang) * r, h + Math.sin(s / 4 * Math.PI) * 1.6 - s * 0.9, z + Math.sin(ang) * r]); } poly(a, pts); }
  };

  /* ---------- guideway, roads, ground ---------- */
  const gw = L("guide"), rail = L("rail"), road = L("road");
  for (let x = -600; x < 5600; x += 10) {
    const x2 = x + 10;
    [-4.2, 4.2].forEach(o => { seg(gw, [x, TRACK_Y, zc(x) + o], [x2, TRACK_Y, zc(x2) + o]); seg(gw, [x, TRACK_Y - 1.4, zc(x) + o], [x2, TRACK_Y - 1.4, zc(x2) + o]); });
    [-1.45, 1.45].forEach(o => seg(rail, [x, TRACK_Y + 0.25, zc(x) + o], [x2, TRACK_Y + 0.25, zc(x2) + o]));
    [-36, -26, -18, 18, 26, 36].forEach(o => seg(road, [x, 0.05, zc(x) + o], [x2, 0.05, zc(x2) + o]));
    if (x % 40 === 0) { const z = zc(x); seg(gw, [x, 0, z], [x, TRACK_Y - 1.4, z]); seg(gw, [x, TRACK_Y - 1.4, z - 4.2], [x, TRACK_Y - 1.4, z + 4.2]); seg(gw, [x, TRACK_Y - 3.5, z], [x, TRACK_Y - 1.4, z - 3]); seg(gw, [x, TRACK_Y - 3.5, z], [x, TRACK_Y - 1.4, z + 3]); }
    if (x % 6 === 0) seg(road, [x, TRACK_Y + 0.25, zc(x) - 1.9], [x, TRACK_Y + 0.25, zc(x) + 1.9]); // sleepers
    if (x % 60 === 0 && !(x > -200 && x < 760) && !(x > 3600)) { palm(L("detail"), x + 12, zc(x) - 10); palm(L("detail"), x + 42, zc(x) + 10); }
  }
  const grid = L("grid");
  for (let x = -800; x <= 5800; x += 50) seg(grid, [x, 0, -1400], [x, 0, 1400]);
  for (let z = -1400; z <= 1400; z += 50) seg(grid, [-800, 0, z], [5800, 0, z]);

  // Platform edges at each station (no canopy: overhead ribs slice across the view).
  STATIONS.slice(0, 6).forEach((s) => {
    const x0 = s.x - 70, x1 = s.x + 70;
    // platform edges
    [-6.5, 6.5].forEach(o => { const pts = []; for (let x = x0; x <= x1; x += 7) pts.push([x, TRACK_Y, zc(x) + o]); poly(gw, pts); });
  });

  /* ---------- landmarks ---------- */
  const LM = STATIONS.map((_, i) => ({ main: [], detail: [] }));

  // 00 · Dubai Creek: water, dhows, Al Fahidi wind-tower houses.
  const waterQuads = [];
  const water = (x0, x1, z0, z1, step, color, opacity) => {
    const nx = Math.round((x1 - x0) / step), nz = Math.round((z1 - z0) / step), base = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) base.push(x0 + i * step, 0.4, z0 + j * step);
    const idx = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i < nx; i++) idx.push(j * (nx + 1) + i, j * (nx + 1) + i + 1);
    for (let i = 0; i <= nx; i++) for (let j = 0; j < nz; j += 1) if (i % 2 === 0) idx.push(j * (nx + 1) + i, (j + 1) * (nx + 1) + i);
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(base.slice(), 3));
    g.setIndex(idx);
    const m = new T.LineBasicMaterial({ color, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false });
    const mesh = new T.LineSegments(g, m); scene.add(mesh);
    waterQuads.push({ g, base: new Float32Array(base) });
  };
  water(-700, 820, 70, 640, 14, 0x6f9fc4, 0.32);       // the Creek
  water(3500, 5800, 300, 1500, 22, 0x6f9fc4, 0.26);    // the Gulf
  water(5800, 9900, 380, 1400, 32, 0x6f9fc4, 0.24);    // the Gulf towards Abu Dhabi
  const dhows = [];
  const dhow = (x, z, len, rot) => {
    const a = [], h = len * 0.16, pts = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10, u = (t - 0.5) * len; pts.push([u, 1.2 + Math.pow(Math.abs(t - 0.45) * 2, 2.4) * h, 0]); }
    poly(a, pts);
    const deckL = [], deckR = [];
    for (let i = 0; i <= 10; i++) { const t = i / 10, u = (t - 0.5) * len, w = Math.sin(t * Math.PI) * len * 0.13; deckL.push([u, 1.4 + h * 0.25, -w]); deckR.push([u, 1.4 + h * 0.25, w]); }
    poly(a, deckL); poly(a, deckR);
    seg(a, [len * 0.05, 1.5, 0], [len * 0.05, len * 0.62, 0]);                       // mast
    poly(a, [[-len * 0.42, len * 0.12, 0], [len * 0.38, len * 0.68, 0], [len * 0.05, len * 0.2, 0]], true); // lateen sail
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(a, 3));
    const m = new T.LineSegments(g, new T.LineBasicMaterial({ color: STATIONS[0].color, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false }));
    m.position.set(x, 0, z); m.rotation.y = rot; scene.add(m); dhows.push({ m, ph: rnd() * 6.28 });
    addWin([x, 2.4, z], [1, 0.75, 0.45]); addWin([x + len * 0.3 * Math.cos(rot), 2.4, z - len * 0.3 * Math.sin(rot)], [1, 0.75, 0.45]);
  };
  [[120, 190, 26, 0.1], [300, 260, 30, -0.2], [-80, 330, 22, 0.4], [520, 200, 28, 0.05], [40, 450, 34, -0.1], [420, 400, 24, 0.3], [-260, 220, 26, 0.2]].forEach(d => dhow(...d));
  // Al Fahidi courtyard houses with barjeel wind towers (left bank) and a few on the right bank.
  const fahidi = (x, z, w, d, hgt) => {
    const m = LM[0].main, dt = LM[0].detail;
    prism(m, dt, rect(x, z, w, d), 0, hgt, { win: 0.25, winStep: 5, floor: 4 });
    poly(dt, rect(x, z, w - 2, d - 2).map(p => [p[0], hgt + 1.1, p[1]]), true); // parapet
    const tx = x + (rnd() - 0.5) * w, tz = z + (rnd() - 0.5) * d, tw = 1.9;
    prism(m, dt, rect(tx, tz, tw, tw), hgt, hgt + 7.5, { floor: 0 });
    for (let s = -1; s <= 1; s += 1) { seg(dt, [tx + s * 0.9, hgt + 3.5, tz - tw], [tx + s * 0.9, hgt + 7, tz - tw]); seg(dt, [tx - tw, hgt + 3.5, tz + s * 0.9], [tx - tw, hgt + 7, tz + s * 0.9]); }
    seg(dt, [tx - tw, hgt + 7.5, tz - tw], [tx + tw, hgt + 7.5, tz + tw]); seg(dt, [tx + tw, hgt + 7.5, tz - tw], [tx - tw, hgt + 7.5, tz + tw]);
    addWin([tx, hgt + 8.4, tz], [1, 0.7, 0.4]);
  };
  for (let i = 0; i < 46; i++) fahidi(-420 + rnd() * 1050, -60 - rnd() * 360, 6 + rnd() * 6, 6 + rnd() * 6, 7 + rnd() * 4);
  for (let i = 0; i < 18; i++) fahidi(-500 + rnd() * 1200, 680 + rnd() * 200, 7 + rnd() * 6, 7 + rnd() * 6, 8 + rnd() * 5);
  // Deira skyline across the water: modest towers.
  for (let i = 0; i < 22; i++) { const x = -500 + i * 60 + rnd() * 30, z = 900 + rnd() * 250, h = 40 + rnd() * 90; prism(L("city"), L("cityF"), rect(x, z, 9 + rnd() * 8, 9 + rnd() * 8), 0, h, { floor: 6, win: 0.3, winStep: 5 }); }

  // 01 · Dubai Frame
  {
    const s = STATIONS[1], m = LM[1].main, dt = LM[1].detail, cx = s.x, cz = zc(s.x) + 240;
    [-56.5, 56.5].forEach(o => {
      const r = rect(cx + o, cz, 10, 10);
      prism(m, dt, r, 0, 150, { floor: 7.5 });
      for (let y = 10; y < 122; y += 8) for (let k = -1; k <= 1; k += 2) ringV(dt, [cx + o + k * 4.4, y, cz - 10.05], 2.6, 12, "z");
    });
    prism(m, dt, rect(cx, cz, 66.5, 10), 125, 150, { floor: 6.25 });
    for (let x = cx - 46; x <= cx + 46; x += 4) addWin([x, 126.5, cz - 6 + rnd() * 12], [1, 0.9, 0.7]);
    for (let y = 4; y < 150; y += 3.8) [-1, 1].forEach(k => addWin([cx + k * 56.5, y, cz - 10.4], [1, 0.84, 0.55]));
    // Zabeel park
    for (let i = 0; i < 26; i++) palm(dt, cx - 220 + rnd() * 440, cz - 70 + rnd() * 160, 9 + rnd() * 5);
    ringV(dt, [cx, 0.3, cz], 150, 64, "y"); ringV(dt, [cx, 0.3, cz], 110, 64, "y");
  }

  // 02 · Museum of the Future (right) + Emirates Towers (left)
  {
    const s = STATIONS[2], m = LM[2].main, dt = LM[2].detail, cx = s.x, cz = zc(s.x) + 210;
    for (let i = 1; i <= 6; i++) { const r = 70 - i * 9; ringV(dt, [cx, i * 3.3, cz], r * 1.3, 48, "y"); } // green mound
    const A = 41, B = 34, CY = 20 + 38, NU = 72, NV = 16;
    const P = (u, v) => { const r = 14 - 5 * (Math.sin(u) * 0.5 + 0.5), ex = Math.cos(u), ey = Math.sin(u); const nx = ex, ny = ey * (A / B); const nl = Math.hypot(nx, ny); return [cx + (A + r * Math.cos(v) * nx / nl) * ex, CY + (B + r * Math.cos(v) * ny / nl * 0.9) * ey, cz + r * Math.sin(v)]; };
    for (let i = 0; i < NU; i++) { const u = i / NU * Math.PI * 2, pts = []; for (let j = 0; j <= 24; j++) pts.push(P(u, j / 24 * Math.PI * 2)); poly(i % 3 ? dt : m, pts); }
    for (let j = 0; j < NV; j++) { const v = j / NV * Math.PI * 2, pts = []; for (let i = 0; i <= 96; i++) pts.push(P(i / 96 * Math.PI * 2, v)); poly(j % 2 ? dt : m, pts); }
    // calligraphy windows: random strokes across the surface
    const cal = L("calli");
    for (let k = 0; k < 160; k++) { let u = rnd() * Math.PI * 2, v = (rnd() - 0.5) * 2.4; const du = (rnd() - 0.5) * 0.06, dv = (rnd() - 0.5) * 0.18, n = 4 + Math.floor(rnd() * 9), pts = []; for (let i = 0; i < n; i++) { pts.push(P(u, v)); u += du + (rnd() - 0.5) * 0.02; v += dv + (rnd() - 0.5) * 0.12; } poly(cal, pts); }
    // Emirates Towers: triangular plans with sloping crowns
    const etower = (x, z, side, h, rot) => {
      const tri = [0, 1, 2].map(i => [x + Math.cos(rot + i * 2.094) * side, z + Math.sin(rot + i * 2.094) * side]);
      prism(m, dt, tri, 0, h - 46, { floor: 9, win: 0.45, winStep: 6 });
      const apex = [x + Math.cos(rot) * side * 0.2, h, z + Math.sin(rot) * side * 0.2];
      tri.forEach((p, i) => seg(m, [p[0], h - 46, p[1]], i === 0 ? [p[0] * 0.15 + apex[0] * 0.85, h - 6, p[1] * 0.15 + apex[2] * 0.85] : apex));
      seg(m, apex, [apex[0], h + 18, apex[2]]); addWin([apex[0], h + 18, apex[2]], [1, 0.3, 0.25]);
      for (let y = h - 40; y < h - 4; y += 6) { const t = (y - (h - 46)) / 46; poly(dt, tri.map(p => [lerp(p[0], apex[0], t), y, lerp(p[1], apex[2], t)]), true); }
    };
    etower(cx - 70, zc(s.x) - 250, 26, 355, 0.4);
    etower(cx + 60, zc(s.x) - 230, 23, 309, 0.9);
  }

  // 03 · Burj Khalifa + Dubai Fountain
  const fountain = { jets: [] };
  {
    const s = STATIONS[3], m = LM[3].main, dt = LM[3].detail, cx = s.x + 40, cz = zc(s.x) + 520, w = 12;
    const yPlan = (Ls) => {
      const pts = [];
      for (let j = 0; j < 3; j++) {
        const th = Math.PI / 2 + j * 2.0944, d = [Math.cos(th), Math.sin(th)], nR = [d[1], -d[0]], nL = [-d[1], d[0]], Lj = Math.max(w * 1.3, Ls[j]);
        const cc = [Math.cos(th - 1.0472) * w * 1.1547, Math.sin(th - 1.0472) * w * 1.1547];
        pts.push([cx + cc[0], cz + cc[1]]);
        pts.push([cx + d[0] * Lj + nR[0] * w, cz + d[1] * Lj + nR[1] * w]);
        for (let a = 1; a < 6; a++) { const t = th - Math.PI / 2 + a / 6 * Math.PI; pts.push([cx + d[0] * Lj + Math.cos(t) * w, cz + d[1] * Lj + Math.sin(t) * w]); }
        pts.push([cx + d[0] * Lj + nL[0] * w, cz + d[1] * Lj + nL[1] * w]);
      }
      return pts;
    };
    const TIERS = 27, TOP = 585;
    const yAt = k => TOP * (1 - Math.pow(1 - k / TIERS, 1.18));
    const Lof = (k, j) => 62 * Math.pow(clamp(1 - (k + j / 3) / (TIERS + 0.6)), 0.85) + 8;
    for (let k = 0; k < TIERS; k++) {
      const y0 = yAt(k), y1 = yAt(k + 1), Ls = [0, 1, 2].map(j => Lof(k, j)), pts = yPlan(Ls);
      prism(m, dt, pts, y0, y1, { floor: 5.2, win: 0.32, winStep: 7, rings: true });
    }
    // core and spire
    const core = ngon(cx, cz, 9, 6);
    prism(m, dt, core, TOP, 665, { floor: 8 });
    for (let y = 665, r = 7; y < 828; y += 9, r *= 0.86) poly(m, ngon(cx, cz, r, 6).map(p => [p[0], y, p[1]]), true);
    seg(m, [cx, 665, cz], [cx, 828, cz]);
    ride.burjTop = [cx, 828, cz];
    // The Dubai Fountain lake between the track and the tower
    const lake = []; for (let i = 0; i <= 64; i++) { const t = i / 64 * Math.PI * 2; lake.push([cx - 40 + Math.cos(t) * 190, 0.3, cz - 250 + Math.sin(t) * 70]); }
    poly(dt, lake, true);
    for (let i = 0; i < 46; i++) { const t = (i / 45 - 0.5) * 2.4; fountain.jets.push([cx - 40 + Math.sin(t) * 150, cz - 250 + Math.cos(t * 1.3) * 26 - 10, i]); }
    // Downtown neighbours
    [[-170, -60, 300], [150, -40, 306], [-120, 160, 260], [210, 140, 220], [-260, 60, 180]].forEach(([dx, dz, h], i) => {
      const x = cx + dx, z = cz + dz; if (i % 2) prism(L("city"), L("cityF"), ngon(x, z, 16, 12), 0, h, { floor: 6, win: 0.35, winStep: 6 });
      else { prism(L("city"), L("cityF"), rect(x, z, 15, 15, 0.3), 0, h * 0.7, { floor: 6, win: 0.35, winStep: 6 }); prism(L("city"), L("cityF"), rect(x, z, 10, 10, 0.3), h * 0.7, h, { floor: 6 }); }
    });
  }

  // 04 · Dubai Marina: Cayan Tower (left) + Ain Dubai (right, on the water)
  const wheel = {};
  {
    const s = STATIONS[4], m = LM[4].main, dt = LM[4].detail;
    const cx = s.x - 30, cz = zc(s.x) - 250, half = 17, FLOORS = 75, H = 306;
    const corner = (f, c) => { const a = f / FLOORS * Math.PI / 2 + c * Math.PI / 2 + Math.PI / 4; return [cx + Math.cos(a) * half * 1.414, f * H / FLOORS, cz + Math.sin(a) * half * 1.414]; };
    for (let f = 0; f <= FLOORS; f++) poly(f % 5 ? dt : m, [0, 1, 2, 3].map(c => corner(f, c)), true);
    for (let c = 0; c < 4; c++) { const pts = []; for (let f = 0; f <= FLOORS; f++) pts.push(corner(f, c)); poly(m, pts); const mid = []; for (let f = 0; f <= FLOORS; f++) { const a = corner(f, c), b = corner(f, (c + 1) % 4); mid.push([(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2]); } poly(dt, mid); }
    for (let f = 1; f < FLOORS; f++) for (let c = 0; c < 4; c++) for (let j = 1; j < 6; j++) if (rnd() < 0.4) { const a = corner(f, c), b = corner(f, (c + 1) % 4); addWin([lerp(a[0], b[0], j / 6), a[1], lerp(a[2], b[2], j / 6)]); }
    // Marina towers around Cayan
    for (let i = 0; i < 26; i++) {
      const x = s.x - 420 + rnd() * 900, z = zc(s.x) - 120 - rnd() * 420; if (Math.hypot(x - cx, z - cz) < 60) continue;
      const h = 140 + rnd() * 240, kind = i % 3;
      if (kind === 0) prism(L("city"), L("cityF"), ngon(x, z, 12 + rnd() * 6, 16), 0, h, { floor: 6, win: 0.33, winStep: 6 });
      else if (kind === 1) { prism(L("city"), L("cityF"), rect(x, z, 13, 10, rnd()), 0, h, { floor: 6, win: 0.33, winStep: 6 }); seg(L("city"), [x, h, z], [x, h + 30, z]); addWin([x, h + 30, z], [1, 0.3, 0.25]); }
      else prism(L("city"), L("cityF"), rect(x, z, 11, 11, rnd()), 0, h, { floor: 6, win: 0.33, winStep: 6 });
    }
    // Ain Dubai
    const wx = s.x + 60, wz = zc(s.x) + 620, R = 125, HY = 140;
    const g = []; const gd = [];
    [-7, 7].forEach(o => ringV(g, [0, 0, o], R, 96, "z"));
    ringV(gd, [0, 0, 0], R * 0.18, 24, "z"); ringV(gd, [0, 0, 0], 8, 16, "z");
    for (let i = 0; i < 48; i++) { const t = i / 48 * Math.PI * 2, rim = [Math.cos(t) * R, Math.sin(t) * R]; [-7, 7].forEach(o => seg(gd, [0, 0, o * 0.4], [rim[0], rim[1], o])); seg(g, [rim[0], rim[1], -7], [rim[0], rim[1], 7]);
      const c = [Math.cos(t) * (R + 6), Math.sin(t) * (R + 6)]; poly(gd, [[c[0] - 3, c[1] - 2, -3], [c[0] + 3, c[1] - 2, -3], [c[0] + 3, c[1] + 2, -3], [c[0] - 3, c[1] + 2, -3]], true); }
    const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(g, 3));
    const geo2 = new T.BufferGeometry(); geo2.setAttribute("position", new T.Float32BufferAttribute(gd, 3));
    const mat = new T.LineBasicMaterial({ color: s.color, transparent: true, opacity: 0.85, blending: T.AdditiveBlending, depthWrite: false });
    const mat2 = new T.LineBasicMaterial({ color: s.color, transparent: true, opacity: 0.35, blending: T.AdditiveBlending, depthWrite: false });
    const grp = new T.Group(); grp.add(new T.LineSegments(geo, mat), new T.LineSegments(geo2, mat2)); grp.position.set(wx, HY, wz); scene.add(grp); wheel.g = grp;
    [-1, 1].forEach(k => { seg(m, [wx - 60, 0, wz + k * 40], [wx, HY, wz + k * 4]); seg(m, [wx + 60, 0, wz + k * 40], [wx, HY, wz + k * 4]); });
    ringV(dt, [wx, 0.4, wz], 90, 40, "y"); // Bluewaters island
  }

  // 05 · Burj Al Arab
  {
    const s = STATIONS[5], m = LM[5].main, dt = LM[5].detail, bx = s.x + 40, bz = zc(s.x) + 560, HB = 262;
    const front = y => 58 * Math.sin(Math.PI * clamp(y / (HB * 1.04))) + 8;
    const spread = y => 46 * Math.pow(1 - clamp(y / HB), 0.62) + 3;
    // Seen in profile from the track: sail curve bulges towards -x, exoskeleton and mast at +x.
    const lvl = y => [[bx + 18, y, bz - spread(y)], [bx - front(y), y, bz], [bx + 18, y, bz + spread(y)]];
    for (let y = 0; y <= HB; y += 7) poly(y % 28 ? dt : m, lvl(y));
    for (let side = 0; side < 3; side++) { const pts = []; for (let y = 0; y <= HB; y += 7) pts.push(lvl(y)[side]); poly(m, pts); }
    // exoskeleton legs and cross bracing at the back
    const leg = k => { const pts = []; for (let y = 0; y <= HB + 30; y += 10) { const t = y / (HB + 30); pts.push([bx + 26 + 10 * Math.sin(t * Math.PI), y, bz + k * (54 * Math.pow(1 - t, 0.7) + 2)]); } return pts; };
    const lA = leg(-1), lB = leg(1); poly(m, lA); poly(m, lB);
    for (let i = 0; i < lA.length - 3; i += 3) { seg(m, lA[i], lB[i + 3]); seg(m, lB[i], lA[i + 3]); }
    seg(m, [bx + 30, HB + 30, bz], [bx + 30, 321, bz]); addWin([bx + 30, 321, bz], [1, 0.35, 0.3]);
    ringV(m, [bx - 30, 214, bz - 46], 12, 24, "y"); ringV(dt, [bx - 30, 214, bz - 46], 8, 18, "y"); seg(dt, [bx - 26, 213, bz - 35], [bx - 20, 205, bz - 8]); seg(dt, [bx - 36, 213, bz - 36], [bx - 26, 205, bz - 6]); // helipad
    for (let y = 8; y < HB; y += 5) for (let k = -1; k <= 1; k += 0.25) if (rnd() < 0.5) { const p = lvl(y); addWin([lerp(p[1][0], p[k < 0 ? 0 : 2][0], Math.abs(k)), y, lerp(p[1][2], p[k < 0 ? 0 : 2][2], Math.abs(k))], [0.75, 0.92, 1]); }
    ringV(dt, [bx, 0.5, bz], 70, 40, "y"); const cw = []; for (let z = bz - 70; z > zc(s.x) + 60; z -= 10) cw.push([bx - 40, 2, z]); poly(dt, cw); // island + causeway
  }

  // Sheikh Zayed Road towers between stations
  const nearStation = x => STATIONS.some(s => Math.abs(x - s.x) < 250);
  const NOFILL = [[880, 1520, 40, 700], [1880, 2520, 40, 700], [2640, 3440, 120, 900]]; // flight loops & the Burj spiral
  for (let x = 700; x < 4900; x += 34) {
    if (nearStation(x)) continue;
    [-1, 1].forEach(side => {
      if (side > 0 && x > 3550) return;              // the Gulf side near the Marina
      if (rnd() < 0.18) return;
      const z = zc(x) + side * (70 + rnd() * 70) + (side * rnd() * 300 * (rnd() < 0.4 ? 1 : 0));
      if (NOFILL.some(([x0, x1, z0, z1]) => x > x0 && x < x1 && z > z0 && z < z1)) return;
      const zone = x < 1500 ? 0.45 : x < 2600 ? 0.8 : x < 3400 ? 1 : 0.85, h = (60 + rnd() * 260) * zone + 30, kind = Math.floor(rnd() * 4);
      const city = L("city"), cityF = L("cityF");
      if (kind === 0) { prism(city, cityF, rect(x, z, 11 + rnd() * 6, 11 + rnd() * 6), 0, h * 0.65, { floor: 6, win: 0.33 }); prism(city, cityF, rect(x, z, 8, 8), h * 0.65, h, { floor: 6, win: 0.2 }); seg(city, [x, h, z], [x, h + 24, z]); addWin([x, h + 24, z], [1, 0.3, 0.25]); }
      else if (kind === 1) prism(city, cityF, ngon(x, z, 11 + rnd() * 5, 14), 0, h, { floor: 6, win: 0.33 });
      else if (kind === 2) { const r = rect(x, z, 12, 12, 0.785); prism(city, cityF, r, 0, h, { floor: 6, win: 0.33 }); r.forEach(p => seg(city, [p[0], h, p[1]], [x, h + 22, z])); }
      else { prism(city, cityF, rect(x - 9, z, 7, 10), 0, h, { floor: 6, win: 0.33 }); prism(city, cityF, rect(x + 9, z, 7, 10), 0, h * 0.9, { floor: 6, win: 0.33 }); prism(city, cityF, rect(x, z, 16, 4), h * 0.62, h * 0.66, {}); }
    });
  }
  // JBR beachfront towers ahead of the final stretch
  for (let x = 4230; x < 4960; x += 38) {
    if (Math.abs(x - STATIONS[5].x) < 90) continue;
    const z = zc(x) - 80 - rnd() * 200, h = 70 + rnd() * 170, city = L("city"), cityF = L("cityF");
    prism(city, cityF, rect(x, z, 12 + rnd() * 5, 9 + rnd() * 5, rnd() * 0.4), 0, h, { floor: 6, win: 0.34 });
    if (rnd() < 0.5) { poly(city, rect(x, z, 8, 6).map(p => [p[0], h + 8, p[1]]), true); seg(city, [x, h, z], [x, h + 8, z]); }
  }
  // Palm Jumeirah: trunk, fronds and crescent drawn on the water
  { const pd = L("palm"), px = 4420, pz = zc(4420) + 330;
    poly(pd, [[px - 14, 0.6, pz], [px - 14, 0.6, pz + 900]]); poly(pd, [[px + 14, 0.6, pz], [px + 14, 0.6, pz + 900]]);
    for (let i = 0; i < 16; i++) { const side = i % 2 ? 1 : -1, zz = pz + 220 + Math.floor(i / 2) * 82, pts = []; for (let k = 0; k <= 12; k++) { const t = k / 12; pts.push([px + side * (14 + t * 330), 0.6, zz + Math.sin(t * Math.PI * 0.5) * 120]); } poly(pd, pts); }
    const cr = []; for (let k = 0; k <= 60; k++) { const a = Math.PI * (0.05 + 0.9 * k / 60); cr.push([px - Math.cos(a) * 560, 0.6, pz + 820 + Math.sin(a) * 420]); } poly(pd, cr);
    for (let i = 0; i < 70; i++) addWin([px + (rnd() - 0.5) * 640, 2, pz + 240 + rnd() * 640], [1, 0.82, 0.55]); }
  /* ---------- more Dubai sights ---------- */
  const sight = (en, ar, x, y, z, r = 260) => SIGHTS.push({ en, ar, p: [x, y, z], r });
  const dx = L("dubaiX"), dxd = L("dubaiXd");
  const dome = (a, c, R, H, n = 14, rings = 5, onion = 0) => {   // dome of revolution (onion > 0 → pointed bulb)
    const prof = t => { const s0 = Math.sin(Math.PI / 2 * (1 - t)); return R * (s0 + onion * Math.sin(Math.PI * t) * 0.6) * (1 - t * onion * 0.3); };
    for (let i = 0; i <= rings; i++) { const t = i / (rings + 1); ringV(a, [c[0], c[1] + H * t, c[2]], Math.max(0.3, prof(t)), n); }
    for (let k = 0; k < n; k += 2) { const ang = k / n * Math.PI * 2, pts = []; for (let i = 0; i <= 8; i++) { const t = i / 8, r = prof(t); pts.push([c[0] + Math.cos(ang) * r, c[1] + H * t, c[2] + Math.sin(ang) * r]); } poly(a, pts); }
    seg(a, [c[0], c[1] + H, c[2]], [c[0], c[1] + H + R * 0.5, c[2]]);
  };
  { // Address Sky View: twin towers with a sky bridge, Downtown
    const bx = STATIONS[3].x + 300, bz = zc(STATIONS[3].x) + 330;
    prism(dx, dxd, rect(bx - 22, bz, 12, 12, 0.2), 0, 237, { floor: 6, win: 0.35 }); prism(dx, dxd, rect(bx + 26, bz + 8, 11, 11, 0.2), 0, 220, { floor: 6, win: 0.35 });
    prism(dx, dxd, rect(bx + 2, bz + 4, 26, 6, 0.2), 200, 212, { floor: 4 });
    sight("Address Sky View", "العنوان سكاي فيو", bx, 150, bz);
    // Dubai Opera: dhow-shaped hull, prow up
    const ox = STATIONS[3].x - 230, oz = zc(STATIONS[3].x) + 300;
    for (let i = 0; i <= 12; i++) { const t = i / 12, x = ox - 60 + t * 120, h = 14 + 34 * Math.pow(t, 3), w = 26 * Math.sin(Math.PI * (0.15 + 0.85 * t)) + 4; poly(dx, [[x, 0, oz - w], [x, h, oz - w * 0.8], [x, h, oz + w * 0.8], [x, 0, oz + w]]); }
    const keel = []; for (let i = 0; i <= 12; i++) { const t = i / 12; keel.push([ox - 60 + t * 120, 14 + 34 * Math.pow(t, 3), oz]); } poly(dx, keel);
    sight("Dubai Opera", "دبي أوبرا", ox, 30, oz);
  }
  { // Atlantis The Palm on the crescent
    const ax = 4420, az = zc(4420) + 330 + 1230;
    [-62, 62].forEach(o => prism(dx, dxd, rect(ax + o, az, 24, 14), 0, 100, { floor: 5, win: 0.4 }));
    prism(dx, dxd, rect(ax, az, 40, 12), 72, 100, { floor: 4, win: 0.4 });
    const arch = []; for (let i = 0; i <= 16; i++) { const t = Math.PI * i / 16; arch.push([ax - Math.cos(t) * 38, 40 + Math.sin(t) * 30, az - 12]); } poly(dx, arch);
    poly(dx, [[ax - 20, 100, az - 12], [ax, 118, az - 12], [ax + 20, 100, az - 12]]);
    sight("Atlantis The Palm", "أتلانتس النخلة", ax, 60, az, 700);
    sight("Palm Jumeirah", "نخلة جميرا", 4420, 10, zc(4420) + 700, 420);
  }
  { // Jumeirah Beach Hotel wave beside Burj Al Arab
    const jx = STATIONS[5].x - 440, jz = zc(STATIONS[5].x) + 210;
    for (let i = 0; i <= 18; i++) { const t = i / 18, x = jx - 90 + t * 180, h = 104 * Math.max(0.12, 1 - Math.pow((t - 0.62) / 0.62, 2)), d = 16 * Math.sin(Math.PI * t) + 6; poly(i % 3 ? dxd : dx, [[x, 0, jz - d], [x, h, jz - d * 0.4], [x, h, jz + d * 0.4], [x, 0, jz + d]]); }
    const crest = []; for (let i = 0; i <= 18; i++) { const t = i / 18; crest.push([jx - 90 + t * 180, 104 * Math.max(0.12, 1 - Math.pow((t - 0.62) / 0.62, 2)), jz]); } poly(dx, crest);
    sight("Jumeirah Beach Hotel", "فندق جميرا بيتش", jx, 60, jz);
  }
  sight("Al Fahidi wind towers", "البستكية · الفهيدي", 150, 12, -200, 380);
  sight("Dubai Frame", "إطار دبي", STATIONS[1].x, 80, zc(STATIONS[1].x) + 240);
  sight("Museum of the Future", "متحف المستقبل", STATIONS[2].x, 58, zc(STATIONS[2].x) + 210);
  sight("Emirates Towers", "أبراج الإمارات", STATIONS[2].x, 200, zc(STATIONS[2].x) - 240, 420);
  sight("Burj Khalifa", "برج خليفة", STATIONS[3].x + 40, 400, zc(STATIONS[3].x) + 520, 520);
  sight("Dubai Fountain", "نافورة دبي", STATIONS[3].x, 20, zc(STATIONS[3].x) + 270);
  sight("Cayan Tower", "برج كيان", STATIONS[4].x - 30, 150, zc(STATIONS[4].x) - 250);
  sight("Dubai Marina", "مرسى دبي", STATIONS[4].x - 100, 120, zc(STATIONS[4].x) - 380, 420);
  sight("Ain Dubai", "عين دبي", STATIONS[4].x + 60, 140, zc(STATIONS[4].x) + 620, 360);
  sight("Burj Al Arab", "برج العرب", STATIONS[5].x + 40, 150, zc(STATIONS[5].x) + 560, 380);

  /* ---------- Abu Dhabi ---------- */
  const ad = L("ad"), adD = L("adD");
  // E11 coastal highway and desert between the cities
  for (let x = 5600; x < 9800; x += 20) { [-34, -24, -16, 16, 24, 34].forEach(o => seg(L("road"), [x, 0.05, o], [x + 20, 0.05, o])); if (x % 120 === 0) { palm(L("detail"), x, -10); palm(L("detail"), x + 60, 10); } }
  { // Louvre Abu Dhabi: floating lattice dome over the water, museum city beneath
    const lx = 7400, lz = 320, R = 92, rim = 24, rise = 16, yAt = r => rim + rise * (1 - (r / R) * (r / R));
    for (let i = 1; i <= 10; i++) { const r = R * i / 10; ringV(i % 2 ? adD : ad, [lx, yAt(r), lz], r, 72); }
    for (let k = 0; k < 48; k++) { const a0 = k / 48 * Math.PI * 2, pts = []; for (let i = 0; i <= 10; i++) { const r = R * i / 10; pts.push([lx + Math.cos(a0) * r, yAt(r), lz + Math.sin(a0) * r]); } poly(k % 2 ? adD : ad, pts); }
    for (let layer = 0; layer < 3; layer++) for (let k = 0; k < 36; k++) { const a = k / 36 * Math.PI * 2 + layer * 0.29, r1 = R * (0.25 + 0.22 * layer), r2 = R * (0.55 + 0.15 * layer); seg(adD, [lx + Math.cos(a) * r1, yAt(r1) - 0.6, lz + Math.sin(a) * r1], [lx + Math.cos(a + 0.5) * r2, yAt(r2) - 0.6, lz + Math.sin(a + 0.5) * r2]); }
    for (let k = 0; k < 140; k++) { const a = rnd() * Math.PI * 2, r = rnd() * R * 0.95; addWin([lx + Math.cos(a) * r, yAt(r) - 1, lz + Math.sin(a) * r], [0.85, 0.94, 1]); } // rain of light
    [0, 1, 2, 3].forEach(k => { const a = k * Math.PI / 2 + 0.4; seg(ad, [lx + Math.cos(a) * 62, 0, lz + Math.sin(a) * 62], [lx + Math.cos(a) * 62, yAt(62), lz + Math.sin(a) * 62]); });
    for (let i = 0; i < 26; i++) { const a = rnd() * Math.PI * 2, r = 18 + rnd() * 56; prism(adD, adD, rect(lx + Math.cos(a) * r, lz + Math.sin(a) * r, 4 + rnd() * 5, 4 + rnd() * 5), 0, 5 + rnd() * 9, {}); }
    sight("Louvre Abu Dhabi", "متحف اللوفر أبوظبي", lx, 25, lz, 300);
  }
  { // Etihad Towers: five bulging towers
    const ex = 7920, ez = -230;
    [[0, 0, 305], [46, 30, 277], [-44, 34, 260], [24, -46, 234], [-28, -50, 218]].forEach(([ox, oz, h], ti) => {
      const r0 = 15 - ti, rings = [];
      for (let y = 0; y <= h; y += 8) { const k = 1 + 0.28 * Math.sin(Math.PI * y / h), lean = (y / h) * (y / h) * 8; rings.push(ngon(ex + ox + lean, ez + oz, r0 * k, 16).map(p => [p[0], y, p[1]])); }
      rings.forEach((r, i) => poly(i % 4 ? adD : ad, r, true));
      for (let v = 0; v < 16; v += 2) poly(ad, rings.map(r => r[v]));
      rings.forEach((r, i) => { if (i % 2 === 0) r.forEach((q, j) => { if (rnd() < 0.3) addWin(q, [1, 0.88, 0.7]); }); });
    });
    sight("Etihad Towers", "أبراج الاتحاد", ex, 160, ez, 380);
  }
  { // Emirates Palace: long palace, grand central dome and rows of small domes
    const px = 8160, pz = 330;
    prism(ad, adD, rect(px, pz, 150, 26), 0, 24, { floor: 8, win: 0.4, winStep: 5 });
    [-1, 1].forEach(k => prism(ad, adD, rect(px + k * 150, pz + 40, 22, 60), 0, 22, { floor: 8, win: 0.4 }));
    dome(ad, [px, 24, pz], 26, 34, 24, 6); ringV(ad, [px, 24, pz], 28, 24);
    for (let x = px - 130; x <= px + 130; x += 26) if (Math.abs(x - px) > 40) dome(adD, [x, 24, pz], 6, 7, 10, 2);
    sight("Emirates Palace", "قصر الإمارات", px, 40, pz, 340);
  }
  { // Aldar HQ: the vertical coin, facing the approach (disc in the y–z plane)
    const ax = 8520, az = -170, R = 60, cy = 62;
    [-9, 9].forEach(o => { for (let r = 12; r <= R; r += 12) ringV(r === R ? ad : adD, [ax + o, cy, az], r, 56, "x"); });
    for (let k = 0; k < 24; k++) { const a = k / 24 * Math.PI * 2; seg(ad, [ax - 9, cy + Math.sin(a) * R, az + Math.cos(a) * R], [ax + 9, cy + Math.sin(a) * R, az + Math.cos(a) * R]); }
    for (let fam = -1; fam <= 1; fam += 2) for (let c = -R; c <= R; c += 10) {
      const dir = [Math.cos(fam * Math.PI / 3), Math.sin(fam * Math.PI / 3)], n = [-dir[1], dir[0]], dd = R * R - c * c; if (dd <= 0) continue; const h = Math.sqrt(dd);
      seg(adD, [ax - 9.2, cy + n[1] * c - dir[1] * h, az + n[0] * c - dir[0] * h], [ax - 9.2, cy + n[1] * c + dir[1] * h, az + n[0] * c + dir[0] * h]);
    }
    for (let k = 0; k < 90; k++) { const a = rnd() * Math.PI * 2, r = rnd() * R; addWin([ax - 9.5, cy + Math.sin(a) * r, az + Math.cos(a) * r], [1, 0.88, 0.66]); }
    sight("Aldar HQ", "مقر الدار", ax, 62, az, 340);
  }
  { // Yas Island: hotel towers under a flowing gridshell canopy
    const yx = 6560, yz = -260;
    [-40, 40].forEach(o => prism(ad, adD, rect(yx + o, yz, 26, 16), 0, 48, { floor: 4, win: 0.4 }));
    for (let i = 0; i <= 22; i++) { const t = i / 22, x = yx - 110 + t * 220, h = 54 + 18 * Math.sin(Math.PI * t), w = 34 + 12 * Math.sin(Math.PI * t * 2), arc = []; for (let j = 0; j <= 10; j++) { const u = Math.PI * j / 10; arc.push([x, 4 + Math.sin(u) * h, yz - Math.cos(u) * w]); } poly(i % 2 ? adD : ad, arc); }
    for (let j = 1; j < 10; j += 2) { const pts = []; for (let i = 0; i <= 22; i++) { const t = i / 22, x = yx - 110 + t * 220, h = 54 + 18 * Math.sin(Math.PI * t), w = 34 + 12 * Math.sin(Math.PI * t * 2), u = Math.PI * j / 10; pts.push([x, 4 + Math.sin(u) * h, yz - Math.cos(u) * w]); } poly(adD, pts); }
    for (let k = 0; k < 160; k++) addWin([yx - 110 + rnd() * 220, 6 + rnd() * 60, yz - 30 + rnd() * 60], [0.7, 0.85, 1]);
    sight("Yas Island", "جزيرة ياس", yx, 40, yz, 420);
  }
  { // Capital Gate: the leaning tower
    const cx0 = 8720, cz0 = 190, H = 160, ox = y => -0.34 * y * (y / H);
    const rings = []; for (let y = 0; y <= H; y += 5) rings.push(rect(cx0 + ox(y), cz0, 14, 14, 0.15).map(p => [p[0], y, p[1]]));
    rings.forEach((r, i) => poly(i % 4 ? adD : ad, r, true));
    for (let c = 0; c < 4; c++) poly(ad, rings.map(r => r[c]));
    for (let i = 0; i < rings.length - 4; i += 4) for (let c = 0; c < 4; c++) { seg(adD, rings[i][c], rings[i + 4][(c + 1) % 4]); seg(adD, rings[i][(c + 1) % 4], rings[i + 4][c]); }
    sight("Capital Gate", "بوابة العاصمة", cx0, 80, cz0, 300);
  }
  { // Sheikh Zayed Grand Mosque: courtyard, arcades, domes, four minarets, reflecting pools
    const m = LM[6].main, md = LM[6].detail, mx = 9400, mz = 0, HW = 175, HD = 125;
    prism(m, md, rect(mx, mz, HW, HD), 0, 12, {});
    prism(md, md, rect(mx + 20, mz, HW - 40, HD - 22), 0, 10, {});
    for (let x = mx - HW + 30; x <= mx + HW - 10; x += 10) [mz - HD + 22, mz + HD - 22].forEach(z => { seg(md, [x, 0, z], [x, 8, z]); const arc = []; for (let i = 0; i <= 6; i++) { const t = Math.PI * i / 6; arc.push([x + 5 - Math.cos(t) * 5, 8 + Math.sin(t) * 2.6, z]); } poly(md, arc); });
    for (let x = mx - HW + 20; x <= mx + HW - 10; x += 26) [mz - HD + 11, mz + HD - 11].forEach(z => dome(md, [x, 12, z], 5, 6, 10, 2, 0.5));
    // prayer hall at the west end with the grand dome
    prism(m, md, rect(mx - HW + 40, mz, 40, HD - 8), 0, 24, { floor: 8 });
    dome(m, [mx - HW + 40, 24, mz], 19, 34, 24, 7, 0.6); ringV(m, [mx - HW + 40, 24, mz], 20, 24);
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => dome(md, [mx - HW + 40 + a * 26, 24, mz + b * 60], 10, 17, 16, 4, 0.6));
    for (let z = -90; z <= 90; z += 30) if (Math.abs(z) > 70 || Math.abs(z) < 20) dome(md, [mx - HW + 60, 24, mz + z], 6, 9, 12, 2, 0.6);
    // minarets
    [[-1, -1], [-1, 1], [1, -1], [1, 1]].forEach(([a, b]) => {
      const x = mx + a * (HW + 6), z = mz + b * (HD + 6);
      prism(m, md, rect(x, z, 5, 5), 0, 34, { floor: 8 });
      prism(m, md, ngon(x, z, 4.2, 8), 34, 74, { floor: 10 });
      prism(m, md, ngon(x, z, 3.2, 12), 74, 96, { floor: 11 });
      ringV(m, [x, 74, z], 6, 12); ringV(m, [x, 96, z], 4.4, 12);
      dome(m, [x, 96, z], 3.2, 6, 10, 2, 0.6); addWin([x, 106, z], [1, 0.92, 0.75]);
    });
    // reflecting pools
    [[-1], [1]].forEach(([b]) => { const z = mz + b * (HD + 34); poly(md, rect(mx + 10, z, HW - 20, 12).map(p => [p[0], 0.5, p[1]]), true); for (let x = mx - HW + 40; x < mx + HW - 20; x += 12) addWin([x, 0.6, z], [0.7, 0.85, 1]); });
    for (let x = mx - HW; x <= mx + HW; x += 5) [mz - HD, mz + HD, mz - HD + 22, mz + HD - 22].forEach(z => addWin([x, 6 + rnd() * 4, z], [1, 0.9, 0.72]));
    for (let z = mz - HD; z <= mz + HD; z += 5) [mx - HW, mx + HW].forEach(x => addWin([x, 6 + rnd() * 4, z], [1, 0.9, 0.72]));
    for (let i = 0; i < 60; i++) { const a = rnd() * Math.PI * 2, r = rnd() * 19; addWin([mx - HW + 40 + Math.cos(a) * r, 26 + rnd() * 30, mz + Math.sin(a) * r], [0.85, 0.92, 1]); }
    sight("Sheikh Zayed Grand Mosque", "جامع الشيخ زايد الكبير", mx, 40, mz, 600);
  }
  // Abu Dhabi skyline behind the landmarks (Corniche)
  for (let i = 0; i < 40; i++) { const x = 7300 + rnd() * 2400, z = -380 - rnd() * 520, h = 60 + rnd() * 200; if (Math.hypot(x - 7920, z + 230) < 120) continue; prism(L("city"), L("cityF"), rnd() < 0.5 ? rect(x, z, 10 + rnd() * 6, 10 + rnd() * 6, rnd()) : ngon(x, z, 10 + rnd() * 5, 14), 0, h, { floor: 6, win: 0.32 }); }

  // Desert dunes on the horizon
  const dunes = L("dune");
  for (let r = 0; r < 4; r++) { const pts = []; for (let x = -1500; x <= 10600; x += 40) pts.push([x, 30 + r * 18 + 22 * Math.sin(x / 210 + r) + 12 * Math.sin(x / 77 + r * 2), -1900 - r * 140]); poly(dunes, pts); }

  /* ---------- materials & meshes ---------- */
  const lineMesh = (arr, color, opacity, fog = true) => {
    if (!arr.length) return null;
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(arr, 3));
    const mesh = new T.LineSegments(g, new T.LineBasicMaterial({ color, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, fog }));
    scene.add(mesh); return mesh;
  };
  const AMB = 0xf0c48a;
  lineMesh(layers.grid, 0xeef2f4, 0.035);
  lineMesh(layers.road, AMB, 0.16);
  lineMesh(layers.guide, AMB, 0.42);
  lineMesh(layers.rail, 0xffe2b8, 0.75);
  lineMesh(layers.detail, AMB, 0.2);
  lineMesh(layers.city, AMB, 0.3);
  lineMesh(layers.cityF, AMB, 0.09);
  lineMesh(layers.calli, 0xdff0ff, 0.95);
  lineMesh(layers.dune, AMB, 0.14, false);
  lineMesh(layers.palm, 0x8fd4c1, 0.34);
  lineMesh(layers.dubaiX, AMB, 0.62);
  lineMesh(layers.dubaiXd, AMB, 0.2);
  lineMesh(layers.ad, 0xdfe9f5, 0.75);
  lineMesh(layers.adD, 0xdfe9f5, 0.26);
  // The Burj Khalifa ignores fog so it reads as the destination from the very first frame.
  const lmMain = LM.map((l, i) => lineMesh(l.main, STATIONS[i].color, 0.9, i !== 3));
  LM.forEach((l, i) => lineMesh(l.detail, STATIONS[i].color, i === 3 ? 0.16 : 0.32, i !== 3));

  const dot = (() => { const c = document.createElement("canvas"); c.width = c.height = 64; const x = c.getContext("2d"); const g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, "rgba(255,255,255,1)"); g.addColorStop(0.25, "rgba(255,255,255,.8)"); g.addColorStop(1, "rgba(255,255,255,0)"); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new T.CanvasTexture(c); })();
  const pointMesh = (pos, cols, size, opacity, fog = true) => {
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.Float32BufferAttribute(pos, 3)); if (cols) g.setAttribute("color", new T.Float32BufferAttribute(cols, 3));
    const p = new T.Points(g, new T.PointsMaterial({ size, map: dot, vertexColors: !!cols, color: cols ? 0xffffff : 0xf0c48a, transparent: true, opacity, blending: T.AdditiveBlending, depthWrite: false, sizeAttenuation: true, fog }));
    scene.add(p); return p;
  };
  pointMesh(W, WC, low ? 3.4 : 2.6, 0.95);

  // Stars, moon, bokeh, beacons
  { const s = []; for (let i = 0; i < 1600; i++) { const a = rnd() * Math.PI * 2, e = 0.08 + rnd() * 1.2, r = 4200; s.push(2500 + Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r * 0.6 + 200, Math.sin(a) * Math.cos(e) * r); } pointMesh(s, null, 9, 0.55, false); }
  const moon = new T.Sprite(new T.SpriteMaterial({ map: dot, color: 0xfff1d6, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false, fog: false }));
  moon.scale.set(260, 260, 1); scene.add(moon);
  const moonRing = lineMesh((() => { const a = []; ringV(a, [0, 0, 0], 52, 64, "z"); return a; })(), 0xfff1d6, 0.6, false);
  { const b = [], bc = []; const tint = [[0.94, 0.77, 0.54], [0.61, 0.77, 0.89], [1, 0.62, 0.48], [0.71, 0.89, 0.63]];
    for (let i = 0; i < 90; i++) { const x = -300 + rnd() * 5600, side = rnd() < 0.5 ? -1 : 1; b.push(x, 6 + rnd() * 50, zc(x) + side * (25 + rnd() * 80)); const t = tint[Math.floor(rnd() * 4)]; bc.push(t[0], t[1], t[2]); }
    pointMesh(b, bc, 22, 0.22); }
  const beaconPos = [ride.burjTop[0], 828, ride.burjTop[2]];
  const beacon = pointMesh(beaconPos, null, 40, 1, false); beacon.material.color.set(0xff5a4a);

  // Traffic on Sheikh Zayed Road
  const CARS = low ? 160 : 360, carPos = new Float32Array(CARS * 3), carCol = new Float32Array(CARS * 3), carSeed = [];
  for (let i = 0; i < CARS; i++) { const dir = i % 2 ? 1 : -1; carSeed.push({ o: rnd() * 6200, lane: dir * (20 + Math.floor(rnd() * 4) * 4), v: 18 + rnd() * 16, dir }); const c = dir > 0 ? [1, 0.25, 0.2] : [1, 0.95, 0.85]; carCol.set(c, i * 3); }
  const carsG = new T.BufferGeometry(); carsG.setAttribute("position", new T.BufferAttribute(carPos, 3)); carsG.setAttribute("color", new T.BufferAttribute(carCol, 3));
  scene.add(new T.Points(carsG, new T.PointsMaterial({ size: 2.4, map: dot, vertexColors: true, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false })));

  // Fountain jets
  const jetPos = new Float32Array(fountain.jets.length * 6);
  const jetG = new T.BufferGeometry(); jetG.setAttribute("position", new T.BufferAttribute(jetPos, 3));
  scene.add(new T.LineSegments(jetG, new T.LineBasicMaterial({ color: 0xdff0ff, transparent: true, opacity: 0.8, blending: T.AdditiveBlending, depthWrite: false })));
  const sprayPos = new Float32Array(fountain.jets.length * 3);
  const sprayG = new T.BufferGeometry(); sprayG.setAttribute("position", new T.BufferAttribute(sprayPos, 3));
  const spray = new T.Points(sprayG, new T.PointsMaterial({ size: 9, map: dot, color: 0xdff0ff, transparent: true, opacity: 0.5, blending: T.AdditiveBlending, depthWrite: false })); scene.add(spray);

  // Oncoming metro train
  const trainG = (() => { const a = []; for (let c = 0; c < 5; c++) { const x0 = c * 17; prism(a, a, rect(x0 + 8, 0, 8, 1.5), 0, 3.4, {}); for (let wx = x0 + 2; wx < x0 + 15; wx += 2.6) seg(a, [wx, 1.8, -1.55], [wx + 1.6, 1.8, -1.55]); } return a; })();
  const train = lineMesh(trainG, 0xffe2b8, 0.85);

  // Platform signs
  await (document.fonts && document.fonts.load ? document.fonts.load('500 40px "IBM Plex Mono"').catch(() => {}) : Promise.resolve());
  const labels = ["Practice", "Archive", "About", "Clients", "Collections"];
  const sign = (i) => {
    const s = STATIONS[i], c = document.createElement("canvas"); c.width = 1024; c.height = 220; const x = c.getContext("2d");
    x.strokeStyle = s.css; x.globalAlpha = 0.9; x.lineWidth = 3; x.strokeRect(6, 6, 1012, 208);
    x.fillStyle = s.css; x.font = '500 34px "IBM Plex Mono", monospace'; x.textBaseline = "top";
    x.fillText(`STATION ${String(i).padStart(2, "0")}${i ? " · " + labels[i - 1].toUpperCase() : ""}`, 40, 38);
    x.globalAlpha = 1; x.fillStyle = "#eef2f4"; x.font = '400 64px "Manrope", system-ui, sans-serif'; x.fillText(s.name, 40, 100);
    x.fillStyle = s.css; x.globalAlpha = 0.85; x.font = '400 44px system-ui, sans-serif'; x.textAlign = "right"; x.direction = "rtl"; x.fillText(s.ar, 984, 110);
    const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace;
    const sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, opacity: 0.92, depthWrite: false, fog: true }));
    sp.scale.set(17, 17 * 220 / 1024, 1); sp.position.set(s.x + 46, EYE + 2.6, zc(s.x + 46) + 7.6); scene.add(sp);
  };
  STATIONS.forEach((_, i) => { if (i && i < 6) sign(i); }); // the hero carries its own station tag

  /* ---------- post-processing ---------- */
  let composer = null;
  if (!low) {
    try {
      const [{ EffectComposer }, { RenderPass }, { UnrealBloomPass }, { OutputPass }] = await Promise.all([
        import("/vendor/three/addons/postprocessing/EffectComposer.js"), import("/vendor/three/addons/postprocessing/RenderPass.js"),
        import("/vendor/three/addons/postprocessing/UnrealBloomPass.js"), import("/vendor/three/addons/postprocessing/OutputPass.js")]);
      composer = new EffectComposer(R);
      composer.addPass(new RenderPass(scene, cam));
      composer.addPass(new UnrealBloomPass(new T.Vector2(innerWidth, innerHeight), 0.62, 0.42, 0.12));
      composer.addPass(new OutputPass());
    } catch (e) { composer = null; }
  }

  /* ---------- flight path ----------
     Long sweeping arcs only. Every orbit is entered and left along its own tangent, so
     the camera never kinks; there are no zig-zags. Look targets come from the smoothed
     path tangent where none is authored. */
  const WP = [], PH = [0];
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const add = (p, l = null, a = 0) => WP.push({ p: V(...p), l: l ? V(...l) : null, a });
  const endPhase = () => PH.push(WP.length - 1);
  // orbit around c (dir +1 = counter-clockwise in x/z), returns nothing; adds n+1 points
  const orbit = (c, r, a0, a1, y0, y1, ly, n) => { for (let i = 0; i <= n; i++) { const t = i / n, ang = (a0 + (a1 - a0) * t) * Math.PI / 180, y = lerp(y0, y1, ss(t) * 0.7 + t * 0.3); add([c[0] + Math.cos(ang) * r, y, c[2] + Math.sin(ang) * r], [c[0], y + ly, c[2]], 1); } };
  const FR = [STATIONS[1].x, 0, zc(STATIONS[1].x) + 240];
  const MU = [STATIONS[2].x, 58, zc(STATIONS[2].x) + 210];
  const BK = [STATIONS[3].x + 40, 0, zc(STATIONS[3].x) + 520];
  const CY = [STATIONS[4].x - 30, 0, zc(STATIONS[4].x) - 250];
  const BA = [STATIONS[5].x + 40, 0, zc(STATIONS[5].x) + 560];
  const MQ = [9400, 0, 0];
  const SKY = [1500, 110, 240];

  // 00 · Creek: glide low over the water towards the skyline.
  add([-80, 22, -14], SKY, 1); add([90, 25, 4], SKY, 1); add([240, 30, 20], SKY, 0.8); endPhase();
  // T1 · rise over the old town, one wide right-hand arc onto the Frame's axis.
  add([480, 46, 10]); add([720, 64, -6]); add([890, 70, 30], [FR[0], 74, FR[2]], 0.5); endPhase();
  // D1 · drift towards the Frame's opening.
  const FT = [FR[0] + 6, 62, FR[2] + 220];   // look through the opening
  add([960, 69, 92], [FR[0], 70, FR[2]], 1); add([990, 66, 140], [FR[0] + 3, 66, FR[2] + 110], 1); add([1000, 64, 182], FT, 1); endPhase();
  // T2 · straight through the Frame, a wide loop back onto Sheikh Zayed Road, cruise to the Museum.
  add([1002, 63, FR[2]]); add([1022, 61, FR[2] + 130]); add([1150, 57, FR[2] + 230]); add([1330, 52, FR[2] + 150]);
  add([1420, 47, 140]); add([1520, 43, zc(1520) + 6]); add([1680, 46, zc(1680)]); add([1840, 52, 30], [MU[0], MU[1], MU[2]], 0.4); add([1945, 58, 86], MU, 0.9); endPhase();
  const MT = [MU[0] + 6, 58, MU[2] + 220];
  // D2 · settle in front of the torus.
  add([1980, 58, 122], MU, 1); add([1996, 58, 148], [MU[0] + 3, 58, MU[2] + 110], 1); add([2000, 58, 168], MT, 1); endPhase();
  // T3 · through the torus, loop back to the road, cruise to Downtown and slide onto the Burj spiral.
  add([2001, 58, MU[2]]); add([2022, 58, MU[2] + 130]); add([2150, 57, MU[2] + 230]); add([2330, 52, MU[2] + 150]);
  add([2420, 47, 130]); add([2520, 46, zc(2520) + 6]); add([2700, 64, 80]); add([2900, 84, BK[2] - 300]); endPhase();
  // D3 · Burj Khalifa: a 340° climbing spiral (enters and exits heading east).
  orbit(BK, 300, -90, 170, 92, 540, 50, 18); endPhase();
  // T4 · long dive from the top of Downtown into the Marina, sliding onto the Cayan orbit.
  add([2790, 470, 250]); add([3020, 380, 70]); add([3420, 300, 10]); add([3720, 190, -40]); add([3920, 138, -95]); endPhase();
  // D4 · Cayan Tower: a 305° climbing orbit, exit heading out to sea.
  orbit(CY, 140, 60, -120, 120, 300, 24, 12); endPhase();   // clockwise: the turn keeps one direction
  // T5 · out over the water, past Ain Dubai and the Palm, onto the Burj Al Arab orbit.
  add([3790, 275, -250]); add([3750, 225, 20]); add([3800, 175, 300]); add([3860, 150, 560]); add([3910, 138, 730]); add([4220, 122, 780]); add([4600, 108, 470]); add([4840, 98, BA[2] - 238]); endPhase();
  // D5 · Burj Al Arab: orbit the sail from the shore side round to the sea.
  orbit(BA, 240, -90, 40, 92, 180, 40, 10); endPhase();
  // T6 · down the coast to Abu Dhabi: under the Louvre dome, past Etihad Towers, Emirates
  //      Palace, Aldar HQ and Capital Gate, onto the Grand Mosque.
  add([5420, 228, 820]); add([6120, 220, 650]); add([6720, 150, 430]); add([7060, 78, 342]); add([7240, 22, 322]);
  add([7400, 15, 320]); add([7570, 22, 318]); add([7800, 70, 250]); add([8050, 104, 160]); add([8350, 110, 70]);
  add([8650, 90, 0]); add([8930, 74, -62]); endPhase();
  // D6 · Sheikh Zayed Grand Mosque: the finale orbit behind the footer.
  orbit(MQ, 310, -165, 30, 70, 150, 24, 12); endPhase();

  const curve = new T.CatmullRomCurve3(WP.map(w => w.p), false, "centripetal");
  const N = WP.length;
  WP.forEach((w, i) => {
    if (w.l) return;
    const ti = i / (N - 1), d = curve.getPoint(Math.min(1, ti + 0.012)).sub(curve.getPoint(Math.max(0, ti - 0.006))).normalize();
    w.l = w.p.clone().add(d.multiplyScalar(160)); w.l.y -= 10;
  });
  const lookCurve = new T.CatmullRomCurve3(WP.map(w => w.l), false, "centripetal");
  const S = 8000, LEN = new Float32Array(S + 1); { let prev = curve.getPoint(0), acc = 0; for (let i = 1; i <= S; i++) { const q = curve.getPoint(i / S); acc += q.distanceTo(prev); LEN[i] = acc; prev = q; } }
  const lenAtT = t => { const f = t * S, i = Math.floor(f); return i >= S ? LEN[S] : lerp(LEN[i], LEN[i + 1], f - i); };
  const tAtLen = Lq => { let lo = 0, hi = S; while (lo < hi) { const m = (lo + hi) >> 1; if (LEN[m] < Lq) lo = m + 1; else hi = m; } const i = Math.max(1, lo); return clamp((i - 1 + (Lq - LEN[i - 1]) / Math.max(1e-6, LEN[i] - LEN[i - 1])) / S); };
  const PL = PH.map(i => lenAtT(i / (N - 1)));

  // Scroll → distance: monotone cubic (Fritsch–Carlson) through the phase knots, so speed is
  // continuous everywhere: slow at the sites, faster between them, never a sudden change.
  let KX = [0, 1], KY = [0, 1], KM = [0, 0];
  function buildSpeed() {
    if (!BOUNDS) return;
    KX = BOUNDS.slice(0, PL.length); KY = PL.slice(0, KX.length);
    const n = KX.length, dk = [], m = new Array(n).fill(0);
    for (let i = 0; i < n - 1; i++) dk.push((KY[i + 1] - KY[i]) / Math.max(1, KX[i + 1] - KX[i]));
    m[0] = dk[0]; m[n - 1] = dk[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = dk[i - 1] * dk[i] <= 0 ? 0 : (dk[i - 1] + dk[i]) / 2;
    for (let i = 0; i < n - 1; i++) { if (dk[i] === 0) { m[i] = m[i + 1] = 0; continue; } const a = m[i] / dk[i], b = m[i + 1] / dk[i], h = a * a + b * b; if (h > 9) { const t = 3 / Math.sqrt(h); m[i] = t * a * dk[i]; m[i + 1] = t * b * dk[i]; } }
    KM = m;
  }
  function distAt(y) {
    const n = KX.length; if (y <= KX[0]) return KY[0]; if (y >= KX[n - 1]) return KY[n - 1];
    let i = 0; while (i < n - 2 && y > KX[i + 1]) i++;
    const h = KX[i + 1] - KX[i], t = (y - KX[i]) / h, t2 = t * t, t3 = t2 * t;
    return (2 * t3 - 3 * t2 + 1) * KY[i] + (t3 - 2 * t2 + t) * h * KM[i] + (-2 * t3 + 3 * t2) * KY[i + 1] + (t3 - t2) * h * KM[i + 1];
  }
  // Critically damped spring (no overshoot): the camera carries momentum instead of snapping.
  const damp = (cur, target, vel, smooth, dt) => { const o = 2 / smooth, x = o * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), ch = cur - target, tmpv = (vel + o * ch) * dt; const nv = (vel - o * tmpv) * e; return [target + (ch + tmpv) * e, nv]; };

  const look = new T.Vector3(), lookT = new T.Vector3(), tmp = new T.Vector3(), ldir = new T.Vector3();
  let mx = 0, my = 0, smx = 0, smy = 0, curL = 0, velL = 0, lastP = null, v = 0, roll = 0, yawPrev = null, t0 = performance.now(), lt = t0;
  addEventListener("pointermove", e => { mx = e.clientX / innerWidth - 0.5; my = e.clientY / innerHeight - 0.5; }, { passive: true });

  function resize() {
    R.setSize(innerWidth, innerHeight, false);
    cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
    if (composer) composer.setSize(innerWidth, innerHeight);
    buildKeys(); buildSpeed();
  }
  resize(); addEventListener("resize", resize, { passive: true });
  new ResizeObserver(() => { buildKeys(); buildSpeed(); }).observe(document.querySelector("main"));

  ride.sim = (pxPerMs = 1.6, dtMs = 1000 / 60) => {
    const max = document.documentElement.scrollHeight - innerHeight, out = []; let y = 0, L = distAt(0), vL = 0, lk = null, rl = 0, yp = null;
    while (y < max) { y = Math.min(max, y + pxPerMs * dtMs); const dt = dtMs / 1000; [L, vL] = damp(L, distAt(y), vL, 0.55, dt);
      const tq = tAtLen(L), ps = curve.getPoint(tq), td = lookCurve.getPoint(tq).sub(ps).normalize(); lk = lk ? lk.lerp(td, 1 - Math.exp(-dt / 0.5)).normalize() : td.clone();
      const yaw = Math.atan2(lk.z, lk.x); let yr = 0; if (yp !== null) { let d = yaw - yp; d = Math.atan2(Math.sin(d), Math.cos(d)); yr = d / dt; } yp = yaw; rl = lerp(rl, clamp(-yr * 0.09, -0.12, 0.12), 1 - Math.exp(-dt / 0.7));
      out.push([y, ps.x, ps.y, ps.z, ps.x + lk.x * 100, ps.y + lk.y * 100, ps.z + lk.z * 100, rl]); }
    return out;
  };
  let wi = 0, w = 0;
  function frame(now) {
    const dt = Math.max(1e-3, Math.min(64, now - lt) / 1000); lt = now;
    const t = (now - t0) / 1000;
    const { k, p } = phaseAt(scrollY);
    const dwell = k % 2 === 0;
    const targetL = distAt(scrollY);
    if (RM || lastP === null) { curL = targetL; velL = 0; } else { [curL, velL] = damp(curL, targetL, velL, 0.55, dt); }
    const tt = tAtLen(curL);
    const pos = curve.getPoint(tt);
    lookCurve.getPoint(tt, lookT);
    const intro = RM ? 1 : 1 - Math.pow(1 - clamp(t / 4.5), 3);
    pos.add(tmp.set(-120, 46, -30).multiplyScalar(1 - intro));
    if (lastP) v = lerp(v, Math.abs(velL), 1 - Math.exp(-dt / 0.4)); lastP = (lastP || new T.Vector3()).copy(pos);
    smx = lerp(smx, RM ? 0 : mx, 1 - Math.exp(-dt / 1.2)); smy = lerp(smy, RM ? 0 : my, 1 - Math.exp(-dt / 1.2));
    cam.position.copy(pos);
    lookT.x += smx * 18; lookT.y -= smy * 12;
    // Smooth the view *direction* (not the target point), so it can never whip round.
    const tdir = tmp.copy(lookT).sub(pos).normalize();
    if (!ldir.lengthSq()) ldir.copy(tdir); else ldir.lerp(tdir, RM ? 1 : 1 - Math.exp(-dt / 0.5)).normalize();
    look.copy(pos).addScaledVector(ldir, 100);
    cam.up.set(0, 1, 0); cam.lookAt(look);
    // Gentle banking from the actual turn rate of the view direction.
    const dir = ldir, yaw = Math.atan2(dir.z, dir.x);
    let yr = 0; if (yawPrev !== null) { let d = yaw - yawPrev; d = Math.atan2(Math.sin(d), Math.cos(d)); yr = d / dt; } yawPrev = yaw;
    roll = lerp(roll, RM ? 0 : clamp(-yr * 0.09, -0.12, 0.12), 1 - Math.exp(-dt / 0.7));
    cam.rotateZ(roll);
    wi = dwell ? k / 2 : (k + 1) / 2; w = dwell ? 1 : ss(clamp((p - 0.6) / 0.4));
    // Lens: slightly tighter at the sites, a touch wider at cruising speed.
    const base = innerWidth < innerHeight ? 72 : 56, fov = base - (dwell ? 3 : 0) + 6 * clamp(v / 160);
    cam.fov = lerp(cam.fov, fov, RM ? 1 : 1 - Math.exp(-dt / 0.9)); cam.updateProjectionMatrix();
    // "Now passing" captions during flights.
    if (ride.caption) {
      let best = null, bd = 1e9; const fwd = tmp.copy(look).sub(pos).normalize();
      if (!dwell || k === 0) SIGHTS.forEach(sg => { const dx2 = sg.p[0] - pos.x, dy2 = sg.p[1] - pos.y, dz2 = sg.p[2] - pos.z, d = Math.hypot(dx2, dy2, dz2); if (d < sg.r * 1.6 && (dx2 * fwd.x + dy2 * fwd.y + dz2 * fwd.z) / d > 0.55 && d < bd) { bd = d; best = sg; } });
      ride.caption(k === 0 && p < 0.5 ? null : best);
    }
    const cx = pos.x;
    ride.dbg = [pos.x, pos.y, pos.z, look.x, look.y, look.z, roll, cam.fov];

    // living city
    if (!RM) {
      waterQuads.forEach(({ g, base }) => { const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 3) { const x = base[i], zz = base[i + 2]; a[i + 1] = 0.4 + 0.55 * Math.sin(zz * 0.035 + t * 1.1 + x * 0.02) + 0.3 * Math.sin(x * 0.07 - t * 0.7 + zz * 0.011) + 0.14 * Math.sin((x + zz) * 0.19 + t * 2.1); } g.attributes.position.needsUpdate = true; });
      dhows.forEach(d => { d.m.position.y = Math.sin(t * 0.9 + d.ph) * 0.35; d.m.rotation.z = Math.sin(t * 0.7 + d.ph) * 0.02; });
      if (wheel.g) wheel.g.rotation.z = t * 0.025;
      for (let i = 0; i < CARS; i++) { const c = carSeed[i], xx = -600 + ((c.o + t * c.v * c.dir) % 6200 + 6200) % 6200; carPos[i * 3] = xx; carPos[i * 3 + 1] = 0.8; carPos[i * 3 + 2] = zc(xx) + c.lane; }
      carsG.attributes.position.needsUpdate = true;
      fountain.jets.forEach(([x, zz, i], k) => { const h = Math.max(4, 55 * Math.pow(Math.max(0, Math.sin(t * 1.6 - i * 0.28) * Math.sin(t * 0.4)), 1.4) + 6); jetPos.set([x, 0.4, zz, x, h, zz], k * 6); sprayPos.set([x, h, zz], k * 3); });
      jetG.attributes.position.needsUpdate = true; sprayG.attributes.position.needsUpdate = true;
      beacon.material.opacity = (t % 2.2) < 0.18 ? 1 : 0.12;
      if (train) { const tx = 5800 - ((t * 38) % 6800); train.position.set(tx, TRACK_Y + 0.4, zc(tx) + 2.6); train.rotation.y = -Math.atan(dzc(tx)); }
    } else {
      fountain.jets.forEach(([x, zz], k) => { jetPos.set([x, 0.4, zz, x, 30, zz], k * 6); sprayPos.set([x, 30, zz], k * 3); });
      jetG.attributes.position.needsUpdate = true; sprayG.attributes.position.needsUpdate = true;
      if (train) train.visible = false;
    }
    moon.position.set(cx + 1500, 520, -900); moonRing.position.copy(moon.position); moonRing.lookAt(cam.position);
    // emphasise the current landmark
    lmMain.forEach((mm, i) => { if (mm) mm.material.opacity = (i === 3 ? 0.42 + 0.5 * clamp(1 - Math.abs(cx - STATIONS[3].x) / 1400) : 0.55) + 0.4 * (i === wi ? w : 0) * (i === 3 ? 0.2 : 1); });

    // HUD values
    ride.speed = clamp(v * 3.6 * 0.3, 0, 260); if (ride.speed < 3) ride.speed = 0;
    ride.alt = Math.max(0, pos.y); ride.site = wi; ride.dwell = dwell;
    if (ride.hud) ride.hud();

    if (composer) composer.render(); else R.render(scene, cam);
  }

  canvas.classList.add("is-ready");
  if (RM) {
    let pend = false; const draw = () => { pend = false; frame(performance.now()); };
    addEventListener("scroll", () => { if (!pend) { pend = true; requestAnimationFrame(draw); } }, { passive: true });
    addEventListener("resize", () => requestAnimationFrame(draw), { passive: true });
    draw(); return;
  }
  let fr = 0, lastY = -1, still = 0;
  const loop = now => {
    requestAnimationFrame(loop);
    if (document.hidden) return;
    if (scrollY !== lastY) { lastY = scrollY; still = 0; } else still++;
    fr++; const every = still > 120 ? (low ? 4 : 2) : 1;
    if (fr % every) return;
    frame(now);
  };
  requestAnimationFrame(loop);
}
