import * as THREE from 'three';
import gsap from 'gsap';
import { buildUno, buildBreadboard, jumperEnd } from '../parts/board.js';
import { buildPart } from '../parts/components.js';
import { BB, parseHole, unoPin, UNO, UNO_PINS, ROWS, RAILS, COLS, P, colX, partHoles } from './layout.js';
import { glowSprite } from '../parts/materials.js';

export { partHoles };

export const WIRE_HEX = {
  red: 0xe5343f, black: 0x2a2c31, orange: 0xff8a24, yellow: 0xffd23a, green: 0x2fcf6a, blue: 0x2f7df6,
  purple: 0x9a5cf0, white: 0xe9e9e4, brown: 0x8a5a35, cyan: 0x29d3e6, pink: 0xff6fa8, gray: 0x9aa1a8,
};

const UP = new THREE.Vector3(0, 1, 0);
const END_H = 0.57;

// Two holes are the same electrical node if they share a 5-hole strip or a rail.
export function sameNode(refA, refB) {
  if (refA === refB) return true;
  const [ka, a] = refA.split(':');
  const [kb, b] = refB.split(':');
  if (ka !== 'bb' || kb !== 'bb') return false;
  const A = parseHole(a), B = parseHole(b);
  if (A.rail || B.rail) return A.rail && B.rail && A.key === B.key;
  const half = (k) => ('abcde'.includes(k) ? 'low' : 'high');
  return A.col === B.col && half(A.key) === half(B.key);
}

export function terminalName(ref, mission) {
  const [kind, a, b] = ref.split(':');
  if (kind === 'uno') {
    if (a === '5V') return 'Uno 5V (power)';
    if (a === '3V3') return 'Uno 3.3V';
    if (a.startsWith('GND')) return 'Uno GND (ground)';
    if (a === 'A4') return 'Analog pin A4 (SDA)';
    if (a === 'A5') return 'Analog pin A5 (SCL)';
    if (/^A\d$/.test(a)) return 'Analog pin ' + a;
    if (/^\d+$/.test(a)) return 'Digital pin ' + a + (['3', '5', '6', '9', '10', '11'].includes(a) ? ' (PWM ~)' : '');
    return 'Uno ' + a;
  }
  if (kind === 'bb') {
    const h = parseHole(a);
    if (h.rail) return (h.key[0] === '+' ? 'Power rail (+)' : 'Ground rail (-)') + (h.key[1] === 't' ? ' top' : '');
    return 'Breadboard ' + a[0].toUpperCase() + a.slice(1);
  }
  if (kind === 'part') {
    const def = mission?.parts.find((p) => p.id === a);
    return `${def?.label || a} ${b.toUpperCase()}`;
  }
  return ref;
}

export class Bench {
  constructor(stage) {
    this.stage = stage;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x050d0c);
    this.scene.fog = new THREE.Fog(0x050d0c, 70, 170);
    this.scene.environmentIntensity = 0.75;
    this.parts = new Map();
    this.wires = new Map();
    this.zonesOn = false;
    this.board = null;
    this.env = {};
    this.xray = false;
    this.targets = [];
    this.buildRoom();
    stage.onFrame((dt, t) => this.update(dt, t));
  }

  buildRoom() {
    const s = this.scene;
    const tl = new THREE.TextureLoader();
    const base = import.meta.env.BASE_URL + 'assets/tex/rubber_tiles_';
    const load = (n, srgb) => {
      const t = tl.load(base + n + '_2k.jpg');
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.repeat.set(10, 10);
      t.anisotropy = 8;
      if (srgb) t.colorSpace = THREE.SRGBColorSpace;
      return t;
    };
    const desk = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 240),
      new THREE.MeshStandardMaterial({ map: load('diff', true), normalMap: load('nor_gl'), roughnessMap: load('rough'), color: 0x2c4a46, roughness: 1, normalScale: new THREE.Vector2(0.6, 0.6) })
    );
    desk.rotation.x = -Math.PI / 2;
    desk.receiveShadow = true;
    s.add(desk);

    s.add(new THREE.HemisphereLight(0xd8efe9, 0x0b1514, 0.25));
    const key = new THREE.DirectionalLight(0xfff3e6, 1.6);
    key.position.set(-12, 30, 16);
    key.castShadow = true;
    key.shadow.mapSize.set(4096, 4096);
    const sc = key.shadow.camera;
    sc.left = -30; sc.right = 30; sc.top = 24; sc.bottom = -24; sc.near = 5; sc.far = 80;
    key.shadow.bias = -0.0003;
    key.shadow.normalBias = 0.02;
    key.shadow.radius = 4;
    s.add(key);
    const rim = new THREE.DirectionalLight(0x8fdcff, 0.55);
    rim.position.set(18, 12, -26);
    s.add(rim);

    this.breadboard = buildBreadboard();
    s.add(this.breadboard);
    this.uno = buildUno();
    s.add(this.uno.group);

    // hover marker for terminals (Tinkercad shows a little square on the hovered hole)
    const hm = new THREE.Mesh(new THREE.PlaneGeometry(0.26, 0.26), new THREE.MeshBasicMaterial({ color: 0xc8ff5a, transparent: true, opacity: 0.9, depthTest: false }));
    hm.rotation.x = -Math.PI / 2;
    hm.renderOrder = 20;
    hm.visible = false;
    this.hoverMark = hm;
    s.add(hm);

    // live wire being drawn by the player
    this.drawMat = new THREE.MeshStandardMaterial({ color: 0xc8ff5a, emissive: 0xc8ff5a, emissiveIntensity: 0.5, roughness: 0.4 });
    this.drawTube = null;

    this.holoMat = new THREE.MeshBasicMaterial({ color: 0xc8ff5a, transparent: true, opacity: 0.35, depthWrite: false });
    this.badMat = new THREE.MeshBasicMaterial({ color: 0xff8a5c, transparent: true, opacity: 0.35, depthWrite: false });
  }

  hole(ref) {
    const h = parseHole(ref);
    return new THREE.Vector3(h.x, BB.top, h.z);
  }

  // Position and outward direction of a terminal: 'uno:13', 'bb:e12', 'part:lcd:sda'
  endpoint(ref) {
    const [kind, a, b] = ref.split(':');
    if (kind === 'uno') {
      const p = unoPin(a);
      return { p: new THREE.Vector3(p.x, p.y, p.z), out: UP.clone() };
    }
    if (kind === 'bb') return { p: this.hole(a), out: UP.clone() };
    if (kind === 'part') {
      const o = this.parts.get(a).obj;
      return { p: o.pins[b].clone(), out: (o.pinOut?.[b] || UP).clone() };
    }
    throw new Error('Bad endpoint ' + ref);
  }

  clear() {
    for (const p of this.parts.values()) {
      this.scene.remove(p.obj.group);
      if (p.obj.zone) this.scene.remove(p.obj.zone);
    }
    for (const w of this.wires.values()) this.scene.remove(w.group);
    this.parts.clear();
    this.wires.clear();
    this.clearTargets();
    this.endDraw();
    this.dropGhost();
    this.board = null;
    this.env = {};
    this.zonesOn = false;
  }

  load(mission) {
    this.clear();
    this.mission = mission;
    if (!mission) return;
    const ctx = { hole: (r) => this.hole(r) };
    for (const def of mission.parts) {
      const obj = buildPart(def, ctx);
      obj.group.visible = false;
      this.scene.add(obj.group);
      if (obj.zone) this.scene.add(obj.zone);
      this.parts.set(def.id, { def, obj, placed: false });
    }
    mission.wires.forEach((def, i) => {
      const w = this.makeWire(def, i);
      w.group.visible = false;
      this.scene.add(w.group);
      this.wires.set(def.id, w);
    });
    for (const id of mission.prebuilt || []) {
      if (this.parts.has(id)) this.showPart(id, { animate: false });
      if (this.wires.has(id)) this.showWire(id, { animate: false });
    }
  }

  // Wire geometry along a route: from -> optional bend points -> to
  buildWireMesh(from, to, bends, hex, index = 0) {
    const A = this.endpoint(from), B = this.endpoint(to);
    const p0 = A.p.clone().addScaledVector(A.out, END_H);
    const p3 = B.p.clone().addScaledVector(B.out, END_H);
    let curve;
    if (bends && bends.length) {
      const pts = [A.p.clone().addScaledVector(A.out, 0.3), p0, ...bends.map((b) => b.clone()), p3, B.p.clone().addScaledVector(B.out, 0.3)];
      curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
    } else {
      const dist = p0.distanceTo(p3);
      const h = dist < 1.6 ? 0.35 + dist * 0.15 : 0.6 + dist * 0.16 + (index % 4) * 0.16;
      const lift = (o) => o.clone().multiplyScalar(h).addScaledVector(UP, h * (1 - Math.abs(o.y)) * 0.5);
      const pull = new THREE.Vector3().subVectors(p3, p0).multiplyScalar(0.12);
      const p1 = p0.clone().add(lift(A.out)).add(pull);
      const p2 = p3.clone().add(lift(B.out)).sub(pull);
      curve = new THREE.CubicBezierCurve3(p0, p1, p2, p3);
    }
    const mat = new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.32, metalness: 0.0, clearcoat: 0.6, clearcoatRoughness: 0.35, emissive: hex, emissiveIntensity: 0 });
    const SEG = 80, RAD = 10;
    const geo = new THREE.TubeGeometry(curve, SEG, 0.065, RAD, false);
    const tube = new THREE.Mesh(geo, mat);
    tube.castShadow = true;
    const e0 = jumperEnd(A.p, hex, A.out), e1 = jumperEnd(B.p, hex, B.out);
    return { curve, mat, geo, tube, e0, e1, SEG, RAD, a: A.p, b: B.p };
  }

  makeWire(def, index) {
    const hex = WIRE_HEX[def.color] ?? WIRE_HEX.orange;
    const group = new THREE.Group();
    const head = glowSprite(hex, 1.4);
    const pulses = [glowSprite(0xffffff, 0.9), glowSprite(0xffffff, 0.9)];
    const w = { def, group, head, pulses, index, color: def.color, from: def.from, to: def.to, bends: [] };
    w.setRoute = (from, to, bends = [], color = w.color) => {
      w.from = from;
      w.to = to;
      w.bends = bends;
      w.color = color;
      const c = WIRE_HEX[color] ?? WIRE_HEX.orange;
      group.clear();
      const m = this.buildWireMesh(from, to, bends, c, index);
      Object.assign(w, m);
      group.add(m.tube, m.e0, m.e1, head, ...pulses);
      head.material.color.set(c);
      pulses.forEach((p) => p.material.color.set(c).lerp(new THREE.Color(0xffffff), 0.5));
      w.setProgress(1);
    };
    w.setProgress = (p) => {
      w.geo.setDrawRange(0, Math.round(p * w.SEG) * w.RAD * 6);
      w.e1.visible = p >= 0.999;
      head.visible = p > 0.001 && p < 0.999;
      if (head.visible) {
        head.position.copy(w.curve.getPoint(p));
        head.material.opacity = 0.9;
      }
    };
    w.setRoute(def.from, def.to, [], def.color);
    return w;
  }

  setWireColor(id, color) {
    const w = this.wires.get(id);
    w.setRoute(w.from, w.to, w.bends, color);
  }

  showPart(id, { animate = true, duration = 0.7, shift = 0 } = {}) {
    const p = this.parts.get(id);
    p.placed = true;
    p.shift = shift;
    p.obj.group.visible = true;
    p.obj.group.position.set(shift * P, 0, 0);
    if (p.obj.zone) p.obj.zone.position.x = shift * P;
    if (p.obj.zone) p.obj.zone.visible = this.zonesOn;
    if (!animate) return Promise.resolve();
    p.obj.group.position.set(0, 1.2, 0);
    return new Promise((res) => gsap.to(p.obj.group.position, { y: 0, duration, ease: 'bounce.out', onComplete: res }));
  }

  hidePart(id) {
    const p = this.parts.get(id);
    p.placed = false;
    p.shift = 0;
    p.obj.group.visible = false;
    if (p.obj.zone) p.obj.zone.visible = false;
  }

  showWire(id, { animate = true, duration = 0.9 } = {}) {
    const w = this.wires.get(id);
    w.group.visible = true;
    w.placed = true;
    if (!animate) {
      w.setProgress(1);
      return Promise.resolve();
    }
    const st = { p: 0 };
    w.setProgress(0);
    return new Promise((res) => gsap.to(st, { p: 1, duration, ease: 'power2.inOut', onUpdate: () => w.setProgress(st.p), onComplete: res }));
  }

  hideWire(id) {
    const w = this.wires.get(id);
    w.group.visible = false;
    w.placed = false;
    w.setRoute(w.def.from, w.def.to, [], w.def.color);
  }

  setZones(on) {
    this.zonesOn = on;
    for (const p of this.parts.values()) if (p.obj.zone) p.obj.zone.visible = on && p.placed;
  }

  // ---------- terminals (for drawing wires) ----------
  // Nearest terminal under the pointer: breadboard holes, Uno header pins and loose part pins.
  terminalAt(event, { mission } = {}) {
    const rect = this.stage.renderer.domElement.getBoundingClientRect();
    const mx = event.clientX - rect.left, my = event.clientY - rect.top;
    const ndc = new THREE.Vector2((mx / rect.width) * 2 - 1, -(my / rect.height) * 2 + 1);
    const ray = this.stage.raycaster;
    ray.setFromCamera(ndc, this.stage.camera);
    let best = null;
    const consider = (ref, p) => {
      const s = this.stage.project(p);
      const d = Math.hypot(s.x - mx, s.y - my);
      if (d < 16 && (!best || d < best.d)) best = { ref, p, d };
    };
    // breadboard plane
    const hit = new THREE.Vector3();
    if (ray.ray.intersectPlane(new THREE.Plane(UP, -BB.top), hit)) {
      const col = Math.round((hit.x - BB.x0) / P) + 1;
      for (const c of [col - 1, col, col + 1]) {
        if (c < 1 || c > COLS) continue;
        for (const [k, z] of Object.entries(ROWS)) if (Math.abs(z - hit.z) < 0.3) consider(`bb:${k}${c}`, new THREE.Vector3(colX(c), BB.top, z));
        if (c % 6 !== 0) for (const [k, z] of Object.entries(RAILS)) if (Math.abs(z - hit.z) < 0.3) consider(`bb:${k}${c}`, new THREE.Vector3(colX(c), BB.top, z));
      }
    }
    // Uno header plane
    const uy = UNO.pcbY + UNO.headerH;
    if (ray.ray.intersectPlane(new THREE.Plane(UP, -uy), hit)) {
      for (const name of Object.keys(UNO_PINS)) {
        const p = unoPin(name);
        if (Math.abs(p.x - hit.x) < 0.5 && Math.abs(p.z - hit.z) < 0.5) consider('uno:' + name, new THREE.Vector3(p.x, p.y, p.z));
      }
    }
    for (const [id, part] of this.parts) {
      if (!part.placed || !part.obj.pins) continue;
      for (const [n, p] of Object.entries(part.obj.pins)) consider(`part:${id}:${n}`, p);
    }
    if (!best) return null;
    return { ref: best.ref, p: best.p, name: terminalName(best.ref, mission || this.mission) };
  }

  showHover(t) {
    if (!t) {
      this.hoverMark.visible = false;
      return;
    }
    this.hoverMark.visible = true;
    this.hoverMark.position.copy(t.p).add(new THREE.Vector3(0, 0.02, 0));
  }

  // Rubber-band wire while the player draws: start terminal, bend points, current pointer point.
  drawPreview(fromRef, bends, cursor) {
    this.endDraw();
    const A = this.endpoint(fromRef);
    const p0 = A.p.clone().addScaledVector(A.out, END_H);
    const pts = [A.p.clone().addScaledVector(A.out, 0.3), p0, ...bends, cursor.clone().add(new THREE.Vector3(0, END_H, 0))];
    if (pts.length < 3 || pts.at(-1).distanceTo(pts.at(-2)) < 0.01) return;
    const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5);
    this.drawTube = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.06, 8, false), this.drawMat);
    this.scene.add(this.drawTube);
  }

  endDraw() {
    if (this.drawTube) {
      this.scene.remove(this.drawTube);
      this.drawTube.geometry.dispose();
      this.drawTube = null;
    }
  }

  // Point on the work surface under the pointer (used for bend points and dragging)
  surfacePoint(event, y = BB.top + 0.8) {
    const rect = this.stage.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((event.clientX - rect.left) / rect.width) * 2 - 1, -((event.clientY - rect.top) / rect.height) * 2 + 1);
    this.stage.raycaster.setFromCamera(ndc, this.stage.camera);
    const hit = new THREE.Vector3();
    return this.stage.raycaster.ray.intersectPlane(new THREE.Plane(UP, -y), hit) ? hit : null;
  }

  // ---------- drag ghost for placing a part ----------
  // A translucent copy of the part that follows the pointer and snaps into its target spot.
  startGhost(id) {
    this.dropGhost();
    const p = this.parts.get(id);
    const obj = buildPart(p.def, { hole: (r) => this.hole(r), zones: false });
    obj.group.traverse((o) => {
      if (o.isMesh) o.material = this.holoMat;
      if (o.isSprite || o.isLight) o.visible = false;
    });
    this.scene.add(obj.group);
    const holes = partHoles(p.def);
    const anchor = holes.length ? this.hole(holes[0]) : p.obj.focus.clone().setY(0);
    this.ghost = { id, obj, anchor, holes };
    return this.ghost;
  }

  // Free placement for the practice test: slide along whole columns, keep the rows.
  moveGhostFree(point, isFree) {
    const g = this.ghost;
    if (!g || !point) return null;
    // Parts that sit on the desk (servo, sensors, LCD) snap to their own spot from anywhere on the bench
    if (!g.holes.length) {
      g.obj.group.position.set(0, 0.05, 0);
      g.obj.group.traverse((o) => o.isMesh && (o.material = this.holoMat));
      return { ok: true, shift: 0, hole: null };
    }
    const k = Math.round((point.x - g.anchor.x) / P);
    const cols = g.holes.map((r) => parseHole(r).col + k);
    const inside = cols.every((c) => c >= 1 && c <= COLS) && Math.abs(point.z - g.anchor.z) < 1.4;
    const free = inside && g.holes.every((r) => {
      const h = parseHole(r);
      return isFree('bb:' + h.key + (h.col + k));
    });
    g.obj.group.position.set(k * P, free ? 0.05 : 0.6, 0);
    g.obj.group.traverse((o) => o.isMesh && (o.material = free ? this.holoMat : this.badMat));
    const h0 = parseHole(g.holes[0]);
    return { ok: free, shift: k, hole: h0.key.toUpperCase() + (h0.col + k) };
  }

  addWire(def, bends = []) {
    const w = this.makeWire(def, this.wires.size);
    if (bends.length) w.setRoute(def.from, def.to, bends, def.color);
    this.scene.add(w.group);
    this.wires.set(def.id, w);
    return w;
  }

  removeWire(id) {
    const w = this.wires.get(id);
    if (!w) return;
    this.scene.remove(w.group);
    this.wires.delete(id);
  }

  pickWire(event, ids) {
    const tubes = ids.map((id) => this.wires.get(id)?.tube).filter(Boolean);
    const hit = this.stage.pick(event, tubes);
    if (!hit) return null;
    for (const id of ids) if (this.wires.get(id)?.tube === hit.object) return id;
    return null;
  }

  // world point under the pointer -> ghost position; returns { snapped, hole } for feedback
  moveGhost(point, snapRadius) {
    const g = this.ghost;
    if (!g || !point) return null;
    const off = new THREE.Vector3(point.x - g.anchor.x, 0, point.z - g.anchor.z);
    const snapped = off.length() < snapRadius;
    if (snapped) off.set(0, 0, 0);
    g.obj.group.position.set(off.x, snapped ? 0.05 : 0.9, off.z);
    g.obj.group.traverse((o) => {
      if (o.isMesh) o.material = snapped ? this.holoMat : this.badMat;
    });
    // hole under the first leg, to help aim
    let hole = null;
    if (g.holes.length) {
      const lx = g.anchor.x + off.x, lz = g.anchor.z + off.z;
      const col = Math.round((lx - BB.x0) / P) + 1;
      let bestK = null, bd = 0.2;
      for (const [k, z] of Object.entries(ROWS)) if (Math.abs(z - lz) < bd) { bd = Math.abs(z - lz); bestK = k; }
      if (bestK && col >= 1 && col <= COLS) hole = bestK.toUpperCase() + col;
    }
    return { snapped, hole };
  }

  dropGhost() {
    if (this.ghost) {
      this.scene.remove(this.ghost.obj.group);
      this.ghost = null;
    }
  }

  // Pulsing rings that mark where something should go.
  setTargets(list) {
    this.clearTargets();
    for (const t of list) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(0.17, 0.26, 40),
        new THREE.MeshBasicMaterial({ color: t.color || 0xc8ff5a, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false, depthTest: false })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.renderOrder = 10;
      ring.position.copy(t.point).add(new THREE.Vector3(0, 0.03, 0));
      if (t.radius) ring.scale.setScalar(t.radius / 0.26);
      this.scene.add(ring);
      this.targets.push({ ...t, ring, base: ring.scale.x });
    }
  }

  clearTargets() {
    for (const t of this.targets) this.scene.remove(t.ring);
    this.targets = [];
  }

  pickPart(event, ids) {
    const objs = ids.map((id) => this.parts.get(id)?.obj.group).filter(Boolean);
    const hit = this.stage.pick(event, objs);
    if (!hit) return null;
    for (const id of ids) {
      let o = hit.object;
      while (o) {
        if (o === this.parts.get(id)?.obj.group) return id;
        o = o.parent;
      }
    }
    return null;
  }

  // ---------- simulation visuals ----------
  wireLevel(w) {
    const B = this.board;
    if (!B) return 0;
    const sig = w.def.sig ?? this.inferSig(w.def);
    if (sig === '5V') return 0.8;
    if (sig === 'GND' || sig == null) return 0;
    if (sig === 'SDA' || sig === 'SCL') return 0.3 + 0.3 * Math.abs(Math.sin(this.stage.time * 18));
    if (typeof sig === 'string' && /^A\d$/.test(sig)) return Math.max(0.08, (B.reads[sig] ?? 0) / 1023);
    if (typeof sig === 'string') return 0.35;
    if (B.mode[sig] === 'INPUT') return B.reads['D' + sig] ? 1 : 0;
    return (B.pwm[sig] || 0) / 255;
  }

  inferSig(def) {
    for (const ref of [def.from, def.to]) {
      const [kind, a] = ref.split(':');
      if (kind === 'uno') {
        if (a === '5V') return '5V';
        if (a.startsWith('GND')) return 'GND';
        if (/^A\d$/.test(a)) return a;
        return Number(a);
      }
    }
    for (const ref of [def.from, def.to]) {
      const [kind, a, b] = ref.split(':');
      if (kind === 'bb' && a[0] === '+') return '5V';
      if (kind === 'bb' && a[0] === '-') return 'GND';
      if (kind === 'part' && (b === 'vcc' || b === 'pwr')) return '5V';
      if (kind === 'part' && b === 'gnd') return 'GND';
    }
    return null;
  }

  pulseWires(ids, on) {
    for (const w of this.wires.values()) w.highlight = on && ids.includes(w.def.id);
  }

  update(dt, t) {
    if (this.stage.scene !== this.scene) return;
    const B = this.board;
    this.uno.update(B, t);
    for (const p of this.parts.values()) if (p.obj.group.visible) p.obj.update(B, this.env, t, dt);
    if (this.ghost) this.ghost.obj.update(null, {}, t, dt);
    for (const w of this.wires.values()) {
      if (!w.group.visible) continue;
      let lvl = 0;
      if (this.xray && B) lvl = this.wireLevel(w);
      const hl = w.highlight ? 0.6 + Math.sin(t * 7) * 0.4 : 0;
      w.mat.emissiveIntensity = Math.max(lvl * 1.4, hl * 1.2);
      w.pulses.forEach((s, i) => {
        if (lvl > 0.05) {
          const k = (t * (0.35 + lvl * 0.5) + i * 0.5) % 1;
          s.position.copy(w.curve.getPoint(k));
          s.material.opacity = 0.35 + lvl * 0.6;
        } else s.material.opacity = 0;
      });
    }
    for (const tg of this.targets) {
      tg.ring.scale.setScalar(tg.base * (1 + Math.sin(t * 5) * 0.18));
      tg.ring.material.opacity = 0.65 + Math.sin(t * 5) * 0.3;
    }
    if (this.zonesOn) {
      for (const p of this.parts.values()) {
        const z = p.obj.zone;
        if (!z || !z.visible) continue;
        z.traverse((o) => {
          if (o.material && o.material.blending === THREE.AdditiveBlending && o.material.userData.base === undefined) o.material.userData.base = o.material.opacity;
          if (o.material && o.material.userData.base !== undefined) o.material.opacity = o.material.userData.base * (0.75 + Math.sin(t * 2.4) * 0.25);
        });
      }
    }
  }

  overviewPoints(withScene = false) {
    const pts = [new THREE.Vector3(UNO.cx - 3.6, 0, -3), new THREE.Vector3(BB.x0 + 60 * 0.254 + 0.5, 0, 3)];
    for (const p of this.parts.values()) {
      if (!p.placed) continue;
      pts.push(p.obj.focus);
      if (withScene && p.obj.sceneFocus) pts.push(p.obj.sceneFocus);
    }
    return pts;
  }

  overview(duration = 1.4, { withScene = false, pad = 0.82 } = {}) {
    return this.stage.frame(this.overviewPoints(withScene), { dir: new THREE.Vector3(0, 1.25, 0.95), pad, duration });
  }

  async snapshot() {
    const cam = this.stage.camera;
    const pos = cam.position.clone(), tgt = this.stage.controls.target.clone();
    await this.stage.frame(this.overviewPoints(true), { dir: new THREE.Vector3(0, 1.45, 1), pad: 0.76, duration: 0 });
    this.stage.controls.update();
    const url = this.stage.snapshot();
    cam.position.copy(pos);
    this.stage.controls.target.copy(tgt);
    return url;
  }
}
