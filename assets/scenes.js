// Every section below the hero arrives in its own way: tiles that flip, a puzzle, an iris, a wave, dealt cards, a stage that
// stands up, stairs, a spiral, a drum, a record, turning pages, a zip, a letter. Scroll drives all of it, so scrolling back
// up plays it in reverse. Only translate / rotate / scale (and two clips) are animated. Without JS or with reduced motion the
// page is simply at rest. The "Shipped" section has its own file: assets/tour.js.
(() => {
  const root = document.documentElement, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  if (root.classList.contains('still') || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const ORDER = ['bts', 'credits', 'projects', 'hand-lab', 'korkosh', 'course', 'thoughts', 'music', 'faq', 'contact']; // in page order
  const secs = ORDER.map(id => document.getElementById(id));
  if (secs.some(s => !s) || !('ResizeObserver' in window)) return;
  root.classList.add('th');
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = p => 1 - Math.pow(1 - p, 2), px = v => v.toFixed(1) + 'px';
  let W = innerWidth, H = innerHeight, maxY = 1, y = scrollY, small = W <= 760;

  // ---------- content: every item has a place in the page and a progress 0..1 while it enters ----------
  const items = [];
  const add = (els, draw, o = {}) => els.forEach((el, i) => { el.classList.remove('reveal'); el.classList.add('th-i'); items.push({ el, i, n: els.length, draw, ref: o.ref || el, from: o.from || 1, to: o.to || 0.62, lag: o.lag || (() => 0), p: -1, x: 0, w: 0, top: 0 }); });
  const set = (el, t, r, s, a) => { const c = el.style; c.translate = t; c.rotate = r; c.scale = s; if (a != null) c.opacity = a; };
  const rest = el => { const c = el.style; c.translate = c.rotate = c.scale = c.opacity = ''; };
  const col = it => it.col || 0;

  // Services: a departure board, tiles flip over one after another
  add($$('#services .svc'), (it, q) => set(it.el, '0 0', `x ${(-96 * q).toFixed(1)}deg`, '1', clamp(1.5 - q * 1.5).toFixed(3)), { from: 1, to: 0.52, lag: it => col(it) * 0.09 });
  // Approach: four pieces come from four corners and lock into one map; the five steps drop in like dominoes
  add($$('#approach .mind'), (it, q) => set(it.el, '0 0', 'none', (1 - 0.1 * q).toFixed(3), (1 - q).toFixed(3)), { to: 0.7 });
  add($$('#approach .mind .cell'), (it, q) => set(it.el, `${px((it.i % 2 ? 1 : -1) * (small ? 40 : 170) * q)} ${px((it.i < 2 ? -1 : 1) * 70 * q)}`, `${((it.i % 2 ? 1 : -1) * (it.i < 2 ? 1 : -1) * 16 * q).toFixed(2)}deg`, '1'), { ref: $('#mind-grid'), to: 0.42 });
  add($$('#approach .steps li'), (it, q) => set(it.el, '0 0', `${((small ? -9 : -64) * q).toFixed(1)}deg`, '1', clamp(1.3 - q * 1.3).toFixed(3)), { to: 0.6, lag: it => (small ? 0 : it.i * 0.055) });
  // Paloan: an iris opens from the glowing P; the words swing in on a sound wave that dies down
  add($$('#paloan .vo'), (it, q) => { it.el.style.opacity = '1'; it.el.style.clipPath = q < 0.004 ? '' : `circle(${(150 - 138 * q).toFixed(1)}% at ${small ? '50% 24%' : '76% 50%'})`; }, { from: 0.95, to: 0.3 });
  add($$('#paloan .vo-copy > *'), (it, q) => set(it.el, `${px(Math.sin(q * 11 + it.i * 0.9) * (small ? 26 : 90) * q)} 0`, 'none', '1', clamp(1.2 - q * 1.2).toFixed(3)), { to: 0.56 });
  add($$('#paloan .vo-stage'), (it, q) => set(it.el, '0 0', `${(-120 * q).toFixed(1)}deg`, (1 - 0.45 * q).toFixed(3)), { ref: $('#paloan .vo'), from: 0.95, to: 0.3 });
  // Selected work: each case opens like a laptop, the screenshot is the lid; then its facts are laid down one by one
  add($$('.sw-card'), (it, q) => set(it.el, `0 ${px(q * (small ? 50 : 110))}`, small ? 'none' : `${((it.i - 1) * 5 * q).toFixed(2)}deg`, '1', clamp(1.6 - q * 1.6).toFixed(3)), { from: 1.02, to: 0.62, lag: it => col(it) * 0.1 });
  $$('.sw-card').forEach((card, n) => { const lag = () => (small ? 0 : n * 0.1);
    add($$('.sw-shot', card), (it, q) => set(it.el, '0 0', `x ${((small ? -58 : -84) * q).toFixed(1)}deg`, '1'), { ref: card, from: 0.94, to: 0.34, lag });
    add($$('.sw-facts > div', card), (it, q) => set(it.el, `${px((it.i % 2 ? 1 : -1) * (small ? 24 : 44) * q)} 0`, 'none', '1', clamp(1.2 - q * 1.2).toFixed(3)), { from: 1, to: 0.84, lag: () => lag() * 0.5 }); });
  // Chapter openers: the words of the question stand up one by one, the big number drifts by, the links are dealt in
  $$('.chap').forEach(ch => { const h = $('.chap-q', ch), t = h.textContent.trim(); h.setAttribute('aria-label', t); h.innerHTML = t.split(' ').map(w => `<span class="w" aria-hidden="true">${w}</span>`).join(' ');
    add($$('.w', h), (it, q) => set(it.el, `0 ${px(q * 90)}`, `${(q * 24).toFixed(1)}deg`, '1', clamp(1.3 - q * 1.4).toFixed(3)), { ref: h, from: 0.96, to: 0.5, lag: it => it.i * 0.035 });
    add($$('.chap-n', ch), (it, q) => { it.el.style.translate = `0 ${px(q * 160 - it.el.offsetHeight / 2)}`; }, { ref: ch, from: 1, to: 0 });
    add($$('.chap-l a', ch), (it, q) => set(it.el, `${px(q * (small ? 40 : 120))} 0`, 'none', '1', clamp(1.2 - q * 1.2).toFixed(3)), { ref: $('.chap-l', ch), from: 0.98, to: 0.74, lag: it => it.i * 0.05 }); });
  // Lab: the stage stands up from the floor, the finger keys pop up one after another
  add($$('#hl-stage'), (it, q) => set(it.el, `0 ${px(q * 60)}`, `x ${(56 * q).toFixed(2)}deg`, (1 - 0.18 * q).toFixed(3)), { from: 1.05, to: 0.42 });
  add($$('.hl-keys li'), (it, q) => set(it.el, `0 ${px(q * 34)}`, `${(q * -14).toFixed(1)}deg`, (1 - 0.6 * q).toFixed(3), (1 - q).toFixed(3)), { to: 0.8, lag: it => it.i * 0.022 });
  // Korkosh: the picture comes through a rough wave that goes flat; the features shake, then sit still
  const shot = $('.kk-shot');
  if (shot) { const veil = document.createElement('span'); veil.className = 'kk-veil'; veil.setAttribute('aria-hidden', 'true');
    for (let i = 0; i < 26; i++) { const b = document.createElement('i'); b.style.setProperty('--k', (0.35 + 0.65 * Math.abs(Math.sin(i * 2.4) * Math.cos(i * 0.7 + 1))).toFixed(3)); veil.appendChild(b); }
    shot.appendChild(veil); add([shot], (it, q) => veil.style.setProperty('--q', q.toFixed(3)), { to: 0.3 }); }
  add($$('.kk-feats li'), (it, q) => set(it.el, `${px(Math.sin(q * 26 + it.i * 2) * 26 * q + 30 * q)} 0`, 'none', '1', clamp(1.25 - q * 1.25).toFixed(3)), { to: 0.66 });
  add($$('.kk-steps li'), (it, q) => set(it.el, `0 ${px(q * 46)}`, `x ${(-70 * q).toFixed(1)}deg`, '1', clamp(1.3 - q * 1.3).toFixed(3)), { to: 0.7, lag: it => col(it) * 0.06 });
  // Course: the lessons climb in as steps
  add($$('#spine li'), (it, q) => set(it.el, `${px((small ? 34 : 90) * q * (1 + it.i * 0.35))} ${px(q * 26)}`, 'none', '1', clamp(1.2 - q * 1.2).toFixed(3)), { to: 0.7 });
  // Music: the player opens like a record turning into a screen; tracks and clip rows slide in from two sides
  const mg = $('.mu-grid'), mp = $('.mu-player');
  if (mg && mp) add([mp], (it, q) => { const e = mp.firstElementChild; if (!e) return; if (q < 0.004) { e.style.clipPath = e.style.rotate = ''; return; }
    e.style.clipPath = `circle(${(62 - 40 * q).toFixed(1)}% at 50% 50%)`; e.style.rotate = (-120 * q * q).toFixed(1) + 'deg'; }, { ref: mg, to: 0.34 });
  add($$('.mu-side .mu-album'), (it, q) => set(it.el, `${px((small ? 40 : 140) * q)} 0`, `y ${(-38 * q).toFixed(1)}deg`, '1'), { to: 0.55 });
  add($$('.mu-row'), (it, q) => set(it.el, `${px((it.i % 2 ? 1 : -1) * W * 0.3 * q)} 0`, `${((it.i % 2 ? 3 : -3) * q).toFixed(2)}deg`, '1'), { to: 0.6 });
  // Thoughts: pages turning open from the spine
  add($$('#thoughts .project-card'), (it, q) => set(it.el, `0 ${px(q * 30)}`, `y ${(-82 * q).toFixed(1)}deg`, '1', clamp(1.4 - q).toFixed(3)), { from: 1, to: 0.46, lag: it => col(it) * 0.08 });
  // FAQ: a zip, left and right in turn
  add($$('#faq .qa'), (it, q) => set(it.el, `${px((it.i % 2 ? 1 : -1) * W * (small ? 0.14 : 0.2) * q)} 0`, 'none', '1', clamp(1.15 - q * 1.15).toFixed(3)), { to: 0.66 });
  // Contact: the brief unfolds like a letter
  add($$('#contact .c-left > *'), (it, q) => set(it.el, `${px(-46 * q)} ${px(q * 30)}`, 'none', '1', clamp(1.15 - q * 1.15).toFixed(3)), { to: 0.78 });
  add($$('#brief'), (it, q) => set(it.el, `0 ${px(q * 20)}`, `x ${(-72 * q).toFixed(1)}deg`, '1'), { from: 1, to: 0.5 });

  // Behind the scenes: six prints are thrown on a table, then they can be dragged. Credits: the lines ride on a turning drum
  const bts = secs[0], cards = $$('#prints .rc'), cred = secs[1], roll = $('.roll', cred), lines = roll ? [...roll.children] : [];
  let lineY = [], rollH = 1, pw = 240, stW = 1000, stH = 500, boxes = [];

  // where each print lands: [x, y, turn] as a share of the table
  const LAND = [[-0.37, -0.06, -7], [-0.23, 0.09, 4], [-0.075, -0.07, -3], [0.08, 0.08, 6], [0.23, -0.06, -5], [0.37, 0.07, 8]], LANDS = [[-0.2, -0.25, -7], [0.2, -0.21, 5], [-0.17, 0.0, 4], [0.21, 0.04, -6], [-0.19, 0.25, -4], [0.18, 0.28, 7]];
  const own = cards.map(() => ({ x: 0, y: 0, up: 0 })); let topZ = 10, thrown = -1, flying = false, ready = false;
  function lay(i) { const c = cards[i], o = own[i], [lx, ly, turn] = (small ? LANDS : LAND)[i], q = 1 - clamp((thrown - i * 0.135) / 0.3), f = q * q * q, side = i % 2 ? 1 : -1;
    c.style.visibility = q === 1 && !flying ? 'hidden' : ''; c.style.translate = `${px(lx * stW + side * W * 0.75 * f + o.x)} ${px(ly * stH + H * 0.55 * f + o.y)}`; c.style.rotate = ((turn + side * 70 * f) * (1 - o.up)).toFixed(2) + 'deg'; c.style.scale = (1 + 0.35 * f + 0.22 * o.up).toFixed(3); }
  cards.forEach((c, i) => { let sx, sy, bx, by, moved, vx = 0, vy = 0, lt = 0, on = false; const o = own[i];
    c.addEventListener('pointerdown', e => { if (e.button) return; on = true; moved = 0; sx = e.clientX; sy = e.clientY; bx = o.x; by = o.y; vx = vy = 0; c.setPointerCapture(e.pointerId); c.style.zIndex = ++topZ; c.classList.add('held'); });
    c.addEventListener('pointermove', e => { if (!on) return; const nx = bx + e.clientX - sx, ny = by + e.clientY - sy, t = performance.now(), d = Math.max(8, t - lt); vx = (nx - o.x) / d; vy = (ny - o.y) / d; lt = t; o.x = nx; o.y = ny; moved = Math.max(moved, Math.hypot(nx - bx, ny - by)); lay(i); });
    const drop = tap => { if (!on) return; on = false; c.classList.remove('held');
      if (tap && moved < 6) { const to = o.up > 0.5 ? 0 : 1, from = own.map(q => q.up), t0 = performance.now(); (function go(t) { const k = ease(clamp((t - t0) / 260)); own.forEach((q, j) => { const goal = j === i ? to : 0; if (from[j] !== goal) { q.up = from[j] + (goal - from[j]) * k; lay(j); } }); if (k < 1) requestAnimationFrame(go); })(t0); return; }
      if (performance.now() - lt > 60) return; (function slide() { vx *= 0.9; vy *= 0.9; const lx = LAND[i][0] * stW; o.x = clamp(o.x + vx * 16, -stW * 0.5 - lx, stW * 0.5 - lx); o.y = clamp(o.y + vy * 16, -stH * 0.5, stH * 0.5); lay(i); if (!on && Math.hypot(vx, vy) > 0.02) requestAnimationFrame(slide); })(); };
    c.addEventListener('pointerup', () => drop(true)); c.addEventListener('pointercancel', () => drop(false)); });
  // tool icons: they circle the list; when their line comes up they fly in and take their seat
  const cloud = document.createElement('div'), lineY0 = r => lineY[lines.indexOf(r)]; let hub = [0, 0], seat = 0, cloudOn = false; cloud.className = 'tk-cloud'; cloud.setAttribute('aria-hidden', 'true');
  const icons = $$('.credit .ti', cred).map((el, i, all) => { const slot = el.parentElement; el.loading = 'eager'; cloud.appendChild(el); el.title = slot.nextElementSibling.textContent; el.addEventListener('click', () => toLine(lines.indexOf(slot.parentElement))); return { el, slot, th: i * 2.39996, rr: 0.82 + 0.18 * ((i * 7 % 10) / 10), n: all.length }; });
  if (icons.length) $('.stick', cred).appendChild(cloud);
  const toLine = i => { const c = boxes[1], p = (lineY[i] + 40 + H * 0.3) / (rollH + H * 0.3); scrollTo({ top: c.top - H * 0.55 + p * (c.h - H * 0.45), behavior: 'smooth' }); };
  // tools: a short index beside the drum, it follows the scroll and jumps on click
  const groups = lines.map((l, i) => l.classList.contains('cr-g') ? i : -1).filter(i => i >= 0), rail = document.createElement('nav'); let nowG = -1; rail.className = 'cr-rail'; rail.setAttribute('aria-label', 'Tools by job');
  groups.forEach(i => { const b = document.createElement('button'); b.type = 'button'; b.textContent = lines[i].textContent; b.addEventListener('click', () => toLine(i)); rail.appendChild(b); });
  if (groups.length) $('.stick', cred).appendChild(rail);

  // ---------- measuring: offsets only, so running animations never disturb the numbers ----------
  const place = el => { let t = 0, l = 0; for (let e = el; e; e = e.offsetParent) { if (!e.classList.contains('stick')) t += e.offsetTop; l += e.offsetLeft; } return [t, l]; };
  function measure() {
    W = innerWidth; H = innerHeight; small = W <= 760; maxY = Math.max(1, root.scrollHeight - H);
    boxes = secs.map(s => ({ top: place(s)[0], h: s.offsetHeight }));
    items.forEach(it => { const [t, l] = place(it.ref); it.top = t; it.x = l; it.w = it.el.offsetWidth; it.p = -1;
      it.col = it.el.parentElement ? Math.round((it.el.offsetLeft - it.el.parentElement.firstElementChild.offsetLeft) / Math.max(1, it.w)) : 0; });
    const table = $('#prints'); if (table) { stW = table.clientWidth; stH = table.clientHeight; pw = Math.round(small ? Math.min(stW * 0.56, stH * 0.5) : Math.min(stW * 0.23, stH * 0.56)); cards.forEach(c => c.style.setProperty('--pw', pw + 'px')); }
    hub = [cred.offsetWidth / 2, H / 2]; icons.forEach(o => { const r = o.slot.parentElement; o.x = r.offsetLeft + o.slot.offsetLeft + 23 + roll.offsetLeft - hub[0]; o.y = lineY0(r); }); seat = lines.length ? lines[0].offsetTop : 0;
    lineY = lines.map(l => l.offsetTop - lines[0].offsetTop + l.offsetHeight / 2); rollH = lineY[lineY.length - 1] || 1;
    wake();
  }
  function content() {
    for (const it of items) {
      const lag = it.lag(it) * H, a = Math.min(it.top - it.from * H + lag, maxY - (it.from - it.to) * H), p = clamp((y - a) / ((it.from - it.to) * H));
      if (p === it.p) continue; it.p = p; const mv = p > 0 && p < 1; if (mv !== it.mv) { it.mv = mv; it.el.style.willChange = mv ? 'transform, opacity' : ''; } // its own layer only while it moves
      if (p === 1 && it.el !== shot && it.el !== mp && it.el.id !== 'voice') rest(it.el); else it.draw(it, 1 - ease(p));
    }
    const b = boxes[0], fly = y + H * 2.6 > b.top && y < b.top + b.h && thrown < 1; if (fly !== flying) { flying = fly; const t = $('#prints'); t.classList.toggle('fly', fly); if (thrown < 0) thrown = 0; cards.forEach((c, i) => lay(i)); if (fly && !ready) { ready = true; cards.forEach(c => { const m = $('img', c); m.loading = 'eager'; if (m.decode) m.decode().catch(() => {}); }); } }
    if (y + H > b.top && y < b.top + b.h) { const t = clamp((y - b.top + H * 0.45) / Math.max(1, b.h - H * 0.55 - H * 0.12)); if (t !== thrown) { thrown = t; cards.forEach((c, i) => lay(i)); } }
    const c = boxes[1], near = y + H * 1.3 > c.top && y < c.top + c.h; if (near !== cloudOn) { cloudOn = near; cloud.classList.toggle('on', near); }
    if (lines.length && y + H > c.top && y < c.top + c.h) {
      const p = clamp((y - c.top + H * 0.55) / Math.max(1, c.h - H * 0.45)), R = H * 0.42, off = p * (rollH + H * 0.3) - H * 0.3; let g = -1; groups.forEach((i, j) => { if (lineY[i] <= off + 70) g = j; }); if (g !== nowG) { nowG = g; [...rail.children].forEach((b, j) => b.classList.toggle('on', j === g)); }
      lines.forEach((l, i) => { const a = (lineY[i] - off) / R, on = Math.abs(a) < 1.5, s = l.style;
        s.visibility = on ? '' : 'hidden'; if (!on) return;
        s.translate = `0 ${px(R * Math.sin(a) - lineY[i])} ${px(R * Math.cos(a) - R)}`; s.rotate = `x ${(-a * 57.3).toFixed(1)}deg`; s.opacity = Math.pow(Math.max(0, Math.cos(a)), 1.3).toFixed(3); });
      const ex = small ? W * 0.4 : Math.min(W * 0.315, 540), ey = H * (small ? 0.4 : 0.36), here = clamp((y + H - c.top) / (H * 0.7)) * clamp((c.top + c.h - y - H * 0.35) / (H * 0.4));
      icons.forEach(o => { const a = (o.y - off) / R, k0 = clamp((1.12 - Math.abs(a)) / 0.62), k = k0 * k0 * (3 - 2 * k0), th = o.th + p * 3.4, cx = Math.cos(th) * ex * o.rr, cy = Math.sin(th) * ey * o.rr + H * 0.03, m = 1 - k, s = o.el.style, dim = small ? 0.75 * Math.pow(Math.abs(Math.sin(th)), 3) : 0.5;
        s.translate = `${px(cx * m + o.x * k)} ${px(cy * m + (R * Math.sin(a) + seat) * k)}`; s.rotate = (m * (a < 0 ? -200 : 200) + 0).toFixed(1) + 'deg'; s.scale = (0.72 * m + k + 0.3 * Math.sin(Math.PI * k)).toFixed(3); s.opacity = (here * (dim * m + k)).toFixed(3); s.zIndex = k > 0.5 ? 2 : 1; }); }
  }

  // ---------- two studio lamps behind the content, aimed differently in every section ----------
  // each beam is painted once on a small canvas and only rotated afterwards
  const beams = [document.createElement('canvas'), document.createElement('canvas')];
  const paintBeams = () => { const light = root.dataset.theme === 'light' || (!root.dataset.theme && matchMedia('(prefers-color-scheme: light)').matches), cols = light ? [[255, 255, 255, 0.75], [47, 127, 134, 0.16]] : [[237, 230, 216, 0.16], [95, 169, 174, 0.16]];
    beams.forEach((b, j) => { b.width = 160; b.height = 160; const c = b.getContext('2d'), im = c.createImageData(160, 160), [r, g, bl, al] = cols[j]; for (let v = 0; v < 160; v++) for (let u = 0; u < 160; u++) { const a = Math.atan2(u - 79.5, v + 4), e = clamp(1 - Math.abs(a) / 0.24), f = clamp(1.12 - v / 140) * clamp(v / 14 + 0.3), i = (v * 160 + u) * 4; im.data[i] = r; im.data[i + 1] = g; im.data[i + 2] = bl; im.data[i + 3] = 255 * al * e * e * (3 - 2 * e) * f; } c.putImageData(im, 0, 0); }); };
  beams.forEach((b, i) => { b.className = 'th-beam b' + i; b.setAttribute('aria-hidden', 'true'); document.body.appendChild(b); }); paintBeams(); new MutationObserver(paintBeams).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  const AIM = [[-16, 22], [24, 6], [-30, 30], [10, -34], [-9, 9], [0, 0], [32, -20], [-22, 26], [14, 34], [-34, -8]]; let lit = false;
  function lamps() { if (small) { if (lit !== null) { beams.forEach(b => { b.style.visibility = 'hidden'; }); lit = null; } return; } const f = boxes[0].top, on = clamp((y + H - f) / (H * 0.6)); if (!on && !lit) return; lit = on > 0;
    let i = 0; while (i < boxes.length - 1 && boxes[i + 1].top < y + H * 0.5) i++; const nx = boxes[i + 1], m = nx ? clamp((y + H * 0.95 - nx.top) / (H * 0.45)) : 0, k = m * m * (3 - 2 * m), A = AIM[i], B = AIM[Math.min(i + 1, AIM.length - 1)];
    beams.forEach((b, j) => { b.style.rotate = (A[j] + (B[j] - A[j]) * k).toFixed(2) + 'deg'; b.style.opacity = on.toFixed(3); b.style.visibility = on ? 'visible' : 'hidden'; }); }

  // ---------- one loop, asleep whenever nothing moves ----------
  let raf = 0, lastT = 0;
  function frame(now) {
    raf = 0; const dt = Math.min(50, now - (lastT || now)); lastT = now;
    const goal = scrollY; y += (goal - y) * (1 - Math.exp(-dt / (small ? 34 : 55))); if (Math.abs(goal - y) < 0.4 || Math.abs(goal - y) > H * 2.5) y = goal;
    content(); lamps(); if (y !== goal) wake(); else lastT = 0;
  }
  function wake() { if (!raf) raf = requestAnimationFrame(frame); }
  addEventListener('scroll', wake, { passive: true });
  let mt; const again = () => { clearTimeout(mt); mt = setTimeout(measure, 120); };
  new ResizeObserver(again).observe($('main')); addEventListener('resize', again);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(again);
  measure();
  // get the six prints ready while the reader is still at the top, so nothing has to load mid-throw
  addEventListener('load', () => setTimeout(() => (window.requestIdleCallback || setTimeout)(async () => { for (const c of cards) { const m = $('img', c); m.loading = 'eager'; try { await m.decode(); } catch (_) {} } }), 2500));
})();
