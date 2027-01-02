// The Story Print: an engraved steel plate made from the script itself.
// Each scene is a spoke; each line of the scene a hairline cut, as long as its words; dialogue ends in a punched dot.
// Characters run as tracks around the rim, cut where they appear. Unwritten scenes are a faint scribe line.
// Today's scene is inlaid in orange enamel. One low raking light: the grooves read only because light and shadow agree.
import * as THREE from './lib/three.module.min.js';
import { RoomEnvironment } from './lib/RoomEnvironment.js';

const PW = 1536, PH = 1980, U = 1.5;                       // plate canvas, px
export function createPrint(host) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = .9;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  host.append(renderer.domElement);
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .35;
  const camera = new THREE.PerspectiveCamera(22, 1, 1, 400);
  const key = new THREE.DirectionalLight(0xFFF3E4, 3.2); key.castShadow = true; key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -20, right: 20, top: 20, bottom: -20, near: 1, far: 120 }); key.shadow.bias = -.0005; scene.add(key, key.target);
  scene.add(new THREE.HemisphereLight(0xffffff, 0x9a9a96, .25));

  const W = 16, H = W * PH / PW, T = .35;
  const cnv = () => { const c = document.createElement('canvas'); c.width = PW; c.height = PH; return c; };
  const height = cnv();
  const tex = c => { const t = new THREE.CanvasTexture(c); t.anisotropy = renderer.capabilities.getMaxAnisotropy(); return t; };
  // two engravings: the one on the plate, and the one being cut. A change never swaps in one frame: a graver arm sweeps round the plate
  // in scene order and the new cuts appear behind it, a hot line at its edge.
  const SETS = [0, 1].map(() => { const colour = cnv(), rough = cnv(), normal = cnv(), map = tex(colour); map.colorSpace = THREE.SRGBColorSpace; return { colour, rough, normal, map, nmap: tex(normal), rmap: tex(rough) }; });
  let colour = SETS[0].colour, rough = SETS[0].rough, normal = SETS[0].normal;
  const U_ = { mapB: { value: SETS[1].map }, normalMapB: { value: SETS[1].nmap }, roughnessMapB: { value: SETS[1].rmap }, uDay: { value: 2 }, uHeat: { value: 0 }, uCast: { value: new Array(8).fill(1) } };
  const face = new THREE.MeshStandardMaterial({ map: SETS[0].map, normalMap: SETS[0].nmap, normalScale: new THREE.Vector2(1.4, 1.4), roughnessMap: SETS[0].rmap, metalness: .92, roughness: 1 });
  face.onBeforeCompile = sh => { Object.assign(sh.uniforms, U_);
    const W_ = `uniform sampler2D mapB; uniform sampler2D normalMapB; uniform sampler2D roughnessMapB; uniform float uDay; uniform float uHeat; uniform float uCast[8];
      float sweepW(vec2 uv, out float glow) { vec2 d = vec2(uv.x * ${PW}.0 - ${512 * U}.0, (1.0 - uv.y) * ${PH}.0 - ${560 * U}.0); float r = length(d) / ${U.toFixed(2)};
        float rel = mod(atan(d.y, d.x) + 1.5707963, 6.2831853) / 6.2831853; float inside = step(40.0, r) * (1.0 - step(500.0, r));
        float w = inside * smoothstep(uDay - .004, uDay + .004, rel);                        // past the day: the plate as it was, uncut
        float tk = floor((r - 434.5) / 11.0); if (tk >= 0.0 && tk < 8.0) { int ti = int(tk); w = max(w, 1.0 - uCast[ti]); }   // a track not shown is filled back in
        glow = inside * exp(-abs(rel - uDay) * 700.0) * uHeat * smoothstep(60.0, 90.0, r) * (1.0 - smoothstep(470.0, 490.0, r));
        return w; }\n`;
    sh.fragmentShader = sh.fragmentShader.replace('void main() {', W_ + 'void main() { float gGlow = 0.0; float gW = sweepW(vMapUv, gGlow);')
      .replace('#include <map_fragment>', THREE.ShaderChunk.map_fragment.replace('vec4 sampledDiffuseColor = texture2D( map, vMapUv );', 'vec4 sampledDiffuseColor = mix(texture2D( map, vMapUv ), texture2D( mapB, vMapUv ), gW);'))
      .replace('#include <normal_fragment_maps>', THREE.ShaderChunk.normal_fragment_maps.replace('vec3 mapN = texture2D( normalMap, vNormalMapUv ).xyz * 2.0 - 1.0;', 'vec3 mapN = mix(texture2D( normalMap, vNormalMapUv ).xyz, texture2D( normalMapB, vNormalMapUv ).xyz, gW) * 2.0 - 1.0;'))
      .replace('#include <roughnessmap_fragment>', THREE.ShaderChunk.roughnessmap_fragment.replace('vec4 texelRoughness = texture2D( roughnessMap, vRoughnessMapUv );', 'vec4 texelRoughness = mix(texture2D( roughnessMap, vRoughnessMapUv ), texture2D( roughnessMapB, vRoughnessMapUv ), gW);'))
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vec3(1.0, .36, .12) * gGlow * 1.7;'); };
  const side = new THREE.MeshStandardMaterial({ color: 0xBFC0BC, metalness: .95, roughness: .32 });
  const plate = new THREE.Mesh(new THREE.BoxGeometry(W, T, H), [side, side, face, side, side, side]);
  plate.castShadow = true; plate.receiveShadow = true; plate.position.y = T / 2 + .25; scene.add(plate);
  // standoffs and screws: the plate is mounted, not floating
  const steel = new THREE.MeshStandardMaterial({ color: 0xcfd0cc, metalness: 1, roughness: .25 });
  const head = new THREE.CylinderGeometry(.34, .34, .12, 40);
  [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(([sx, sz]) => { const s = new THREE.Mesh(head, steel); s.position.set(sx * (W / 2 - .65), T + .25 + .06, sz * (H / 2 - .65)); s.castShadow = true; scene.add(s);
    const slot = new THREE.Mesh(new THREE.BoxGeometry(.5, .02, .06), new THREE.MeshStandardMaterial({ color: 0x222222, roughness: .8 })); slot.position.copy(s.position); slot.position.y += .065; slot.rotation.y = sx * sz * .7; scene.add(slot); });
  const ov = document.createElement('canvas'); ov.width = 1024; ov.height = 1320; const ovt = new THREE.CanvasTexture(ov); ovt.colorSpace = THREE.SRGBColorSpace;
  const over = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: ovt, transparent: true, depthWrite: false, toneMapped: false }));
  over.rotation.x = -Math.PI / 2; over.position.y = T + .25 + .004; scene.add(over);
  let geo = null;                                                     // layout of the last engraving, for picking and the overlay
  let lastArgs = [null, []], hov = -1;
  var pokeT = 0; function poke() { pokeT = performance.now(); }
  function hover(i) { if (i === hov) return; hov = i; select(...lastArgs); }
  function select(f, marks = []) { poke();                                    // f: fractional scene index, eased by the caller; marks: scenes to stand out
    lastArgs = [f, marks]; const o = ov.getContext('2d'); o.clearRect(0, 0, 1024, 1320); if (!geo || f == null) { ovt.needsUpdate = true; return; }
    if (hov >= 0 && hov < geo.n) { const b0 = geo.A0 + geo.cum[hov] / geo.tot * geo.SPAN, b1 = geo.A0 + geo.cum[hov + 1] / geo.tot * geo.SPAN;
      o.fillStyle = 'rgba(255,255,255,.1)'; o.beginPath(); o.arc(512, 560, 488, b0, b1); o.arc(512, 560, 66, b1, b0, true); o.closePath(); o.fill(); o.strokeStyle = 'rgba(255,255,255,.55)'; o.lineWidth = 2; o.beginPath(); o.arc(512, 560, 496, b0, b1); o.stroke(); }
    marks.forEach(m => { const [i, a] = Array.isArray(m) ? m : [m, 1], b0 = geo.A0 + geo.cum[i] / geo.tot * geo.SPAN, b1 = geo.A0 + geo.cum[i + 1] / geo.tot * geo.SPAN, rr = 66 + (430 - 66) * (.35 + .65 * a);
      o.fillStyle = `rgba(255,255,255,${(.13 * a).toFixed(3)})`; o.beginPath(); o.arc(512, 560, rr, b0, b1); o.arc(512, 560, 66, b1, b0, true); o.closePath(); o.fill();
      o.strokeStyle = `rgba(255,255,255,${(.85 * a).toFixed(3)})`; o.lineWidth = 4; o.beginPath(); o.arc(512, 560, 470, b0 + .003, b1 - .003); o.stroke(); });
    const i = Math.max(0, Math.min(geo.n - 1, Math.floor(f))), fr = f - i, st = k => geo.A0 + geo.cum[Math.min(geo.n, k)] / geo.tot * geo.SPAN;
    const a0 = st(i) + (st(i + 1) - st(i)) * fr, a1 = st(i + 1) + (st(i + 2) - st(i + 1)) * fr;
    o.fillStyle = 'rgba(255,255,255,.07)'; o.beginPath(); o.arc(512, 560, 488, a0, a1); o.arc(512, 560, 66, a1, a0, true); o.closePath(); o.fill();
    o.strokeStyle = 'rgba(255,255,255,.95)'; o.lineWidth = 3; o.lineCap = 'round';
    o.beginPath(); o.arc(512, 560, 488, a0, a1); o.stroke(); o.beginPath(); o.arc(512, 560, 66, a0, a1); o.stroke();
    o.setLineDash([2, 4]); [a0, a1].forEach(a => { o.beginPath(); o.moveTo(512 + Math.cos(a) * 66, 560 + Math.sin(a) * 66); o.lineTo(512 + Math.cos(a) * 488, 560 + Math.sin(a) * 488); o.stroke(); }); o.setLineDash([]);
    const am = (a0 + a1) / 2; o.fillStyle = 'rgba(255,255,255,.95)'; o.font = '400 34px "Instrument Serif"'; o.textAlign = 'center'; o.textBaseline = 'middle'; o.fillText(String(Math.round(f) + 1), 512 + Math.cos(am) * 508, 560 + Math.sin(am) * 515);
    ovt.needsUpdate = true;
  }
  const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
  function pick(cx, cy) {                                              // screen point → scene index, or -1
    const r = renderer.domElement.getBoundingClientRect(); v2.set((cx - r.left) / r.width * 2 - 1, -(cy - r.top) / r.height * 2 + 1); ray.setFromCamera(v2, camera);
    const hit = ray.intersectObject(over)[0]; if (!hit || !geo) return -1; const x = hit.uv.x * 1024 - 512, y = (1 - hit.uv.y) * 1320 - 560, rr = Math.hypot(x, y);
    if (rr < 60 || rr > 500) return -1; let a = Math.atan2(y, x); while (a < geo.A0) a += Math.PI * 2; const q = (a - geo.A0) / geo.SPAN * geo.tot;
    if (q > geo.tot) return -1; let i = 0; while (i < geo.n - 1 && geo.cum[i + 1] <= q) i++; return i;
  }
  const bed = new THREE.Mesh(new THREE.PlaneGeometry(80, 80), new THREE.ShadowMaterial({ opacity: .28 })); bed.rotation.x = -Math.PI / 2; bed.receiveShadow = true; scene.add(bed);

  function engrave(data) { poke(); cut(SETS[1], { ...data, written: 0, in: () => false, rev: () => false }); cut(SETS[0], data); geo.written = data.written; }
  function cut(S2, data) {
    colour = S2.colour; rough = S2.rough; normal = S2.normal;
    const h = height.getContext('2d'), c = colour.getContext('2d'), r = rough.getContext('2d');
    h.fillStyle = '#fff'; h.fillRect(0, 0, PW, PH); h.save(); h.scale(U, U);
    const cx = 512, cy = 560, inlay = [];
    const groove = (w, depth = 1) => { h.strokeStyle = `rgb(${255 - 215 * depth},${255 - 215 * depth},${255 - 215 * depth})`; h.lineWidth = w; h.lineCap = 'round'; };
    const line = (a, r0, r1, w, d) => { groove(w, d); h.beginPath(); h.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); h.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); h.stroke(); };
    const dot = (a, rr, s, d) => { h.fillStyle = `rgb(${255 - 215 * d},${255 - 215 * d},${255 - 215 * d})`; h.beginPath(); h.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, s, 0, 7); h.fill(); };
    // centre: two rings and the act ticks
    groove(3, .8); h.beginPath(); h.arc(cx, cy, 58, 0, 7); h.stroke(); groove(1.4, .6); h.beginPath(); h.arc(cx, cy, 44, 0, 7); h.stroke();
    const tot = data.len.reduce((a, b) => a + b, 0), A0 = -Math.PI / 2, SPAN = Math.PI * 2 * .94;
    const cum = [0]; data.len.forEach(L => cum.push(cum[cum.length - 1] + L)); geo = { A0, SPAN, tot, cum, n: data.len.length };
    let acc = 0;
    data.len.forEach((L, i) => {
      const a0 = A0 + acc / tot * SPAN, a1 = A0 + (acc + L) / tot * SPAN, am = (a0 + a1) / 2; acc += L;
      const written = i < data.written, here = i === data.written - 1;
      if (data.acts.includes(i)) { line(a0 - .012, 64, 470, 1.2, .45); }
      if (!written) { line(am, 74, 150, 1, .28); dot(am, 154, 1.6, .3); return; }
      line(am, 70, 128, here ? 3.4 : 2.6, 1);                                   // the stem
      const lines = data.lines(i), n = lines.length;
      lines.forEach(([kind, words], j) => {                                     // one hairline per line of the scene
        const a = a0 + (a1 - a0) * (.12 + .76 * (n === 1 ? .5 : j / (n - 1)));
        const r0 = 136, r1 = r0 + 18 + words * (kind === 'dial' ? 5.2 : 3.6);
        line(am + (a - am) * .25, 128, r0, 1, .8);
        line(a, r0, Math.min(r1, 408), kind === 'dial' ? 1.5 : 2.1, kind === 'dial' ? .8 : 1);
        if (kind === 'dial') dot(a, Math.min(r1, 408) + 5, 3, 1);
        if (here) inlay.push([a, r0, Math.min(r1, 408), kind]);
      });
      if (data.rev(i)) { for (let k = 0; k < 6; k++) dot(a0 + (a1 - a0) * (k + .5) / 6, 420, 1.5, .9); }
      data.cast.forEach((who, t) => { if (data.in(i, t)) { groove(2.2, .9); h.beginPath(); h.arc(cx, cy, 440 + t * 11, a0 + .004, a1 - .004); h.stroke(); } });
    });
    data.cast.forEach((_, t) => { groove(.7, .35); h.beginPath(); h.arc(cx, cy, 440 + t * 11, A0, A0 + SPAN); h.stroke(); });
    data.cast.forEach((who, t) => { h.save(); h.translate(cx, cy); h.rotate(A0 + SPAN + .014); h.fillStyle = 'rgb(150,150,150)'; h.font = '400 9px "DM Sans"'; h.fillText(who.toLowerCase(), 434 + t * 11, 3); h.restore(); });
    h.restore();
    // soften the cut edges a touch, as a real graver leaves them
    const tmp = document.createElement('canvas'); tmp.width = PW; tmp.height = PH; const t2 = tmp.getContext('2d'); t2.filter = 'blur(1px)'; t2.drawImage(height, 0, 0); h.clearRect(0, 0, PW, PH); h.drawImage(tmp, 0, 0);
    h.save(); h.scale(U, U); const cx2 = 512;
    // the maker's marks, engraved
    h.fillStyle = 'rgb(125,125,125)'; h.textAlign = 'center';
    h.font = '400 64px "Instrument Serif"'; h.fillText(data.title, cx2, 1130);
    h.fillStyle = 'rgb(165,165,165)'; h.font = '400 21px "DM Sans"'; h.fillText(data.sub, cx2, 1172);
    h.textAlign = 'left'; h.font = '400 18px "DM Sans"'; h.fillText(data.left, 60, 1262); h.textAlign = 'right'; h.fillText(data.right, 964, 1262);
    groove(1.2, .5); h.beginPath(); h.moveTo(60, 1222); h.lineTo(964, 1222); h.stroke();
    h.restore();

    // colour: brushed steel, grooves darker; today's cuts filled with enamel
    const hd = h.getImageData(0, 0, PW, PH).data, cimg = c.createImageData(PW, PH), rimg = r.createImageData(PW, PH), nimg = normal.getContext('2d').createImageData(PW, PH);
    const rowNoise = new Float32Array(PH); for (let y = 0; y < PH; y++) rowNoise[y] = (Math.random() - .5);
    for (let y = 0; y < PH; y++) for (let x = 0; x < PW; x++) {
      const i = (y * PW + x) * 4, v = hd[i] / 255, brush = rowNoise[y] * 18 + (Math.random() - .5) * 8;
      const base = 178 + brush, g = base * (.42 + .58 * v);
      cimg.data[i] = g; cimg.data[i + 1] = g; cimg.data[i + 2] = g * .985; cimg.data[i + 3] = 255;
      const ro = 92 + rowNoise[y] * 40 + (1 - v) * 110; rimg.data[i] = rimg.data[i + 1] = rimg.data[i + 2] = ro; rimg.data[i + 3] = 255;
      const xl = hd[(y * PW + Math.max(0, x - 1)) * 4] / 255, xr = hd[(y * PW + Math.min(PW - 1, x + 1)) * 4] / 255;
      const yu = hd[(Math.max(0, y - 1) * PW + x) * 4] / 255, yd = hd[(Math.min(PH - 1, y + 1) * PW + x) * 4] / 255;
      let nx = (xl - xr) * 2.4, ny = (yu - yd) * 2.4, nz = 1; const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
      nimg.data[i] = (nx * .5 + .5) * 255; nimg.data[i + 1] = (ny * .5 + .5) * 255; nimg.data[i + 2] = (nz * .5 + .5) * 255; nimg.data[i + 3] = 255;
    }
    c.putImageData(cimg, 0, 0); r.putImageData(rimg, 0, 0); normal.getContext('2d').putImageData(nimg, 0, 0); c.save(); c.scale(U, U); r.save(); r.scale(U, U);
    c.fillStyle = '#26262a'; c.textAlign = 'center'; c.font = '400 64px "Instrument Serif"'; c.fillText(data.title, 512, 1130);
    c.fillStyle = '#3a3a3e'; c.font = '500 21px "DM Sans"'; c.fillText(data.sub, 512, 1172);
    c.font = '500 18px "DM Sans"'; c.textAlign = 'left'; c.fillText(data.left, 60, 1262); c.textAlign = 'right'; c.fillText(data.right, 964, 1262);
    data.cast.forEach((who, t) => { c.save(); c.translate(cx, cy); c.rotate(A0 + SPAN + .014); c.fillStyle = '#3a3a3e'; c.font = '500 9px "DM Sans"'; c.textAlign = 'left'; c.fillText(who.toLowerCase(), 434 + t * 11, 3); c.restore(); });
    c.strokeStyle = '#E8531E'; c.fillStyle = '#E8531E'; c.lineCap = 'round';
    inlay.forEach(([a, r0, r1, kind]) => { c.lineWidth = kind === 'dial' ? 1.6 : 2.2; c.beginPath(); c.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); c.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); c.stroke(); if (kind === 'dial') { c.beginPath(); c.arc(cx + Math.cos(a) * (r1 + 5), cy + Math.sin(a) * (r1 + 5), 3, 0, 7); c.fill(); } });
    r.strokeStyle = '#d8d8d8'; r.lineWidth = 3; inlay.forEach(([a, r0, r1]) => { r.beginPath(); r.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0); r.lineTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1); r.stroke(); });
    c.restore(); r.restore(); S2.map.needsUpdate = S2.nmap.needsUpdate = S2.rmap.needsUpdate = true;
  }

  const state = { light: .35, power: 0 };
  let dayT = 1e9, dayF = 1e9, castT = -1;   // the day dial's scene count, followed continuously; the one cast track shown (-1: all)
  const frac = w => { if (!geo) return 2; const i = Math.max(0, Math.min(geo.n, Math.floor(w))), f = w - i, c = geo.cum[i] + (i < geo.n ? (geo.cum[i + 1] - geo.cum[i]) * f : 0); return c / geo.tot * geo.SPAN / (Math.PI * 2); };
  const setDay = w => { dayT = w; if (dayF > 1e8) dayF = geo ? geo.n : w; }, setCast = t => { castT = t; };
  function resize() { poke(); const r = host.getBoundingClientRect(); renderer.setSize(r.width, r.height, false); camera.aspect = r.width / r.height; camera.updateProjectionMatrix();
    const th = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)); const d = Math.max((H / 2 + .9) / th, (W / 2 + .9) / th / camera.aspect); camera.position.set(0, d * .985, d * .17); camera.lookAt(0, 0, .2); base.copy(camera.position); }
  const base = new THREE.Vector3(), lean = { x: 0, y: 0, tx: 0, ty: 0 };
  const tilt = (x, y) => { lean.tx = x; lean.ty = y; };   // -1..1 across the plate; the camera moves a little, so the raking light slides over the grooves
  new ResizeObserver(resize).observe(host);
  let raf = 0, lastF = 0, lastPow = -1, lastLight = -1, idleN = 0; const t0 = performance.now(); 
  function frame(now) {
    const dt = Math.min(.05, (now - (lastF || now)) / 1000); lastF = now; const k = 1 - Math.exp(-dt * 5.5), dd = dayT - dayF; dayF += dd * k; U_.uDay.value = dayF >= geo?.n - .001 ? 2 : frac(dayF); U_.uHeat.value += (Math.min(1, Math.abs(dd) * 1.6) - U_.uHeat.value) * (1 - Math.exp(-dt * 8));
    lean.x += (lean.tx - lean.x) * (1 - Math.exp(-dt * 5)); lean.y += (lean.ty - lean.y) * (1 - Math.exp(-dt * 5)); if (base.y) { camera.position.set(base.x + lean.x * base.y * .035, base.y, base.z + lean.y * base.y * .03); camera.lookAt(0, 0, .2); }
    const cw = U_.uCast.value; for (let t = 0; t < 8; t++) cw[t] += ((castT < 0 || castT === t ? 1 : 0) - cw[t]) * (1 - Math.exp(-dt * (3.5 + t * .8)));
    const a = -2.6 + state.light * 2.2 + Math.sin((now - t0) / 7000) * .03;                  // the light swings across the plate; it stays low, raking
    key.position.set(Math.cos(a) * 40, 9 + state.light * 4, Math.sin(a) * 40 * .6 - 8); key.intensity = (2.6 + state.light) * state.power; scene.environmentIntensity = .35 * (.12 + .88 * state.power);
    const moving = Math.abs(dd) > 1e-3 || Math.abs(lean.tx - lean.x) + Math.abs(lean.ty - lean.y) > 1e-3 || U_.uHeat.value > .01 || cw.some((w, t) => Math.abs((castT < 0 || castT === t ? 1 : 0) - w) > .002) || Math.abs(state.power - lastPow) > .002 || state.light !== lastLight || now - pokeT < 900;
    lastPow = state.power; lastLight = state.light; if (moving || ++idleN % 6 === 0) renderer.render(scene, camera); if (raf) raf = requestAnimationFrame(frame);
  }
  resize();
  const start = () => { if (!raf) raf = requestAnimationFrame(frame); }, stop = () => { cancelAnimationFrame(raf); raf = 0; };
  start();
  const once = () => { if (!raf) frame(performance.now()); };   // one frame while asleep, for the room's picture of the atlas
  const quality = d => { renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5, d)); resize(); };
  return { quality, engrave, select, pick, state, resize, start, stop, once, setDay, setCast, tilt, hover, el: renderer.domElement };
}
