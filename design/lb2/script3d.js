// The Script: a brad-bound screenplay rendered on the instrument's bed.
// It grows a page at a time as the writer works. Revised pages show their
// production colour on the edge of the stack, the way a real shooting script does.
// It opens at any page: the sheets above it bend up around the brads and lie over to the left,
// and a single sheet turns when you leaf one page at a time.
import * as THREE from 'three';
import { RoomEnvironment } from './lib/RoomEnvironment.js';

const W = 21.6, D = 27.9, PAGE = 0.024;            // letter paper in cm; a sheet, slightly exaggerated
const HINGE = 1.9;                                  // the strip at the brads that never lifts
const BEND = 3.2;                                   // length of paper that curves up from the hinge
const OPEN = 2.93;                                  // how far an opened stack lies over (radians)
const REV = { white: '#F3F2EC', blue: '#C9D8EA', pink: '#EFCDD5', yellow: '#F1E7B4', green: '#CFE3CB' };
const PX = 50;                                      // texture pixels per cm

function paperNoise(ctx, w, h, a) {
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * a; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  ctx.putImageData(img, 0, 0);
}
function sheet(tint = '#FAFAF8') {
  const c = document.createElement('canvas'); c.width = W * PX; c.height = D * PX;
  const x = c.getContext('2d'); x.fillStyle = tint; x.fillRect(0, 0, c.width, c.height); paperNoise(x, c.width, c.height, 6);
  return [c, x];
}
function holes(x) {
  [[47, 157], [47, 697], [47, 1237]].forEach(([hx, hy], i) => { x.beginPath(); x.arc(hx, hy, 17, 0, 7); x.fillStyle = i === 1 ? '#2a2a28' : '#7a6a4a'; x.fill(); });
}
function tex(c) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; }

function titleTexture(title, lines) {
  const [c, x] = sheet();
  x.fillStyle = '#141414'; x.textAlign = 'center';
  x.font = '700 50px "Courier Prime"'; x.fillText(title.toUpperCase(), 585, 470);
  x.font = '40px "Courier Prime"'; x.fillText('Written by', 585, 570); x.fillText('—', 585, 630);
  x.textAlign = 'left'; x.font = '34px "Courier Prime"';
  lines.forEach((l, i) => x.fillText(l, 150, 1170 + i * 46));
  holes(x); return tex(c);
}

// A real screenplay page: 1.5" left margin, 1" right, Courier 12 pt, six lines to the inch.
// Sample text, set at true indents so the page reads right from across the desk.
function pageTexture(n, content, rev) {
  const [c, x] = sheet(rev && rev !== 'white' ? REV[rev] : '#FAFAF8');
  const inch = 2.54 * PX, L = 1.5 * inch, lh = inch / 6;
  x.fillStyle = '#0B0B0B'; x.font = `${lh * .98}px "Courier Prime"`;
  x.textAlign = 'right'; x.fillText(n + '.', c.width - inch, inch * .6);
  if (rev && rev !== 'white') { x.font = `${lh * .7}px "Courier Prime"`; x.fillText(rev.toUpperCase() + ' REV.', c.width - inch, inch * .6 + lh); }
  x.textAlign = 'left'; x.font = `${lh * .98}px "Courier Prime"`;
  let y = inch + lh;
  const wrap = (t, w) => { const out = []; let line = ''; t.split(' ').forEach(wd => { if ((line + ' ' + wd).trim().length > w) { out.push(line.trim()); line = wd; } else line += ' ' + wd; }); if (line.trim()) out.push(line.trim()); return out; };
  for (const [type, t, num] of content) {
    if (y > c.height - inch) break;
    if (type === 'scene') { x.font = `700 ${lh * .98}px "Courier Prime"`; x.fillText(t, L, y); x.fillText(num, L - inch * .6, y); x.textAlign = 'right'; x.fillText(num, c.width - inch * .55, y); x.textAlign = 'left'; x.font = `${lh * .98}px "Courier Prime"`; y += lh * 2; }
    else if (type === 'action') { wrap(t, 60).forEach(l => { x.fillText(l, L, y); y += lh; }); y += lh; }
    else if (type === 'char') { x.fillText(t, L + 2.2 * inch, y); y += lh; }
    else if (type === 'paren') { x.fillText(t, L + 1.6 * inch, y); y += lh; }
    else if (type === 'dial') { wrap(t, 34).forEach(l => { x.fillText(l, L + inch, y); y += lh; }); y += lh; }
  }
  holes(x); return tex(c);
}

function edgeTexture(colours) {
  const n = Math.max(colours.length, 1), c = document.createElement('canvas');
  c.width = 8; c.height = n * 4;
  const x = c.getContext('2d');
  colours.forEach((col, i) => { x.fillStyle = REV[col] || REV.white; x.fillRect(0, i * 4, 8, 4); x.fillStyle = 'rgba(0,0,0,.10)'; x.fillRect(0, i * 4 + 3, 8, 1); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; return t;
}

// A stack of sheets as one slab that can bend around the hinge.
function bendable(matTop, matBottom, matEdge) {
  const g = new THREE.BoxGeometry(W, 1, D, 64, 1, 1);
  const base = g.attributes.position.array.slice();
  const m = new THREE.Mesh(g, [matEdge, matEdge, matTop, matBottom, matEdge, matEdge]);
  m.castShadow = true; m.receiveShadow = true;
  // place: y0 = resting height of the slab's bottom, thick = slab thickness, A = lift angle
  m.userData.shape = (y0, thick, A, lift = 0) => {
    const p = g.attributes.position.array, r = BEND / Math.max(A, 1e-4);
    for (let i = 0; i < p.length; i += 3) {
      const u = base[i] + W / 2, f = base[i + 1] + .5, z = base[i + 2];
      let cx, cy, th;
      const s = u - HINGE;
      if (s <= 0 || A < 1e-3) { cx = u; cy = 0; th = 0; }
      else if (s < BEND) { const ph = s / r; cx = HINGE + r * Math.sin(ph); cy = r * (1 - Math.cos(ph)); th = ph; }
      else { cx = HINGE + r * Math.sin(A) + (s - BEND) * Math.cos(A); cy = r * (1 - Math.cos(A)) + (s - BEND) * Math.sin(A); th = A; }
      // thickness sits along the local normal; an opened stack fans slightly at the fore-edge
      const t = f * thick * (1 + (A > .01 ? Math.min(1, Math.max(0, s) / W) * .6 : 0));
      p[i] = cx - Math.sin(th) * t - W / 2;
      p[i + 1] = y0 + cy + Math.cos(th) * t + lift * Math.sin(Math.min(1, Math.max(0, s) / W) * Math.PI) ;
      p[i + 2] = z;
    }
    g.attributes.position.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
  };
  return m;
}

export function createScript() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = .95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const el = renderer.domElement; el.className = 'gl';

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .55;
  const camera = new THREE.PerspectiveCamera(28, 1, .5, 400);

  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 7; key.shadow.bias = -.0004; key.shadow.normalBias = .02;
  Object.assign(key.shadow.camera, { left: -48, right: 48, top: 48, bottom: -48, near: 1, far: 160 });
  scene.add(key, key.target);
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb9b8b2, .5));
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.ShadowMaterial({ opacity: .26 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const COOL = new THREE.Color('#DCE6FF'), WARM = new THREE.Color('#FFE2BE');
  { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    const g = x.createRadialGradient(128, 128, 20, 128, 128, 128); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.25, D * 1.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: .5 }));
    m.rotation.x = -Math.PI / 2; m.position.y = .01; scene.add(m); }

  const root = new THREE.Group(); scene.add(root);
  const paper = new THREE.MeshStandardMaterial({ color: 0xF3F3F1, roughness: .92 });
  const mk = () => new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .9 });
  const lowEdge = mk(), upEdge = mk(), lowTop = mk(), upTop = mk(), flipTop = mk();

  const lower = new THREE.Mesh(new THREE.BoxGeometry(W, 1, D), [lowEdge, lowEdge, lowTop, paper, lowEdge, lowEdge]);
  lower.castShadow = true; lower.receiveShadow = true; root.add(lower);
  const upper = bendable(upTop, paper, upEdge); root.add(upper);
  const flipper = bendable(flipTop, paper, paper); flipper.visible = false; root.add(flipper);

  const brass = new THREE.MeshStandardMaterial({ color: 0xC9A45C, metalness: 1, roughness: .28 });
  const head = new THREE.SphereGeometry(.62, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
  const brads = [-10.8, 10.8].map(z => {
    const g = new THREE.Group();
    const h = new THREE.Mesh(head, brass); h.scale.set(1, .32, 1); h.castShadow = true; g.add(h);
    g.add(new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, .04, 48), brass));
    g.position.set(-W / 2 + .95, 0, z); root.add(g); return g;
  });
  const flag = new THREE.Mesh(new THREE.BoxGeometry(1.4, .02, 2.6), new THREE.MeshStandardMaterial({ color: 0xF0561F, roughness: .55, emissive: 0xF0561F, emissiveIntensity: .12 }));
  flag.castShadow = true; root.add(flag);

  // ---- state
  let pages = 1, shown = 1, colours = ['white'], marker = 0;
  let split = 1, openTarget = 0, openA = 0, title = null, contentFor = () => [];
  let flip = null;                      // { from, to, t, page }
  const state = { mode: 'atlas', light: .55, orbit: 0, drift: true, px: 0, py: 0 };
  const pageCache = new Map();
  const pageTex = p => { const k = p + ':' + (colours[p - 1] || 'white'); if (!pageCache.has(k)) { pageCache.set(k, pageTexture(p, contentFor(p), colours[p - 1])); if (pageCache.size > 24) pageCache.delete(pageCache.keys().next().value); } return pageCache.get(k); };

  function setTitle(t, lines) { title = titleTexture(t, lines); upTop.map = title; upTop.needsUpdate = true; }
  function setContent(fn) { contentFor = fn; pageCache.clear(); }
  function setPages(n, cols) { pages = Math.max(1, n); if (cols) colours = cols; if (split > pages) split = pages; }
  function setMarker(p) { marker = p; }
  // open at page p (the page you see face up); p <= 1 closes the script
  function openAt(p) {
    p = Math.max(1, Math.min(pages, Math.round(p)));
    const was = split, wasOpen = openTarget > 0;
    if (p <= 1) { openTarget = 0; return; }
    if (wasOpen && Math.abs(p - was) >= 1 && p !== was) {
      flip = p > was ? { from: 0, to: OPEN, t: 0, page: was } : { from: OPEN, to: 0, t: 0, page: p };
    }
    split = p; openTarget = OPEN;
  }
  const edges = { low: '', up: '' };
  function edgeFor(mat, key, cols) { const k = cols.join(); if (edges[key] === k) return; edges[key] = k; mat.map && mat.map.dispose(); mat.map = edgeTexture(cols); mat.needsUpdate = true; }

  function layout(dt) {
    const total = shown * PAGE, nUp = Math.max(0, Math.min(split, Math.round(shown)) - 1);
    const hUp = nUp * PAGE, hLow = Math.max(PAGE, total - hUp);
    const cnt = Math.max(1, Math.round(shown));
    edgeFor(lowEdge, 'low', colours.slice(nUp, cnt).concat(Array(Math.max(0, cnt - nUp - colours.length)).fill('white')).slice(0, Math.max(1, cnt - nUp)));
    if (nUp) edgeFor(upEdge, 'up', colours.slice(0, nUp));
    lower.scale.y = hLow; lower.position.y = hLow / 2;
    const face = nUp ? pageTex(Math.min(split, pages)) : title;
    if (lowTop.map !== face) { lowTop.map = face; lowTop.needsUpdate = true; }
    upper.visible = nUp > 0;
    if (nUp) upper.userData.shape(hLow, hUp, openA, openA > .05 ? .25 : 0);
    // a single turning sheet
    if (flip) {
      flip.t = Math.min(1, flip.t + dt / .55);
      const e = flip.t < .5 ? 2 * flip.t * flip.t : 1 - Math.pow(-2 * flip.t + 2, 2) / 2;
      const A = flip.from + (flip.to - flip.from) * e;
      const ft = pageTex(flip.page); if (flipTop.map !== ft) { flipTop.map = ft; flipTop.needsUpdate = true; }
      flipper.visible = true; flipper.userData.shape(hLow + .004, PAGE, Math.max(.001, A), 1.6 * Math.sin(e * Math.PI));
      if (flip.t >= 1) { flip = null; flipper.visible = false; }
    }
    const top = hLow + hUp;
    brads.forEach(b => b.position.y = top + .004);
    const mp = Math.min(1, marker / Math.max(pages, 1));
    flag.position.set(W / 2 + .5, hLow + hUp - mp * total + (openA > .05 && marker < split ? 100 : 0), 6.5);
    flag.visible = !(openA > .05 && marker < split);
  }

  function resize(cw, ch) { renderer.setSize(cw, ch, false); camera.aspect = cw / ch; camera.updateProjectionMatrix(); }
  const views = {
    atlas: { r: 68, el: .5, az: .62, fov: 26, lx: 0 }, atlasOpen: { r: 90, el: 1.02, az: .12, fov: 26, lx: -7.5 },
    write: { r: 38, el: .24, az: 1.05, fov: 30, lx: 0 }, writeOpen: { r: 60, el: 1.05, az: .05, fov: 26, lx: -4 },
    pocket: { r: 98, el: .62, az: .55, fov: 26, lx: 0 }, pocketOpen: { r: 120, el: 1.0, az: .12, fov: 26, lx: -8 },
  };
  const cur = { r: 68, el: .5, az: .62, fov: 26, lx: 0 };
  let last = performance.now(), t0 = last, raf = 0, running = false;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const k = reduce.matches ? 1 : 1 - Math.pow(state.boot ? .2 : .002, dt);
    shown += (pages - shown) * k; if (Math.abs(pages - shown) < .01) shown = pages;
    const ko = reduce.matches ? 1 : 1 - Math.pow(.01, dt);
    openA += (openTarget - openA) * ko; if (Math.abs(openTarget - openA) < .002) openA = openTarget;
    if (reduce.matches && flip) flip.t = 1;
    layout(dt);
    const o = openA / OPEN, v = views[state.mode], vo = views[state.mode + 'Open'];
    for (const q of ['r', 'el', 'fov', 'lx']) { const tgt = v[q] + (vo[q] - v[q]) * o; cur[q] += (tgt - cur[q]) * k; }
    let az = v.az + (vo.az - v.az) * o + state.orbit;
    if (state.drift && !reduce.matches) az += Math.sin((now - t0) / 9000) * .05;
    az += state.px * .08; const el = cur.el + state.py * .04;
    camera.position.set(cur.lx + Math.sin(az) * Math.cos(el) * cur.r, Math.sin(el) * cur.r, Math.cos(az) * Math.cos(el) * cur.r);
    camera.fov = cur.fov; camera.lookAt(cur.lx, .5, 0); camera.updateProjectionMatrix();
    const L = state.light, a = -2.3 + L * 1.6;
    key.position.set(Math.cos(a) * 40, 22 + 20 * Math.sin(L * Math.PI), Math.sin(a) * 40);
    key.color.copy(COOL).lerp(WARM, L); key.intensity = 1.6 + Math.sin(L * Math.PI) * 1.2;
    renderer.render(scene, camera);
    if (running) raf = requestAnimationFrame(frame);
  }
  function start() { if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); } }
  function stop() { running = false; cancelAnimationFrame(raf); }
  const isOpen = () => openTarget > 0, openPage = () => split;
  return { el, state, setTitle, setContent, setPages, setMarker, openAt, isOpen, openPage, resize, start, stop, renderer };
}
