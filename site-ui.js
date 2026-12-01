/* Homepage UI: progress rail, active nav state and scroll reveals. */
(() => {
  "use strict";
  const RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));

  // Stop rail + header nav state.
  const rail = document.querySelector(".stop-rail");
  const stops = rail ? [...rail.querySelectorAll("a[data-stop]")] : [];
  const targets = stops.map(a => document.getElementById(a.dataset.stop));
  const fill = rail && rail.querySelector(".stop-rail-fill");
  const navLinks = [...document.querySelectorAll(".header-nav a[href^='#']")].map(a => {
    const el = document.querySelector(a.getAttribute("href"));
    return { a, section: el ? el.closest("section") : null };
  });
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
  }
  const run = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener("scroll", run, { passive: true });
  addEventListener("resize", run, { passive: true });
  update();

  // Scroll reveals: opt-in, so content is never hidden without JS or for reduced motion.
  if (RM || !("IntersectionObserver" in window)) return;
  const items = [];
  [".practice-grid", ".role-strip", ".client-bank-groups", ".collection-links", ".faq-list"].forEach(sel => document.querySelectorAll(sel).forEach(parent => {
    [...parent.querySelectorAll(":scope > *, :scope > .practice-column > *")].filter(el => !el.classList.contains("practice-column")).forEach((el, i) => {
      el.setAttribute("data-reveal", ""); el.style.setProperty("--i", String(i % 8)); items.push(el);
    });
  }));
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
