// Polish layer: masked word reveals on section headings, and a pointer flashlight across project grids.
// Transform/opacity only, observers instead of scroll handlers, nothing runs for reduced motion.
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce) return;

  // ---------- 1. masked word reveal ----------
  // Each word rises out of its own clip as the heading enters the viewport. Inline markup (em, span, br) is kept.
  const heads = document.querySelectorAll('.approach h2, .project-index h2, .faq h2, .contact h2, .vo h2, .bts-head h2');
  const wrapWords = (node, state) => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const parts = n.textContent.split(/(\s+)/);
        if (!n.textContent.trim()) return;
        const frag = document.createDocumentFragment();
        parts.forEach(p => {
          if (!p) return;
          if (/^\s+$/.test(p)) { frag.appendChild(document.createTextNode(p)); return; }
          const o = document.createElement('span'); o.className = 'mw';
          const i = document.createElement('span'); i.className = 'mw-i'; i.textContent = p;
          i.style.setProperty('--i', state.n++); o.appendChild(i); frag.appendChild(o);
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && !/^(BR|SMALL|SVG)$/.test(n.nodeName)) wrapWords(n, state);
    });
  };
  const io = new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add('mw-in'); io.unobserve(e.target);
  }), { rootMargin: '0px 0px -12% 0px' });
  heads.forEach(h => {
    if (h.dataset.mw) return; h.dataset.mw = '1';
    h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim());
    wrapWords(h, { n: 0 });
    h.querySelectorAll('.mw').forEach(w => w.setAttribute('aria-hidden', 'true'));
    h.classList.add('mw-ready'); io.observe(h);
  });

  // ---------- 2. flashlight on project grids ----------
  // The light follows the pointer: card surfaces glow softly and the 1px grid lines brighten near the cursor.
  if (!matchMedia('(pointer: fine)').matches) return;
  document.querySelectorAll('.project-grid').forEach(grid => {
    let raf = 0, px = 0, py = 0;
    const paint = () => {
      raf = 0; const g = grid.getBoundingClientRect();
      grid.style.setProperty('--gx', (px - g.left).toFixed(0) + 'px'); grid.style.setProperty('--gy', (py - g.top).toFixed(0) + 'px');
      for (const c of grid.children) { const r = c.getBoundingClientRect();
        c.style.setProperty('--x', (px - r.left).toFixed(0) + 'px'); c.style.setProperty('--y', (py - r.top).toFixed(0) + 'px'); }
    };
    grid.addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; if (!raf) raf = requestAnimationFrame(paint); }, { passive: true });
    grid.addEventListener('pointerenter', () => grid.classList.add('fl-on'));
    grid.addEventListener('pointerleave', () => grid.classList.remove('fl-on'));
    grid.classList.add('fl');
  });
})();
