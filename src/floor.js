// The floor: a scale model where every object is a real number.
import {
  WebGLRenderer, Scene, PerspectiveCamera, Color, Fog, HemisphereLight, DirectionalLight, PointLight,
  Mesh, InstancedMesh, Group, BoxGeometry, CylinderGeometry, SphereGeometry, ExtrudeGeometry, PlaneGeometry,
  EdgesGeometry, LineSegments, LineBasicMaterial, MeshLambertMaterial, MeshBasicMaterial, CanvasTexture,
  Shape, Object3D, Vector3, Raycaster, Vector2, PCFShadowMap, SRGBColorSpace
} from 'three';

const C = {
  day: 0xc3cfce, dusk: 0x24324a, slab: 0xa3b5b3, plinth: 0xdbe2e0, white: 0xfbfbf8, belt: 0x4b5b59, roller: 0x6d7e7b,
  heat: 0xd9441f, lamp: 0xf5be3b, off: 0x78878a, ink: 0x1d2b29, idle: 0xaebbb8, dark: 0x4a5860, blue: 0x2f5f8f
};
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const ease = (t) => t * t * (3 - 2 * t);
let seed = 7;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// Centre of each station, half-size to frame, and the viewing angle.
const STOPS = {
  overview: { at: [0, 0, 1], w: 31, h: 17, az: 0.5, el: 0.66 },
  queue: { at: [-15, 1.4, -10.5], w: 6.6, h: 4.6, az: 0.42, el: 0.5 },
  payroll: { at: [0, 3.1, -11], w: 7.2, h: 4.4, az: -0.2, el: 0.26 },
  hours: { at: [15, 2.0, -10.5], w: 6.6, h: 4.2, az: 0.36, el: 0.34 },
  catering: { at: [15.5, 1.8, 11.5], w: 6.4, h: 4.6, az: -0.45, el: 0.48 },
  launches: { at: [-7.5, 1.6, 11.5], w: 15.6, h: 6.4, az: 0.3, el: 0.42 },
  career: { at: [34, 3, 3], w: 7.6, h: 5.2, az: 0.34, el: 0.4 },
  contact: { at: [-6.5, 1.2, 10], w: 17, h: 9, az: -0.42, el: 0.36 }
};

export function createFloor({ canvas, reduced, frame }) {
  const small = Math.min(innerWidth, innerHeight) < 600;
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  const scene = new Scene();
  scene.background = new Color(C.day);
  scene.fog = new Fog(C.day, 90, 230);
  const camera = new PerspectiveCamera(24, 1, 1, 400);

  const sky = new HemisphereLight(0xffffff, 0x8fa19e, 1.75);
  const sun = new DirectionalLight(0xfff1dc, 2.0);
  sun.position.set(-26, 42, 24);
  sun.castShadow = true;
  sun.shadow.mapSize.set(small ? 1024 : 2048, small ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -38, right: 38, top: 34, bottom: -34, near: 5, far: 110 });
  sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.04;
  scene.add(sky, sun);
  const glow = [-17, -7.5, 2].map((x) => { const l = new PointLight(0xffb64d, 0, 26, 1.6); l.position.set(x, 4.6, 18); scene.add(l); return l; });

  const lam = (color, o = {}) => new MeshLambertMaterial({ color, ...o });
  const box = (w, h, d, mat, x = 0, y = 0, z = 0, parent = scene) => {
    const m = new Mesh(new BoxGeometry(w, h, d), mat);
    m.position.set(x, y + h / 2, z); m.castShadow = m.receiveShadow = true; parent.add(m); return m;
  };
  const inst = (geo, mat, n, parent = scene, shadow = true) => {
    const m = new InstancedMesh(geo, mat, n);
    m.castShadow = m.receiveShadow = shadow; m.frustumCulled = false; parent.add(m); return m;
  };
  const o = new Object3D(), col = new Color(), col2 = new Color();
  const put = (m, i, x, y, z, s = 1, rx = 0, ry = 0, rz = 0) => {
    o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(Math.max(s, 0.0001)); o.updateMatrix(); m.setMatrixAt(i, o.matrix);
  };
  const sign = (text, w, h, bg = '#1d2b29', fg = '#fff') => {
    const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w);
    const g = c.getContext('2d'); g.fillStyle = bg; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = fg; g.font = `700 ${c.height * 0.68}px "Barlow Condensed", "Arial Narrow", sans-serif`;
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, c.height * 0.54, 480);
    const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 4;
    return new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ map: t }));
  };

  // Base and the U-shaped line the ticket travels
  box(54, 1.4, 45, lam(C.slab), 0.5, -1.4, 1);
  const L = -23, R = 20.5, Z = 4;
  const arcLen = Math.PI * Z, straight = R - L, total = straight * 2 + arcLen;
  const onLine = (u) => {
    const d = clamp(u) * total;
    if (d < straight) return [L + d, -Z, 0];
    if (d < straight + arcLen) { const a = -Math.PI / 2 + (d - straight) / Z; return [R + Math.cos(a) * Z, Math.sin(a) * Z, -(a + Math.PI / 2)]; }
    return [R - (d - straight - arcLen), Z, Math.PI];
  };
  const ring = (hw, depth, mat, y) => {
    const s = new Shape();
    s.moveTo(L, -Z - hw); s.lineTo(R, -Z - hw); s.absarc(R, 0, Z + hw, -Math.PI / 2, Math.PI / 2, false);
    s.lineTo(L, Z + hw); s.lineTo(L, Z - hw); s.lineTo(R, Z - hw); s.absarc(R, 0, Z - hw, Math.PI / 2, -Math.PI / 2, true);
    s.lineTo(L, -Z + hw); s.closePath();
    const m = new Mesh(new ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 28 }), mat);
    m.rotation.x = Math.PI / 2; m.position.y = y; m.castShadow = m.receiveShadow = true; scene.add(m);
  };
  ring(1.35, 0.5, lam(C.plinth), 0.5);
  ring(1.05, 0.12, lam(C.belt), 0.62);
  const rollers = inst(new BoxGeometry(0.12, 0.05, 2.0), lam(C.roller), 130, scene, false);
  for (let i = 0; i < 130; i++) { const [x, z, a] = onLine((i + 0.5) / 130); put(rollers, i, x, 0.64, z, 1, 0, a, 0); }

  // The ticket
  const slip = new Group();
  box(1.5, 0.22, 0.9, lam(C.ink), 0, 0.62, 0, slip);
  const face = document.createElement('canvas'); face.width = 256; face.height = 352;
  { const g = face.getContext('2d'); g.fillStyle = '#fcfcfa'; g.fillRect(0, 0, 256, 352); g.fillStyle = '#c93517'; g.fillRect(0, 0, 256, 54);
    g.fillStyle = '#15211f'; g.fillRect(28, 88, 150, 26); g.fillStyle = '#9fadaa'; [142, 170, 198, 226].forEach((y, i) => g.fillRect(28, y, [200, 184, 200, 120][i], 10)); g.fillStyle = '#15211f'; g.fillRect(28, 272, 96, 40); }
  const ft = new CanvasTexture(face); ft.colorSpace = SRGBColorSpace;
  const card = new Mesh(new BoxGeometry(1.7, 2.34, 0.08), [0, 0, 0, 0, 1, 1].map((f) => f ? new MeshLambertMaterial({ map: ft }) : lam(C.white)));
  card.position.y = 2.0; card.rotation.x = -0.12; card.castShadow = true; slip.add(card); scene.add(slip);

  const plinth = (k, w, d) => { const s = STOPS[k].at; box(w, 0.4, d, lam(C.plinth), s[0], 0, s[2]); return s; };

  // Queue: 320 blocks, 208 after
  const [qx, , qz] = plinth('queue', 12.4, 8.6);
  const N = 320, KEEP = 208, S = 0.62;
  const blocks = inst(new BoxGeometry(S, S, S), lam(0xffffff), N);
  const heap = [], neat = [];
  for (let i = 0, layer = 0, left = 0, r = 0; i < N; i++) {
    if (!left) { left = [96, 78, 58, 42, 27, 13, 6][layer]; r = 4.3 - layer * 0.62; layer++; }
    left--; const a = rnd() * 6.283, q = Math.sqrt(rnd()) * r;
    heap.push([qx + Math.cos(a) * q * 1.22, 0.72 + (layer - 1) * 0.52 + rnd() * 0.12, qz + Math.sin(a) * q * 0.84, rnd() * 0.7, rnd() * 3, rnd() * 0.7]);
    neat.push(i < KEEP
      ? [qx - 4.56 + (i % 13) * 0.76, 0.4 + S / 2 + Math.floor(i / 52) * (S + 0.03), qz + 1.9 - (Math.floor(i / 13) % 4) * 1.24]
      : [qx - 5 + ((i - KEEP) % 14) * 0.77, 0.9, -Z + (rnd() - 0.5)]);
  }
  const heat = Array.from({ length: N }, () => new Color([0xd9441f, 0xe2622f, 0xc93517, 0xef9d3a][Math.floor(rnd() * 4)]));
  const calm = new Color(C.white);
  const order = heap.map((_, i) => i).sort(() => rnd() - 0.5);
  function drawQueue(v) {
    for (let i = 0; i < N; i++) {
      const t = ease(clamp(v * 1.9 - (order[i] / N) * 0.9)), h = heap[i], n = neat[i];
      put(blocks, i, mix(h[0], n[0], t), mix(h[1], n[1], t) + Math.sin(t * Math.PI) * 2.2, mix(h[2], n[2], t),
        i < KEEP ? 1 : 1 - t, h[3] * (1 - t), h[4] * (1 - t), h[5] * (1 - t));
      blocks.setColorAt(i, col.copy(heat[i]).lerp(calm, t));
    }
    blocks.instanceMatrix.needsUpdate = true; blocks.instanceColor.needsUpdate = true;
  }

  // Payroll: 19 clocks, 20 lamps
  const [px, , pz] = plinth('payroll', 14, 5);
  box(13.4, 5.5, 0.5, lam(C.dark), px, 0.4, pz - 0.6);
  const rim = inst(new CylinderGeometry(0.6, 0.6, 0.3, 28), lam(0xffffff), 19);
  const dial = inst(new CylinderGeometry(0.48, 0.48, 0.32, 28), lam(C.white), 19);
  const hand = inst(new BoxGeometry(0.08, 0.38, 0.05).translate(0, 0.17, 0), lam(C.ink), 19, scene, false);
  const hour = inst(new BoxGeometry(0.1, 0.25, 0.05).translate(0, 0.11, 0), lam(C.ink), 19, scene, false);
  const clocks = Array.from({ length: 19 }, (_, i) => {
    const back = i < 10; return { x: px + (back ? (i - 4.5) : (i - 10 - 4)) * 1.3, y: back ? 3.55 : 1.85, a: rnd() * 6.283, b: rnd() * 6.283 };
  });
  clocks.forEach((c, i) => { put(rim, i, c.x, c.y, pz - 0.25, 1, Math.PI / 2); put(dial, i, c.x, c.y, pz - 0.22, 1, Math.PI / 2); });
  const lamps = inst(new SphereGeometry(0.21, 16, 12), new MeshBasicMaterial({ color: 0xffffff }), 20, scene, false);
  for (let i = 0; i < 20; i++) put(lamps, i, px - 6.08 + i * 0.64, 5.15, pz - 0.28);
  function drawPayroll(v) {
    const t = ease(v);
    clocks.forEach((c, i) => {
      const spin = -t * 6.283 * 2;
      put(hand, i, c.x, c.y, pz - 0.03, 1, 0, 0, c.a + spin); put(hour, i, c.x, c.y, pz - 0.03, 1, 0, 0, c.b + spin / 12);
      rim.setColorAt(i, col.set(C.heat).lerp(col2.set(0x9fb0ae), clamp(t * 3 - (i / 19) * 2)));
    });
    for (let i = 0; i < 20; i++) {
      const before = i < 10 ? 1 : i < 12 ? 0.45 : 0, after = i < 19 ? 1 : 0;
      lamps.setColorAt(i, col.set(0x2f3b43).lerp(col2.set(C.lamp), mix(before, after, clamp(t * 4 - (i / 20) * 3))));
    }
    [hand, hour].forEach((m) => { m.instanceMatrix.needsUpdate = true; });
    rim.instanceColor.needsUpdate = true; lamps.instanceColor.needsUpdate = true;
  }

  // Hours: one slab each
  const [hx, , hz] = plinth('hours', 12.4, 6);
  const towers = [{ x: hx - 3, name: 'Menu build', before: [6, 7], after: [2, 4] }, { x: hx + 3, name: 'Approvals', before: [5, 5], after: [1, 3] }];
  towers.forEach((t) => {
    t.slabs = Array.from({ length: t.before[1] }, (_, i) => {
      const m = box(4, 0.5, 3, lam(C.heat, { transparent: true }), t.x, 0.4 + i * 0.62, hz - 0.3); m.userData.y = m.position.y; return m;
    });
    const s = sign(t.name, 4, 0.8); s.position.set(t.x, 0.9, hz + 2.3); s.rotation.x = -0.35; scene.add(s);
  });
  function drawHours(v) {
    towers.forEach((t) => t.slabs.forEach((m, i) => {
      const k = ease(clamp(v * 2 - (1 - i / t.slabs.length)));
      const alpha = ([solid, max]) => (i < solid ? 1 : i < max ? 0.34 : 0);
      const a = mix(alpha(t.before), alpha(t.after), k), gone = i >= t.after[1];
      m.material.opacity = a; m.visible = a > 0.02; m.castShadow = a > 0.6;
      m.position.y = m.userData.y + (gone ? k * 2.4 : 0);
      m.material.color.set(C.heat).lerp(col2.set(C.blue), k);
    }));
  }

  // Catering: a wireframe, because it isn't built yet
  const [cx, , cz] = plinth('catering', 12, 9.5);
  box(11, 0.06, 8.5, lam(C.blue), cx, 0.4, cz);
  const gridG = []; for (let i = -5; i <= 5; i++) gridG.push(cx + i, 0.48, cz - 4.1, cx + i, 0.48, cz + 4.1); for (let i = -4; i <= 4; i++) gridG.push(cx - 5.4, 0.48, cz + i, cx + 5.4, 0.48, cz + i);
  { const g = new PlaneGeometry(1, 1); g.deleteAttribute('normal'); g.deleteAttribute('uv'); g.setIndex(null);
    const attr = g.getAttribute('position'); g.setAttribute('position', new attr.constructor(gridG, 3));
    scene.add(new LineSegments(g, new LineBasicMaterial({ color: 0x86a9cb }))); }
  const parts = [[-3.2, 1.6, 3.2, 3, 2.8], [0.6, -1.6, 3.4, 4.4, 3], [3.2, 2, 3, 2.2, 2.6]].map(([x, z, w, h, d]) => {
    const g = new BoxGeometry(w, h, d), m = new Mesh(g, lam(C.white, { transparent: true, opacity: 0.12, depthWrite: false }));
    m.position.set(cx + x, 0.5 + h / 2, cz + z); m.add(new LineSegments(new EdgesGeometry(g), new LineBasicMaterial({ color: 0xffffff }))); scene.add(m); return m;
  });
  const pipe = lam(C.white);
  box(3.9, 0.12, 0.22, pipe, cx - 1.3, 0.47, cz + 1.6); box(0.22, 0.12, 3.2, pipe, cx + 0.6, 0.47, cz); box(2.6, 0.12, 0.22, pipe, cx + 1.9, 0.47, cz - 1.6); box(0.22, 0.12, 3.6, pipe, cx + 3.2, 0.47, cz + 0.2);
  const picked = [1, 0, 0];
  const drawCatering = () => parts.forEach((m, i) => { m.material.opacity = 0.12 + picked[i] * 0.83; m.material.color.set(C.white).lerp(col2.set(C.lamp), picked[i]); m.castShadow = picked[i] > 0.5; });

  // Launches: 42 shopfronts
  const [sx, , sz] = STOPS.launches.at;
  const SHOPS = 42, spots = [];
  for (let r = 0; r < 3; r++) { box(29.6, 0.4 + (2 - r) * 1.1, 3.9, lam(C.plinth), sx, 0, sz - 1.2 + r * 3.9 - 1.6); }
  for (let i = 0; i < SHOPS; i++) { const r = Math.floor(i / 14); spots.push([sx - 13.45 + (i % 14) * 2.07, 0.4 + (2 - r) * 1.1, sz - 3.1 + r * 3.9]); }
  const body = inst(new BoxGeometry(1.8, 1.9, 1.7).translate(0, 0.95, 0), lam(0xffffff), SHOPS);
  const wedge = new Shape(); wedge.moveTo(0, 0); wedge.lineTo(0.75, 0); wedge.lineTo(0, 0.42); wedge.closePath();
  const awn = inst(new ExtrudeGeometry(wedge, { depth: 1.8, bevelEnabled: false }).rotateY(-Math.PI / 2).translate(0.9, 1.12, 0.85), lam(0xffffff), SHOPS);
  const win = inst(new BoxGeometry(0.88, 0.72, 0.06).translate(-0.32, 0.66, 0.87), new MeshBasicMaterial({ color: 0xffffff }), SHOPS, scene, false);
  const door = inst(new BoxGeometry(0.44, 0.98, 0.06).translate(0.52, 0.5, 0.87), new MeshBasicMaterial({ color: 0xffffff }), SHOPS, scene, false);
  function drawShops(n) {
    for (let i = 0; i < SHOPS; i++) {
      const t = ease(clamp(n - i)), p = spots[i], hop = Math.sin(clamp(n - i) * Math.PI) * 0.5;
      [body, awn, win, door].forEach((m) => put(m, i, p[0], p[1] + hop, p[2]));
      body.setColorAt(i, col.set(C.idle).lerp(col2.set(C.white), t));
      awn.setColorAt(i, col.set(C.off).lerp(col2.set(C.heat), t));
      win.setColorAt(i, col.set(0x55646a).lerp(col2.set(0xffcf5e), t));
      door.setColorAt(i, col.set(0x55646a).lerp(col2.set(0xffe2a0), t));
    }
    [body, awn, win, door].forEach((m) => { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; });
  }

  // Career: one platform per job, in date order. The route draws itself between them.
  const road = new Group(); scene.add(road);
  box(29, 1.4, 16, lam(C.slab), 45.5, -1.4, 4, road);
  const JOBS = [['The Phoenix Practice', 0], ['Facto Investments', 1], ['SkilledForce', 2, 10], ['OneScreen', 3], ['AIO App', 4], ['Coopable, part-time', 4.8], ['AIO App, senior', 5, 8]];
  const pads = JOBS.map(([name, m, crew = 0], i) => {
    const side = i === 5, x = 34.4 + m * 4.5, y = 0.5 + Math.floor(m) * 0.9 - (side ? 1.5 : 0), z = side ? 7.6 : m % 2 ? 0.6 : 3;
    const pad = box(3.4, y, 2.6, lam(C.plinth), x, 0, z, road), cap = box(3.4, 0.16, 2.6, lam(C.idle), x, y, z, road);
    pad.userData.job = cap.userData.job = i;
    const s = sign(name, 3.4, 0.62); s.position.set(x, y + 0.5, z + 1.34); road.add(s);
    // Small figures: the team led in that job
    if (crew) {
      const men = inst(new CylinderGeometry(0.1, 0.17, 0.5, 10).translate(0, 0.25, 0), lam(C.white), crew, road), heads = inst(new SphereGeometry(0.13, 10, 8).translate(0, 0.62, 0), lam(C.white), crew, road);
      for (let k = 0; k < crew; k++) [men, heads].forEach((g) => put(g, k, x - 1.2 + (k % 5) * 0.6, y + 0.16, z - 0.75 + Math.floor(k / 5) * 0.55));
    }
    const lamp = new Mesh(new SphereGeometry(0.24, 16, 12), new MeshBasicMaterial({ color: C.off })); lamp.position.set(x, y + 1.35, z); road.add(lamp);
    box(0.08, 1.1, 0.08, lam(C.ink), x, y + 0.16, z, road);
    return { x, y, z, pad, cap, lamp };
  });
  const LEGS = [[0, 1, 0], [1, 2, 1], [2, 3, 2], [3, 4, 3], [4, 5, 4], [4, 6, 5]], DOTS = 16;
  const dots = inst(new BoxGeometry(0.2, 0.2, 0.2), new MeshBasicMaterial({ color: C.lamp }), LEGS.length * DOTS, road, false);
  function drawCareer(v) {
    LEGS.forEach(([a, b, from], l) => {
      const A = pads[a], B = pads[b];
      for (let k = 0; k < DOTS; k++) {
        const t = (k + 0.5) / DOTS;
        put(dots, l * DOTS + k, mix(A.x, B.x, t), mix(A.y, B.y, t) + 1.35 + Math.sin(t * Math.PI) * 0.9, mix(A.z, B.z, t), clamp((v - from) * DOTS - k));
      }
    });
    dots.instanceMatrix.needsUpdate = true;
    pads.forEach((p, i) => { const on = clamp((v - i) * 4 + 1); p.cap.material.color.set(C.idle).lerp(col2.set(C.heat), on); p.lamp.material.color.set(C.off).lerp(col2.set(C.lamp), on); });
    // The camera follows the route
    const i = Math.min(Math.floor(v), 5), A = pads[i], B = pads[i + 1], u = ease(v - i), at = STOPS.career.at;
    at[0] = mix(A.x, B.x, u) + 1.6 * clamp(1 - v); at[1] = mix(A.y, B.y, u) + 0.4; at[2] = mix(A.z, B.z, u);
  }

  // State: each value moves to its goal at a steady pace
  const st = {
    queue: { v: 1, goal: 1, rate: 1 / 2.2, draw: drawQueue }, payroll: { v: 1, goal: 1, rate: 1 / 2, draw: drawPayroll },
    hours: { v: 1, goal: 1, rate: 1 / 1.6, draw: drawHours }, launches: { v: 42, goal: 42, rate: 14, draw: drawShops },
    career: { v: 0, goal: 0, rate: 1.5, draw: drawCareer }
  };
  Object.values(st).forEach((s) => s.draw(s.v)); drawCatering();
  let pick = 0;

  // Camera
  let W = 1, H = 1, goalT = 0, curT = 0, dirty = true, last = 0, raf = 0, px2 = 0, py2 = 0, tx = 0, ty = 0, intro = 0, began = 0, slide = 0, slow = 0, beat = 0;
  let ratio = Math.min(devicePixelRatio, small ? 1.6 : 1.75);
  const names = Object.keys(STOPS), v3 = new Vector3();
  function view(name) {
    const s = STOPS[name], f = frame(name, W, H), tv = Math.tan(camera.fov * Math.PI / 360);
    let { az, el, w, h } = s;
    if (name === 'overview' && W < H) { az = 1.0; w = 31; h = 19; el = 0.74; }
    return { at: s.at, az, el, ox: f.cx, oy: f.cy, dist: Math.max(w / (tv * camera.aspect * f.w), h / (tv * f.h)) };
  }
  let views = [];
  function resize() {
    W = canvas.clientWidth || innerWidth; H = canvas.clientHeight || innerHeight;
    renderer.setPixelRatio(ratio); renderer.setSize(W, H, false);
    camera.aspect = W / H; views = names.map(view); dirty = true; wake();
  }
  function aim() {
    const i = Math.min(Math.floor(curT), names.length - 2), u = curT - i, a = views[i], b = views[i + 1];
    const lift = Math.sin(u * Math.PI) * (i === 0 ? 0 : 0.28);
    const m = (k) => mix(a[k], b[k], u), open = intro * intro * intro;
    const dist = m('dist') * (1 + lift) * (1 + open * 0.5), az = m('az') + px2 * 0.05 - open * 0.9, el = m('el') + lift * 0.25 - py2 * 0.03 + open * 0.35;
    const x = mix(a.at[0], b.at[0], u), y = mix(a.at[1], b.at[1], u), z = mix(a.at[2], b.at[2], u);
    camera.position.set(x + Math.sin(az) * Math.cos(el) * dist, y + Math.sin(el) * dist, z + Math.cos(az) * Math.cos(el) * dist);
    camera.lookAt(x, y, z);
    camera.setViewOffset(W, H, W * (0.5 - m('ox')), H * (0.5 - m('oy') + slide * (1 - clamp(curT))), W, H);
    scene.fog.near = dist + 45; scene.fog.far = dist + 170;
    // Evening falls as the shops open
    const n = ease(clamp(curT - 4.15));
    col.set(C.day).lerp(col2.set(C.dusk), n); scene.background.copy(col); scene.fog.color.copy(col);
    sky.intensity = mix(1.75, 0.95, n); sky.color.set(0xffffff).lerp(col2.set(0x9db4e6), n);
    sun.intensity = mix(2.0, 0.6, n); sun.color.set(0xfff4e2).lerp(col2.set(0x9fb6ff), n);
    glow.forEach((l) => { l.intensity = n * 95 * (st.launches.v / 42); });
    // The career route is only there while it is being visited, and takes the light with it
    const away = curT > 5.5 && curT < 6.6, at = STOPS.career.at;
    road.visible = curT > 4.2 && curT < 6.6;
    sun.position.set(-26 + (away ? 45 : 0), 42, 24); sun.target.position.set(away ? 45 : 0, 0, 0); sun.target.updateMatrixWorld();
    glow[0].position.set(away ? at[0] : -17, away ? at[1] + 4 : 4.6, away ? at[2] + 4 : 18);
    const line = [0, 0.17, 0.33, 0.47, 0.62, 0.83, 1, 1], [bx, bz, ba] = onLine(mix(line[i], line[i + 1], u));
    slip.position.set(bx, 0, bz); slip.rotation.y = ba > 3 ? 0 : ba * 0.4 + (ba < 0 ? 0 : 0);
  }
  function tick(now) {
    raf = 0; const gap = now - last, dt = Math.min(gap / 1000, 0.05) || 0.016; last = now;
    let busy = false, shade = dirty;
    // Slower devices get a lighter picture instead of a slower one
    if (gap < 200 && !intro) { slow = gap > 26 ? slow + 1 : Math.max(0, slow - 0.5); if (slow > 24 && ratio > 1) { slow = 0; ratio = Math.max(1, ratio - 0.35); renderer.setPixelRatio(ratio); } }
    const k = 1 - Math.exp(-dt * 7), move = (a, b) => (Math.abs(b - a) < 0.0006 ? b : a + (b - a) * k);
    if (curT !== goalT) { curT = reduced ? goalT : move(curT, goalT); busy = true; if (curT === goalT || ++beat % 4 === 0) shade = true; }
    if (px2 !== tx || py2 !== ty) { px2 = move(px2, tx); py2 = move(py2, ty); busy = true; }
    for (const s of Object.values(st)) if (s.v !== s.goal) {
      s.v = reduced ? s.goal : s.v < s.goal ? Math.min(s.goal, s.v + s.rate * dt) : Math.max(s.goal, s.v - s.rate * 1.6 * dt);
      s.draw(s.v); busy = shade = true;
    }
    picked.forEach((v, i) => { const g = +(i === pick); if (v !== g) { picked[i] = reduced ? g : move(v, g); busy = shade = true; drawCatering(); } });
    if (intro) { intro = Math.max(0, 1 - (now - began) / 1900); busy = true; }
    if (busy || dirty) {
      aim(); renderer.shadowMap.needsUpdate = shade; renderer.render(scene, camera); api.onframe?.(curT); dirty = false;
    }
    if (busy) wake();
  }
  function wake() { if (!raf && !document.hidden) { raf = requestAnimationFrame(tick); } }
  document.addEventListener('visibilitychange', () => { last = performance.now(); wake(); });

  const ray = new Raycaster(), m2 = new Vector2();
  const hits = names.slice(1, 6).map((n) => { const s = STOPS[n], m = new Mesh(new BoxGeometry(n === 'launches' ? 29 : 13, 6, n === 'launches' ? 12 : 9)); m.position.set(s.at[0], 3, s.at[2]); m.updateMatrixWorld(); m.name = n; return m; });
  const caps = pads.flatMap((p) => [p.pad, p.cap]);
  const api = {
    names, resize,
    go(t) { goalT = clamp(t, 0, names.length - 1); wake(); },
    jump(t) { curT = goalT = clamp(t, 0, names.length - 1); dirty = true; wake(); },
    set(name, v, now) { if (name === 'catering') pick = v; else { st[name].goal = v; if (now) { st[name].v = v; st[name].draw(v); dirty = true; } } wake(); },
    slide(v) { if (v !== slide) { slide = v; dirty = true; wake(); } },
    look(x, y) { if (!reduced) { tx = x; ty = y; wake(); } },
    pin(name) { const s = STOPS[name].at; v3.set(s[0], { queue: 6.6, payroll: 8.2, hours: 6.4, catering: 7.2, launches: 7.4 }[name], s[2]).project(camera); return [(v3.x + 1) / 2 * W, (1 - v3.y) / 2 * H]; },
    hit(x, y) { ray.setFromCamera(m2.set(x / W * 2 - 1, 1 - y / H * 2), camera); return ray.intersectObjects(hits)[0]?.object.name; },
    job(x, y) { if (!road.visible) return; ray.setFromCamera(m2.set(x / W * 2 - 1, 1 - y / H * 2), camera); return ray.intersectObjects(caps)[0]?.object.userData.job; },
    open() { if (!reduced) { intro = 1; began = performance.now(); dirty = true; wake(); } },
    info: () => renderer.info.render
  };
  resize();
  return api;
}
