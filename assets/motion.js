// Motion layer for rubelpublic.github.io — light, transform-only, one rAF loop that sleeps when idle.
//  1. Hero reel: project screenshots flip inside the hero line.
//  2. Travelling logo: the header "rr" badge undocks, flies to the Brands band as a thick 3D badge, spins with
//     the scroll, then docks back into the header.
//  3. "Shipped." showcase: horizontal swipe/scroll carousel with stamp pop-ins.
//  4. Guide: a tiny Rapar Rubel that changes pose and says a line for each section; click it to ask Paloan.
(() => {
  const reduceMQ = matchMedia('(prefers-reduced-motion: reduce)');
  const reduce = reduceMQ.matches;
  let calm = reduce; // flips live if the visitor turns on 'reduce motion' while the page is open
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = x => x * x * (3 - 2 * x), lerp = (a, b, t) => a + (b - a) * t;
  let W = innerWidth, H = innerHeight;
  // heavy set-up (textures, shaders) runs only while the hero is on screen and nobody is scrolling
  let scrollT = 0; addEventListener('scroll', () => { scrollT = performance.now(); }, { passive: true });
  const calmHero = async () => { while (scrollY > innerHeight * 0.6 || document.hidden || (scrollT && performance.now() - scrollT < 450)) await new Promise(r => setTimeout(r, 200)); };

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
    // ---------- 1c. the portrait looks at the cursor ----------
    // 35 pre-rendered poses of the same photo (5 tilts x 7 turns, made with LivePortrait from assets/hero/rubel2.webp);
    // only the head moves. The four nearest poses are morphed together (WebGL), so the turn is continuous instead of
    // stepping, and a soft spring drives it (a touch of follow-through). Idle: the eyes drift, then settle on you.
    // Phones: a finger on the screen is the cursor, and between touches he looks around on his own.
    // Sharpness: the canvas always draws at the photo's full 960x1200, and whenever
    // he faces you again the original photo itself comes back.
    // Loaded after the hero is up so first paint is untouched; skipped on Save-Data.
    const face = $('.hx-subject img', op);
    const touch = matchMedia('(pointer: coarse), (max-width: 760px)').matches;
    if (face && !reduce && !(navigator.connection && navigator.connection.saveData) && !(navigator.deviceMemory < 3)) {
      const ROWS = 5, COLS = 7, MAXC = 6, FX = 0.5, FY = 0.315; // face centre inside the image (fractions)
      const frames = [], cv = document.createElement('canvas');
      cv.className = 'hx-look'; cv.setAttribute('aria-hidden', 'true');
      let on = false, live = false, seen = true, raf = 0, last = 0, lastMove = 0, mx = 0, my = 0, have = false;
      let pc = 3, pr = 2, vc = 0, vr = 0, drawn = '', tickRef, resting = false;                     // pose (continuous col,row) and its velocity
      new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wakeFace(); }).observe(op);
      const url = (r, c) => `assets/hero/look2/r${r}c${c}.webp`;
      const BX = 52, BY = 0, BW = 848, BH = 758, GX = 36, GY = 32, WS = 0.78862; // the poses hold only the head's box; warp.bin says where each point of the face goes in every pose
      let gl = null, prog, warp, uW, vb, tb, nIdx = 0; const pos = new Float32Array(GX * GY * 2), uv = new Float32Array(GX * GY * 2);
      // Blending two photos of a turned head shows double glasses. Here every pose is bent to the same in-between
      // shape first, on a small mesh, and only then mixed, so the face stays sharp all the way through a turn.
      const setup = () => {
        cv.width = 960; cv.height = 1200;
        gl = cv.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: false, depth: true }); if (!gl) return false;
        const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); return o; };
        prog = gl.createProgram();
        gl.attachShader(prog, sh(gl.VERTEX_SHADER, 'attribute vec2 a,b;varying vec2 v;void main(){v=b;gl_Position=vec4(a.x*2.-1.,1.-a.y*2.,0.,1.);}'));
        gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, 'precision mediump float;varying vec2 v;uniform sampler2D t;uniform float w;void main(){gl_FragColor=texture2D(t,v)*w;}'));
        gl.bindAttribLocation(prog, 0, 'a'); gl.bindAttribLocation(prog, 1, 'b'); gl.linkProgram(prog); if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return false;
        gl.useProgram(prog); uW = gl.getUniformLocation(prog, 'w'); vb = gl.createBuffer(); tb = gl.createBuffer(); gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1);
        const idx = []; for (let y = 0; y < GY - 1; y++) for (let x = 0; x < GX - 1; x++) { const i = y * GX + x; idx.push(i, i + 1, i + GX, i + 1, i + GX + 1, i + GX); }
        nIdx = idx.length; gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(idx), gl.STATIC_DRAW);
        gl.viewport(0, 0, 960, 1200); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
        cv.addEventListener('webglcontextlost', () => { on = false; cv.classList.remove('on'); face.classList.remove('hx-hide'); });
        return true;
      };
      const tex = img => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img);
        [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]].forEach(([k, v]) => gl.texParameteri(gl.TEXTURE_2D, k, v)); return t; };
      const put = (buf, loc, data) => { gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0); };
      const load = async () => {
        // the poses wait as small files and are unpacked away from the page's own thread, one at a time, so nothing stalls on phones
        const get = u => fetch(u).then(r => r.ok ? r.blob() : Promise.reject());
        const open = async b => { try { return await createImageBitmap(b, { premultiplyAlpha: 'premultiply' }); } catch (_) { const i = new Image(); i.src = URL.createObjectURL(b); await i.decode(); URL.revokeObjectURL(i.src); return i; } };
        const upload = async b => { const i = await open(b), t = tex(i); if (i.close) i.close(); return t; };
        try {
          await calmHero();
          const jobs = []; for (let r = 0; r < ROWS; r++) for (let c = 0; c <= MAXC; c++) jobs.push(get(url(r, c)));
          const [w, body, ...imgs] = await Promise.all([fetch('assets/hero/look2/warp.bin').then(r => r.ok ? r.arrayBuffer() : Promise.reject()), get('assets/hero/rubel2.webp'), ...jobs]);
          warp = new Int8Array(w); if (warp.length !== ROWS * COLS * GX * GY * 2 || (await calmHero(), !setup())) return;
          frames.body = await upload(body);
          for (let k = 0; k < imgs.length; k++) { await calmHero(); frames[k] = await upload(imgs[k]); await new Promise(requestAnimationFrame); } // one upload per frame: no stall
        } catch (_) { return; } // anything missing: the still photo stays
        face.parentNode.appendChild(cv); on = true; wakeFace();
      };
      Promise.all(layers.map(i => (i.decode ? i.decode() : Promise.resolve()).catch(() => {}))).then(() => setTimeout(load, 900));
      const draw = () => {
        const key = pc.toFixed(3) + ',' + pr.toFixed(3); if (key === drawn) return; drawn = key;
        const c0 = Math.min(MAXC - 1, Math.floor(pc)), r0 = Math.min(ROWS - 2, Math.floor(pr));
        const smoothMix = f => f * f * (3 - 2 * f), fx = pc - c0, fy = pr - r0, wx = smoothMix(fx), wy = smoothMix(fy);
        const P = [[r0 * COLS + c0, (1 - fx) * (1 - fy), (1 - wx) * (1 - wy)], [r0 * COLS + c0 + 1, fx * (1 - fy), wx * (1 - wy)], [(r0 + 1) * COLS + c0, (1 - fx) * fy, (1 - wx) * wy], [(r0 + 1) * COLS + c0 + 1, fx * fy, wx * wy]], N = GX * GY * 2;
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        // body: the photo itself, with the head's box left open
        const quad = new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]); put(vb, 0, quad); put(tb, 1, quad);
        gl.bindTexture(gl.TEXTURE_2D, frames.body); gl.uniform1f(uW, 1); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.enable(gl.SCISSOR_TEST); gl.scissor(BX, 1200 - BY - BH, BW, BH); gl.clear(gl.COLOR_BUFFER_BIT); gl.disable(gl.SCISSOR_TEST);
        // the in-between shape
        for (let y = 0, i = 0; y < GY; y++) for (let x = 0; x < GX; x++, i += 2) { let dx = 0, dy = 0;
          for (const [k, m] of P) { dx += warp[k * N + i] * m; dy += warp[k * N + i + 1] * m; }
          pos[i] = (BX + x / (GX - 1) * BW + dx * WS) / 960; pos[i + 1] = (BY + y / (GY - 1) * BH + dy * WS) / 1200; }
        put(vb, 0, pos);
        gl.enable(gl.DEPTH_TEST); // each pose covers a pixel once, even where the mesh folds over itself
        for (const [k, , m] of P) { if (m < 0.004) continue; gl.clear(gl.DEPTH_BUFFER_BIT);
          for (let y = 0, i = 0; y < GY; y++) for (let x = 0; x < GX; x++, i += 2) { uv[i] = x / (GX - 1) + warp[k * N + i] * WS / BW; uv[i + 1] = y / (GY - 1) + warp[k * N + i + 1] * WS / BH; }
          put(tb, 1, uv); gl.bindTexture(gl.TEXTURE_2D, frames[k]); gl.uniform1f(uW, m); gl.drawElements(gl.TRIANGLES, nIdx, gl.UNSIGNED_SHORT, 0); }
        gl.disable(gl.DEPTH_TEST);
      };
      const centre = () => { const r = face.getBoundingClientRect(); return [r.left + r.width * FX, r.top + r.height * FY]; };
      const target = now => {
        const p = parseFloat(op.style.getPropertyValue('--p')) || 0;     // scrolling away: he glances down at the page
        const quiet = now - lastMove;
        if (!have || quiet > 2600) {                                      // idle: a slow look around, settling back on the visitor
          const t = now / 1000, amp = touch ? (have ? Math.min(0.8, Math.max(0, (quiet - 2600) / 1500)) : 0.8)
            : Math.min(1, Math.max(0, (quiet - 2600) / 1500)) * (quiet > 9000 ? Math.max(0, 1 - (quiet - 9000) / 2000) : 1);
          return [3 + amp * (0.9 * Math.sin(t * 0.5) + 0.35 * Math.sin(t * 1.3)), Math.min(ROWS - 1, 2 + amp * 0.45 * Math.sin(t * 0.37 + 1) + p * 1.6)];
        }
        const [cx0, cy0] = centre();
        // scale by the room between the face and each edge, so every direction reaches its full turn
        const ex = mx < cx0 ? Math.max(cx0, 160) : Math.max(innerWidth - cx0, 160);
        const ey = my < cy0 ? Math.max(cy0 - 40, 120) : Math.max(innerHeight - cy0, 160);
        const dx = Math.max(-1, Math.min(1, (mx - cx0) / (ex * 0.8))), dy = Math.max(-1, Math.min(1, (my - cy0) / (ey * 0.85)));
        const ease = v => Math.sign(v) * (1 - (1 - Math.abs(v)) ** 1.6);  // quicker off-centre, gentle at the limits
        return [Math.max(0, Math.min(MAXC, 3 - ease(dx) * 3)), Math.max(0, Math.min(ROWS - 1, 2 + ease(dy) * 2 + p * 1.2))];
      };
      const tick = now => {
        raf = 0; if (!on || !seen || document.hidden) { last = 0; return; }
        const dt = last ? Math.min(3, (now - last) / 16.67) : 1; last = now;
        const [tc, tr] = target(now);
        for (let s = 0; s < Math.ceil(dt); s++) {                         // spring: stiffness .075, damping .8 -> settles with a hint of overshoot
          const h = dt / Math.ceil(dt);
          vc = (vc + (tc - pc) * 0.075 * h) * (0.8 ** h); vr = (vr + (tr - pr) * 0.075 * h) * (0.8 ** h);
          pc = Math.max(0, Math.min(MAXC, pc + vc * h)); pr = Math.max(0, Math.min(ROWS - 1, pr + vr * h));
        }
        if (!live && (have || touch)) { live = true; cv.classList.add('on'); face.classList.add('hx-hide'); }
        const home = Math.abs(pc - 3) + Math.abs(pr - 2) < 0.06 && Math.abs(vc) + Math.abs(vr) < 0.004;
        if (live && home !== resting) { resting = home; cv.classList.toggle('on', !home); face.classList.toggle('hx-hide', !home); }
        if (live && !resting) draw();
        const idleish = !have || now - lastMove > 2600;
        if (!touch && idleish && now - lastMove > 11500 && Math.abs(vc) + Math.abs(vr) < 0.0005 && Math.abs(tc - pc) + Math.abs(tr - pr) < 0.002) return; // fully settled: stop the loop
        raf = requestAnimationFrame(tick);
      };
      tickRef = tick; let skip = false; const tick0 = tick;
      if (touch) { const t2 = now => { skip = !skip; if (skip) { raf = requestAnimationFrame(t2); return; } tick0(now); if (raf) { cancelAnimationFrame(raf); raf = requestAnimationFrame(t2); } }; tickRef = t2; } // phones: 30fps is plenty, saves battery
      // own name on purpose: a nested "function kick" would overwrite the page loop's kick() (sloppy-mode hoisting) and stop the logo
      function wakeFace() { if (!raf) { last = 0; raf = requestAnimationFrame(tickRef); } }
      const finger = e => { const t = e.touches[0]; if (!t) return; mx = t.clientX; my = t.clientY; have = true; lastMove = performance.now(); wakeFace(); };
      if (touch) { op.addEventListener('touchstart', finger, { passive: true }); op.addEventListener('touchmove', finger, { passive: true }); }
      addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; have = true; lastMove = performance.now(); wakeFace(); }, { passive: true });
      addEventListener('scroll', wakeFace, { passive: true });
      op.addEventListener('pointerdown', () => { vr += 0.18; wakeFace(); });   // click: a small nod
      document.documentElement.addEventListener('pointerleave', () => { lastMove = performance.now() - 2600; wakeFace(); });
    }
  }

  // ---------- 2. travelling logo: a journey down the page ----------
  // The header badge undocks, lands in a spot in each section (Brands → Manifesto → Services → Approach → Paloan),
  // travels between them with a different move each time (3D flip, wheel roll, swing), then flies home to the header.
  const home = $('.hud .home'), fly = $('.rr-fly');
  const stops = $$('.rr-stop'), venom = $('#venom');
  const flyOn = !!(home && fly && stops.length) && !reduce;
  const lite = matchMedia('(pointer: coarse), (max-width: 760px)').matches; // phones/tablets: smaller stops
    let big = 300, wasUndocked = false, hr = { left: 0, top: 0, width: 34, height: 34 }, range = [0, 0];
  const S = { on: false, t: 0, off: 0, parked: false, parkRz: 0, idleRz: null }; // eased logo state: the badge chases its scroll target
  let lastScrollT = 0, idleT = 0; const IDLE = 1100; // scroll stops -> the badge rolls home to the header; scroll again -> it rolls back out
  addEventListener('scroll', () => { lastScrollT = performance.now(); clearTimeout(idleT); idleT = setTimeout(() => kick(), IDLE + 40); }, { passive: true });
  function dock() { S.on = false; S.parked = false; if (!wasUndocked) return; wasUndocked = false; fly.style.opacity = 0; home.style.opacity = ''; }
  const stopSize = el => el.dataset.stop === 'brands' ? (lite ? Math.round(clamp(W * 0.36, 120, 170)) : Math.round(clamp(W * 0.15, 170, 240))) : lite ? 46 : Math.round(clamp(W * 0.1, 110, 160));
  function measureJourney() {
    if (!flyOn) return;
    const sec = el => el.closest('section') || el;
    const f = sec(stops[0]).getBoundingClientRect(), l = sec(stops[stops.length - 1]).getBoundingClientRect();
    range = [f.top + scrollY - H * 1.3, l.top + scrollY + l.height + H * 0.8];
  }
  // the badge never sits on words: it looks at its own spot (and a little ahead, the way the page is moving); if something readable is there it shrinks away on the spot, the header badge takes over, and it grows back once the spot is clear
  // only what is on screen is looked at (an observer keeps that list), so the check costs next to nothing while scrolling
  let duck = false, lookT = 0, clearT = 0, lookY = 0; const words = new Set(), SOLID = '.rc,img,video,button,a,input,select,textarea';
  if (flyOn) {
    const io = new IntersectionObserver(es => es.forEach(e => e.isIntersecting ? words.add(e.target) : words.delete(e.target)), { rootMargin: '90px 0px' }), all = new Set(), tw = document.createTreeWalker($('main'), 4);
    for (let n; (n = tw.nextNode());) { const el = n.parentElement; if (n.data.trim() && !el.closest('.brands,.vo-stage,[aria-hidden="true"],script,style,#shipped,#opening')) all.add(el.closest(SOLID) || el.closest('h1,h2,h3,h4,p,li,summary,label') || el); }
    $$('.rc,main img,main video').forEach(el => { if (!el.closest('.brands,.vo-stage,[aria-hidden="true"],#shipped,#opening,.tk-cloud')) all.add(el.closest('.rc') || el); });
    all.forEach(el => io.observe(el));
  }
  function busy(x, y, r) {
    const dir = Math.sign(scrollY - lookY) || 1; lookY = scrollY; const L = x - r - 6, Rr = x + r + 6, top = y - r - (dir < 0 ? 80 : 6), bot = y + r + (dir > 0 ? 80 : 6), hit = b => b.width > 0 && b.right > L && b.left < Rr && b.bottom > top && b.top < bot;
    for (const el of words) { if (el.style.visibility === 'hidden') continue; const b = el.getBoundingClientRect(); if (!hit(b)) continue;
      if (el.matches(SOLID)) { if (b.width < W * 0.7) return true; continue; }
      const g = document.createRange(); g.selectNodeContents(el); for (const q of g.getClientRects()) if (hit(q)) return true; }
    return false;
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
    const ease = x => 0.5 - 0.5 * Math.cos(Math.PI * x); // sine in-out: no snap at either end
    const e = (seg === 0 || seg === n) ? ease(t) : ease(clamp((t - 0.2) / 0.6));
    if (e < 0.004 && seg === 0) { dock(); return false; }
    const now = performance.now(), still = lastScrollT > 0 && now - lastScrollT > IDLE;
    const dx = B.x - A.x, dy = B.y - A.y, len = Math.hypot(dx, dy) || 1;
    // one gentle arc (no zig-zag), bending toward the middle of the screen; keep the badge on screen
    let nx = -dy / len, ny = dx / len; const mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2;
    if (nx * (W / 2 - mx) + ny * (H / 2 - my) < 0) { nx = -nx; ny = -ny; }
    const arc = Math.sin(e * Math.PI) * Math.min(len * 0.12, W * 0.08);
    let size = lerp(A.s, B.s, e) * (1 + 0.05 * Math.sin(e * Math.PI));
    const half = size * 0.62 + 8;
    const x = clamp(lerp(A.x, B.x, e) + nx * arc, half, W - half), y = clamp(lerp(A.y, B.y, e) + ny * arc, half + (lite ? 44 : 56), H - half - (W > 760 ? 200 : 170)); // rides along on screen, above the Paloan button
    if (!still && now - lookT > 90) { lookT = now; if (busy(x, y, size * 0.5)) { duck = true; clearT = now; } else if (duck && now - clearT > (lite ? 600 : 380)) duck = false; }
    const idle = still || duck;
    if (idle && (S.parked || !S.on)) { if (!S.on && !S.parked) { S.parked = true; S.parkRz = 0; } return false; }
    if (!wasUndocked) { wasUndocked = true; home.style.opacity = 0; fly.style.opacity = 1; }
    // a real wheel: rotation = distance rolled / radius, carried over from stop to stop (it never unwinds)
    const R = 58, legs = [head, ...pts, head];
    let rolled = 0; for (let i = 0; i < seg; i++) { const p0 = legs[i], p1 = legs[i + 1]; rolled += Math.hypot(p1.x - p0.x, p1.y - p0.y) * (p1.x >= p0.x ? 1 : -1); }
    rolled += e * len * (dx >= 0 ? 1 : -1);
    const rz = rolled / R * 57.2958, rx = 0, ry = Math.sin(e * Math.PI) * 10 * (dx >= 0 ? 1 : -1); // slight lean into the roll
    // ease toward the target (frame-rate independent); the first frame after undocking snaps
    const dt = Math.min(64, now - (S.t || now)); S.t = now;
    let T = { x, y, size, rz, rx, ry }, tau = lite ? 45 : 60;
    if (!S.on) {
      if (S.parked && !S.ducked && !lite) { // leaving the header again: start at the badge and roll out to where the reader is
        const d = Math.hypot(T.x - head.x, T.y - head.y);
        S.off = S.parkRz - T.rz + d / R * 57.2958 * (T.x >= head.x ? 1 : -1);
        Object.assign(S, { x: head.x, y: head.y, size: head.s, rz: S.parkRz, rx: 0, ry: 0 });
        S.outUntil = now + 900; // roll out a little slower than it rides
      } else { const grow = S.parked; Object.assign(S, T); S.off = 0; S.rz = T.rz; if (grow) S.size = 0; }
      S.on = true; S.parked = false; S.ducked = false; S.idleRz = null;
    }
    if (duck) { T.rz += S.off; T.size = 0; tau = 55; }
    else if (idle) { // scrolling stopped: roll back home and land upright
      if (S.idleRz == null) { const d = Math.hypot(head.x - S.x, head.y - S.y); S.idleRz = Math.round((S.rz + d / R * 57.2958 * (head.x >= S.x ? 1 : -1)) / 360) * 360; }
      T = { x: head.x, y: head.y, size: head.s, rz: S.idleRz, rx: 0, ry: 0 }; tau = 95;
    } else { S.idleRz = null; T.rz += S.off; if (now < (S.outUntil || 0)) tau = 95; }
    { const a = 1 - Math.exp(-dt / tau); for (const key in T) S[key] += (T[key] - S[key]) * a; }
    if (duck && S.size < 6) { dock(); S.parked = true; S.ducked = true; S.parkRz = 0; return false; }
    if (idle && !duck && Math.abs(S.x - head.x) + Math.abs(S.y - head.y) < 1.5 && Math.abs(S.rz - S.idleRz) < 2) { // home: hand back to the real header badge
      const prz = S.idleRz; dock(); S.parked = true; S.parkRz = prz; return false; }
    const settling = Math.abs(T.x - S.x) + Math.abs(T.y - S.y) + Math.abs(T.size - S.size) + (Math.abs(T.rz - S.rz) + Math.abs(T.ry - S.ry)) * 0.2 > 0.4;
    const k = S.size / big;
    fly.style.transform = `translate3d(${(S.x - big / 2).toFixed(1)}px,${(S.y - big / 2).toFixed(1)}px,0) scale(${k.toFixed(4)}) rotateZ(${S.rz.toFixed(1)}deg) rotateX(${S.rx.toFixed(1)}deg) rotateY(${S.ry.toFixed(1)}deg)`;
    return settling;
  }

  // ---------- 2b. Venom Button: loaded once the hero is up ----------
  if (venom) {
    // building its shader stalls the GPU for a moment, so it waits for the hero to settle and the page to be still
    addEventListener('load', () => setTimeout(async () => { await calmHero(); const s = document.createElement('script'); s.src = 'assets/venom.js?v=1';
      s.onload = async () => { await calmHero(); window.mountVenom(venom); }; document.head.appendChild(s); }, 700));
    // see-through until someone comes close or grabs it
    { let hot = false, box = null, coolT = 0; const btn = $('.vn-btn', venom), setHot = v => { if (v !== hot) { hot = v; venom.classList.toggle('vn-hot', v); } };
      const clear = () => { box = null; }; addEventListener('scroll', clear, { passive: true }); addEventListener('resize', clear);
      addEventListener('pointermove', e => { if (e.pointerType === 'touch' || scrollY > H) return; box = box || btn.getBoundingClientRect();
        const dx = Math.max(box.left - e.clientX, 0, e.clientX - box.right), dy = Math.max(box.top - e.clientY, 0, e.clientY - box.bottom), d = Math.hypot(dx, dy);
        setHot(d < (hot ? 200 : 90) || e.buttons > 0 && hot); }, { passive: true }); // once held it stays solid while it stretches
      document.documentElement.addEventListener('pointerleave', () => setHot(false));
      btn.addEventListener('touchstart', () => { setHot(true); clearTimeout(coolT); coolT = setTimeout(() => setHot(false), 2600); }, { passive: true }); }
    // the real action: go to the brief form and start typing
    $('.vn-btn', venom).addEventListener('click', () => { const f = $('#f-name'); if (f && matchMedia('(pointer: fine)').matches) setTimeout(() => f.focus({ preventScroll: true }), 60); });
  }

  // ---------- 3. shipped showcase ----------
  const sh = $('#shipped'), track = sh && $('.sh-track', sh), cards = sh ? $$('.sh-card', sh) : [];
  let shTop = 0, shLen = 0, shPin = false, shVisible = false;
  function measureShipped() {
    if (!sh) return;
    shPin = false; // shipped is a normal swipe/scroll carousel now (was a 12-screen pinned scroll)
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
    shipped: ['megaphone', 'These are live. Click one!'], projects: ['checklist', 'And there is more. Keep going!'],
    about: ['welcome', 'Nice to meet you properly 👋'], how: ['decode', 'No magic. Let me show you.'], learn: ['tea', 'Take a tea break with me ☕'], talk: ['listen', 'Your turn. I’m listening.'],
    'hand-lab': ['down', 'Try this one with your hand ✋'], course: ['test', 'My AI course in Bangla. First 3 lessons free!'],
    bts: ['camera', 'Behind the camera.'], credits: ['cv', 'The right tool for each job.'], music: ['ukulele', 'Yes, I sing too 🎵'],
    thoughts: ['write', 'I write down how I think.'], faq: ['question', 'Quick answers, right here.'], contact: ['call', 'Let’s talk. Call or WhatsApp me.'],
  };
  const STEPS = [['listen', 'Step 1: I listen.'], ['decode', 'Step 2: I decode the real need.'], ['frame', 'Step 3: I frame the idea.'], ['design', 'Step 4: Create.'], ['test', 'Step 5: Test, keep the winner.']];
  const PANELS = { 'p-lab': ['proud', 'All of this came out of my lab. Open one!'], 'p-world': ['video', 'Scroll and fly through my world.'], 'p-myook': ['shop', 'Myook: the clothing brand I founded.'], 'p-ab': ['fashion', 'The AB Wardrobe: kurtis, sold in Banglish.'],
    'p-city': ['gears', 'A city you can explore. Still a concept.'], 'p-vista': ['property', 'Green Vista: land share you can picture.'],
    'p-story': ['camera', 'One character, the same in every shot.'], 'p-prozukti': ['design', 'Proyojon Prozukti: digital products.'],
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
  // ---------- weighted scrolling: wheel input is slowed and eased; touch, keys and links stay native ----------
  if (matchMedia('(pointer: fine)').matches) {
    let target = scrollY, cur = scrollY, run = false, last = 0;
    const root = document.documentElement, maxY = () => root.scrollHeight - innerHeight;
    const ownScroll = (el, dy) => { for (; el && el !== document.body && el !== root; el = el.parentElement) {
      if (el.scrollHeight > el.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(el).overflowY) && (dy > 0 ? el.scrollTop + el.clientHeight < el.scrollHeight - 1 : el.scrollTop > 0)) return true; } return false; };
    const step = now => { const dt = Math.min(48, now - (last || now)); last = now;
      cur += (target - cur) * (1 - Math.exp(-dt / 100));
      if (Math.abs(target - cur) < 0.6) { cur = target; run = false; last = 0; }
      scrollTo({ top: cur, behavior: 'instant' });
      if (run) requestAnimationFrame(step); };
    addEventListener('wheel', e => {
      if (calm || e.ctrlKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || ownScroll(e.target, e.deltaY)) return;
      e.preventDefault();
      if (!run) target = cur = scrollY;
      const d = e.deltaY * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? innerHeight : 1);
      // 0.85x speed, and never more than ~0.9 screen ahead: a hard flick can't skip the animation
      target = clamp(target + d * 0.85, Math.max(0, cur - innerHeight * 0.9), Math.min(maxY(), cur + innerHeight * 0.9));
      if (!run) { run = true; requestAnimationFrame(step); }
    }, { passive: false });
    addEventListener('scroll', () => { if (!run) target = cur = scrollY; }, { passive: true });
  }
  // accessible-animation: react to the OS setting live, not only at load
  try { reduceMQ.addEventListener('change', e => { calm = e.matches; if (calm && typeof dock === 'function') dock(); kick(); }); } catch (_) {}
  // 60fps: pause looping CSS animations in sections that are off-screen
  const offIO = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('anim-off', !e.isIntersecting)), { rootMargin: '25% 0px' });
  $$('main > section').forEach(sec => offIO.observe(sec));
  addEventListener('scroll', kick, { passive: true });
  function measure() { W = innerWidth; H = innerHeight; big = Math.round(Math.min(H * 0.46, W * 0.5));
    if (home) { const r = home.getBoundingClientRect(); hr = { left: r.left, top: r.top, width: r.width, height: r.height }; }
    if (fly) { fly.style.width = fly.style.height = big + 'px'; fly.style.setProperty('--d', (big * 0.011).toFixed(2) + 'px'); }
    measureJourney(); measureShipped(); kick(); }
  setInterval(() => { if (!document.hidden) { measureJourney(); if (shPin) measureShipped(); } }, 3000); // layout above can change (lazy content)
  let rT; addEventListener('resize', () => { clearTimeout(rT); rT = setTimeout(measure, 150); });
  addEventListener('load', measure);
  measure();
})();
