// Project tour: a small 3D studio you walk through by scrolling. Every room holds real shipped products (read from the
// "Shipped" cards in index.html), the last room holds the services. Built with three.js, no pictures except the screenshots.
// Build: npx esbuild tools/tour/tour.js --bundle --minify --format=esm --outfile=assets/tour.js   (needs three@0.170)
// Floors and film look: film.js
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { erosionMap, floors, film } from './film.js';

const { PI, sin, cos, tan, atan, atan2, min, max, abs, hypot, exp, sqrt } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v)), mix = (a, b, k) => a + (b - a) * k, smooth = (a, b, v) => { v = clamp((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };

// ---------- what hangs where ----------
const V = (x, y, z) => new T.Vector3(x, y, z);
const ROOMS = [
  { name: 'Studio', h: 'Live and<br>working.', p: 'Thirteen things I built that you can open right now. Scroll to walk in, or pick a room.' },
  { name: 'Shop', h: 'The shop', p: 'Stores, and the app that runs one. Tap a dot to see what each does.', c: [-4.5, 3], r: [-9, 0, 0, 6], wall: '#e9dfcc' },
  { name: 'AI studio', h: 'AI studio', p: 'Put in a plain product photo, or what is in your kitchen. Get something you can use.', c: [4.5, 3], r: [0, 9, 0, 6], wall: '#2f6266' },
  { name: 'Places', h: 'Places', p: 'Land and travel: a property site and a booking site.', c: [6, -3], r: [3, 9, -6, 0], wall: '#c9d2b8' },
  { name: 'Lab', h: 'The lab', p: 'A file finder, a voice cleaner, blood donors, a course and 12,000 particles.', c: [-0.25, -3], r: [-3.5, 3, -6, 0], wall: '#21464c' },
  { name: 'Services', h: 'Services', p: 'What I can build with you. Add what you need, then send it to me as a brief.', c: [-6.25, -3], r: [-9, -3.5, -6, 0], wall: '#c9785a' },
];
const HANG = { // title in the page -> room, place on the wall, facing, width
  'Proyojon Shop': [1, -7.2, 1.97, 0.17, 0, 2.55], 'CAP ON HEAD': [1, -4.5, 1.97, 0.17, 0, 2.55], 'MYOOK Business': [1, -1.8, 1.97, 0.17, 0, 2.55],
  'Virtual Women’s Clothing Creative Studio': [2, 8.83, 1.95, 1.07, -PI / 2, 1.86], 'Virtual Men’s Clothing Creative Studio': [2, 8.83, 1.95, 3.02, -PI / 2, 1.86], 'DeshiChef AI': [2, 8.83, 1.95, 4.97, -PI / 2, 1.86],
  'Proyojon Abashon': [3, 4.53, 1.97, -5.83, 0, 2.7], 'Proyojon Vromon': [3, 7.47, 1.97, -5.83, 0, 2.7],
  'MimAI': [4, -0.25, 1.95, -5.83, 0, 2.2], 'Korkosh (কর্কশ)': [4, -2.42, 2.43, -5.83, 0, 1.68], 'BloodConnect': [4, 1.92, 2.43, -5.83, 0, 1.68], 'Paloan Academy': [4, -2.42, 1.27, -5.83, 0, 1.68], 'Hand-Controlled 3D Particles': [4, 1.92, 1.27, -5.83, 0, 1.68],
};
const NEED = { Strategy: 'Business strategy', AI: 'AI training or workflows', Product: 'A product, website or web app', Content: 'Brand, content or creative', Business: 'Something else' };

// builds in short steps with a pause between them, so the page keeps scrolling smoothly meanwhile
const breathe = () => new Promise(r => window.requestIdleCallback ? requestIdleCallback(r, { timeout: 250 }) : setTimeout(r, 30));
export async function start(section, stage) {
  const root = document.documentElement, $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const text = (e, s) => { const n = $(s, e); return n ? n.textContent.replace(/\s+/g, ' ').trim() : ''; };
  const products = $$('.sh-card', section).map(c => { const m = $$('.sh-meta > p', c), links = []; $$('a', c).forEach(a => { if (!links.some(l => l.href === a.href)) links.push({ href: a.href, blank: a.target === '_blank', label: links.length ? a.textContent.replace(/[→↗↓]/g, '').trim() : 'Open it' }); });
    const body = m[1] ? m[1].cloneNode(true) : el('p'); $$('a', body).forEach(a => a.remove());
    return { title: text(c, 'h3'), kind: m[0] ? m[0].textContent : '', body: body.textContent.trim(), links, img: $('.sh-desk', c).getAttribute('src'), hd: 'hd' in $('.sh-desk', c).dataset, phone: $('.sh-phone', c).getAttribute('src'), hang: HANG[text(c, 'h3')] }; }).filter(p => p.hang);
  const services = $$('#services .svc').map(s => ({ title: text(s, 'h3'), kind: text(s, '.k'), body: text(s, 'p:not(.k):not(.mono)'), service: true, links: [{ href: '#services', label: 'Read more' }] })).filter(s => NEED[s.kind]);

  let raf = 0, inView = false, compiled = false; const lite = innerWidth <= 820 || matchMedia('(pointer: coarse)').matches, low = lite ? 0.7 : 0.78; // phones: smaller shadows, no film pass, lower resolution while moving
  let progress = () => {}; const wait = el('p', 'tu-wait', 'Opening the studio…'); stage.append(wait);
  // ---------- renderer ----------
  const canvas = el('canvas', 'tu-cv'); canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'A 3D model of a studio with five rooms showing live projects and services');
  const gl = new T.WebGLRenderer({ canvas, antialias: !lite || devicePixelRatio < 2, alpha: true, powerPreference: 'high-performance' });
  gl.toneMapping = T.ACESFilmicToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFShadowMap; gl.shadowMap.autoUpdate = false;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(30, 1, 0.1, 120); cam.rotation.order = 'YXZ';
  gl.debug.checkShaderErrors = /[?&]shaders/.test(location.search); // asking for the log would block the page while shaders compile

  await breathe();
  // ---------- building: everything still is merged into a few meshes with painted corners (soft shade where walls meet) ----------
  const buckets = { base: [], gloss: [], lid: [], prop: [] }, C = new T.Color(), M4 = new T.Matrix4(), Q = new T.Quaternion(), E = new T.Euler();
  const push = (g, color, bucket = 'base', shade) => { if (g.index) g = g.toNonIndexed(); Object.keys(g.attributes).forEach(k => { if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); });
    const P = g.attributes.position, c = new Float32Array(P.count * 3); C.set(color); for (let i = 0; i < P.count; i++) { const s = shade ? shade(P.getX(i), P.getY(i), P.getZ(i)) : 1; c[i * 3] = C.r * s; c[i * 3 + 1] = C.g * s; c[i * 3 + 2] = C.b * s; }
    g.setAttribute('color', new T.BufferAttribute(c, 3)); buckets[bucket].push(g); return g; };
  const put = (g, x, y, z, rx = 0, ry = 0, rz = 0) => g.applyMatrix4(M4.compose(V(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), V(1, 1, 1)));
  const box = (w, h, d, x, y, z, color, o = {}) => push(put(o.r ? new RoundedBoxGeometry(w, h, d, 2, o.r) : new T.BoxGeometry(w, h, d), x, y + h / 2, z, 0, o.ry || 0), color, o.b);
  const cyl = (r0, r1, h, x, y, z, color, b, n = 28) => push(put(new T.CylinderGeometry(r0, r1, h, n), x, y + h / 2, z), color, b);
  const ball = (r, x, y, z, color, b, sy = 1) => { const g = new T.SphereGeometry(r, 26, 18); g.scale(1, sy, 1); return push(put(g, x, y, z), color, b); };
  const corner = d => 1 - 0.5 * exp(-max(0, d) / 0.42);

  const TH = 0.2, HT = 3, CUT = 1;
  // outer and inner walls: [axis, position, from, to, openings [from, to, bottom, top], tall?]
  const WALLS = [
    ['x', 6, -9, 9, [[-5.25, -3.75, 0, 2.25], [-8.25, -6.25, 1, 2.25], [-2.75, -0.75, 1, 2.25], [2, 7, 1, 2.25]], true], ['z', -9, -6, 6, [[2, 4.5, 1, 2.25], [-4.5, -2, 1, 2.25]], true],
    ['x', -6, -9, 9, []], ['z', 9, -6, 6, [[-4.5, -2.5, 1, 2.25]]], ['z', 0, 0, 6, [[2.25, 4.25, 0, 2.5]]], ['x', 0, -9, 9, [[4.25, 6, 0, 2.5]]], ['z', 3, -6, 0, [[-2.75, -1, 0, 2.5]]], ['z', -3.5, -6, 0, [[-2.75, -1, 0, 2.5]]] ];
  for (const [ax, at, a, b, ops, cut] of WALLS) {
    const outer = abs(at) > 5 && (ax === 'x' || abs(at) === 9), solid = (u0, u1, y0, y1) => { if (u1 - u0 < 0.01 || y1 - y0 < 0.01) return; const part = (lo, hi, bk) => { if (hi - lo < 0.01) return; const w = u1 - u0, u = (u0 + u1) / 2; ax === 'x' ? box(w, hi - lo, TH, u, lo, at, '#d9cdb7', { b: bk }) : box(TH, hi - lo, w, at, lo, u, '#d9cdb7', { b: bk }); };
      if (cut) { part(y0, min(y1, CUT), 'base'); part(max(y0, CUT), y1, 'lid'); } else part(y0, y1, 'base'); };
    let u = a - (outer ? TH / 2 : 0); for (const [p, q, y0, y1] of [...ops].sort((m, n) => m[0] - n[0])) { solid(u, p, 0, HT); solid(p, q, 0, y0); solid(p, q, y1, HT); u = q; } solid(u, b + (outer ? TH / 2 : 0), 0, HT);
  }
  const S = 0.25; // painted grids: 25 cm squares, skipped where a door or window is
  const grid = (cells, color, shade, bucket, n) => { const pos = [], nor = []; for (const q of cells) { const [A, B, D, F] = q; for (const p of [A, B, D, A, D, F]) { pos.push(...p); nor.push(...n); } } if (!pos.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); push(g, color, bucket, shade); };
  for (const R of ROOMS) { if (!R.r) continue; await breathe(); const [x0, x1, z0, z1] = R.r, o = TH / 2 + 0.006;
    for (const [ax, at, dir, a, b] of [['x', z0, 1, x0, x1], ['x', z1, -1, x0, x1], ['z', x0, 1, z0, z1], ['z', x1, -1, z0, z1]]) {
      const w = WALLS.find(w => w[0] === ax && w[1] === at), cells = { base: [], lid: [] };
      for (let u = a; u < b - 0.01; u += S) for (let y = 0; y < HT - 0.01; y += S) { const cu = u + S / 2, cy = y + S / 2; if (w[4].some(([p, q, m, n]) => cu > p && cu < q && cy > m && cy < n)) continue;
        const pt = (uu, yy) => ax === 'x' ? [uu, yy, at + dir * o] : [at + dir * o, yy, uu], ccw = (ax === 'x') === (dir > 0), q = [pt(u, y), pt(u + S, y), pt(u + S, y + S), pt(u, y + S)]; cells[w[5] && cy > CUT ? 'lid' : 'base'].push(ccw ? q : q.reverse()); }
      const sh = (x, y, z) => { const uu = ax === 'x' ? x : z; return corner(uu - a - 0.1) * corner(b - 0.1 - uu) * (1 - 0.35 * exp(-y / 0.3)) * (1 - 0.18 * exp(-(HT - y) / 0.4)); };
      for (const k in cells) grid(cells[k], R.wall, sh, k, ax === 'x' ? [0, 0, dir] : [dir, 0, 0]);
    }
    const roof = []; for (let i = x0; i < x1 - 0.01; i += S) for (let j = z0; j < z1 - 0.01; j += S) roof.push([[i, HT - 0.01, j], [i + S, HT - 0.01, j], [i + S, HT - 0.01, j + S], [i, HT - 0.01, j + S]]);
    grid(roof, '#e6ddcc', (px, py, pz) => corner(px - x0) * corner(x1 - px) * corner(pz - z0) * corner(z1 - pz), 'lid', [0, -1, 0]);
  }
  // window bars, door frame, roof
  for (const [x, w] of [[-7.25, 2], [-1.75, 2], [4.5, 5]]) { box(w + 0.16, 0.08, 0.34, x, 0.98, 6, '#f3ead9'); const n = w > 3 ? 5 : 2; for (let i = 0; i <= n; i++) box(0.06, 1.25, 0.1, x - w / 2 + i * w / n, 1, 6, '#1b2f33', { b: 'lid' }); box(w, 0.06, 0.1, x, 2.2, 6, '#1b2f33', { b: 'lid' }); }
  for (const z of [3.25, -3.25]) { box(0.34, 0.08, 2.66, -9, 0.98, z, '#f3ead9'); for (let i = 0; i < 3; i++) box(0.1, 1.25, 0.06, -9, 1, z - 1.25 + i * 1.25, '#1b2f33', { b: 'lid' }); }
  box(0.12, 2.35, 0.3, -5.3, 0, 6, '#1b2f33'); box(0.12, 2.35, 0.3, -3.7, 0, 6, '#1b2f33'); box(1.72, 0.12, 0.3, -4.5, 2.25, 6, '#1b2f33');
  box(18.9, 0.26, 12.9, 0, HT, 0, '#1b3136', { b: 'lid' }); box(18.5, 0.1, 12.5, 0, HT + 0.24, 0, '#26444a', { b: 'lid' });
  for (const [x, z, w, d] of [[-4.5, 2.6, 3, 1.6], [4.5, 2.6, 3, 1.6], [0, -3, 2.4, 1.6]]) { box(w, 0.22, d, x, HT + 0.3, z, '#d9cdb7', { b: 'lid' }); box(w - 0.2, 0.04, d - 0.2, x, HT + 0.52, z, '#8fb9bd', { b: 'lid' }); }
  box(3.4, 0.1, 1.1, -4.5, 2.52, 6.6, '#F0A830', { b: 'lid', r: 0.04 }); // awning
  await breathe();
  // street
  box(23, 0.3, 17.6, 0, -0.31, 0.9, '#33494d', { r: 0.14 }); box(19.2, 0.06, 13.2, 0, -0.065, 0, '#53686a'); box(1.7, 0.03, 0.9, -4.5, 0.01, 6.75, '#8c3a2b', { r: 0.01 });
  const tree = (x, z, s, a, b) => { cyl(0.34 * s, 0.4 * s, 0.4 * s, x, 0, z, '#c9785a'); cyl(0.05 * s, 0.07 * s, 1.1 * s, x, 0.35 * s, z, '#6b4a33', 'base', 10); for (const [dx, dy, dz, r] of [[0, 1.75, 0, 0.62], [0.35, 1.45, 0.15, 0.42], [-0.34, 1.5, -0.1, 0.44], [0.05, 2.2, -0.05, 0.38]]) push(put(new T.IcosahedronGeometry(r * s, 2), x + dx * s, dy * s, z + dz * s), dy > 1.7 ? a : b); };
  tree(-10.4, 7.6, 1.05, '#4f8a6e', '#3d7360'); tree(1, 7.9, 0.9, '#d9982f', '#b87d25'); tree(10.3, 7.4, 1.1, '#4f8a6e', '#3d7360'); tree(10.5, -2, 0.95, '#d9982f', '#b87d25');
  for (const x of [-7.4, 7.4]) { cyl(0.05, 0.08, 3, x, 0, 8.4, '#14262a', 'gloss', 14); cyl(0.17, 0.2, 0.12, x, 0, 8.4, '#14262a', 'gloss'); box(0.44, 0.05, 0.44, x, 3.42, 8.4, '#14262a', { b: 'gloss' }); }
  box(1.9, 0.08, 0.5, 4.4, 0.42, 7.7, '#a9794e', { r: 0.03 }); box(0.1, 0.42, 0.44, 3.7, 0, 7.7, '#14262a'); box(0.1, 0.42, 0.44, 5.1, 0, 7.7, '#14262a');
  // shop: a long console, parcels, caps, a counter
  const plant = (x, z, s = 1, bk) => { cyl(0.2 * s, 0.15 * s, 0.36 * s, x, 0, z, '#e9dfcc', bk); for (let i = 0; i < 11; i++) { const g = new T.SphereGeometry(0.2 * s, 10, 8); g.scale(0.34, 1.7, 0.1); g.translate(0, 0.32 * s, 0); put(g, 0, 0, 0, 0.35 + (i % 3) * 0.3, 0, 0); push(put(g, x, 0.36 * s, z, 0, i * 2.4, 0), i % 2 ? '#4f8a6e' : '#3d7360', bk); } };
  const console_ = (w, d, x, z, ry, top = '#a9794e') => { const f = (a, b) => ry ? [x + b, z + a] : [x + a, z + b], W = ry ? [d, w] : [w, d]; box(W[0], 0.07, W[1], x, 0.72, z, top, { r: 0.02 }); const n = Math.round(w / 1.3); for (let i = 0; i < n; i++) { const [px, pz] = f(-w / 2 + (i + 0.5) * w / n, 0), k = w / n - 0.05; box(ry ? d - 0.08 : k, 0.56, ry ? k : d - 0.08, px, 0.14, pz, '#efe6d6', { r: 0.02 }); } };
  console_(7.8, 0.48, -4.5, 0.42, 0);
  const parcel = (s, x, y, z, ry, c = '#c99a63') => { box(s, s * 0.72, s * 0.8, x, y, z, c, { ry, r: 0.01 }); box(s * 0.16, s * 0.73, s * 0.81, x, y, z, '#F0A830', { ry }); };
  parcel(0.36, -8, 0.79, 0.4, 0.2); parcel(0.26, -7.6, 0.79, 0.44, -0.3, '#dcb27c'); parcel(0.22, -7.98, 1.05, 0.4, 0.5, '#dcb27c'); parcel(0.55, -8.3, 0, 1.5, 0.3); parcel(0.42, -8.35, 0.4, 1.5, -0.2, '#dcb27c');
  const cap = (x, y, z, c, ry) => { const parts = [new T.SphereGeometry(0.17, 28, 14, 0, PI * 2, 0, PI / 2), new T.CylinderGeometry(0.17, 0.172, 0.05, 28, 1, true), new T.CylinderGeometry(0.15, 0.15, 0.016, 28, 1, false, -PI / 2, PI), new T.SphereGeometry(0.018, 10, 8)]; parts[0].scale(1, 0.82, 1.1); parts[0].translate(0, 0.045, 0); parts[1].scale(1, 1, 1.1); parts[1].translate(0, 0.022, 0); parts[2].scale(1, 1, 1.35); parts[2].rotateX(0.16); parts[2].translate(0, 0.004, 0.15); parts[3].translate(0, 0.188, 0); parts.forEach((g, i) => push(put(g, x, y, z, 0, ry), c, 'base', i === 2 ? () => 0.72 : null)); };
  [['#8c3a2b', -5.35], ['#1b3136', -4.8], ['#F0A830', -4.25], ['#4f8a6e', -3.7]].forEach(([c, x], i) => { cyl(0.016, 0.016, 0.2 + (i % 2) * 0.1, x, 0.79, 0.4, '#14262a', 'gloss', 10); cyl(0.1, 0.11, 0.02, x, 0.79, 0.4, '#14262a', 'gloss'); cap(x, 0.95 + (i % 2) * 0.1, 0.4, c, 0.75 - i * 0.22); });
  box(0.5, 0.03, 0.34, -1.9, 0.79, 0.44, '#c7cdcc', { b: 'gloss', r: 0.01 }); box(0.3, 0.2, 0.26, -1.15, 0.79, 0.42, '#1b3136', { r: 0.03 }); box(0.2, 0.16, 0.02, -1.15, 0.99, 0.4, '#f3ead9');
  box(1.7, 0.95, 0.75, -7.2, 0, 3.1, '#1f4a50', { r: 0.04 }); box(1.84, 0.06, 0.88, -7.2, 0.95, 3.1, '#efe6d6', { r: 0.02, b: 'gloss' }); parcel(0.3, -7.6, 1.01, 3.1, 0.4); box(0.16, 0.24, 0.1, -6.8, 1.01, 3.05, '#8c3a2b', { r: 0.02 }); plant(-0.45, 0.95, 1.05, 'prop'); plant(-8.4, 5.3, 1.3);
  await breathe();
  // AI studio: two dress forms, softboxes, a cooking corner
  console_(5.4, 0.46, 8.6, 3, 1);
  const form = (x, z, c, male) => { const p = male ? [[0.02, 0], [0.17, 0.02], [0.19, 0.2], [0.185, 0.38], [0.215, 0.6], [0.2, 0.74], [0.08, 0.83], [0.065, 0.93], [0, 0.95]] : [[0.02, 0], [0.2, 0.02], [0.205, 0.14], [0.135, 0.36], [0.19, 0.58], [0.165, 0.7], [0.065, 0.79], [0.055, 0.9], [0, 0.92]];
    const g = new T.LatheGeometry(new T.SplineCurve(p.map(q => new T.Vector2(...q))).getPoints(40), 34); g.scale(1, 1, 0.78); push(put(g, x, 0.82, z, 0, -0.9), c, 'prop'); cyl(0.018, 0.018, 0.85, x, 0, z, '#14262a', 'prop', 10); cyl(0.2, 0.22, 0.035, x, 0, z, '#14262a', 'prop'); };
  form(7.7, 0.62, '#8c3a2b'); form(7.9, 4, '#e9dfcc', true); const skirt = new T.CylinderGeometry(0.2, 0.42, 0.62, 40, 1, true); const sp = skirt.attributes.position; for (let i = 0; i < sp.count; i++) { const a = atan2(sp.getZ(i), sp.getX(i)), k = 1 + 0.07 * sin(a * 11) * (sp.getY(i) < 0 ? 1 : 0); sp.setX(i, sp.getX(i) * k); sp.setZ(i, sp.getZ(i) * k); } skirt.computeVertexNormals(); push(put(skirt, 7.7, 0.58, 0.62), '#a44634', 'prop');
  cyl(0.2, 0.17, 0.2, 8.58, 0.79, 4.75, '#8c3a2b', 'gloss'); cyl(0.21, 0.21, 0.025, 8.58, 0.99, 4.75, '#a44634', 'gloss'); ball(0.03, 8.58, 1.03, 4.75, '#14262a', 'gloss'); for (const [i, c] of ['#d9982f', '#4f8a6e', '#c0392b'].entries()) ball(0.065, 8.5 + (i % 2) * 0.12, 0.85, 5.15 + i * 0.14, c, 'gloss');
  const softbox = (x, z, ry) => { cyl(0.015, 0.02, 1.9, x, 0, z, '#14262a', 'prop', 8); for (let i = 0; i < 3; i++) push(put(new T.CylinderGeometry(0.012, 0.012, 0.6, 6), x + sin(i * 2.1) * 0.2, 0.2, z + cos(i * 2.1) * 0.2, 0.7 * cos(i * 2.1), 0, -0.7 * sin(i * 2.1)), '#14262a', 'prop'); box(0.75, 0.75, 0.16, x, 1.75, z, '#14262a', { ry, r: 0.04, b: 'prop' }); };
  softbox(6.9, 0.75, 1.25); softbox(6.7, 5.3, 2.1); plant(8.3, 5.6, 0.9, 'prop'); box(2.4, 0.02, 2.2, 5.8, 0.015, 3, '#8c3a2b', { r: 0.01 }); box(2.1, 0.022, 1.9, 5.8, 0.016, 3, '#d9cdb7', { r: 0.01 });
  // places: a plot with houses, a suitcase, a globe
  console_(5.2, 0.5, 6, -5.58, 0); const house = (x, y, z, s, c, r) => { box(0.3 * s, 0.24 * s, 0.26 * s, x, y, z, c); const g = new T.CylinderGeometry(0.001, 0.25 * s, 0.17 * s, 4); push(put(g, x, y + 0.325 * s, z, 0, PI / 4), r); box(0.06 * s, 0.12 * s, 0.01, x, y, z + 0.131 * s, '#1b3136'); };
  box(1.7, 0.05, 1.1, 4.5, 0.62, -3.9, '#4f8a6e', { r: 0.02 }); box(1.76, 0.6, 1.16, 4.5, 0, -3.9, '#efe6d6', { r: 0.03 }); box(1.7, 0.012, 0.16, 4.5, 0.67, -3.75, '#8f9a98'); house(4, 0.67, -4.15, 1.1, '#e9dfcc', '#8c3a2b'); house(4.6, 0.67, -4.2, 1.3, '#f3ead9', '#1f4a50'); house(5.1, 0.67, -4.1, 0.95, '#d9b27c', '#8c3a2b'); house(4.3, 0.67, -3.5, 0.8, '#e9dfcc', '#1f4a50'); for (const [x, z] of [[3.8, -3.55], [4.85, -3.55], [5.2, -3.6], [4.95, -4.3]]) push(put(new T.ConeGeometry(0.07, 0.24, 12), x, 0.79, z), '#2f6b54');
  box(0.62, 0.78, 0.28, 7.9, 0.06, -4.55, '#F0A830', { r: 0.06, ry: -0.4 }); for (let i = -1; i < 2; i++) box(0.63, 0.02, 0.29, 7.9, 0.3 + i * 0.2 + 0.1, -4.55, '#d18f22', { ry: -0.4 }); box(0.24, 0.1, 0.05, 7.9, 0.84, -4.55, '#14262a', { ry: -0.4, r: 0.02 }); ball(0.2, 7.3, 1.03, -5.58, '#2f7f8c', 'gloss'); cyl(0.09, 0.12, 0.05, 7.3, 0.79, -5.58, '#a9794e'); plant(8.5, -5.1, 1.25, 'prop'); plant(3.45, -5.2, 0.95, 'prop');
  await breathe();
  // lab: a bench, a microphone, a drop, books
  console_(5.8, 0.5, -0.25, -5.58, 0, '#1b3136'); cyl(0.09, 0.1, 0.03, -1.35, 0.79, -5.5, '#14262a', 'gloss'); cyl(0.01, 0.01, 0.3, -1.35, 0.8, -5.5, '#14262a', 'gloss', 8); push(put(new T.CapsuleGeometry(0.055, 0.1, 6, 18), -1.35, 1.17, -5.5, 0.2), '#c7cdcc', 'gloss');
  { const g = new T.LatheGeometry(new T.SplineCurve([[0, 0], [0.09, 0.02], [0.125, 0.11], [0.08, 0.23], [0.025, 0.33], [0, 0.38]].map(q => new T.Vector2(...q))).getPoints(30), 30); push(put(g, 0.95, 0.79, -5.5), '#c0392b', 'gloss'); }
  box(0.56, 0.03, 0.38, -0.25, 0.79, -5.5, '#c7cdcc', { b: 'gloss', r: 0.01 }); ['#F0A830', '#e9dfcc', '#4f8a6e'].forEach((c, i) => box(0.34 - i * 0.03, 0.05, 0.24, 0.5, 0.79 + i * 0.05, -5.5, c, { ry: i * 0.2, r: 0.008 }));
  cyl(0.24, 0.3, 0.42, 2.3, 0, -5, '#1b3136'); cyl(0.22, 0.22, 0.03, 2.3, 0.42, -5, '#8fb9bd', 'gloss');
  // services: a desk with two chairs
  box(1.9, 0.07, 0.8, -6.25, 0.72, -4.1, '#a9794e', { r: 0.03 }); for (const x of [-7.05, -5.45]) box(0.08, 0.72, 0.7, x, 0, -4.1, '#14262a'); box(0.52, 0.02, 0.36, -6.25, 0.79, -4.1, '#c7cdcc', { b: 'gloss', r: 0.008 }); { const g = new T.BoxGeometry(0.52, 0.34, 0.015); push(put(g, -6.25, 0.96, -4.3, -0.25), '#14262a'); } cyl(0.045, 0.04, 0.1, -5.7, 0.79, -4, '#f3ead9');
  for (const x of [-7.1, -5.4]) { const z = -2.95; box(0.55, 0.1, 0.52, x, 0.42, z, '#1f4a50', { r: 0.04 }); box(0.55, 0.5, 0.09, x, 0.52, z + 0.24, '#1f4a50', { r: 0.04 }); for (const [a, b] of [[-0.22, -0.2], [0.22, -0.2], [-0.22, 0.2], [0.22, 0.2]]) cyl(0.018, 0.014, 0.42, x + a, 0, z + b, '#a9794e', 'base', 8); } plant(-8.5, -5.2, 1.2, 'prop'); plant(-3.95, -5.3, 1, 'prop');
  box(5.2, 0.05, 0.06, -6.25, 2.86, -5.78, '#14262a');

  await breathe();
  const matBase = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.86 }), matGloss = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.28, metalness: 0.15 });
  const mesh = (g, m, cast = true) => { const o = new T.Mesh(g, m); o.castShadow = cast; o.receiveShadow = true; return o; };
  scene.add(mesh(mergeGeometries(buckets.base), matBase), mesh(mergeGeometries(buckets.gloss), matGloss)); const lid = new T.Group(); lid.add(mesh(mergeGeometries(buckets.lid), matBase)); scene.add(lid); const props = new T.Group(); props.add(mesh(mergeGeometries(buckets.prop), matBase)); scene.add(props); buckets.base = buckets.gloss = buckets.lid = buckets.prop = null;

  await breathe();
  // painted signs
  const paint = (w, h, fn) => { const c = el('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
  const DISPLAY = '"Bricolage Grotesque","Arial Narrow",sans-serif', BODY = '"Instrument Sans",system-ui,sans-serif';
  const flat = (w, h, map) => new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, toneMapped: false, transparent: true }));
  const sign = (x, y, z, w, h, rx) => { const m = flat(w, h, paint(1024, 128, (c, W, H) => { c.fillStyle = '#F0E6D4'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = `800 104px ${DISPLAY}`; c.fillText('Rapar Rubel', W / 2, H / 2 + 6, W); })); m.position.set(x, y, z); m.rotation.x = rx; lid.add(m); };
  sign(-4.5, HT + 0.62, 6.35, 5.6, 0.7, 0); sign(0, HT + 0.36, 5, 7, 0.875, -PI / 2);
  const wrap = (c, s, x, y, w, lh) => { let line = ''; for (const k of s.split(' ')) { if (line && c.measureText(line + ' ' + k).width > w) { c.fillText(line, x, y); y += lh; line = k; } else line = line ? line + ' ' + k : k; } c.fillText(line, x, y); return y + lh; };

  // ---------- screens ----------
  const blank = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); blank.needsUpdate = true; // same shader before and after a picture arrives
  const items = [], black = new T.Color('#0b1416'), frameMat = new T.MeshStandardMaterial({ color: '#10191b', roughness: 0.35 }), manager = { n: 0, of: products.length };
  const load = async (src, w, h) => { const b = await createImageBitmap(await (await fetch(src)).blob(), { resizeWidth: w, resizeHeight: h, resizeQuality: 'high', imageOrientation: 'flipY' }); const t = new T.Texture(b); t.flipY = false; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; return t; };
  for (const p of products) { const [room, x, y, z, ry, w] = p.hang, h = w * 0.625, g = new T.Group(); g.position.set(x, y, z); g.rotation.y = ry;
    const front = new T.Group(), back = new T.Group(); back.rotation.y = PI; g.add(front, back);
    front.add(mesh(new RoundedBoxGeometry(w + 0.09, h + 0.09, 0.05, 2, 0.02), frameMat)); const scr = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: black, map: blank, toneMapped: false })); scr.position.z = 0.027; front.add(scr);
    const ph = h * 1.12, pw = ph * 0.462; back.add(mesh(new RoundedBoxGeometry(pw + 0.07, ph + 0.07, 0.05, 3, 0.024), frameMat)); const pho = new T.Mesh(new T.PlaneGeometry(pw, ph), new T.MeshBasicMaterial({ color: black, map: blank, toneMapped: false })); pho.position.z = 0.027; back.add(pho); back.visible = false; scene.add(g);
    const it = { p, room, at: V(x, y, z), pw, ph, g, front, back, scr, pho, w, h, x, z, ry, flip: 0, dotA: V(x, y, z).add(V(w / 2 - 0.12, -h / 2 + 0.1, 0.08).applyAxisAngle(V(0, 1, 0), ry)), dotB: V(x, y, z).add(V(0, -ph / 2 + 0.12, 0.08).applyAxisAngle(V(0, 1, 0), ry)), dot: V(0, 0, 0) }; items.push(it);
    load(p.img, 1024, 640).then(t => { it.base = scr.material.map = t; }).catch(() => {}).finally(() => { manager.n++; progress(); wake(); }); }
  const fonts = document.fonts && document.fonts.load ? Promise.all([document.fonts.load(`800 60px ${DISPLAY}`), document.fonts.load(`500 30px ${BODY}`)]).catch(() => {}) : Promise.resolve();
  services.forEach((s, i) => { const w = 0.94, h = 1.8, x = -6.25 + (i - (services.length - 1) / 2) * 1.04, cols = [['#EDE6D8', '#15211F'], ['#F0A830', '#1A1405'], ['#1f4a50', '#EDE6D8'], ['#EDE6D8', '#15211F'], ['#F0A830', '#1A1405']][i % 5];
    const tex = paint(752, 1440, () => {}), draw = () => { const c = tex.image.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0); c.fillStyle = cols[0]; c.fillRect(0, 0, 376, 720); c.fillStyle = cols[1]; c.textBaseline = 'alphabetic'; c.font = `600 28px ${BODY}`; c.fillText(s.kind, 34, 70); c.font = `800 60px ${DISPLAY}`; const y = wrap(c, s.title, 32, 172, 316, 62); c.font = `500 29px ${BODY}`; wrap(c, s.body.split(/[—.]/)[0] + '.', 32, max(y + 18, 408), 318, 37); tex.needsUpdate = true; wake(); }; draw(); fonts.then(draw);
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: tex, roughness: 0.9, side: T.DoubleSide })); m.castShadow = m.receiveShadow = true; m.position.set(x, 1.94, -5.76); scene.add(m); items.push({ p: s, room: 5, dot: V(x, 1.22, -5.7), at: V(x, 1.94, -5.76), w, h, ry: 0 }); });

  await breathe();
  const ground = floors(ROOMS.slice(1), await erosionMap(gl, innerWidth > 820 ? 1024 : 512)), lens = film(gl); scene.add(ground.mesh);
  await breathe();
  // ---------- lights ----------
  const sun = new T.DirectionalLight('#fff1dc', 1), hemi = new T.HemisphereLight('#dfeaf0', '#6b5a48', 1); sun.position.set(-11, 19, 13); sun.castShadow = true; sun.shadow.mapSize.setScalar(lite ? 1024 : 2048); Object.assign(sun.shadow.camera, { left: -16, right: 16, top: 15, bottom: -15, near: 1, far: 50 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; scene.add(sun, hemi);
  const lamps = ROOMS.slice(1).map(R => { const l = new T.PointLight('#ffd9a0', 0, 9, 1.6); l.position.set(R.c[0], 2.55, R.c[1] + 0.3); scene.add(l); return l; });
  const glow = new T.MeshBasicMaterial({ color: '#ffe2b0', toneMapped: false }), street = new T.MeshBasicMaterial({ color: '#ffd08a', toneMapped: false }), soft = new T.MeshBasicMaterial({ color: '#fff6e6', toneMapped: false });
  ROOMS.slice(1).forEach(R => { for (const dx of [-1.4, 1.4]) { const d = new T.Mesh(new T.CylinderGeometry(0.2, 0.2, 0.05, 28), glow); d.position.set(R.c[0] + dx, 2.965, R.c[1]); lid.add(d); } });
  for (const x of [-7.4, 7.4]) { const b = new T.Mesh(new T.BoxGeometry(0.3, 0.4, 0.3), street); b.position.set(x, 3.02, 8.4); scene.add(b); } const post = new T.PointLight('#ffc27a', 0, 11, 1.5); post.position.set(-6.2, 2.9, 8.2); scene.add(post);
  for (const [x, z, ry] of [[6.9, 0.75, 1.25], [6.7, 5.3, 2.1]]) { const s = new T.Mesh(new T.PlaneGeometry(0.66, 0.66), soft); s.position.set(x + sin(ry) * 0.085, 2.125, z + cos(ry) * 0.085); s.rotation.y = ry; props.add(s); }
  // the ball of particles in the lab, and the front door
  const N = 1400, pp = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const y = 1 - 2 * (i + 0.5) / N, r = sqrt(1 - y * y), a = i * 2.39996; pp.set([cos(a) * r * 0.28, y * 0.28, sin(a) * r * 0.28], i * 3); } const pg = new T.BufferGeometry(); pg.setAttribute('position', new T.BufferAttribute(pp, 3)); const dust = new T.Points(pg, new T.PointsMaterial({ color: '#7fe3ee', size: 0.016, toneMapped: false })); dust.position.set(2.3, 0.78, -5); scene.add(dust);
  const door = new T.Group(); door.position.set(-5.23, 0, 6); { const m = mesh(new RoundedBoxGeometry(1.45, 2.2, 0.07, 2, 0.02), new T.MeshStandardMaterial({ color: '#8c3a2b', roughness: 0.55 })); m.position.set(0.73, 1.12, 0); const k = new T.Mesh(new T.SphereGeometry(0.04, 16, 12), new T.MeshStandardMaterial({ color: '#F0A830', metalness: 0.7, roughness: 0.3 })); k.position.set(1.32, 1.05, 0.07); door.add(m, k); } scene.add(door);

  // ---------- the walk: one number, 0 (model) to 5 (services) ----------
  const LAST = ROOMS.length - 1, W0 = PI / 2, KEYS = [ // t, x, y, z, yaw, pitch
    [0, 0, 0, 0, 0, 0], [0.42, -8.2, 5.4, 16, -0.33, -0.33], [0.7, -4.7, 1.9, 10.2, -0.02, -0.05], [0.86, -4.5, 1.6, 7, 0, 0], [1, -4.5, 1.6, 4.95, 0, -0.06], [1.35, -3.6, 1.6, 3.7, -0.9, -0.17], [1.62, -0.6, 1.6, 3.25, -W0, -0.17], [2, 4, 1.6, 3, -W0, -0.06], [2.35, 4.6, 1.6, 2.2, -0.6, -0.17], [2.65, 5.1, 1.6, 0.3, -0.05, -0.17], [3, 6, 1.6, -0.75, 0, -0.06], [3.35, 5.2, 1.6, -1.7, 1.2, -0.17], [3.62, 2.9, 1.6, -1.88, W0, -0.17], [3.85, 0.8, 1.6, -1.2, 0.75, -0.17], [4, -0.25, 1.6, -0.72, 0, -0.06], [4.35, -1.6, 1.6, -1.6, 1.3, -0.17], [4.6, -3.5, 1.6, -1.88, W0, -0.17], [4.83, -5.5, 1.6, -1.2, 0.7, -0.17], [5, -6.25, 1.6, -0.72, 0, -0.06] ];
  const tang = KEYS.map((k, i) => k.map((v, c) => !c || Number.isInteger(k[0]) ? 0 : (KEYS[i + 1][c] - KEYS[i - 1][c]) / (KEYS[i + 1][0] - KEYS[i - 1][0]))), pose = [0, 0, 0, 0, 0, 0];
  const along = t => { let i = 0; while (i < KEYS.length - 2 && t > KEYS[i + 1][0]) i++; const a = KEYS[i], b = KEYS[i + 1], d = b[0] - a[0], u = clamp((t - a[0]) / d), u2 = u * u, u3 = u2 * u; for (let c = 1; c < 6; c++) pose[c] = (2 * u3 - 3 * u2 + 1) * a[c] + (u3 - 2 * u2 + u) * d * tang[i][c] + (3 * u2 - 2 * u3) * b[c] + (u3 - u2) * d * tang[i + 1][c]; return pose; };
  let W = 1, H = 1, tall = false, dwell = 1, legs = [], total = 1, top = 0, planD = 40, full = min(max(devicePixelRatio || 1, 1.35), 2), ratio = min(devicePixelRatio || 1, lite ? 1.3 : 1.5), sharp = false, restT = 0, movedAt = 0;
  const modelFov = 26, walkFov = () => clamp(2 * atan(1.02 / (W / H)) * 180 / PI, 48, 74);
  // the lengths below give the section its height; keep the first guess, --tu-h in index.html, in step with them
  function measure() { W = stage.clientWidth; H = stage.clientHeight; tall = W / H < 0.9; dwell = H * (tall ? 0.6 : 0.35); legs = [H, H * 0.6, H * 0.6, H * 0.6, H * 0.6]; total = dwell * (LAST + 1) + legs.reduce((a, b) => a + b);
    section.style.setProperty('--tu-h', Math.round(total + H) + 'px'); top = section.getBoundingClientRect().top + scrollY; stage.classList.toggle('tu-small', W <= 820);
    const f = tan(modelFov * PI / 360), a = W / H, D = max(12.6 / (f * a * (W > 820 ? 0.74 : 1.04)), (tall ? 7 : 8.6) / f), az = -0.5, e = 0.82; planD = max(11.8 / (f * a * (W > 820 ? 0.8 : 1)), 9.6 / f);
    KEYS[0] = [0, sin(az) * cos(e) * D, 0.5 + sin(e) * D, 0.7 + cos(az) * cos(e) * D, az, -e]; sharp = false; gl.setPixelRatio(ratio); gl.setSize(W, H, false); cam.aspect = W / H; shadow = true; wake(); }
  const startOf = i => { let s = 0; for (let k = 0; k < i; k++) s += dwell + legs[k]; return s; };
  let local = 0; const where = y => { let s = y - top; for (let i = 0; i <= LAST; i++) { if (s <= dwell || i === LAST) { local = clamp(s / dwell); return i; } s -= dwell; if (s < legs[i]) { local = 0.5; return i + s / legs[i]; } s -= legs[i]; } return LAST; };

  // ---------- interface ----------
  const ui = el('div', 'tu-ui'), head = el('div', 'tu-head'), h = el('p', 'tu-h'), sub = el('p', 'tu-p'); head.setAttribute('aria-live', 'polite'); h.setAttribute('role', 'heading'); h.setAttribute('aria-level', '3'); head.append(h, sub);
  const button = (cls, html, fn) => { const b = el('button', cls, html); b.type = 'button'; b.addEventListener('click', fn); return b; };
  const tabs = el('div', 'tu-tabs'), tab = { model: button('', '3D view', () => { plan(false); go(0); }), walk: button('', 'Walk', () => { plan(false); go(lastRoom); }), plan: button('', 'Plan', () => plan(true)), list: button('', 'List', () => { section.classList.add('tu-list'); section.scrollIntoView({ block: 'start', behavior: 'instant' }); $('.sh-track', section).focus({ preventScroll: true }); }) }; tabs.append(...Object.values(tab));
  const bag = button('tu-bag', 'Your brief <b>0</b>', () => { panel.classList.contains('on') ? panel.classList.remove('on') : (closeCard(), drawPanel(), panel.classList.add('on')); }), panel = el('div', 'tu-panel'); panel.setAttribute('role', 'group'); panel.setAttribute('aria-label', 'Your brief');
  const chips = el('nav', 'tu-chips'); chips.setAttribute('aria-label', 'Rooms'); ROOMS.forEach((R, i) => { if (i) chips.append(button('', R.name, () => { plan(false); go(i); })); }); const skip = el('a', 'tu-skip', 'Skip tour ↓'); skip.href = '#projects'; chips.append(skip);
  const SW = { lights: ['Lights', [0, 1, 2, 3, 4, 5]], screens: ['Screens', [0, 1, 2, 3, 4]], phone: ['Phone view', [1, 2, 3, 4], true], street: ['Street lamps', [0]], film: ['Film look', [0, 1, 2, 3, 4, 5]], door: ['Front door', [0]] }, state = {}, sw = el('div', 'tu-sw'), ease = {};
  for (const k in SW) { state[k] = !SW[k][2] && !(lite && k === 'film'); ease[k] = state[k] ? 1 : 0; SW[k].b = button('', `<span>${SW[k][0]}</span><i></i>`, () => set(k, !state[k])); SW[k].b.setAttribute('role', 'switch'); SW[k].b.setAttribute('aria-checked', state[k]); sw.append(SW[k].b); }
  let phones = false; function set(k, v) { state[k] = v; SW[k].b.setAttribute('aria-checked', v); if (k === 'phone' && v && !phones) { phones = true; items.forEach(it => it.pho && load(it.p.hd ? it.p.phone.replace('.webp', '-hd.webp') : it.p.phone, it.p.hd ? 585 : 390, it.p.hd ? 1266 : 844).then(t => { it.pho.material.map = t; wake(); }).catch(() => {})); } wake(); }
  const map = button('tu-map', '', () => plan(true)); map.setAttribute('aria-label', 'Open the plan'); map.innerHTML = `<svg viewBox="-10 -7 20 14" aria-hidden="true">${ROOMS.slice(1).map(({ r }) => `<rect x="${r[0]}" y="${r[2]}" width="${r[1] - r[0]}" height="${r[3] - r[2]}"/>`).join('')}<path class="gap" d="M-5.2 6h1.4M0 2.4v1.7M4.4 0h1.5M3-2.6v1.5M-3.5-2.6v1.5"/><g class="me"><path d="M0 0L-2-3.2A3.8 3.8 0 0 1 2-3.2Z"/><circle r=".62"/></g></svg>`; const me = $('.me', map);
  const hint = el('p', 'tu-hint', matchMedia('(pointer:fine)').matches ? 'Scroll to walk. Click a screen to read it.' : 'Scroll to walk. Tap a screen to read it.'), pins = el('div', 'tu-pins'), card = el('div', 'tu-card');
  ui.append(head, sw, tabs, bag, map, chips, hint, panel); stage.append(canvas, el('div', 'tu-shade'), pins, ui);
  progress = () => { wait.textContent = `Opening the studio… ${Math.round(manager.n / manager.of * 100)}%`; };

  // pins: room tags on the model and the plan, dots on the things
  const tags = ROOMS.map((R, i) => i && { at: V(R.c[0], 1.2, R.c[1]), b: button('tu-tag', R.name, () => { plan(false); go(i); }) }).filter(Boolean), nextTag = { b: button('tu-tag tu-next', '', () => go(node + 1)) };
  tags.forEach(t => pins.append(t.b)); items.forEach(it => { it.b = button('tu-dot', '<i></i>', () => openCard(it)); it.b.setAttribute('aria-label', it.p.title); it.b.setAttribute('aria-expanded', 'false'); pins.append(it.b); }); pins.append(card, nextTag.b); let open = null;
  const esc = s => s.replace(/[&<>"]/g, c => '&#' + c.charCodeAt(0) + ';'), closeCard = () => { if (open) { open.b.setAttribute('aria-expanded', 'false'); open.b.classList.remove('on'); open = null; card.classList.remove('on'); stage.classList.remove('tu-zoom'); wake(); } };
  function openCard(it) { const same = open === it; closeCard(); if (same) return; open = it; it.b.classList.add('on'); it.b.setAttribute('aria-expanded', 'true'); const p = it.p;
    card.innerHTML = `<h4>${esc(p.title)}</h4><p class="k">${esc(p.kind)}</p><p>${esc(p.body)}</p><p class="row">${p.links.map(l => `<a href="${esc(l.href)}"${l.blank ? ' target="_blank" rel="noopener"' : ''}>${esc(l.label)}</a>`).join('')}</p>`;
    const label = () => p.service ? (brief.has(p.title) ? 'Added' : 'Add to brief') : (brief.has(p.title) ? 'Added' : 'I want one like this'), b = button('add', label(), () => { brief.has(p.title) ? brief.delete(p.title) : brief.set(p.title, p); b.textContent = label(); count(); }); $('.row', card).prepend(b); if (!p.service) { const say = () => state.phone ? 'Desktop view' : 'Phone view', f = button('', say(), () => { set('phone', !state.phone); f.textContent = say(); }); $('.row', card).append(f); }
    const peers = items.filter(q => q.room === it.room), nx = button('next', 'Next →', () => { openCard(peers[(peers.indexOf(it) + 1) % peers.length]); $('.next', card).focus({ preventScroll: true }); }); $('.row', card).append(nx);
    const x = button('tu-x', '×', () => { const d = it.b; closeCard(); d.focus({ preventScroll: true }); }); x.setAttribute('aria-label', 'Step back'); card.append(x); card.classList.add('on'); stage.classList.add('tu-zoom'); hint.classList.add('off'); if (zoomIt && zoomIt !== it && zoomIt.hd) { zoomIt.scr.material.map = zoomIt.base; zoomIt.hd.dispose(); zoomIt.hd = null; } zoomIt = it; zoomAt = goal; sharpen(it); wake(); }
  // the large picture is fetched when somebody steps up to a screen, and dropped again afterwards
  function sharpen(it) { if (!it.p.hd || it.hd || it.busy) return; it.busy = true; load(it.p.img.replace('.webp', '-hd.webp'), 2048, 1280).then(t => { it.busy = false; if (zoomIt !== it) return t.dispose(); it.hd = it.scr.material.map = t; wake(); }).catch(() => { it.busy = false; }); }
  const brief = new Map(), count = () => { const b = $('b', bag); b.textContent = brief.size; b.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.35)' }, { transform: 'scale(1)' }], 450); if (panel.classList.contains('on')) drawPanel(); };
  function drawPanel() { panel.innerHTML = brief.size ? '<h4>Your brief</h4><ul></ul>' : '<h4>Still empty.</h4><p>Tap a dot on anything you would like for yourself.</p>'; const ul = $('ul', panel);
    brief.forEach((p, t) => { const li = el('li', '', `<span>${esc(p.service ? t : 'Something like ' + t)}</span>`), x = button('', '×', () => { brief.delete(t); count(); }); x.setAttribute('aria-label', 'Remove ' + t); li.append(x); ul.append(li); });
    panel.append(button('add', brief.size ? 'Write my brief' : 'See the services', () => { panel.classList.remove('on'); if (!brief.size) { plan(false); return go(LAST); }
      const f = $('#f-msg'), n = $('#f-need'), list = [...brief.values()], s = list.find(p => p.service), old = f.value.split('\n\n').filter(q => !q.startsWith('I’d like to talk about:')).join('\n\n').trim(); f.value = (old ? old + '\n\n' : '') + 'I’d like to talk about:\n' + list.map(p => '- ' + (p.service ? p.title : 'Something like ' + p.title)).join('\n'); f.dispatchEvent(new Event('input', { bubbles: true })); if (s && n) n.value = NEED[s.kind]; $('#brief').scrollIntoView({ block: 'center', behavior: 'instant' }); $('#f-name').focus({ preventScroll: true }); })); }

  // ---------- moving ----------
  let t = 0, goal = 0, node = -1, lastRoom = 1, planOn = false, planW = 0, trip = null, shadow = true, last = 0, moves = 0, slow = 0, frames = 0; let zoomIt = null, zoomAt = 0, zoomW = 0; const look = { now: 0, goal: 0, tilt: 0, tiltGoal: 0 }, mouse = { x: 0, y: 0, sx: 0, sy: 0 }, held = {};
  function plan(v) { if (planOn === v) return; planOn = v; if (v) { closeCard(); look.goal = 0; } wake(); }
  function go(i) { i = clamp(i, 0, LAST); closeCard(); look.goal = 0; const from = scrollY, to = top + startOf(i) + dwell * (tall ? 0.5 : 0.35), hops = abs(i - goal); trip = { from, to, t0: performance.now(), ms: hops < 0.05 ? 300 : min(6500, hops <= 1 ? 2800 : (1.5 * hops + 0.9) * 1000) }; wake(); }
  const stop = () => { trip = null; }; addEventListener('wheel', stop, { passive: true }); addEventListener('touchstart', e => { if (!ui.contains(e.target) && !pins.contains(e.target)) stop(); }, { passive: true });
  const project = v => { P.copy(v).project(cam); return { x: P.x / 2 + 0.5, y: 0.5 - P.y / 2, ok: P.z < 1 && P.z > -1 }; }, P = V(0, 0, 0);
  const pinned = () => { const r = section.getBoundingClientRect(); return !section.classList.contains('tu-list') && r.top < H * 0.3 && r.bottom > H * 0.7; };
  let drag = null; canvas.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, l: look.goal, moved: false }; if (e.pointerType === 'mouse') canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => { if (e.pointerType === 'mouse') { mouse.x = e.clientX / W - 0.5; mouse.y = e.clientY / H - 0.5; } if (drag) { const dx = e.clientX - drag.x; if (abs(dx) > 6 && !drag.moved) { drag.moved = true; if (++moves > 1) hint.classList.add('off'); } if (drag.moved) look.goal = clamp(drag.l + dx / W * (goal < 0.5 ? 1.1 : 1.5), -0.95, 0.95); } wake(); });
  const hit = e => { if (planOn || node < 1) return null; const r = canvas.getBoundingClientRect(), px = (e.clientX - r.left) / W, py = (e.clientY - r.top) / H, q = V(0, 0, 0); return items.find(it => { if (it.room !== node) return false; const c = [[-1, -1], [1, 1], [-1, 1], [1, -1]].map(([a, b]) => { const s = project(q.set(a * it.w / 2, b * it.h / 2, 0).applyAxisAngle(V(0, 1, 0), it.ry).add(it.at)); return s.ok ? s : { x: 9, y: 9 }; }), xs = c.map(s => s.x), ys = c.map(s => s.y); return px > min(...xs) && px < max(...xs) && py > min(...ys) && py < max(...ys); }) || null; };
  const drop = e => { if (drag && !drag.moved) { const it = e && e.type === 'pointerup' && !open ? hit(e) : null; it ? openCard(it) : closeCard(); } if (drag && goal < 0.5) look.goal = 0; drag = null; wake(); }; canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
  addEventListener('keydown', e => { if (e.ctrlKey || e.metaKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName) || e.target.isContentEditable || !pinned()) return; if (e.key === 'Escape') { if (panel.classList.contains('on')) panel.classList.remove('on'); else if (open) { const b = open.b; closeCard(); b.focus(); } else if (planOn) plan(false); return; } const k = e.key.toLowerCase(); if ('wasd'.includes(k) && k.length === 1) { held[k] = true; stop(); hint.classList.add('off'); wake(); } });
  addEventListener('keyup', e => { delete held[e.key.toLowerCase()]; }); addEventListener('blur', () => { for (const k in held) delete held[k]; });

  function room(i) { if (i === node) return; node = i; if (i) lastRoom = i; const R = planOn ? { h: 'The plan', p: 'One door, five rooms. Pick one and walk in.' } : ROOMS[i]; head.classList.remove('in'); h.innerHTML = R.h; sub.textContent = R.p; void head.offsetWidth; head.classList.add('in');
    for (const k in SW) SW[k].b.hidden = planOn || !SW[k][1].includes(i); $$('button', chips).forEach((b, k) => { const on = !planOn && k + 1 === i; on ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current'); if (on && chips.scrollWidth > chips.clientWidth) chips.scrollTo({ left: b.offsetLeft - chips.clientWidth / 2 + b.offsetWidth / 2, behavior: 'smooth' }); });
    stage.style.setProperty('--sw', Object.values(SW).filter(q => !q.b.hidden).length);
    tab.model.setAttribute('aria-pressed', !planOn && !i); tab.walk.setAttribute('aria-pressed', !planOn && !!i); tab.plan.setAttribute('aria-pressed', planOn); const n = ROOMS[i + 1]; nextTag.b.textContent = n && i ? 'Next: ' + n.name + ' →' : ''; }

  // slow computers walk at a lower resolution; the moment the picture stands still it is drawn once more in full
  const settle = () => { if (raf || !inView || sharp || ratio >= full) return; sharp = true; gl.setPixelRatio(full); gl.setSize(W, H, false); shoot(0); };
  let zoomE = 0, inn = 0; const shoot = shutter => lens.draw(scene, cam, { t, inside: inn, amt: ease.film * (1 - 0.8 * zoomE), shutter });
  function frame(now) { raf = 0; clearTimeout(restT); if (sharp) { sharp = false; gl.setPixelRatio(ratio); gl.setSize(W, H, false); } const raw = now - (last || now - 16), dt = min(0.05, raw / 1000); last = now; let busy = false;
    if (trip) { const k = clamp((now - trip.t0) / trip.ms), q = k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k); scrollTo({ top: mix(trip.from, trip.to, mix(q, k * k * (3 - 2 * k), 0.55)), behavior: 'instant' }); if (k >= 1) trip = null; busy = true; }
    if (held.w || held.s) { scrollBy({ top: (held.w ? 1 : -1) * dt * H * 0.55, behavior: 'instant' }); busy = true; } if (held.a || held.d) { look.goal = clamp(look.goal + (held.a ? 1 : -1) * dt * 0.8, -0.95, 0.95); busy = true; }
    goal = where(scrollY); const near = (a, b, r) => { const n = b + (a - b) * exp(-dt * r); if (abs(n - b) < 0.0004) return b; busy = true; return n; };
    t = near(t, goal, trip ? 30 : 9); planW = near(planW, planOn ? 1 : 0, 4.5); const i = Math.round(t), still = 1 - smooth(0.04, 0.3, abs(t - i)); if (planOn && abs(goal - planAt) > 0.25) planOn = false; if (!planOn) planAt = goal; if (planOn !== planWas) { planWas = planOn; node = -1; } room(i);
    if (!drag && still < 0.5) look.goal *= exp(-dt * 6); look.now = near(look.now, look.goal, 7); mouse.sx = near(mouse.sx, mouse.x, 5); mouse.sy = near(mouse.sy, mouse.y, 5);
    let light = false; for (const k in ease) { const v = k === 'door' && t > 0.3 && t < 1.4 ? 1 : state[k] ? 1 : 0, o = ease[k]; ease[k] = near(o, v, 7); if (o !== ease[k]) light = true; }
    if (t > 1.6) hint.classList.add('off');
    // camera
    const p = along(t), inside = smooth(0.35, 0.95, t), w = planW * planW * (3 - 2 * planW), sweep = tall && i > 0 && !drag ? (0.5 - local) * 0.95 * still : 0; let yaw = p[4] + (i ? look.now * still + sweep - mouse.sx * 0.07 * still : 0), a = i ? 0 : look.now * still;
    cam.position.set(p[1], p[2], p[3]); if (a) { const c = cos(a), s = sin(a), x = p[1], z = p[3] - 0.7; cam.position.x = x * c - z * s; cam.position.z = 0.7 + x * s + z * c; yaw -= a; }
    cam.position.lerp(P.set(0, planD, 0.6), w); cam.rotation.set(mix(p[5] - mouse.sy * 0.04 * inside, -PI / 2, w), mix(yaw, 0, w), 0); cam.fov = mix(mix(modelFov, walkFov(), smooth(0.1, 0.9, t)), modelFov, w);
    const sx = W > 820 ? mix(-0.1, -0.09, inside) : 0, sy = W > 820 ? -0.015 : mix(-0.05, -0.02, inside); cam.setViewOffset(W, H, sx * W, sy * H, W, H); cam.updateMatrixWorld();
    // stepping up to one screen
    if (open && abs(goal - zoomAt) > 0.06) closeCard(); zoomW = near(zoomW, open ? 1 : 0, 5); const z = zoomW * zoomW * (3 - 2 * zoomW); let zx = sx, zy = sy;
    if (zoomIt) { const it = zoomIt, f = it.g ? ease.phone * ease.phone * (3 - 2 * ease.phone) : 0, w1 = mix(it.w, it.pw || it.w, f) + 0.1, h1 = mix(it.h, it.ph || it.h, f) + 0.1, cw = W > 820 ? card.offsetWidth + 40 : 0, tf = tan(20 * PI / 180), R = ROOMS[it.room].r, far = (it.ry ? it.at.x - R[0] : R[3] - it.at.z) - 0.4, want = max(w1 / (2 * tf * (W / H) * (W > 820 ? (W - cw - 90) / W : 0.95)), h1 / (2 * tf * (W > 820 ? 0.8 : 0.43))), dist = min(want, far), fovZ = 2 * atan(tf * want / dist) * 180 / PI; // never back through the wall: a wider lens instead
      P.set(it.at.x + sin(it.ry) * dist, it.at.y, it.at.z + cos(it.ry) * dist); cam.position.lerp(P, z); cam.rotation.x = mix(cam.rotation.x, 0, z); cam.rotation.y = mix(cam.rotation.y, it.ry, z); cam.fov = mix(cam.fov, fovZ, z); zx = mix(sx, W > 820 ? cw / 2 / W : 0, z); zy = mix(sy, W > 820 ? -0.035 : 0.125, z); cam.setViewOffset(W, H, zx * W, zy * H, W, H); cam.updateMatrixWorld();
      if (zoomW === 0) { if (it.hd) { it.scr.material.map = it.base; it.hd.dispose(); it.hd = null; } if (!open) zoomIt = null; } else if (zoomIt !== open && open) zoomIt = open; }
    if (props.userData.z !== z) { props.userData.z = z; props.position.y = -2.7 * z; props.visible = z < 0.99; dust.visible = z < 0.3; shadow = true; }
    // the roof comes down as you go in
    const k = smooth(0.12, 0.62, t) * (1 - smooth(0, 0.6, w)); lid.visible = k > 0.002; if (lid.userData.k !== k) { lid.userData.k = k; lid.position.y = pow4(1 - k) * 13; shadow = true; }
    const dy = mix(0, 1.72, ease.door); if (door.rotation.y !== dy) { door.rotation.y = dy; shadow = true; }
    const day = root.dataset.theme === 'light' || (!root.dataset.theme && matchMedia('(prefers-color-scheme: light)').matches) ? 1 : 0, L = ease.lights, in1 = inn = inside * (1 - w); zoomE = z; ground.u.uIn.value = in1; ground.u.uLight.value = L; sun.intensity = mix(1.5, 3, day) * mix(mix(0.22, 0.6, day), 1, L); sun.color.set(day ? '#fff1dc' : '#cfe0ff'); hemi.intensity = mix(mix(0.95, 2.1, day), mix(0.85, 1.15, day), inn) * mix(mix(0.3, 0.6, day), 1, L);
    lamps.forEach((l, j) => { l.intensity = L * 17 * (inn > 0.9 && abs(t - j - 1) > 1.4 ? 0 : 1); }); glow.color.set('#ffe2b0').multiplyScalar(mix(0.18, 1, L)); soft.color.set('#fff6e6').multiplyScalar(mix(0.25, 1, L)); street.color.set('#ffd08a').multiplyScalar(mix(0.2, 1, ease.street)); post.intensity = ease.street * mix(26, 8, day) * (1 - smooth(1.2, 1.5, t)); gl.toneMappingExposure = 1.12;
    for (const it of items) { if (!it.g) continue; const f = ease.phone, q = f * f * (3 - 2 * f); it.g.rotation.y = it.ry + q * PI; const off = sin(q * PI) * it.w * 0.52; it.g.position.x = it.x + sin(it.ry) * off; it.g.position.z = it.z + cos(it.ry) * off; it.dot.lerpVectors(it.dotA, it.dotB, q); it.front.visible = q < 0.5; it.back.visible = q >= 0.5; const b = mix(0.05, mix(1, 0.94, L), ease.screens) * (it === zoomIt ? 1 : 1 - 0.8 * zoomW); for (const m of [it.scr.material, it.pho.material]) m.map !== blank ? m.color.setScalar(b) : m.color.copy(black); } if (light) shadow = shadow || ease.phone % 1 !== 0;
    if (busy) movedAt = now; if (abs(t - 4) < 0.7 && now - movedAt < 9000 && !open) { ground.u.uTime.value += dt; dust.rotation.y += dt * 0.35; dust.scale.setScalar(1 + 0.05 * sin(now / 900)); busy = true; } if (shadow) { gl.shadowMap.needsUpdate = true; shadow = false; }
    if (raw > 200) lens.cut(); shoot(busy && state.film && !drag ? 0.42 : 0); if (!ready && manager.n >= min(3, manager.of)) { ready = true; stage.classList.add('tu-ready'); }
    pinsFrame(i, still * (1 - (planOn ? 0 : w)), w); stage.classList.toggle('tu-walk', t > 0.62 && !planOn); me.setAttribute('transform', `translate(${clamp(cam.position.x, -9.4, 9.4).toFixed(2)} ${clamp(cam.position.z, -6, 6.6).toFixed(2)}) rotate(${(-cam.rotation.y * 180 / PI).toFixed(1)})`);
    if (busy && raw < 200) { frames++; slow += raw; if (frames >= 24) { const avg = slow / frames; if (avg > (lite ? 21 : 24) && ratio > low + 0.02) { ratio = max(low, ratio * (avg > 34 ? 0.8 : 0.9)); gl.setPixelRatio(ratio); gl.setSize(W, H, false); busy = true; } frames = slow = 0; } } else frames = slow = 0;
    if (busy && inView && !document.hidden) wake(); else { last = 0; restT = setTimeout(settle, 160); } }
  const pow4 = v => v * v * v * v; let planAt = 0, planWas = false, ready = false;
  function pinsFrame(i, vis, w) { const show = (b, v, on) => { const s = on ? project(v) : null, ok = on && s.ok && s.x > -0.02 && s.x < 1.02 && s.y > 0.06 && s.y < 0.97; b.classList.toggle('show', !!ok); if (ok) b.style.transform = `translate3d(${(s.x * W).toFixed(1)}px,${(s.y * H).toFixed(1)}px,0)`; return ok ? s : null; };
    const model = (i === 0 && vis > 0.9 && w < 0.02) || (planOn && w > 0.97); tags.forEach(q => show(q.b, q.at, model)); const dots = i > 0 && vis > 0.85 && w < 0.02 && !open && zoomW < 0.1; for (const it of items) show(it.b, it.dot, dots && it.room === i);
    nextTag.b.classList.toggle('show', dots && i < LAST); }
  function wake() { if (!raf && inView && compiled) raf = requestAnimationFrame(frame); }
  new IntersectionObserver(([e]) => { inView = e.isIntersecting; if (inView) { top = section.getBoundingClientRect().top + scrollY; wake(); } else { cancelAnimationFrame(raf); raf = 0; last = 0; } }, { rootMargin: '15% 0px' }).observe(stage);
  new IntersectionObserver(([e]) => root.classList.toggle('in-tour', e.isIntersecting && !section.classList.contains('tu-list')), { rootMargin: '-35% 0px -35% 0px' }).observe(stage); // the travelling logo steps aside in here
  addEventListener('scroll', () => { if (inView) wake(); }, { passive: true }); document.addEventListener('visibilitychange', wake); new ResizeObserver(() => { measure(); }).observe(stage); new ResizeObserver(() => { top = section.getBoundingClientRect().top + scrollY; }).observe(document.body); new MutationObserver(wake).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); section.classList.add('tu-list', 'tu-off'); });
  const back = button('tu-back', '← Back to the 3D tour', () => { section.classList.remove('tu-list'); section.scrollIntoView({ block: 'start', behavior: 'instant' }); measure(); }); $('.sh-intro', section).append(back);
  measure(); await breathe(); await gl.compileAsync(scene, cam).catch(() => {}); await gl.compileAsync(lens.scene, lens.cam).catch(() => {}); for (const it of items) if (it.scr) { gl.initTexture(it.scr.material.map); await breathe(); }
  compiled = true; t = goal = where(scrollY); planAt = goal; room(Math.round(t)); wake(); return { go, plan, set, state: () => ({ t, node, ratio, sharp, calls: gl.info.render.calls, tris: gl.info.render.triangles }) };
}
