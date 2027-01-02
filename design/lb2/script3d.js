// The Script: the writer's own draft as paper on the desk, used for the read-through.
// Open it at any page and read it; mark the margin in pencil (bored, confused, loved it, rewrite, a note);
// every marked page gets a paper tab on the fore-edge, the way writers flag a printed draft, and a tab
// is a way back to that page. Sheets are added as pages are written; revised pages carry their colour.
import * as THREE from 'three';
import { RoomEnvironment } from './lib/RoomEnvironment.js';

const W = 21.6, D = 27.9, PAGE = 0.024;
const HINGE = 1.9, BEND = 3.2, OPEN = 2.93;
const REV = { white: '#F3F2EC', blue: '#C9D8EA', pink: '#EFCDD5', yellow: '#F1E7B4', green: '#CFE3CB' };
const PX = 90;                                   // texture pixels per cm: enough to read Courier when the page fills the stage
const PENCIL = '#3b3a36', SIG = '#E8531E';

function noise(ctx, w, h, a) { const img = ctx.getImageData(0, 0, w, h), d = img.data; for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * a; d[i] += n; d[i + 1] += n; d[i + 2] += n; } ctx.putImageData(img, 0, 0); }
function sheet(tint) {
  const c = document.createElement('canvas'); c.width = Math.round(W * PX); c.height = Math.round(D * PX);
  const x = c.getContext('2d'); x.fillStyle = tint; x.fillRect(0, 0, c.width, c.height); noise(x, c.width, c.height, 6);
  const g = x.createLinearGradient(0, 0, 3.5 * PX, 0); g.addColorStop(0, 'rgba(60,55,45,.12)'); g.addColorStop(1, 'rgba(60,55,45,0)');
  x.fillStyle = g; x.fillRect(0, 0, 3.5 * PX, c.height);                 // the gutter darkens where the sheet bends at the brads
  return [c, x];
}
function holes(x) { const s = PX / 50; [[47, 157], [47, 697], [47, 1237]].forEach(([hx, hy], i) => { x.beginPath(); x.arc(hx * s, hy * s, 17 * s, 0, 7); x.fillStyle = i === 1 ? '#2a2a28' : '#7a6a4a'; x.fill(); }); }
function tex(c, aniso) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso || 8; t.minFilter = THREE.LinearMipmapLinearFilter; return t; }

function titleTexture(title, lines) {
  const [c, x] = sheet('#FAFAF8'), s = PX / 50;
  x.fillStyle = '#141414'; x.textAlign = 'center';
  x.font = `700 ${50 * s}px "Courier Prime"`; x.fillText(title.toUpperCase(), c.width * .54, 470 * s);
  x.font = `${40 * s}px "Courier Prime"`; x.fillText('Written by', c.width * .54, 570 * s); x.fillText('—', c.width * .54, 630 * s);
  x.textAlign = 'left'; x.font = `${34 * s}px "Courier Prime"`;
  lines.forEach((l, i) => x.fillText(l, 150 * s, (1170 + i * 46) * s));
  holes(x); return tex(c);
}

// a real page: 1.5" left, 1" right, Courier 12 pt, six lines to the inch
const INCH = 2.54 * PX, LEFT = 1.5 * INCH, LH = INCH / 6, TOP = INCH + LH;
const wrap = (t, w) => { const out = []; let line = ''; t.split(' ').forEach(wd => { if ((line + ' ' + wd).trim().length > w) { out.push(line.trim()); line = wd; } else line += ' ' + wd; }); if (line.trim()) out.push(line.trim()); return out; };
// the same layout as lines, so a click on the page knows which line it landed on
export function pageLines(content) {
  const out = []; let y = TOP;
  for (const [type, t] of content) {
    if (type === 'scene') { out.push({ y, text: t, type }); y += LH * 2; }
    else if (type === 'action') { wrap(t, 60).forEach(l => { out.push({ y, text: l, type }); y += LH; }); y += LH; }
    else if (type === 'dial') { wrap(t, 34).forEach(l => { out.push({ y, text: l, type }); y += LH; }); y += LH; }
    else { out.push({ y, text: t, type }); y += LH; }
  }
  const H = D * PX; return out.filter(l => l.y < H - INCH).map(l => ({ ...l, v: (l.y - LH * .3) / H }));
}

function pageTexture(n, content, rev, marks, aniso) {
  const [c, x] = sheet(rev && rev !== 'white' ? REV[rev] : '#FAFAF8');
  const f = `${LH * .98}px "Courier Prime"`, fb = `700 ${LH * .98}px "Courier Prime"`;
  x.fillStyle = '#0E0E0E'; x.strokeStyle = 'rgba(14,14,14,.55)'; x.lineWidth = PX * .012; const ft = x.fillText.bind(x); x.fillText = (t, a, b) => { ft(t, a, b); x.strokeText(t, a, b); }; x.font = f; x.textAlign = 'right'; x.fillText(n + '.', c.width - INCH, INCH * .6);
  if (rev && rev !== 'white') { x.font = `${LH * .7}px "Courier Prime"`; x.fillText(rev.toUpperCase() + ' REV.', c.width - INCH, INCH * .6 + LH); }
  x.textAlign = 'left'; x.font = f;
  let y = TOP;
  for (const [type, t, num] of content) {
    if (y > c.height - INCH) break;
    if (type === 'scene') { x.font = fb; x.fillText(t, LEFT, y); x.fillText(num, LEFT - INCH * .6, y); x.textAlign = 'right'; x.fillText(num, c.width - INCH * .55, y); x.textAlign = 'left'; x.font = f; y += LH * 2; }
    else if (type === 'action') { wrap(t, 60).forEach(l => { x.fillText(l, LEFT, y); y += LH; }); y += LH; }
    else if (type === 'char') { x.fillText(t, LEFT + 2.2 * INCH, y); y += LH; }
    else if (type === 'paren') { x.fillText(t, LEFT + 1.6 * INCH, y); y += LH; }
    else if (type === 'dial') { wrap(t, 34).forEach(l => { x.fillText(l, LEFT + INCH, y); y += LH; }); y += LH; }
  }
  x.fillText = ft;
  // pencil: a bracket in the left margin beside the line, the word in the right margin
  for (const m of marks || []) {
    const my = m.v * c.height, pen = m.kind === 'rewrite' ? SIG : PENCIL;
    x.strokeStyle = pen; x.lineWidth = PX * .07; x.lineCap = 'round'; x.globalAlpha = .9;
    x.beginPath(); x.moveTo(LEFT - INCH * .2, my - LH * .75); x.quadraticCurveTo(LEFT - INCH * .32, my + LH * .5, LEFT - INCH * .2, my + LH * 1.7); x.stroke();
    x.save(); x.translate(c.width - INCH * .95, my + LH * .2); x.rotate(-.04);
    x.fillStyle = pen; x.font = `${LH * 1.75}px Caveat, cursive`; x.strokeStyle = pen; x.lineWidth = PX * .018; const pw = (t, a, b) => { x.fillText(t, a, b); x.strokeText(t, a, b); };
    const words = m.kind === 'note' ? wrap(m.text || '', 12) : [m.kind];
    words.slice(0, 4).forEach((w, i) => pw(w, 0, i * LH * 1.3));
    if (m.kind === 'rewrite') { const w = x.measureText('rewrite').width; x.lineWidth = PX * .035; x.beginPath(); x.ellipse(w / 2, -LH * .4, w / 2 + LH * .5, LH * .85, -.04, 0, 7); x.stroke(); }
    x.restore(); x.globalAlpha = 1;
  }
  holes(x); return tex(c, aniso);
}

function edgeTexture(colours) {
  const n = Math.max(colours.length, 1), c = document.createElement('canvas'); c.width = 8; c.height = n * 4;
  const x = c.getContext('2d');
  colours.forEach((col, i) => { x.fillStyle = REV[col] || REV.white; x.fillRect(0, i * 4, 8, 4); x.fillStyle = `rgba(0,0,0,${.06 + ((i * 7919) % 11) / 110})`; x.fillRect(0, i * 4 + 3, 8, 1); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; return t;
}
function tabTexture(label, dark) {
  const c = document.createElement('canvas'); c.width = 160; c.height = 220; const x = c.getContext('2d');
  x.fillStyle = dark ? '#1C1D1F' : '#EFEEE8'; x.fillRect(0, 0, 160, 220);
  x.fillStyle = dark ? '#F0EFEA' : '#2a2a28'; x.font = '500 64px "DM Mono", monospace'; x.textAlign = 'center';
  x.save(); x.translate(100, 110); x.rotate(Math.PI / 2); x.fillText(label, 0, 22); x.restore();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// centreline of a sheet bent at the hinge: x, y and tangent angle at distance u from the spine
function bendAt(u, A) {
  const s = u - HINGE, r = BEND / Math.max(A, 1e-4);
  if (s <= 0 || A < 1e-3) return [u, 0, 0];
  if (s < BEND) { const ph = s / r; return [HINGE + r * Math.sin(ph), r * (1 - Math.cos(ph)), ph]; }
  return [HINGE + r * Math.sin(A) + (s - BEND) * Math.cos(A), r * (1 - Math.cos(A)) + (s - BEND) * Math.sin(A), A];
}
function bendable(matTop, matBottom, matEdge) {
  const g = new THREE.BoxGeometry(W, 1, D, 64, 1, 1), base = g.attributes.position.array.slice();
  const m = new THREE.Mesh(g, [matEdge, matEdge, matTop, matBottom, matEdge, matEdge]); m.castShadow = true; m.receiveShadow = true;
  m.userData.shape = (y0, thick, A, lift = 0) => {
    const p = g.attributes.position.array;
    for (let i = 0; i < p.length; i += 3) {
      const u = base[i] + W / 2, f = base[i + 1] + .5, [cx, cy, th] = bendAt(u, A), s = Math.max(0, u - HINGE);
      const t = f * thick * (1 + (A > .01 ? Math.min(1, s / W) * .6 : 0));
      p[i] = cx - Math.sin(th) * t - W / 2; p[i + 1] = y0 + cy + Math.cos(th) * t + lift * Math.sin(Math.min(1, s / W) * Math.PI); p[i + 2] = base[i + 2];
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
  };
  return m;
}

export function createScript() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = .95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const el = renderer.domElement; el.className = 'gl';
  const aniso = renderer.capabilities.getMaxAnisotropy();

  const scene = new THREE.Scene();
  scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .6;
  const camera = new THREE.PerspectiveCamera(28, 1, .5, 400);
  const key = new THREE.DirectionalLight(0xFFF6EA, 2.3);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 8; key.shadow.bias = -.0004; key.shadow.normalBias = .02;
  Object.assign(key.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 160 }); scene.add(key, key.target);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9b8b2, .55));
  const COOL = new THREE.Color('#DCE6FF'), WARM = new THREE.Color('#FFE2BE');
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.ShadowMaterial({ opacity: .22 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    const g = x.createRadialGradient(128, 128, 20, 128, 128, 128); g.addColorStop(0, 'rgba(0,0,0,.5)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.2, D * 1.15), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: .45 }));
    m.rotation.x = -Math.PI / 2; m.position.y = .01; scene.add(m); }

  const root = new THREE.Group(); scene.add(root);
  const paper = new THREE.MeshStandardMaterial({ color: 0xF3F3F1, roughness: .92 });
  const mk = () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9 });
  const lowEdge = mk(), upEdge = mk(), lowTop = mk(), upTop = mk(), flipTop = mk();
  const lower = new THREE.Mesh(new THREE.BoxGeometry(W, 1, D), [lowEdge, lowEdge, lowTop, paper, lowEdge, lowEdge]);
  lower.castShadow = true; lower.receiveShadow = true; root.add(lower);
  const upper = bendable(upTop, paper, upEdge); root.add(upper);
  const flipper = bendable(flipTop, paper, paper); flipper.visible = false; root.add(flipper);
  const brass = new THREE.MeshStandardMaterial({ color: 0xC9A45C, metalness: 1, roughness: .3 });
  const head = new THREE.SphereGeometry(.62, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
  const brads = [-10.8, 10.8].map(z => { const h = new THREE.Mesh(head, brass); h.scale.set(1, .32, 1); h.castShadow = true; h.position.set(-W / 2 + .95, 0, z); root.add(h); return h; });

  // fore-edge tabs: one per marked page, staggered down the edge like real flags
  const TW = 1.5, TD = 2.1, tabGeo = new THREE.BoxGeometry(TW, .02, TD), tabs = new Map();
  function tabFor(p, kind) {
    let t = tabs.get(p); const sig = kind + p;
    if (t && t.userData.sig === sig) return t;
    if (t) root.remove(t);
    const here = kind === 'here', dark = kind === 'rewrite';
    const col = here ? 0xF0561F : dark ? 0x1C1D1F : 0xEFEEE8;
    const face = here ? new THREE.MeshStandardMaterial({ color: col, roughness: .55 }) : new THREE.MeshStandardMaterial({ map: tabTexture(String(p), dark), roughness: .85 });
    const side = new THREE.MeshStandardMaterial({ color: col, roughness: .85 });
    t = new THREE.Mesh(tabGeo, [side, side, face, side, side, side]); t.castShadow = true; t.userData = { page: p, sig };
    root.add(t); tabs.set(p, t); return t;
  }

  let pages = 1, shown = 1, colours = ['white'], marker = 0, split = 1, openTarget = 0, openA = 0, title = null, flip = null;
  let contentFor = () => [], marksFor = () => [], flagged = [];
  const state = { mode: 'atlas', light: .4, orbit: 0, zoom: 0, readV: .35, drift: true, px: 0, py: 0, boot: false };
  const cache = new Map();
  const pageTex = p => {
    if (!cache.has(p)) { cache.set(p, pageTexture(p, contentFor(p), colours[p - 1], marksFor(p), aniso)); if (cache.size > 12) { const old = cache.keys().next().value; cache.get(old).dispose(); cache.delete(old); } }
    return cache.get(p);
  };
  const drop = p => { if (cache.has(p)) { cache.get(p).dispose(); cache.delete(p); } };
  const api = {
    el, state, renderer,
    setTitle(t, lines) { title = titleTexture(t, lines); upTop.map = title; upTop.needsUpdate = true; },
    setContent(fn) { contentFor = fn; cache.forEach(t => t.dispose()); cache.clear(); },
    // marks: fn(page) -> [{v, kind, text}]; list: [{page, kind}] for the tabs
    setMarks(fn, list) { marksFor = fn; flagged = list; },
    redraw(p) { drop(p); },
    setPages(n, cols) { pages = Math.max(1, n); if (cols && cols.join() !== colours.join()) { colours = cols; cache.forEach(t => t.dispose()); cache.clear(); } if (split > pages) split = pages; },
    setMarker(p) { marker = p; },
    openAt(p) {
      p = Math.max(1, Math.min(pages, Math.round(p)));
      if (p <= 1) { openTarget = 0; return; }
      if (openTarget > 0 && p !== split && Math.abs(p - split) < 30) flip = p > split ? { from: 0, to: OPEN, t: 0, page: split } : { from: OPEN, to: 0, t: 0, page: p };
      split = p; openTarget = OPEN;
    },
    isOpen: () => openTarget > 0, openPage: () => split, pages: () => pages,
  };
  const edges = { low: '', up: '' };
  function edgeFor(mat, k, cols) { const s = cols.join(); if (edges[k] === s) return; edges[k] = s; if (mat.map) mat.map.dispose(); mat.map = edgeTexture(cols); mat.needsUpdate = true; }

  let hLowNow = PAGE;
  function layout(dt) {
    const total = shown * PAGE, cnt = Math.max(1, Math.round(shown)), nUp = Math.max(0, Math.min(split, cnt) - 1);
    const hUp = nUp * PAGE, hLow = Math.max(PAGE, total - hUp); hLowNow = hLow;
    edgeFor(lowEdge, 'low', Array.from({ length: Math.max(1, cnt - nUp) }, (_, i) => colours[nUp + i] || 'white'));
    if (nUp) edgeFor(upEdge, 'up', colours.slice(0, nUp));
    lower.scale.y = hLow; lower.position.y = hLow / 2;
    const face = nUp ? pageTex(Math.min(split, pages)) : title;
    if (lowTop.map !== face) { lowTop.map = face; lowTop.needsUpdate = true; }
    upper.visible = nUp > 0;
    if (nUp) upper.userData.shape(hLow, hUp, openA, openA > .05 ? .25 : 0);
    if (flip) {
      flip.t = Math.min(1, flip.t + dt / .55);
      const e = flip.t < .5 ? 2 * flip.t * flip.t : 1 - Math.pow(-2 * flip.t + 2, 2) / 2;
      const ft = pageTex(flip.page); if (flipTop.map !== ft) { flipTop.map = ft; flipTop.needsUpdate = true; }
      flipper.visible = true; flipper.userData.shape(hLow + .004, PAGE, Math.max(.001, flip.from + (flip.to - flip.from) * e), 1.6 * Math.sin(e * Math.PI));
      if (flip.t >= 1) { flip = null; flipper.visible = false; }
    }
    brads.forEach(b => b.position.y = (openA > .05 ? hLow : hLow + hUp) + .004);
    // tabs: on the lower stack they stick out of the fore-edge; on the turned stack they ride its edge
    const order = new Map(flagged.map(f => f.page).sort((a, b) => a - b).map((p, i) => [p, i]));
    const want = new Set(), list = flagged.concat(marker && marker <= cnt ? [{ page: marker, kind: 'here' }] : []);
    list.forEach(m => {
      if (m.page > cnt || m.page < 2) return;
      const t = tabFor(m.page, m.kind); want.add(m.page);
      const slot = m.kind === 'here' ? 6 : order.get(m.page) % 6, z = -D / 2 + 2 + slot * 3.9;
      const idx = m.page - 1;
      if (idx >= nUp) { t.position.set(W / 2 + TW / 2 - .15, hLow - (idx - nUp + .5) * PAGE, z); t.rotation.set(0, 0, 0); }
      else {
        const f = 1 - (idx + .5) / Math.max(1, nUp), [cx, cy, th] = bendAt(W, openA), tt = f * hUp * (1 + (openA > .01 ? .6 : 0));
        t.position.set(cx - Math.sin(th) * tt - W / 2 + Math.cos(th) * (TW / 2 - .15), hLow + cy + Math.cos(th) * tt + Math.sin(th) * (TW / 2 - .15), z); t.rotation.set(0, 0, th);
      }
    });
    tabs.forEach((t, p) => { if (!want.has(p)) { root.remove(t); tabs.delete(p); } });
  }

  api.resize = (cw, ch) => { renderer.setSize(cw, ch, false); camera.aspect = cw / ch; camera.updateProjectionMatrix(); };
  // closed: three-quarter view of the draft on the desk. open: straight over the page, close enough to read it
  const views = {
    atlas: { r: 68, el: .5, az: .62, fov: 26, lx: 0, lz: 0 }, atlasOpen: { r: 72, el: 1.42, az: .0, fov: 26, lx: -2.5, lz: .8 },
    write: { r: 44, el: .3, az: 1.1, fov: 30, lx: 0, lz: 0 }, writeOpen: { r: 64, el: 1.3, az: .05, fov: 26, lx: -4, lz: 0 },
    pocket: { r: 98, el: .62, az: .55, fov: 26, lx: 0, lz: 0 }, pocketOpen: { r: 76, el: 1.44, az: .0, fov: 26, lx: 0, lz: .8 },
  };
  const cur = { r: 68, el: .5, fov: 26, lx: 0, lz: 0, az: .62 };
  let last = performance.now(), t0 = last, raf = 0, running = false;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const k = reduce.matches ? 1 : 1 - Math.pow(state.boot ? .2 : .002, dt);
    shown += (pages - shown) * k; if (Math.abs(pages - shown) < .01) shown = pages;
    openA += (openTarget - openA) * (reduce.matches ? 1 : 1 - Math.pow(.01, dt)); if (Math.abs(openTarget - openA) < .002) openA = openTarget;
    if (reduce.matches && flip) flip.t = 1;
    layout(dt);
    const o = openA / OPEN, v = views[state.mode], vo = views[state.mode + 'Open'], z = state.zoom * o;
    const tg = { r: (v.r + (vo.r - v.r) * o) * (1 - z * .55), el: v.el + (vo.el - v.el) * o, fov: v.fov + (vo.fov - v.fov) * o,
      lx: v.lx + (vo.lx - v.lx) * o + z * (state.mode === "pocket" ? 0 : 2.5), lz: v.lz + (vo.lz - v.lz) * o + z * (state.readV - .5) * D, az: v.az + (vo.az - v.az) * o + state.orbit * (1 - o) };
    for (const q in tg) cur[q] += (tg[q] - cur[q]) * k;
    let az = cur.az; if (state.drift && !reduce.matches) az += Math.sin((now - t0) / 9000) * .04 * (1 - o);
    az += state.px * .06 * (1 - o); const el = cur.el + state.py * .03 * (1 - o);
    camera.position.set(cur.lx + Math.sin(az) * Math.cos(el) * cur.r, Math.sin(el) * cur.r, cur.lz + Math.cos(az) * Math.cos(el) * cur.r);
    camera.fov = cur.fov; camera.lookAt(cur.lx, .5, cur.lz); camera.updateProjectionMatrix();
    const L = state.light, a = -2.3 + L * 1.6;
    key.position.set(Math.cos(a) * 40, 22 + 20 * Math.sin(L * Math.PI), Math.sin(a) * 40);
    key.color.copy(COOL).lerp(WARM, L); key.intensity = 1.6 + Math.sin(L * Math.PI) * 1.2;
    renderer.render(scene, camera);
    if (running) raf = requestAnimationFrame(frame);
  }
  api.start = () => { if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); } };
  api.stop = () => { running = false; cancelAnimationFrame(raf); };

  // what is under the pointer: a tab, a spot on the open page (u across, v down, 0–1), or the stack
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  api.pick = (cx, cy) => {
    const r = el.getBoundingClientRect(); ndc.set((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects([...tabs.values(), lower, upper], false);
    for (const h of hits) {
      if (h.object.userData.page) return { type: 'tab', page: h.object.userData.page };
      if (h.object === lower && openTarget > 0 && h.face && h.face.normal.y > .9) return { type: 'page', page: split, u: h.uv.x, v: 1 - h.uv.y };
      return { type: h.object === upper ? 'back' : 'stack' };
    }
    return null;
  };
  // page coordinates (0–1) to screen pixels, for placing the pencil menu beside a line
  api.toScreen = (u, v) => {
    const p = new THREE.Vector3(-W / 2 + u * W, hLowNow + .01, -D / 2 + v * D).project(camera), r = el.getBoundingClientRect();
    return [r.left + (p.x + 1) / 2 * r.width, r.top + (1 - p.y) / 2 * r.height];
  };
  return api;
}
