// The Script: a brad-bound screenplay rendered on the instrument's bed.
// It grows a page at a time as the writer works. Revised pages show their
// production colour on the edge of the stack, the way a real shooting script does.
import * as THREE from 'three';
import { RoomEnvironment } from './lib/RoomEnvironment.js';

const W = 21.6, D = 27.9, PAGE = 0.024;            // letter paper in cm; a sheet, slightly exaggerated
const REV = { white: '#F3F2EC', blue: '#C9D8EA', pink: '#EFCDD5', yellow: '#F1E7B4', green: '#CFE3CB' };

function paperNoise(ctx, w, h, a) {
  const img = ctx.getImageData(0, 0, w, h), d = img.data;
  for (let i = 0; i < d.length; i += 4) { const n = (Math.random() - .5) * a; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
  ctx.putImageData(img, 0, 0);
}

function titleTexture(title, line2) {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1395;
  const x = c.getContext('2d');
  x.fillStyle = '#FAFAF8'; x.fillRect(0, 0, c.width, c.height); paperNoise(x, c.width, c.height, 7);
  x.fillStyle = '#141414'; x.textAlign = 'center';
  x.font = '700 50px "Courier Prime"'; x.fillText(title.toUpperCase(), 585, 470);
  x.font = '40px "Courier Prime"'; x.fillText('Written by', 585, 570);
  x.fillText('—', 585, 630);
  x.textAlign = 'left'; x.font = '34px "Courier Prime"';
  line2.forEach((l, i) => x.fillText(l, 150, 1170 + i * 46));
  // the three punched holes: brads sit in the top and bottom one, the middle stays open
  [[47, 157], [47, 697], [47, 1237]].forEach(([hx, hy], i) => {
    x.beginPath(); x.arc(hx, hy, 17, 0, 7); x.fillStyle = i === 1 ? '#2a2a28' : '#7a6a4a'; x.fill();
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}

function edgeTexture(colours) {
  const n = Math.max(colours.length, 1), c = document.createElement('canvas');
  c.width = 8; c.height = n * 4;
  const x = c.getContext('2d');
  colours.forEach((col, i) => {
    x.fillStyle = REV[col] || REV.white; x.fillRect(0, i * 4, 8, 4);
    x.fillStyle = 'rgba(0,0,0,.10)'; x.fillRect(0, i * 4 + 3, 8, 1);   // the hairline between sheets
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; return t;
}

export function createScript(opts) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = .95;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const el = renderer.domElement; el.className = 'gl';

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture;
  scene.environmentIntensity = .55;

  const camera = new THREE.PerspectiveCamera(28, 1, .5, 400);

  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 7; key.shadow.bias = -.0004;
  Object.assign(key.shadow.camera, { left: -30, right: 30, top: 30, bottom: -30, near: 1, far: 120 });
  scene.add(key, key.target);
  const fill = new THREE.HemisphereLight(0xffffff, 0xb9b8b2, .5); scene.add(fill);

  const ground = new THREE.Mesh(new THREE.PlaneGeometry(300, 300), new THREE.ShadowMaterial({ opacity: .34 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);

  const root = new THREE.Group(); scene.add(root);
  const COOL = new THREE.Color('#DCE6FF'), WARM = new THREE.Color('#FFE2BE');
  // contact shadow: a soft dark pool right under the paper, so it sits on the metal
  { const c = document.createElement('canvas'); c.width = c.height = 256; const x = c.getContext('2d');
    const g = x.createRadialGradient(128, 128, 20, 128, 128, 128); g.addColorStop(0, 'rgba(0,0,0,.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(W * 1.25, D * 1.2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, opacity: .5 }));
    m.rotation.x = -Math.PI / 2; m.position.y = .01; scene.add(m); }

  // the body of the script
  const paper = new THREE.MeshStandardMaterial({ color: 0xF3F3F1, roughness: .92 });
  const edgeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .95 });
  const edgeMatR = edgeMat.clone();
  const topMat = new THREE.MeshStandardMaterial({ roughness: .88 });
  const block = new THREE.Mesh(new THREE.BoxGeometry(W, 1, D), [edgeMatR, edgeMatR, topMat, paper, edgeMat, edgeMat]);
  block.castShadow = true; block.receiveShadow = true; root.add(block);

  // a few loose top sheets so the edge never reads as one solid slab
  const loose = [];
  for (let i = 0; i < 3; i++) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(W, PAGE, D), [paper, paper, paper, paper, paper, paper]);
    m.castShadow = true; m.receiveShadow = true; root.add(m); loose.push(m);
  }

  // brass brads, top and bottom hole only
  const brass = new THREE.MeshStandardMaterial({ color: 0xC9A45C, metalness: 1, roughness: .28 });
  const head = new THREE.SphereGeometry(.62, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2);
  const brads = [-10.8, 10.8].map(z => {
    const g = new THREE.Group();
    const h = new THREE.Mesh(head, brass); h.scale.set(1, .32, 1); h.castShadow = true; g.add(h);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(.62, .62, .04, 48), brass); g.add(rim);
    g.position.set(-W / 2 + .95, 0, z); root.add(g); return g;
  });

  // "you are here": a thin orange tab that sticks out of the fore-edge at the page being written
  const flag = new THREE.Mesh(new THREE.BoxGeometry(1.4, .02, 2.6),
    new THREE.MeshStandardMaterial({ color: 0xF0561F, roughness: .55, emissive: 0xF0561F, emissiveIntensity: .12 }));
  flag.castShadow = true; root.add(flag);

  let pages = 1, shown = 1, colours = ['white'], marker = 0, edgeCount = -1;
  const state = { mode: 'atlas', light: .55, orbit: 0, drift: true, px: 0, py: 0 };

  function setTitle(t, lines) { topMat.map = titleTexture(t, lines); topMat.needsUpdate = true; }
  function setPages(n, cols) { pages = Math.max(1, n); if (cols) colours = cols; }
  function setMarker(p) { marker = p; }

  function layout(h) {
    const count = Math.max(1, Math.round(h / PAGE));
    if (count !== edgeCount) {
      edgeCount = count;
      // canvas row 0 maps to the top of the side faces: page 1 is the top sheet
      const cols = [];
      for (let i = 0; i < count; i++) cols.push(colours[i] || 'white');
      const tx = edgeTexture(cols);
      edgeMat.map && edgeMat.map.dispose(); edgeMat.map = tx; edgeMat.needsUpdate = true;
      edgeMatR.map = tx; edgeMatR.needsUpdate = true;
    }
    block.scale.y = h; block.position.y = h / 2;
    loose.forEach((m, i) => {
      m.visible = pages > 6;
      m.position.set(.05 * (i + 1), h + PAGE * (i + .5) + .002, (i % 2 ? -.06 : .05));
      m.rotation.y = (i - 1) * .003;
    });
    const top = h + (pages > 6 ? PAGE * 3 : 0);
    // the title sheet rides on top: move the top material's block face by lifting the block when loose sheets exist
    if (pages > 6) { block.position.y = h / 2; loose[2].material = [paper, paper, topMat, paper, paper, paper]; }
    brads.forEach(b => b.position.y = top + .004);
    const mp = Math.min(1, marker / Math.max(pages, 1));
    flag.position.set(W / 2 + .5, top - mp * h, 6.5);
  }

  let w = 1, hgt = 1;
  function resize(cw, ch) { w = cw; hgt = ch; renderer.setSize(cw, ch, false); camera.aspect = cw / ch; camera.updateProjectionMatrix(); }

  const views = {
    atlas: { r: 68, el: .5, az: .62, fov: 26, look: [0, 0, 0] },
    write: { r: 38, el: .24, az: 1.05, fov: 30, look: [0, 0, 0] },
    pocket: { r: 98, el: .62, az: .55, fov: 26, look: [0, 0, 0] },
  };
  const cur = { r: 60, el: .5, az: .62, fov: 26, lx: 0 };

  let last = performance.now(), t0 = last, raf = 0, running = false;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  function frame(now) {
    const dt = Math.min(.05, (now - last) / 1000); last = now;
    const k = reduce.matches ? 1 : 1 - Math.pow(.002, dt);
    shown += (pages - shown) * k; if (Math.abs(pages - shown) < .01) shown = pages;
    layout(shown * PAGE);

    const v = views[state.mode];
    cur.r += (v.r - cur.r) * k; cur.el += (v.el - cur.el) * k; cur.fov += (v.fov - cur.fov) * k; cur.lx += (v.look[0] - cur.lx) * k;
    let az = v.az + state.orbit;
    if (state.drift && !reduce.matches) az += Math.sin((now - t0) / 9000) * .05;
    az += state.px * .08; const el = cur.el + state.py * .04;
    camera.position.set(Math.sin(az) * Math.cos(el) * cur.r, Math.sin(el) * cur.r, Math.cos(az) * Math.cos(el) * cur.r);
    camera.fov = cur.fov; camera.lookAt(cur.lx, .5, 0); camera.updateProjectionMatrix();

    // light: 0 = early morning, cool and low from the left; 1 = night lamp, warm and close
    const L = state.light, a = -2.3 + L * 1.6;
    key.position.set(Math.cos(a) * 40, 22 + 20 * Math.sin(L * Math.PI), Math.sin(a) * 40);
    key.color.copy(COOL).lerp(WARM, L);
    key.intensity = 1.6 + Math.sin(L * Math.PI) * 1.2;
    renderer.render(scene, camera);
    if (running) raf = requestAnimationFrame(frame);
  }
  function start() { if (!running) { running = true; last = performance.now(); raf = requestAnimationFrame(frame); } }
  function stop() { running = false; cancelAnimationFrame(raf); }
  function snap() { shown = pages; frame(performance.now()); }

  return { el, state, setTitle, setPages, setMarker, resize, start, stop, snap, renderer };
}
