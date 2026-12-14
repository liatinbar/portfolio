// Header border on scroll + gentle reveal on enter. Content stays visible if this script fails.
(() => {
  const header = document.querySelector(".top");
  const onScroll = () => header && header.classList.toggle("scrolled", scrollY > 8);
  addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  const els = document.querySelectorAll(".reveal");
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  document.documentElement.classList.add("js-reveal");
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -8% 0px" });
  els.forEach((el, i) => { el.style.transitionDelay = `${(i % 4) * 60}ms`; io.observe(el); });
  // Safety net: never leave content hidden.
  setTimeout(() => els.forEach((el) => el.classList.add("in")), 2500);
})();

/* Embedded demos (laptop/phone mock-ups): with a mouse you can grab the page and drag it,
   up/down or sideways, like swiping on a phone — not only scroll with the wheel.
   The demos live on this same site, so the behaviour is added to them from here. */
(() => {
  if (!matchMedia('(hover: hover) and (pointer: fine)').matches) return; // touch screens swipe natively
  const install = (win) => {
    const doc = win.document;
    if (!doc || doc.__grabScroll || doc.URL === 'about:blank') return;
    doc.__grabScroll = true; win.__grabScroll = true;
    const scrollable = (el, axis) => {
      for (; el && el !== doc.documentElement; el = el.parentElement) {
        const cs = win.getComputedStyle(el), o = axis === 'x' ? cs.overflowX : cs.overflowY;
        const big = axis === 'x' ? el.scrollWidth > el.clientWidth + 1 : el.scrollHeight > el.clientHeight + 1;
        if (big && /(auto|scroll)/.test(o)) return el;
      }
      const se = doc.scrollingElement || doc.documentElement;
      return (axis === 'x' ? se.scrollWidth > se.clientWidth + 1 : se.scrollHeight > se.clientHeight + 1) ? se : null;
    };
    let g = null, moved = false;
    doc.addEventListener('pointerdown', (e) => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      if (e.target.closest('input, textarea, select, canvas, [contenteditable], [draggable="true"], .crop, .stage')) return;
      cancelAnimationFrame(g?.fling || 0);
      g = { x: e.clientX, y: e.clientY, t: e.target, axis: null, vel: 0, lp: 0, lt: performance.now() };
      moved = false;
    }, true);
    win.addEventListener('pointermove', (e) => {
      if (!g || !(e.buttons & 1)) return;
      const dx = e.clientX - g.x, dy = e.clientY - g.y;
      if (!g.axis) {
        if (Math.hypot(dx, dy) < 6) return;
        const want = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
        g.el = scrollable(g.t, want); g.axis = want;
        if (!g.el) { g.el = scrollable(g.t, want === 'x' ? 'y' : 'x'); g.axis = want === 'x' ? 'y' : 'x'; }
        if (!g.el) { g = null; return; }
        g.s = g.axis === 'x' ? g.el.scrollLeft : g.el.scrollTop; g.lp = g.axis === 'x' ? e.clientX : e.clientY;
        moved = true; doc.documentElement.style.cursor = 'grabbing'; doc.documentElement.style.userSelect = 'none';
      }
      const p = g.axis === 'x' ? e.clientX : e.clientY, d = g.axis === 'x' ? dx : dy, now = performance.now();
      if (g.axis === 'x') g.el.scrollLeft = g.s - d; else g.el.scrollTop = g.s - d;
      g.vel = (g.lp - p) / Math.max(1, now - g.lt) * 16; g.lp = p; g.lt = now;
      e.preventDefault();
    }, { passive: false });
    win.addEventListener('pointerup', () => {
      if (!g) return; const c = g; g = null;
      doc.documentElement.style.cursor = ''; doc.documentElement.style.userSelect = '';
      if (!c.el) return;
      let v = c.vel; const step = () => { if (Math.abs(v) < 0.3) return; if (c.axis === 'x') c.el.scrollLeft += v; else c.el.scrollTop += v; v *= 0.95; c.fling = requestAnimationFrame(step); };
      requestAnimationFrame(step);
    });
    doc.addEventListener('click', (e) => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true);
    doc.addEventListener('dragstart', (e) => { if (e.target.tagName === 'IMG' || e.target.tagName === 'A') e.preventDefault(); });
  };
  document.querySelectorAll('.laptop iframe, .phone iframe, .lt-screen iframe, .lp-app iframe').forEach((f) => {
    if (/matchme\/v2\//.test(f.src)) return; // has its own grab-and-drag
    const go = () => { try { install(f.contentWindow); } catch (e) { /* not same-site: leave as is */ } };
    f.addEventListener('load', go); go();
  });
})();
