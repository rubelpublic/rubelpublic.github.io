// Floors and film look of the project tour.
// Floors: one physically based material with a different surface per room. The erosion map is drawn once on the graphics card
// at start (noise whose detail fades on slopes, then gullies cut along the slope) and read by every room; the lab floor is a
// live wave field. Film look: after the scene is drawn, one pass adds motion blur along the camera's path and grades the colour.
import * as T from 'three';

const NOISE = `
  vec2 h2(vec2 p, float n) { p = mod(p, n); vec3 q = fract(vec3(p.xyx) * vec3(.1031, .1030, .0973)); q += dot(q, q.yzx + 33.33); return fract((q.xx + q.yz) * q.zy) * 2. - 1.; }
  vec3 nd(vec2 p, float n) { vec2 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6. - 15.) + 10.), du = 30. * f * f * (f * (f - 2.) + 1.);
    vec2 a = h2(i, n), b = h2(i + vec2(1, 0), n), c = h2(i + vec2(0, 1), n), d = h2(i + 1., n); float va = dot(a, f), vb = dot(b, f - vec2(1, 0)), vc = dot(c, f - vec2(0, 1)), vd = dot(d, f - 1.);
    return vec3(va + u.x * (vb - va) + u.y * (vc - va) + u.x * u.y * (va - vb - vc + vd), a + u.x * (b - a) + u.y * (c - a) + u.x * u.y * (a - b - c + d) + du * (u.yx * (va - vb - vc + vd) + vec2(vb, vc) - va)); }`;
const QUAD = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';

// height, slope x, slope z, fine grain; repeats without a seam
export async function erosionMap(gl, size) {
  const rt = new T.WebGLRenderTarget(size, size, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping, depthBuffer: false, anisotropy: Math.min(8, gl.capabilities.getMaxAnisotropy()) });
  const m = new T.ShaderMaterial({ vertexShader: QUAD, depthTest: false, toneMapped: false, uniforms: { px: { value: 1 / size } }, fragmentShader: NOISE + `
    varying vec2 vUv; uniform float px;
    vec3 gully(vec2 p, vec2 dir, float n) { vec2 i = floor(p), f = fract(p); vec3 s = vec3(0.); float w = 0.; for (int y = -1; y < 2; y++) for (int x = -1; x < 2; x++) { vec2 o = vec2(x, y), q = f - o - .5 - h2(i + o, n) * .25; float k = exp(-dot(q, q) * 2.4), a = dot(q, dir) * 6.2832; s += k * vec3(cos(a), -sin(a) * dir); w += k; } return s / w; }
    void main() { vec2 p = vUv * 4.; float n = 4., a = .5, s = 0.; vec2 d = vec2(0.);
      for (int i = 0; i < 4; i++) { vec3 v = nd(p + float(i) * 7., n); d += v.yz * .8; s += a * v.x / (1. + dot(d, d)); a *= .5; p *= 2.; n *= 2.; }
      vec2 dir = vec2(-d.y, d.x) * 1.1; p = vUv * 12.; n = 12.; a = .11; float e = 0.; float slope = smoothstep(.05, .75, length(d));
      for (int i = 0; i < 3; i++) { vec3 g = gully(p, dir, n); e += a * g.x * slope; dir += vec2(-g.z, g.y) * .55; a *= .5; p *= 2.; n *= 2.; }
      float grain = nd(vUv * 96., 96.).x + .5 * nd(vUv * 192., 192.).x, h = s + e; vec2 g = vec2(dFdx(h), dFdy(h)) / px * .055;
      gl_FragColor = vec4(clamp(h * .9 + .5, 0., 1.), clamp(g * .5 + .5, 0., 1.), clamp(grain * .6 + .5, 0., 1.)); }` });
  const scene = new T.Scene(), q = new T.Mesh(new T.PlaneGeometry(2, 2), m); q.frustumCulled = false; scene.add(q); const eye = new T.Camera(); gl.setRenderTarget(rt); await gl.compileAsync(scene, eye).catch(() => {}); /* the shader gets ready beside the page, not in front of it */ gl.setRenderTarget(rt); gl.render(scene, eye); gl.setRenderTarget(null); m.dispose(); q.geometry.dispose(); return rt.texture;
}

export function floors(rooms, map) {
  const pos = [], nor = [], id = [], u = { uMap: { value: map }, uTime: { value: 0 }, uLight: { value: 1 }, uIn: { value: 0 }, uRect: { value: rooms.map(R => new T.Vector4(...R.r)) }, uWall: { value: rooms.map(R => new T.Color(R.wall)) } };
  rooms.forEach((R, i) => { const [a, b, c, d] = R.r; for (const [x, z] of [[a, c], [a, d], [b, d], [a, c], [b, d], [b, c]]) { pos.push(x, 0.01, z); nor.push(0, 1, 0); id.push(i); } });
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('room', new T.Float32BufferAttribute(id, 1));
  const m = new T.MeshStandardMaterial({ roughness: 1, metalness: 1 });
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float room; varying float vRoom; varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRoom = room; vW = (modelMatrix * vec4(position, 1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vRoom; varying vec3 vW; uniform sampler2D uMap; uniform float uTime, uLight, uIn; uniform vec4 uRect[${rooms.length}]; uniform vec3 uWall[${rooms.length}];
      float h1(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      // distance to the joints of a tile grid, kept at least a pixel wide so it never flickers
      float joint(vec2 p, vec2 s, float w) { vec2 f = abs(fract(p / s) - .5) * s, a = s * .5 - f, fw = fwidth(p) + 1e-4; vec2 k = (1. - smoothstep(vec2(w), vec2(w) + fw * 1.2, a)) * min(vec2(1.), 2. * w / fw); return max(k.x, k.y); }
      // travelling waves: height and slope added up over five directions, each crest sharpened
      vec3 waves(vec2 p) { vec3 s = vec3(0.); float a = .5, f = 1.5, t = uTime; vec2 q = p; for (int i = 0; i < 5; i++) { float r = float(i) * 2.4 + .5; vec2 d = vec2(cos(r), sin(r)); float x = dot(d, q) * f + t * (.7 + .16 * float(i)), w = exp(sin(x) - 1.), dx = w * cos(x); s += vec3(w, d * dx * f) * a; q += d * dx * a * -.28; a *= .74; f *= 1.38; } return s; }`)
    .replace('#include <color_fragment>', `
      int rm = int(vRoom + .5); vec2 P = vW.xz; vec4 rc = uRect[rm]; float dist = length(cameraPosition - vW), fine = 1. - smoothstep(4., 11., dist);
      vec4 e = texture2D(uMap, P / (rm == 2 ? 4.6 : 3.1)), e2 = texture2D(uMap, P.yx / .83 + .37); vec2 g = e.yz * 2. - 1., g2 = (e2.yz * 2. - 1.) * fine; vec3 col, N = vec3(0., 1., 0.), glowF = vec3(0.); float ro, me = 0., mir = 1.;
      if (rm == 0) { // shop: oiled oak boards, the varnish worn along the grain
        float row = floor(P.y / .24); vec2 b = vec2(P.x + h1(vec2(row, 3.)) * 1.6, P.y); float id = h1(vec2(floor(b.x / 1.6), row)), j = joint(b, vec2(1.6, .24), .0035);
        vec4 gr = texture2D(uMap, vec2(P.x * .16 + id * 7., P.y * 1.7 + id * 3.)); float ring = .5 + .5 * sin((gr.x * 9. + P.y * 14. + id * 20.) * 3.), wear = smoothstep(.42, .68, e.x);
        col = mix(vec3(.30, .165, .078), vec3(.52, .32, .165), id * .55 + gr.x * .5) * mix(.8, 1.08, ring * .6 + gr.w * .4); col *= mix(1., 1.16, wear); ro = .3 + .34 * wear + .16 * (gr.w - .5) + .1 * ring; N.xz -= vec2(gr.y - .5, gr.z - .5) * .1 * fine; N.xz -= g * .02; col *= 1. - .72 * j; ro = mix(ro, .95, j); }
      else if (rm == 1) { // studio: polished green marble with brass set into the joints
        vec2 t = floor(P / 1.5); float id = h1(t + 5.); vec2 q = id > .5 ? P : P.yx + 1.7; vec4 v = textureLod(uMap, q / 5.2 + id, 4.6), v2 = textureLod(uMap, q / 8.5 + v.xy * .16 + .3, 4.2); float vein = pow(1. - abs(v2.x * 2. - 1.), 70.) * .8 + pow(1. - abs(v.x * 2. - .86), 110.) * .5 + pow(1. - abs(v2.x * 2. - .8), 40.) * .16;
        col = mix(vec3(.018, .062, .056), vec3(.05, .15, .13), v.x + (e2.w - .5) * .25) * (.86 + .28 * id); col = mix(col, vec3(.66, .74, .69), clamp(vein, 0., 1.) * .6); ro = .13 + .16 * smoothstep(.5, .75, e.x) + .1 * vein; N.xz -= g * .008;
        float br = joint(P, vec2(1.5), .011); col = mix(col, vec3(.88, .6, .27), br); me = br; ro = mix(ro, .32 + .2 * (e2.w - .5), br); }
      else if (rm == 2) { // places: land seen from the air, cut by water; contour lines every step of height
        float h = e.x + (e2.x - .5) * .07, sl = clamp(length(g) * 1.1, 0., 1.), low = 1. - smoothstep(.36, .46, h); col = mix(vec3(.17, .25, .12), vec3(.50, .41, .25), smoothstep(.42, .62, h)); col = mix(col, vec3(.72, .64, .49), smoothstep(.6, .78, h)); col = mix(col, vec3(.33, .21, .12), sl * .62); col *= .82 + .36 * e2.w;
        float c = h * 12., cw = fwidth(c) + 1e-3, line = (1. - smoothstep(0., cw * 1.3, abs(fract(c + .5) - .5))) * (1. - smoothstep(.25, .7, cw)); col = mix(col, col * .5, line * .6); N.xz -= g * .9 + g2 * .16; ro = .82 - .2 * e2.w * low;
        float wet = 1. - smoothstep(.36, .4, h); col = mix(col, vec3(.015, .12, .14), wet); ro = mix(ro, .09, wet); N = mix(N, vec3(0., 1., 0.), wet); mir = mix(.25, 1., wet); }
      else if (rm == 3) { // lab: a dark pool of travelling waves, light gathering on the crests
        vec3 w = waves(P * 1.15); float far = 1. - .75 * smoothstep(3., 9., dist), crest = smoothstep(.68, 1.27, w.x); N.xz -= w.yz * .15 * far; col = mix(vec3(.006, .032, .042), vec3(.02, .13, .15), crest); ro = .1; mir = 1.5;
        float l = w.x * 5., lw = fwidth(l) + 1e-3, line = (1. - smoothstep(0., lw * 1.5, abs(fract(l) - .5))) * (1. - smoothstep(.3, .8, lw)); glowF = vec3(.05, .62, .7) * (crest * crest * .34 + line * .2) * mix(.45, 1., uLight); }
      else { // services: ground concrete slabs, stone chips showing where it is worn down
        vec2 t = floor(P / vec2(1.25)); float id = h1(t + 11.), chip = smoothstep(.6, .72, e2.w) * smoothstep(.4, .6, e.x), j = joint(P, vec2(1.25), .004); col = vec3(.36, .335, .31) * (.84 + .2 * id + .34 * (e.x - .5) + .12 * (e2.x - .5)); col = mix(col, mix(vec3(.62, .58, .52), vec3(.42, .19, .12), step(.5, h1(floor(P * 34.)))), chip * .55 * fine); ro = mix(.52, .2, smoothstep(.42, .66, e.x)) + .1 * (e2.w - .5); N.xz -= g * .03 + g2 * .03; col *= 1. - .7 * j; ro = mix(ro, .95, j); }
      vec4 ed = vec4(P.x - rc.x, rc.y - P.x, P.y - rc.z, rc.w - P.y); vec4 ao = 1. - .5 * exp(-max(ed, 0.) / .42); float shade = ao.x * ao.y * ao.z * ao.w; col *= shade; N = normalize(N); diffuseColor.rgb = col;`)
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(ro, .06, 1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = me;')
    .replace('#include <normal_fragment_maps>', 'normal = normalize((viewMatrix * vec4(N, 0.)).xyz);')
    // what the surface mirrors: the walls of its own room, the glowing screens along them and the two ceiling lamps
    .replace('#include <emissivemap_fragment>', `{ vec3 I = normalize(vW - cameraPosition), R = reflect(I, N); R.y = max(R.y, .02); vec3 inv = 1. / (abs(R) + 1e-4); float tx = (R.x > 0. ? rc.y - P.x : P.x - rc.x) * inv.x, tz = (R.z > 0. ? rc.w - P.y : P.y - rc.z) * inv.z, ty = 2.95 * inv.y, tt = min(ty, min(tx, tz)); vec3 H = vW + R * tt; float gloss = 1. - clamp(ro, 0., 1.), soft = mix(.7, .1, gloss);
        vec3 env = uWall[rm] * mix(.2, .5, smoothstep(0., 2.2, H.y)); float al = tx < tz ? H.z - (rc.z + rc.w) * .5 : H.x - (rc.x + rc.y) * .5, hw = (tx < tz ? rc.w - rc.z : rc.y - rc.x) * .5; bool back = rm == 1 ? R.x > 0. && tx < tz : R.z < 0. && tz < tx; if (back) env += vec3(.62, .66, .68) * smoothstep(1. - soft, 1.25 + soft, H.y) * (1. - smoothstep(2.55 - soft, 2.7 + soft, H.y)) * (1. - smoothstep(hw - .7 - soft, hw - .1, abs(al)));
        if (ty < min(tx, tz)) env = uWall[rm] * .3 + vec3(.1, .092, .08); vec2 cc = vec2((rc.x + rc.y) * .5, (rc.z + rc.w) * .5), lp = vW.xz + R.xz * ty; float ld = min(length(lp - cc - vec2(1.4, 0.)), length(lp - cc + vec2(1.4, 0.))); env += vec3(3., 2.45, 1.7) * (1. - smoothstep(.12, .24 + soft * 1.6, ld)) * mix(.25, 1., gloss * gloss);
        float fr = pow(1. - clamp(dot(-I, N), 0., 1.), 5.); vec3 F0 = mix(vec3(.04), col, me), F = F0 + (max(vec3(gloss), F0) - F0) * fr; totalEmissiveRadiance += env * F * gloss * gloss * mir * shade * mix(.3, 1., uLight) * uIn + glowF * shade; }`); };
  const mesh = new T.Mesh(g, m); mesh.receiveShadow = true; mesh.renderOrder = 1; /* after the walls, so hidden floor costs nothing */ return { mesh, u };
}

// one grade per stop of the walk: shadows, lights, saturation
const GRADE = [['#0a1a20', '#fff3e0', 1.04], ['#0d1a22', '#ffeccb', 1.08], ['#04211f', '#ffe6cf', 1.1], ['#0f1c12', '#fff4d2', 1.1], ['#031a2a', '#d8f6ff', 1.12], ['#24100c', '#ffe9d2', 1.06]].map(([a, b, s]) => [new T.Color().setStyle(a, T.LinearSRGBColorSpace), new T.Color().setStyle(b, T.LinearSRGBColorSpace), s]);
export function film(gl) {
  const size = new T.Vector2(), prev = new T.Matrix4(), now = new T.Matrix4(), pos = new T.Vector3(), scene = new T.Scene(), cam = new T.Camera(); let copy = null, fresh = true;
  const u = { tex: { value: null }, uInv: { value: new T.Matrix4() }, uPrev: { value: prev }, uCam: { value: pos }, uShut: { value: 0 }, uAmt: { value: 1 }, uIn: { value: 0 }, uLo: { value: new T.Color() }, uHi: { value: new T.Color() }, uSat: { value: 1 }, uAsp: { value: 1 } };
  const m = new T.ShaderMaterial({ uniforms: u, vertexShader: QUAD, depthTest: false, depthWrite: false, blending: T.NoBlending, toneMapped: false, fragmentShader: `
    varying vec2 vUv; uniform sampler2D tex; uniform mat4 uInv, uPrev; uniform vec3 uCam, uLo, uHi; uniform float uShut, uAmt, uIn, uSat, uAsp;
    void main() { vec4 c = texture2D(tex, vUv);
      float n = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
      if (uShut > 0.) { // where was this point one frame ago? The room is taken as a box: floor, ceiling and walls about 4.5 m away
        vec4 q = uInv * vec4(vUv * 2. - 1., 1., 1.); vec3 d = normalize(q.xyz / q.w - uCam); float k = min(4.5, (d.y < 0. ? uCam.y : max(.3, 3. - uCam.y)) / max(abs(d.y), .001)); vec4 b = uPrev * vec4(uCam + d * k, 1.); vec2 v = b.w > .05 ? (vUv - (b.xy / b.w * .5 + .5)) * uShut : vec2(0.); float l = length(v); v *= min(1., .05 / max(l, 1e-5));
        if (l > .0012) { for (int i = 1; i < 6; i++) c += texture2D(tex, clamp(vUv - v * ((float(i) + n - .5) / 6. - .5), .001, .999)); c /= 6.; } }
      if (c.a > .003) { vec3 x = c.rgb / c.a; float l = dot(x, vec3(.2126, .7152, .0722)); vec3 y = x + uLo * (1. - l) * (1. - l) * .5; y *= mix(vec3(1.), uHi, smoothstep(.25, 1., l) * .8); y = mix(vec3(dot(y, vec3(.2126, .7152, .0722))), y, uSat); y = mix(y, y * y * (3. - 2. * y), .12);
        vec2 r = (vUv - .5) * vec2(mix(1., uAsp, .5), 1.); y *= 1. - uIn * .42 * smoothstep(.32, .95, length(r)); y += (n - .5) / 170.; c.rgb = mix(x, y, uAmt) * c.a; }
      gl_FragColor = clamp(c, 0., 1.); }` });
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), m); q.frustumCulled = false; scene.add(q); const A = new T.Color(), B = new T.Color();
  return { scene, cam, cut() { fresh = true; },
    // t: place in the walk, inside: 0 outside to 1 in a room, amt: strength of the grade, shutter: part of the frame the shutter is open
    draw(world, eye, { t, inside, amt, shutter }) {
      gl.render(world, eye); if (amt < 0.004 && !shutter) { fresh = true; return; }
      gl.getDrawingBufferSize(size); if (!copy || copy.image.width !== size.x || copy.image.height !== size.y) { copy && copy.dispose(); copy = new T.FramebufferTexture(size.x, size.y); copy.minFilter = copy.magFilter = T.LinearFilter; u.tex.value = copy; }
      now.multiplyMatrices(eye.projectionMatrix, eye.matrixWorldInverse); if (fresh) prev.copy(now); u.uInv.value.copy(now).invert(); pos.setFromMatrixPosition(eye.matrixWorld); u.uShut.value = shutter; u.uAmt.value = amt; u.uIn.value = inside; u.uAsp.value = size.x / size.y;
      const i = Math.min(4, Math.max(0, Math.floor(t))), k = t - i, a = GRADE[i], b = GRADE[i + 1]; u.uLo.value.lerpColors(a[0], b[0], k); u.uHi.value.lerpColors(a[1], b[1], k); u.uSat.value = a[2] + (b[2] - a[2]) * k;
      gl.copyFramebufferToTexture(copy); gl.render(scene, cam); prev.copy(now); fresh = false; } };
}
