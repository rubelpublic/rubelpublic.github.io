// Motion layer for rubelpublic.github.io — light, transform-only, one rAF loop that sleeps when idle.
//  1. Hero reel: project screenshots flip inside the hero line.
//  2. Travelling logo: the header "rr" badge undocks, flies to the Brands band as a thick 3D badge, spins with
//     the scroll, then docks back into the header.
//  3. "Shipped." showcase: pinned horizontal gallery on desktop (swipe carousel on phones) with stamp pop-ins.
//  4. Guide: a tiny Rapar Rubel that changes pose and says a line for each section; click it to ask Paloan.
(() => {
  const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
  const reduce = reduceMQ.matches;
  let calm = reduce; // flips live if the visitor turns on 'reduce motion' while the page is open
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = x => x * x * (3 - 2 * x), lerp = (a, b, t) => a + (b - a) * t;
  let W = innerWidth, H = innerHeight;

  // ---------- 1. hero reel ----------
  const reel = $('.h-reel');
  if (reel && !reduce) {
    const imgs = $$('img', reel); let i = 0, vis = true;
    new IntersectionObserver(([e]) => { vis = e.isIntersecting; }).observe(reel);
    let hover = false; reel.addEventListener('pointerenter', () => { hover = true; }); reel.addEventListener('pointerleave', () => { hover = false; });
    setInterval(() => { if (!vis || document.hidden || hover || calm) return;
      imgs[i].classList.remove('on'); imgs[i].classList.add('off'); const old = imgs[i];
      setTimeout(() => old.classList.remove('off'), 600);
      i = (i + 1) % imgs.length; imgs[i].classList.add('on'); }, 1500);
  }

  // ---------- 1b. layered hero: show plate + subject together, then subtle pointer depth ----------
  const op = $('#opening');
  if (op) {
    const layers = $$('.hx-plate img, .hx-subject img', op);
    const ready = () => op.classList.add('hx-ready');
    Promise.all(layers.map(i => (i.decode ? i.decode() : Promise.resolve()).catch(() => {}))).then(ready);
    setTimeout(ready, 2500); // never leave the hero empty
    if (!reduce && matchMedia('(pointer: fine)').matches) {
      let tx = 0, ty = 0, cx = 0, cy = 0, praf = 0, inView = true;
      new IntersectionObserver(([e]) => { inView = e.isIntersecting; }).observe(op);
      const step = () => { praf = 0; cx += (tx - cx) * 0.12; cy += (ty - cy) * 0.12;
        op.style.setProperty('--mx', cx.toFixed(3)); op.style.setProperty('--my', cy.toFixed(3));
        if (Math.abs(tx - cx) + Math.abs(ty - cy) > 0.002) praf = requestAnimationFrame(step); };
      addEventListener('pointermove', e => { if (!inView || calm) return; tx = e.clientX / innerWidth * 2 - 1; ty = e.clientY / innerHeight * 2 - 1; if (!praf) praf = requestAnimationFrame(step); }, { passive: true });
    }
  }

  // ---------- 2. travelling logo: a journey down the page ----------
  // The header badge undocks, lands in a spot in each section (Brands → Manifesto → Services → Approach → Paloan),
  // travels between them with a different move each time (3D flip, wheel roll, swing), then flies home to the header.
  const home = $('.hud .home'), fly = $('.rr-fly'), ghosts = $$('.rr-ghost');
  const stops = $$('.rr-stop');
  const flyOn = !!(home && fly && stops.length) && !reduce;
  const lite = matchMedia('(pointer: coarse), (max-width: 760px)').matches; // phones/tablets: fewer layers, no ghost trail
  const MOVES = ['flip', 'roll', 'swing', 'roll', 'flip', 'roll', 'flip'];
  let big = 300, g = [{ x: 0, y: 0, s: 0 }, { x: 0, y: 0, s: 0 }], wasUndocked = false, hr = { left: 0, top: 0, width: 34, height: 34 }, range = [0, 0];
  const S = { on: false, t: 0 }; // eased logo state: the badge chases its scroll target, so it glides instead of stepping
  function dock() { S.on = false; if (!wasUndocked) return; wasUndocked = false; fly.style.opacity = 0; ghosts.forEach(x => x.style.opacity = 0); home.style.opacity = ''; }
  const stopSize = el => el.dataset.stop === 'brands' ? (lite ? Math.round(clamp(W * 0.36, 120, 170)) : Math.round(clamp(W * 0.15, 170, 240))) : lite ? 64 : Math.round(clamp(W * 0.1, 110, 160));
  function measureJourney() {
    if (!flyOn) return;
    const sec = el => el.closest('section') || el;
    const f = sec(stops[0]).getBoundingClientRect(), l = sec(stops[stops.length - 1]).getBoundingClientRect();
    range = [f.top + scrollY - H * 1.3, l.top + scrollY + l.height + H * 0.8];
  }
  function journey() {
    if (calm || scrollY < range[0] || scrollY > range[1]) { dock(); return false; }
    // layout reads first (a handful of 1px markers), then only transform writes
    const pts = stops.map(el => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, s: stopSize(el) }; });
    const head = { x: hr.left + hr.width / 2, y: hr.top + hr.height / 2, s: hr.height }, mid = H * 0.5, n = pts.length;
    let A, B, t, seg;
    if (pts[0].y > H) { dock(); return false; }
    if (pts[0].y > mid) { A = head; B = pts[0]; t = clamp((H - pts[0].y) / (H - mid)); seg = 0; }
    else if (pts[n - 1].y < mid) { t = clamp((mid - pts[n - 1].y) / (H * 0.65)); if (t >= 0.999) { dock(); return false; } A = pts[n - 1]; B = head; seg = n; }
    else { let k = 0; while (k < n - 1 && pts[k + 1].y <= mid) k++; A = pts[k]; B = pts[k + 1]; t = clamp((mid - A.y) / Math.max(1, B.y - A.y)); seg = k + 1; }
    // rest at each stop, then travel: the middle 44% of the gap is the move
    const e = (seg === 0 || seg === n) ? smooth(t) : smooth(clamp((t - 0.28) / 0.44));
    if (e < 0.004 && seg === 0) { dock(); return false; }
    if (!wasUndocked) { wasUndocked = true; home.style.opacity = 0; fly.style.opacity = 1; }
    const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1, move = MOVES[seg % MOVES.length];
    // curve the path, always bending toward the middle of the screen, and keep the badge fully on screen
    let nx = -dy / len, ny = dx / len; const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
    if (nx * (W / 2 - mx) + ny * (H / 2 - my) < 0) { nx = -nx; ny = -ny; }
    const arc = Math.sin(e * Math.PI) * Math.min(len * 0.22, W * 0.16);
    let size = lerp(A.s, B.s, e);
    const half = size * 0.62 + 8;
    const x = clamp(lerp(A.x, B.x, e) + nx * arc, half, W - half), y = lerp(A.y, B.y, e) + ny * arc;
    let rz = 0, ry = Math.sin(scrollY / 260) * 14 * (1 - Math.sin(e * Math.PI)), rx = 0;
    if (move === 'roll') { const turns = Math.max(1, Math.round(len / (Math.PI * Math.max(40, (A.s + B.s) / 2)))); rz = e * turns * 360 * (dx >= 0 ? 1 : -1); }
    else if (move === 'flip') { ry += e * 360; size *= 1 + 0.16 * Math.sin(e * Math.PI); }
    else { rx = Math.sin(e * Math.PI) * 55; rz = Math.sin(e * Math.PI * 2) * 18; size *= 1 + 0.1 * Math.sin(e * Math.PI); }
    // ease toward the target (frame-rate independent); the first frame after undocking snaps
    const now = performance.now(), dt = Math.min(64, now - (S.t || now)); S.t = now;
    const T = { x, y, size, rz, rx, ry };
    if (!S.on) { Object.assign(S, T); S.on = true; }
    else { const a = 1 - Math.exp(-dt / 55); for (const key in T) S[key] += (T[key] - S[key]) * a; }
    const settling = Math.abs(T.x - S.x) + Math.abs(T.y - S.y) + Math.abs(T.size - S.size) + (Math.abs(T.rz - S.rz) + Math.abs(T.ry - S.ry)) * 0.2 > 0.4;
    const k = S.size / big;
    fly.style.transform = `translate3d(${(S.x - big / 2).toFixed(1)}px,${(S.y - big / 2).toFixed(1)}px,0) scale(${k.toFixed(4)}) rotateZ(${S.rz.toFixed(1)}deg) rotateX(${S.rx.toFixed(1)}deg) rotateY(${S.ry.toFixed(1)}deg)`;
    if (lite) return settling;
    // ghost trail: lags behind and only shows while the badge is moving fast
    let px = S.x, py = S.y, ps = k; const rzS = S.rz, ryS = S.ry;
    g.forEach((q, j) => { q.x += (px - q.x) * 0.32; q.y += (py - q.y) * 0.32; q.s += (ps - q.s) * 0.32;
      const sp = Math.hypot(px - q.x, py - q.y) + Math.abs(ps - q.s) * 300;
      ghosts[j].style.opacity = (clamp(sp / 140) * (j ? 0.12 : 0.22)).toFixed(3);
      ghosts[j].style.transform = `translate3d(${(q.x - big / 2).toFixed(1)}px,${(q.y - big / 2).toFixed(1)}px,0) scale(${q.s.toFixed(4)}) rotateZ(${rzS.toFixed(1)}deg) rotateY(${(ryS + (j + 1) * 18).toFixed(1)}deg)`;
      px = q.x; py = q.y; ps = q.s; });
    return settling || Math.abs(g[1].x - S.x) + Math.abs(g[1].y - S.y) > 0.5; // badge or trail still settling
  }

  // ---------- 3. shipped showcase ----------
  const sh = $('#shipped'), track = sh && $('.sh-track', sh), cards = sh ? $$('.sh-card', sh) : [];
  let shTop = 0, shLen = 0, shPin = false, shVisible = false;
  function measureShipped() {
    if (!sh) return;
    shPin = W >= 900 && !reduce;
    if (!shPin) { sh.style.height = ''; track.style.transform = ''; return; }
    const dist = track.scrollWidth - W; sh.style.height = (dist + H) + 'px';
    shTop = sh.getBoundingClientRect().top + scrollY; shLen = dist;
  }
  if (sh) {
    new IntersectionObserver(([e]) => { shVisible = e.isIntersecting; kick(); }).observe(sh);
    // warm the showcase images shortly before it arrives, so mockups never pop in empty
    const warm = new IntersectionObserver(([e]) => { if (e.isIntersecting) { sh.querySelectorAll('img').forEach(i => { i.loading = 'eager'; }); warm.disconnect(); } }, { rootMargin: '200% 0px' });
    warm.observe(sh);
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: 0.45 });
    cards.forEach(c => io.observe(c));
  }
  function shFrame() { if (!shPin) return; const p = clamp((scrollY - shTop) / Math.max(1, shLen)); track.style.transform = `translate3d(${(-p * shLen).toFixed(1)}px,0,0)`; }

  // ---------- 4. guide character ----------
  const guide = $('#guide'), gImg = $('#g-img'), gBub = $('#g-bub');
  const POSE = {
    opening: ['welcome', 'Hi, I’m Rubel 👋 Scroll, I’ll show you around.'], brands: ['tea', 'Brands I’ve built and grown. Cha khaben? ☕'],
    portrait: ['proud', 'That’s me: Rubel Miah.'], manifesto: ['chat', 'Brands that talk the way customers talk.'],
    services: ['gears', 'This is what I build for businesses.'], paloan: ['robot', 'Meet Paloan, my AI agent.'],
    shipped: ['megaphone', 'These are live. Click one!'], projects: ['checklist', 'Every project, in one list.'],
    'hand-lab': ['down', 'Try this one with your hand ✋'], course: ['test', 'My AI course in Bangla. First 3 lessons free!'],
    bts: ['camera', 'Behind the camera.'], credits: ['cv', 'Roles I play.'], music: ['ukulele', 'Yes, I sing too 🎵'],
    thoughts: ['write', 'I write down how I think.'], faq: ['question', 'Quick answers, right here.'], contact: ['call', 'Let’s talk. Call or WhatsApp me.'],
  };
  const STEPS = [['listen', 'Step 1: I listen.'], ['decode', 'Step 2: I decode the real need.'], ['frame', 'Step 3: I frame the idea.'], ['design', 'Step 4: Create.'], ['test', 'Step 5: Test, keep the winner.']];
  const PANELS = { 'p-shop': ['shop', 'Proyojon Shop: China to Bangladesh.'], 'p-ab': ['fashion', 'The AB Wardrobe: kurtis, sold in Banglish.'],
    'p-vromon': ['travel', 'Proyojon Vromon: travel, hotels, tickets.'], 'p-abashon': ['property', 'Proyojon Abashon: property, built on trust.'],
    'p-mimai': ['chip', 'MimAI finds your files in any language.'], 'p-prozukti': ['design', 'Proyojon Prozukti: digital products.'],
    'p-solutions': ['meeting', 'Proyojon Solutions: advice with an AI intake.'], 'p-gaan': ['ukulele', 'Gaan Banai: making songs with AI.'] };
  const secs = guide ? Object.keys(POSE).concat(['approach', 'reel']).map(id => document.getElementById(id)).filter(Boolean) : [];
  const panels = $$('#reel .panel');
  let cur = '', bubT, swapT, active = null, activePanel = null, poseDirty = true;
  const inLine = new Set();
  if (guide) {
    // a 1px line at 45% of the viewport: whichever section crosses it is the active one
    const sio = new IntersectionObserver(es => { es.forEach(e => e.isIntersecting ? inLine.add(e.target) : inLine.delete(e.target));
      active = [...inLine].sort((a, b) => (a.compareDocumentPosition(b) & 4) ? 1 : -1)[0] || active; poseDirty = true; kick(); }, { rootMargin: '-45% 0px -54.9% 0px' });
    secs.forEach(x => sio.observe(x));
    // a vertical line at the middle of the screen picks the Work panel in view
    const pio = new IntersectionObserver(es => { es.forEach(e => { if (e.isIntersecting) activePanel = e.target; }); poseDirty = true; kick(); }, { rootMargin: '0px -49.9% 0px -49.9%' });
    panels.forEach(x => pio.observe(x));
  }
  function poseFor() {
    const best = active;
    if (!best) return POSE.opening;
    if (best.id === 'approach') { const ol = best.querySelector('ol.steps'), r = (ol || best).getBoundingClientRect(), p = clamp((H * 0.72 - r.top) / Math.max(1, r.height + H * 0.3));
      return STEPS[Math.min(STEPS.length - 1, Math.floor(p * STEPS.length))]; }
    if (best.id === 'reel' && panels.length) { const pick = activePanel || panels[0];
      const key = [...pick.classList].find(c => PANELS[c]); return PANELS[key] || POSE.opening; }
    return POSE[best.id] || POSE.opening;
  }
  function setPose([name, line]) {
    if (name + line === cur) return; cur = name + line;
    const src = 'assets/me/' + name + '.webp';
    const go = () => {
      guide.classList.remove('pop'); guide.classList.add('swap');
      clearTimeout(swapT); swapT = setTimeout(() => { gImg.src = src; guide.classList.remove('swap'); requestAnimationFrame(() => requestAnimationFrame(() => guide.classList.add('pop'))); }, reduce ? 0 : 160);
      gBub.textContent = line; guide.classList.add('talk'); clearTimeout(bubT); bubT = setTimeout(() => guide.classList.remove('talk'), 3200);
    };
    const pre = new Image(); pre.onload = pre.onerror = go; pre.src = src;
  }
  if (guide) {
    guide.addEventListener('click', () => { const fab = $('#pa-fab'); fab && fab.click(); });
    const panel = $('#pa-panel');
    if (panel) new MutationObserver(() => guide.classList.toggle('away', !panel.hidden)).observe(panel, { attributes: true, attributeFilter: ['hidden'] });
    setTimeout(() => guide.classList.add('ready'), 900);
  }

  // ---------- loop: runs only while something needs it ----------
  let raf = 0, lastPoseCheck = 0;
  function frame(now) {
    raf = 0; let again = false, pose = null;
    if (guide && (poseDirty || now - lastPoseCheck > 150)) { poseDirty = false; lastPoseCheck = now; pose = poseFor(); } // at most one read (Approach step)
    if (flyOn) again = journey() || again;                                              // reads, then writes
    if (sh && shVisible) shFrame();                                                     // writes
    if (pose) setPose(pose);                                                            // writes
    if (again) kick();
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  // accessible-animation: react to the OS setting live, not only at load
  try { reduceMQ.addEventListener('change', e => { calm = e.matches; if (calm && typeof dock === 'function') dock(); kick(); }); } catch (_) {}
  // 60fps: pause looping CSS animations in sections that are off-screen
  const offIO = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('anim-off', !e.isIntersecting)), { rootMargin: '25% 0px' });
  $$('main > section').forEach(sec => offIO.observe(sec));
  addEventListener('scroll', kick, { passive: true });
  function measure() { W = innerWidth; H = innerHeight; big = Math.round(Math.min(H * 0.46, W * 0.5));
    if (home) { const r = home.getBoundingClientRect(); hr = { left: r.left, top: r.top, width: r.width, height: r.height }; }
    if (fly) { fly.style.width = fly.style.height = big + 'px'; fly.style.setProperty('--d', (big * 0.011).toFixed(2) + 'px'); ghosts.forEach(x => { x.style.width = x.style.height = big + 'px'; }); }
    measureJourney(); measureShipped(); kick(); }
  setInterval(() => { if (!document.hidden) { measureJourney(); if (shPin) measureShipped(); } }, 3000); // layout above can change (lazy content)
  let rT; addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(measure, 150); });
  addEventListener('load', measure);
  measure();
})();
