import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { M, glowSprite, lead, v3, rod } from './materials.js';
import { LcdScreen, resistorBands, labelTexture } from './textures.js';
import { buildZone } from './zones.js';

// Every factory: (def, ctx) -> { group, update(board, env, t, dt), focus: Vector3 }
// ctx.hole(ref) returns a Vector3 at the breadboard surface for that hole.

const LED_COLORS = { red: 0xff2a2a, green: 0x22ff66, yellow: 0xffd21f, blue: 0x3a8bff, white: 0xffffff, orange: 0xff8a1f };

function shadowAll(o) {
  o.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  return o;
}

function finish(group, extra) {
  shadowAll(group);
  return { group, update() {}, ...extra };
}

function mid(a, b) {
  return a.clone().add(b).multiplyScalar(0.5);
}

// ---------- LED ----------
function led(def, ctx) {
  const g = new THREE.Group();
  const A = ctx.hole(def.at.a), K = ctx.hole(def.at.k);
  const c = mid(A, K);
  const baseY = A.y + 0.55;
  const hex = LED_COLORS[def.color || 'red'];
  const mat = new THREE.MeshPhysicalMaterial({ color: hex, emissive: hex, emissiveIntensity: 0.02, roughness: 0.06, transmission: 0.55, thickness: 0.5, ior: 1.5, transparent: true, opacity: 0.9, clearcoat: 1, clearcoatRoughness: 0.05, attenuationColor: hex, attenuationDistance: 0.6 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.45, 24), mat);
  body.position.set(c.x, baseY + 0.3, c.z);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.25, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), mat);
  dome.position.set(c.x, baseY + 0.525, c.z);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.08, 24), mat);
  rim.position.set(c.x, baseY + 0.08, c.z);
  g.add(body, dome, rim);
  const anvil = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.28, 0.06), M.leg());
  anvil.position.set(c.x + 0.06, baseY + 0.3, c.z);
  const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.05), M.leg());
  post.position.set(c.x - 0.07, baseY + 0.28, c.z);
  g.add(anvil, post);
  // anode is longer and bent once
  g.add(lead([A, v3(A.x, baseY - 0.12, A.z), v3(c.x - 0.06, baseY + 0.05, c.z)]));
  g.add(lead([K, v3(c.x + 0.06, baseY + 0.05, c.z)]));
  const glow = glowSprite(hex, 2.4);
  glow.position.set(c.x, baseY + 0.45, c.z);
  g.add(glow);
  const light = new THREE.PointLight(hex, 0, 4, 2);
  light.position.copy(glow.position);
  g.add(light);
  let level = 0;
  return finish(g, {
    focus: v3(c.x, baseY + 0.3, c.z),
    update(board, env, t, dt) {
      const target = board ? (board.pwm[def.drive] || 0) / 255 : 0;
      level += (target - level) * Math.min(1, dt * 30);
      mat.emissiveIntensity = 0.02 + level * 4.5;
      glow.material.opacity = level * 0.9;
      light.intensity = level * 2.2;
    },
  });
}

// ---------- RGB LED (common cathode) ----------
function rgbLed(def, ctx) {
  const g = new THREE.Group();
  const pins = ['r', 'k', 'b', 'g'].map((n) => ctx.hole(def.at[n]));
  const c = mid(pins[0], pins[3]);
  const baseY = pins[0].y + 0.6;
  const mat = new THREE.MeshPhysicalMaterial({ color: 0xf4f4f4, emissive: 0x000000, roughness: 0.35, transparent: true, opacity: 0.9, transmission: 0 });
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.5, 28), mat);
  body.position.set(c.x, baseY + 0.32, c.z);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.27, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), mat);
  dome.position.set(c.x, baseY + 0.57, c.z);
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.31, 0.31, 0.08, 28), mat);
  rim.position.set(c.x, baseY + 0.08, c.z);
  g.add(body, dome, rim);
  pins.forEach((p, i) => {
    const top = v3(c.x - 0.12 + i * 0.08, baseY + 0.05, c.z);
    const bend = i === 1 ? -0.25 : -0.12;
    g.add(lead([p, v3(p.x, baseY + bend, p.z), top]));
  });
  const glow = glowSprite(0xffffff, 2.8);
  glow.position.set(c.x, baseY + 0.45, c.z);
  g.add(glow);
  const light = new THREE.PointLight(0xffffff, 0, 5, 2);
  light.position.copy(glow.position);
  g.add(light);
  const col = new THREE.Color();
  const cur = new THREE.Color(0, 0, 0);
  return finish(g, {
    focus: v3(c.x, baseY + 0.3, c.z),
    update(board, env, t, dt) {
      const d = def.drive;
      const r = board ? (board.pwm[d.r] || 0) / 255 : 0;
      const gg = board ? (board.pwm[d.g] || 0) / 255 : 0;
      const b = board ? (board.pwm[d.b] || 0) / 255 : 0;
      col.setRGB(r, gg, b);
      cur.lerp(col, Math.min(1, dt * 25));
      const lvl = Math.max(cur.r, cur.g, cur.b);
      mat.emissive.copy(cur).multiplyScalar(3.2);
      mat.color.setRGB(0.95 - lvl * 0.3, 0.95 - lvl * 0.3, 0.95 - lvl * 0.3);
      glow.material.color.copy(cur);
      glow.material.opacity = lvl * 0.95;
      light.color.copy(cur);
      light.intensity = lvl * 2.5;
    },
  });
}

// ---------- Resistor ----------
function resistor(def, ctx) {
  const g = new THREE.Group();
  const A = ctx.hole(def.at.a), B = ctx.hole(def.at.b);
  const lift = 0.32;
  const a2 = v3(A.x, A.y + lift, A.z), b2 = v3(B.x, B.y + lift, B.z);
  const dir = new THREE.Vector3().subVectors(b2, a2);
  const len = dir.length();
  const bodyLen = Math.min(0.68, len - 0.2);
  const c = mid(a2, b2);
  const prof = [];
  const R = 0.1;
  const half = bodyLen / 2;
  const pts = [[0, -half], [R * 1.08, -half + 0.02], [R * 1.12, -half + 0.12], [R * 0.86, -half + 0.2], [R * 0.86, half - 0.2], [R * 1.12, half - 0.12], [R * 1.08, half - 0.02], [0, half]];
  for (const [x, y] of pts) prof.push(new THREE.Vector2(x, y));
  const body = new THREE.Mesh(new THREE.LatheGeometry(prof, 24), M.plastic(0xd8c39a, 0.55));
  body.position.copy(c);
  body.quaternion.setFromUnitVectors(v3(0, 1, 0), dir.clone().normalize());
  g.add(body);
  const bands = resistorBands(def.ohms);
  const bandPos = [-half + 0.14, -half + 0.24, -half + 0.33, half - 0.14];
  bands.forEach((hex, i) => {
    const rr = i === 0 || i === 3 ? R * 1.13 : R * 0.88;
    const band = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, 0.045, 24), M.plastic(hex, 0.4));
    band.position.copy(c).addScaledVector(dir.clone().normalize(), bandPos[i]);
    band.quaternion.copy(body.quaternion);
    g.add(band);
  });
  const n = dir.clone().normalize();
  g.add(lead([A, a2, a2.clone().addScaledVector(n, (len - bodyLen) / 2)]));
  g.add(lead([B, b2, b2.clone().addScaledVector(n, -(len - bodyLen) / 2)]));
  return finish(g, { focus: c });
}

// ---------- Push button (4 legs straddling the trench) ----------
function button(def, ctx) {
  const g = new THREE.Group();
  const legs = def.at.legs.map((h) => ctx.hole(h));
  const c = legs.reduce((s, p) => s.add(p), v3(0, 0, 0)).multiplyScalar(1 / legs.length);
  const y0 = legs[0].y + 0.06;
  const body = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.32, 0.95, 3, 0.04), M.plastic(0x2b2d31, 0.45));
  body.position.set(c.x, y0 + 0.16, c.z);
  const plate = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.04, 0.97), M.steel());
  plate.position.set(c.x, y0 + 0.34, c.z);
  const capGroup = new THREE.Group();
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.2, 28), M.plastic(def.capColor || 0x1f6fd6, 0.4));
  cap.position.y = 0.1;
  capGroup.add(cap);
  capGroup.position.set(c.x, y0 + 0.36, c.z);
  g.add(body, plate, capGroup);
  for (const p of legs) g.add(lead([p, v3(p.x, y0 + 0.08, p.z), v3((p.x + c.x) / 2, y0 + 0.1, (p.z + c.z) / 2)], 0.03));
  let press = 0;
  return finish(g, {
    focus: v3(c.x, y0 + 0.3, c.z),
    clickable: cap,
    update(board, env, t, dt) {
      const target = env && env[def.input || 'button'] ? 1 : 0;
      press += (target - press) * Math.min(1, dt * 25);
      capGroup.position.y = y0 + 0.36 - press * 0.12;
    },
  });
}

// ---------- Piezo buzzer ----------
function buzzer(def, ctx) {
  const g = new THREE.Group();
  const Pp = ctx.hole(def.at.p), N = ctx.hole(def.at.n);
  const c = mid(Pp, N);
  const y0 = Pp.y + 0.12;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.62, 0.46, 40), M.plastic(0x1b1c1f, 0.5));
  body.position.set(c.x, y0 + 0.23, c.z);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.03, 8, 32), M.matteBlack());
  ring.rotation.x = Math.PI / 2;
  ring.position.set(c.x, y0 + 0.465, c.z);
  const hole = new THREE.Mesh(new THREE.CircleGeometry(0.15, 32), M.matteBlack());
  hole.rotation.x = -Math.PI / 2;
  hole.position.set(c.x, y0 + 0.462, c.z);
  g.add(body, ring, hole);
  const plus = labelTexture('+', { size: 120, color: '#e8e8e0' });
  const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.3 * plus.aspect, 0.3), new THREE.MeshBasicMaterial({ map: plus.texture, transparent: true }));
  pl.rotation.x = -Math.PI / 2;
  pl.position.set(c.x - 0.38 + (Pp.x < N.x ? 0 : 0.76), y0 + 0.462, c.z + 0.2);
  g.add(pl);
  g.add(lead([Pp, v3(Pp.x, y0 + 0.02, Pp.z)]), lead([N, v3(N.x, y0 + 0.02, N.z)]));
  const waves = [];
  for (let i = 0; i < 3; i++) {
    const w = new THREE.Mesh(
      new THREE.RingGeometry(0.5, 0.56, 48),
      new THREE.MeshBasicMaterial({ color: 0xffb86b, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    w.rotation.x = -Math.PI / 2;
    w.position.set(c.x, y0 + 0.5, c.z);
    g.add(w);
    waves.push(w);
  }
  return finish(g, {
    focus: v3(c.x, y0 + 0.3, c.z),
    update(board, env, t) {
      const on = board && board.tone.freq > 0 && board.tone.pin === def.drive;
      waves.forEach((w, i) => {
        const k = (t * 1.6 + i / 3) % 1;
        w.scale.setScalar(1 + k * 2.2);
        w.position.y = y0 + 0.5 + k * 0.5;
        w.material.opacity = on ? (1 - k) * 0.75 : 0;
      });
    },
  });
}

// ---------- PIR motion sensor ----------
function pir(def, ctx) {
  const g = new THREE.Group();
  const pins = ['sig', 'pwr', 'gnd'].map((n) => ctx.hole(def.at[n]));
  const c = mid(pins[0], pins[2]);
  const y0 = pins[0].y + 0.75;
  const zc = c.z - 0.2;
  const pcb = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.12, 1.5, 2, 0.04), M.pcb(0x1f6b3a));
  pcb.position.set(c.x, y0, zc);
  const housing = new THREE.Mesh(new RoundedBoxGeometry(1.25, 0.3, 1.25, 3, 0.06), M.white());
  housing.position.set(c.x, y0 + 0.2, zc);
  const domeMat = new THREE.MeshPhysicalMaterial({ color: 0xf6f6f1, roughness: 0.3, transmission: 0.25, thickness: 0.5, emissive: 0xff7a3c, emissiveIntensity: 0, flatShading: true });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.55, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
  dome.position.set(c.x, y0 + 0.35, zc);
  g.add(pcb, housing, dome);
  pins.forEach((p) => g.add(lead([p, v3(p.x, y0 - 0.06, p.z)], 0.03)));
  const hdr = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.25, 0.25), M.black());
  hdr.position.set(c.x, y0 - 0.18, c.z);
  g.add(hdr);
  // walker the sensor watches
  const walker = new THREE.Group();
  const skin = new THREE.MeshStandardMaterial({ color: 0xe0874a, roughness: 0.5, emissive: 0x3a1a08 });
  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 1.2, 6, 16), skin);
  torso.position.y = 1.5;
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 20, 14), skin);
  head.position.y = 2.75;
  const legL = new THREE.Mesh(new THREE.CapsuleGeometry(0.16, 0.8, 4, 10), skin);
  const legR = legL.clone();
  legL.position.set(-0.18, 0.55, 0);
  legR.position.set(0.18, 0.55, 0);
  walker.add(torso, head, legL, legR);
  walker.position.set(c.x, 0, zc - 5.5);
  walker.visible = false;
  g.add(walker);
  walker.userData.scenery = true;
  const cone = new THREE.Mesh(
    new THREE.ConeGeometry(2.6, 5, 40, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffa35c, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  cone.rotation.x = -Math.PI / 2;
  cone.position.set(c.x, y0 + 0.6, zc - 2.6);
  g.add(cone);
  cone.userData.scenery = true;
  return finish(g, {
    focus: v3(c.x, y0 + 0.2, zc),
    sceneFocus: v3(c.x, 1, zc - 3),
    update(board, env, t) {
      const moving = !!(env && env.motion);
      walker.visible = moving;
      walker.position.x = c.x + Math.sin(t * 0.9) * 3.2;
      walker.rotation.y = Math.cos(t * 0.9) > 0 ? Math.PI / 2 : -Math.PI / 2;
      const s = Math.sin(t * 8) * 0.45;
      legL.rotation.x = moving ? s : 0;
      legR.rotation.x = moving ? -s : 0;
      domeMat.emissiveIntensity = moving ? 0.6 : 0;
      cone.material.opacity = moving ? 0.07 + Math.sin(t * 6) * 0.02 : 0;
    },
  });
}

// ---------- HC-SR04 ultrasonic ----------
function ultrasonic(def, ctx) {
  const g = new THREE.Group();
  const pins = ['vcc', 'trig', 'echo', 'gnd'].map((n) => ctx.hole(def.at[n]));
  const c = mid(pins[0], pins[3]);
  const y0 = pins[0].y + 0.4;
  const zc = c.z - 0.35;
  const board = new THREE.Mesh(new RoundedBoxGeometry(4.5, 2.05, 0.14, 2, 0.04), M.pcb(0x1c4fb8));
  board.position.set(c.x, y0 + 1.05, zc);
  g.add(board);
  const tl = labelTexture('VCC  TRIG  ECHO  GND', { size: 46, color: '#e9f1ff', font: 'Barlow', weight: 600 });
  const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.34 * tl.aspect * 0.55, 0.34 * 0.55), new THREE.MeshBasicMaterial({ map: tl.texture, transparent: true }));
  lbl.position.set(c.x, y0 + 0.28, zc + 0.075);
  g.add(lbl);
  const name = labelTexture('HC-SR04', { size: 70, color: '#e9f1ff' });
  const nm = new THREE.Mesh(new THREE.PlaneGeometry(0.3 * name.aspect, 0.3), new THREE.MeshBasicMaterial({ map: name.texture, transparent: true }));
  nm.position.set(c.x, y0 + 1.75, zc + 0.075);
  g.add(nm);
  for (const dx of [-1.25, 1.25]) {
    const can = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 0.8, 1.2, 40, 1, true), M.steel());
    can.rotation.x = Math.PI / 2;
    can.position.set(c.x + dx, y0 + 1.05, zc - 0.65);
    const mesh = new THREE.Mesh(new THREE.CircleGeometry(0.78, 40), new THREE.MeshStandardMaterial({ color: 0x222428, roughness: 0.9, side: THREE.DoubleSide }));
    mesh.position.set(c.x + dx, y0 + 1.05, zc - 1.24);
    mesh.rotation.y = Math.PI;
    const back = new THREE.Mesh(new THREE.CircleGeometry(0.8, 40), M.steel());
    back.position.set(c.x + dx, y0 + 1.05, zc - 0.06);
    g.add(can, mesh, back);
  }
  const xtal = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.28, 0.2, 2, 0.1), M.steel());
  xtal.position.set(c.x, y0 + 1.6, zc - 0.15);
  g.add(xtal);
  pins.forEach((p) => g.add(lead([p, v3(p.x, y0 + 0.05, zc)], 0.03)));
  // obstacle and ping
  const obstacle = new THREE.Mesh(new RoundedBoxGeometry(5, 3.2, 0.5, 3, 0.1), new THREE.MeshStandardMaterial({ color: 0xc77a46, roughness: 0.55, metalness: 0.2 }));
  obstacle.position.set(c.x, 1.6, zc - 6);
  obstacle.visible = false;
  g.add(obstacle);
  obstacle.userData.scenery = true;
  const ping = new THREE.Mesh(
    new THREE.RingGeometry(0.6, 0.72, 48),
    new THREE.MeshBasicMaterial({ color: 0x8fe9ff, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  ping.position.set(c.x - 1.25, y0 + 1.05, zc - 1.3);
  g.add(ping);
  ping.userData.scenery = true;
  const zOf = (cm) => zc - 1.6 - Math.min(cm, 360) * 0.045;
  let shown = 60;
  return finish(g, {
    focus: v3(c.x, y0 + 1, zc),
    sceneFocus: v3(c.x, 1.5, zc - 4.5),
    update(b, env, t, dt) {
      const d = env && env.distance !== undefined ? env.distance : 60;
      shown += (d - shown) * Math.min(1, dt * 10);
      obstacle.visible = !!b || !!env.showObstacle;
      obstacle.position.z = zOf(shown);
      const run = !!b;
      const span = zc - 1.3 - (obstacle.position.z + 0.25);
      const k = (t * 1.2) % 1;
      const out = k < 0.5;
      const travel = out ? k * 2 : (1 - k) * 2;
      ping.position.x = c.x + (out ? -1.25 : 1.25);
      ping.position.z = zc - 1.3 - travel * span;
      ping.scale.setScalar(1 + travel * 1.4);
      ping.material.opacity = run ? 0.7 * (1 - travel * 0.5) : 0;
    },
  });
}

// ---------- Micro servo (off board, has its own leads) ----------
function servo(def, ctx) {
  const g = new THREE.Group();
  const [px, pz] = def.pos;
  const base = v3(px, 0, pz);
  const body = new THREE.Mesh(new RoundedBoxGeometry(2.3, 2.2, 1.2, 3, 0.08), M.plastic(0x2d63d8, 0.42));
  body.position.set(px, 1.1, pz);
  const tabs = new THREE.Mesh(new RoundedBoxGeometry(3.2, 0.18, 1.2, 2, 0.05), M.plastic(0x2d63d8, 0.42));
  tabs.position.set(px, 1.6, pz);
  const boss = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.35, 32), M.plastic(0x2d63d8, 0.42));
  boss.position.set(px - 0.55, 2.35, pz);
  g.add(body, tabs, boss);
  const hornPivot = new THREE.Group();
  hornPivot.position.set(px - 0.55, 2.6, pz);
  const horn = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.16, 0.42, 2, 0.07), M.white());
  horn.position.x = 0.95;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 24), M.white());
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.25, 16), M.plastic(0xff8f3a, 0.4));
  tip.position.set(1.95, 0.1, 0);
  hornPivot.add(horn, hub, tip);
  g.add(hornPivot);
  // dial marks 0 to 180
  const dial = new THREE.Mesh(
    new THREE.RingGeometry(1.95, 2.0, 48, 1, 0, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0x9cd6c9, transparent: true, opacity: 0.45, side: THREE.DoubleSide })
  );
  dial.rotation.x = -Math.PI / 2;
  dial.position.set(px - 0.55, 2.42, pz);
  g.add(dial);
  // leads to a 3-pin connector placed toward the breadboard
  const conn = v3(px + def.lead[0], 0, pz + def.lead[1]);
  const colors = [0x6b3d1f, 0xd8343d, 0xff9124];
  const names = ['gnd', 'pwr', 'sig'];
  const pins = {};
  colors.forEach((col, i) => {
    const off = (i - 1) * 0.254;
    const start = v3(px + Math.sign(def.lead[0] || 1) * 1.15, 0.5, pz + off);
    const end = v3(conn.x, 0.35, conn.z + off);
    const curve = new THREE.CatmullRomCurve3([start, v3((start.x + end.x) / 2, 0.15, (start.z + end.z) / 2 + off), end]);
    g.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.06, 8), M.plastic(col, 0.5)));
    pins[names[i]] = v3(end.x + Math.sign(def.lead[0] || 1) * 0.25, 0.62, end.z);
  });
  const housing = new THREE.Mesh(new RoundedBoxGeometry(0.4, 0.5, 0.85, 2, 0.04), M.black());
  housing.position.set(conn.x + Math.sign(def.lead[0] || 1) * 0.25, 0.3, conn.z);
  g.add(housing);
  let ang = 0;
  void base;
  return finish(g, {
    focus: v3(px, 1.5, pz),
    pins,
    update(board, env, t, dt) {
      const target = board ? board.servo.angle : 0;
      ang += (target - ang) * Math.min(1, dt * 6);
      hornPivot.rotation.y = (ang * Math.PI) / 180;
    },
  });
}

// ---------- MQ gas sensor (6 pins) ----------
function gas(def, ctx) {
  const g = new THREE.Group();
  const names = ['a1', 'h1', 'a2', 'b1', 'h2', 'b2'];
  const pins = names.map((n) => ctx.hole(def.at[n]));
  const c = pins.reduce((s, p) => s.add(p), v3(0, 0, 0)).multiplyScalar(1 / 6);
  const y0 = pins[0].y + 0.4;
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.28, 48), M.plastic(0x2b2c2f, 0.5));
  base.position.set(c.x, y0 + 0.14, c.z);
  const meshCv = document.createElement('canvas');
  meshCv.width = meshCv.height = 256;
  const mg = meshCv.getContext('2d');
  mg.fillStyle = '#9fa5ab';
  mg.fillRect(0, 0, 256, 256);
  mg.fillStyle = '#2a2d31';
  for (let x = 0; x < 256; x += 16) for (let y = 0; y < 256; y += 16) mg.fillRect(x + 3, y + 3, 10, 10);
  const mt = new THREE.CanvasTexture(meshCv);
  mt.wrapS = mt.wrapT = THREE.RepeatWrapping;
  mt.repeat.set(5, 2);
  mt.colorSpace = THREE.SRGBColorSpace;
  const meshMat = new THREE.MeshStandardMaterial({ map: mt, metalness: 0.85, roughness: 0.4 });
  const cage = new THREE.Mesh(new THREE.CylinderGeometry(0.78, 0.82, 0.8, 48), meshMat);
  cage.position.set(c.x, y0 + 0.68, c.z);
  const capTop = new THREE.Mesh(new THREE.CircleGeometry(0.78, 48), meshMat);
  capTop.rotation.x = -Math.PI / 2;
  capTop.position.set(c.x, y0 + 1.081, c.z);
  g.add(base, cage, capTop);
  pins.forEach((p) => g.add(lead([p, v3(p.x, y0, p.z), v3((p.x + c.x) / 2, y0 + 0.02, (p.z + c.z) / 2)], 0.03)));
  // smoke
  const N = 140;
  const geo = new THREE.BufferGeometry();
  const pos = new Float32Array(N * 3);
  const seeds = [];
  for (let i = 0; i < N; i++) seeds.push([Math.random() * Math.PI * 2, Math.random(), Math.random()]);
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const sprite = (() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    const sg = cv.getContext('2d');
    const gr = sg.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)');
    gr.addColorStop(1, 'rgba(255,255,255,0)');
    sg.fillStyle = gr;
    sg.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  })();
  const smokeMat = new THREE.PointsMaterial({ size: 0.9, map: sprite, color: 0xb9c3be, transparent: true, opacity: 0, depthWrite: false });
  const smoke = new THREE.Points(geo, smokeMat);
  smoke.frustumCulled = false;
  g.add(smoke);
  smoke.userData.scenery = true;
  return finish(g, {
    focus: v3(c.x, y0 + 0.6, c.z),
    update(board, env, t) {
      const lvl = env && env.gas !== undefined ? env.gas : 0;
      smokeMat.opacity = Math.min(0.55, lvl * 0.7);
      for (let i = 0; i < N; i++) {
        const [a, r, s] = seeds[i];
        const k = (t * (0.12 + s * 0.12) + r) % 1;
        const rad = 0.4 + k * 2.4 * (0.5 + s);
        pos[i * 3] = c.x + Math.cos(a + k * 2) * rad;
        pos[i * 3 + 1] = y0 + 0.4 + k * 3.2;
        pos[i * 3 + 2] = c.z + Math.sin(a + k * 2) * rad;
      }
      geo.attributes.position.needsUpdate = true;
    },
  });
}

// ---------- LCD 16 x 2 with I2C backpack (Tinkercad's 4-pin LCD) ----------
function lcd(def, ctx) {
  const g = new THREE.Group();
  const [px, pz] = def.pos;
  const acrylic = new THREE.MeshPhysicalMaterial({ color: 0xdff6ff, roughness: 0.08, transmission: 0.9, thickness: 0.3, transparent: true, opacity: 0.55 });
  const base = new THREE.Mesh(new RoundedBoxGeometry(8.8, 0.28, 2.6, 2, 0.1), acrylic);
  base.position.set(px, 0.14, pz);
  g.add(base);
  const tilt = new THREE.Group();
  tilt.position.set(px, 0.28, pz);
  tilt.rotation.x = -0.24;
  g.add(tilt);
  const W = 8.0, H = 3.6, Y0 = 0.55;
  for (const sx of [-1, 1]) {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, Y0 + 0.2, 12), M.steel());
    post.position.set(sx * (W / 2 - 0.4), (Y0 + 0.2) / 2, -0.12);
    tilt.add(post);
  }
  const pcb = new THREE.Mesh(new RoundedBoxGeometry(W, H, 0.16, 2, 0.05), new THREE.MeshPhysicalMaterial({ color: 0x1b7a33, roughness: 0.45, clearcoat: 0.6, clearcoatRoughness: 0.3 }));
  pcb.position.set(0, Y0 + H / 2, 0);
  const bezel = new THREE.Mesh(new RoundedBoxGeometry(7.1, 2.5, 0.45, 2, 0.06), M.matteBlack());
  bezel.position.set(0, Y0 + H / 2 - 0.1, 0.25);
  const screen = new LcdScreen();
  const scrMat = new THREE.MeshPhysicalMaterial({ map: screen.texture, emissiveMap: screen.texture, emissive: 0xffffff, emissiveIntensity: 0, roughness: 0.15, clearcoat: 1, clearcoatRoughness: 0.05 });
  const scr = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 6.5 * (screen.canvas.height / screen.canvas.width)), scrMat);
  scr.position.set(0, Y0 + H / 2 - 0.1, 0.48);
  tilt.add(pcb, bezel, scr);
  // mounting holes
  for (const [hx, hy] of [[-3.7, 0.25], [3.7, 0.25], [-3.7, H - 0.25], [3.7, H - 0.25]]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.05, 8, 20), M.gold());
    ring.position.set(hx, Y0 + hy, 0.085);
    tilt.add(ring);
  }
  // I2C backpack on the back: blue board, chip, contrast trimmer
  const bp = new THREE.Mesh(new RoundedBoxGeometry(4.2, 1.9, 0.12, 2, 0.04), M.pcb(0x1d4fb5));
  bp.position.set(-1.6, Y0 + 1.25, -0.3);
  const chip = new THREE.Mesh(new RoundedBoxGeometry(1.2, 0.7, 0.18, 2, 0.03), M.black());
  chip.position.set(-1.2, Y0 + 1.25, -0.43);
  const trim = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.6, 0.35), M.plastic(0x2a6be0, 0.4));
  trim.position.set(-2.9, Y0 + 1.3, -0.48);
  tilt.add(bp, chip, trim);
  // 4-pin header on the front, bottom left: GND VCC SDA SCL, pins pointing toward the breadboard
  const names = ['gnd', 'vcc', 'sda', 'scl'];
  const hdr = new THREE.Mesh(new THREE.BoxGeometry(4 * 0.254 + 0.1, 0.25, 0.25), M.black());
  hdr.position.set(-3.1, Y0 + 0.32, 0.2);
  tilt.add(hdr);
  const lbl = labelTexture('GND  VCC  SDA  SCL', { size: 44, color: '#e8f5e9', font: 'Barlow', weight: 700 });
  const lm = new THREE.Mesh(new THREE.PlaneGeometry(0.2 * lbl.aspect * 0.7, 0.2 * 0.7), new THREE.MeshBasicMaterial({ map: lbl.texture, transparent: true }));
  lm.position.set(-3.1, Y0 + 0.72, 0.09);
  tilt.add(lm);
  const pins = {}, pinOut = {};
  tilt.updateMatrixWorld(true);
  g.updateMatrixWorld(true);
  const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(tilt.quaternion).normalize();
  names.forEach((n, i) => {
    const x = -3.1 - 1.5 * 0.254 + i * 0.254;
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.55), M.gold());
    pin.position.set(x, Y0 + 0.32, 0.52);
    tilt.add(pin);
    pins[n] = tilt.localToWorld(v3(x, Y0 + 0.32, 0.8));
    pinOut[n] = fwd.clone();
  });
  const glow = glowSprite(0xb7ff5a, 9);
  glow.position.copy(tilt.localToWorld(v3(0, Y0 + H / 2, 1.2)));
  g.add(glow);
  let ver = -1, wasOn = null;
  return finish(g, {
    focus: tilt.localToWorld(v3(0, Y0 + H / 2, 0)),
    screenPoint: tilt.localToWorld(v3(0, Y0 + H / 2, 0.5)),
    pins,
    pinOut,
    update(board) {
      const on = !!(board && board.lcd.on);
      if (!board) {
        if (wasOn !== false || ver !== -1) {
          screen.draw(['', ''], false);
          ver = -1;
        }
      } else if (board.lcd.version !== ver || wasOn !== on) {
        screen.draw(board.lcd.rows, on);
        ver = board.lcd.version;
      }
      wasOn = on;
      scrMat.emissiveIntensity = on ? 0.55 : 0;
      glow.material.opacity = on ? 0.1 : 0;
    },
  });
}

// ---------- Potentiometer ----------
function pot(def, ctx) {
  const g = new THREE.Group();
  const pins = ['t1', 'w', 't2'].map((n) => ctx.hole(def.at[n]));
  const c = pins[1];
  const y0 = c.y + 0.35;
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.32, 40), M.plastic(0x2357b8, 0.45));
  body.position.set(c.x, y0 + 0.16, c.z - 0.15);
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.45, 24), M.steel());
  shaft.position.set(c.x, y0 + 0.55, c.z - 0.15);
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.05, 0.06), M.matteBlack());
  slot.position.set(c.x, y0 + 0.78, c.z - 0.15);
  slot.rotation.y = 0.7;
  g.add(body, shaft, slot);
  pins.forEach((p) => g.add(lead([p, v3(p.x, y0, p.z)], 0.03)));
  return finish(g, { focus: v3(c.x, y0 + 0.3, c.z) });
}

// ---------- TMP36 (TO-92) ----------
function tmp36(def, ctx) {
  const g = new THREE.Group();
  const pins = ['vs', 'out', 'gnd'].map((n) => ctx.hole(def.at[n]));
  const c = pins[1];
  const y0 = c.y + 0.55;
  const shape = new THREE.Shape();
  shape.absarc(0, 0, 0.25, Math.PI, 0, true);
  shape.lineTo(0.25, 0);
  shape.lineTo(-0.25, 0);
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.5, bevelEnabled: false, curveSegments: 24 });
  const body = new THREE.Mesh(geo, M.black());
  body.rotation.x = -Math.PI / 2;
  body.position.set(c.x, y0, c.z);
  g.add(body);
  const tl = labelTexture('TMP36', { size: 70, color: '#cfd3d6' });
  const lbl = new THREE.Mesh(new THREE.PlaneGeometry(0.11 * tl.aspect, 0.11), new THREE.MeshBasicMaterial({ map: tl.texture, transparent: true }));
  lbl.position.set(c.x, y0 + 0.28, c.z + 0.005);
  g.add(lbl);
  pins.forEach((p, i) => g.add(lead([p, v3(p.x, y0 - 0.2, p.z), v3(c.x + (i - 1) * 0.1, y0 + 0.02, c.z - 0.1)], 0.025)));
  const heat = glowSprite(0xff6a3c, 3.4);
  heat.position.set(c.x, y0 + 0.3, c.z);
  g.add(heat);
  const frost = glowSprite(0x7fd8ff, 3.4);
  frost.position.copy(heat.position);
  g.add(frost);
  return finish(g, {
    focus: v3(c.x, y0 + 0.25, c.z),
    update(board, env) {
      const T = env && env.temp !== undefined ? env.temp : 25;
      heat.material.opacity = Math.max(0, (T - 25) / 100) * 0.9;
      frost.material.opacity = Math.max(0, (25 - T) / 65) * 0.8;
    },
  });
}

// ---------- Photoresistor (LDR) with a lamp above it ----------
function ldr(def, ctx) {
  const g = new THREE.Group();
  const A = ctx.hole(def.at.a), B = ctx.hole(def.at.b);
  const c = mid(A, B);
  const y0 = A.y + 0.7;
  const cv = document.createElement('canvas');
  cv.width = cv.height = 256;
  const cg = cv.getContext('2d');
  cg.fillStyle = '#e9e2cf';
  cg.beginPath();
  cg.arc(128, 128, 128, 0, Math.PI * 2);
  cg.fill();
  cg.strokeStyle = '#c4572a';
  cg.lineWidth = 16;
  cg.beginPath();
  for (let i = 0; i < 6; i++) {
    const y = 50 + i * 31;
    cg.moveTo(i % 2 ? 200 : 56, y);
    cg.lineTo(i % 2 ? 56 : 200, y);
    if (i < 5) cg.lineTo(i % 2 ? 56 : 200, y + 31);
  }
  cg.stroke();
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  const disk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.1, 32), [M.plastic(0xd8cfb7), new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 }), M.plastic(0xd8cfb7)]);
  disk.position.set(c.x, y0 + 0.1, c.z);
  g.add(disk);
  g.add(lead([A, v3(A.x, y0 + 0.05, A.z)]), lead([B, v3(B.x, y0 + 0.05, B.z)]));
  const sun = new THREE.Mesh(new THREE.SphereGeometry(0.5, 24, 16), new THREE.MeshStandardMaterial({ color: 0xfff1c2, emissive: 0xffd36b, emissiveIntensity: 1 }));
  sun.position.set(c.x, y0 + 4.2, c.z);
  const sunGlow = glowSprite(0xffd36b, 5);
  sunGlow.position.copy(sun.position);
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(1.4, 4, 40, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffe3a0, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  beam.position.set(c.x, y0 + 2.2, c.z);
  g.add(sun, sunGlow, beam);
  sun.userData.scenery = true; sunGlow.userData.scenery = true; beam.userData.scenery = true;
  return finish(g, {
    focus: v3(c.x, y0 + 0.1, c.z),
    sceneFocus: v3(c.x, y0 + 1.8, c.z),
    update(board, env) {
      const L = env && env.light !== undefined ? env.light : 0.5;
      sun.material.emissiveIntensity = 0.2 + L * 2.4;
      sunGlow.material.opacity = L * 0.9;
      beam.material.opacity = L * 0.14;
    },
  });
}

// ---------- Force sensor (FSR) ----------
function fsr(def, ctx) {
  const g = new THREE.Group();
  const A = ctx.hole(def.at.a), B = ctx.hole(def.at.b);
  const c = mid(A, B);
  const padZ = c.z - 3.4;
  const tailEnd = c.z - 1.5;
  const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.05, 48), M.plastic(0x2c2c2a, 0.6));
  pad.position.set(c.x, 0.03, padZ);
  const ringMat = new THREE.MeshStandardMaterial({ color: 0xd8b25a, metalness: 0.8, roughness: 0.35, emissive: 0xff7a2a, emissiveIntensity: 0 });
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.06, 48), ringMat);
  ring.position.set(c.x, 0.04, padZ);
  const tailLen = tailEnd - (padZ + 0.9);
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.04, tailLen), M.plastic(0x2c2c2a, 0.6));
  tail.position.set(c.x, 0.03, padZ + 0.9 + tailLen / 2);
  g.add(pad, ring, tail);
  for (const H of [A, B]) g.add(lead([H, v3(H.x, H.y + 0.3, H.z), v3(H.x, H.y + 0.3, tailEnd), v3(H.x, 0.06, tailEnd)]));
  const finger = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 1.6, 8, 20), new THREE.MeshStandardMaterial({ color: 0xe0a07a, roughness: 0.6 }));
  finger.position.set(c.x, 2.5, padZ);
  g.add(finger);
  finger.userData.scenery = true;
  let f = 0;
  return finish(g, {
    focus: v3(c.x, 0.2, padZ),
    sceneFocus: v3(c.x, 0.6, padZ + 1.4),
    update(board, env, t, dt) {
      const target = env && env.force !== undefined ? env.force : 0;
      f += (target - f) * Math.min(1, dt * 12);
      finger.position.y = 2.6 - Math.min(1, f / 1.5 + (f > 0.05 ? 0.4 : 0)) * 1.4;
      ringMat.emissiveIntensity = Math.min(1, f / 10) * 1.8;
    },
  });
}

// ---------- Flex sensor (bends upward) ----------
function flex(def, ctx) {
  const g = new THREE.Group();
  const A = ctx.hole(def.at.a), B = ctx.hole(def.at.b);
  const c = mid(A, B);
  const L = 5.2;
  const geo = new THREE.BoxGeometry(0.62, 0.05, L, 1, 1, 60);
  geo.translate(0, 0, -L / 2);
  const base = geo.attributes.position.array.slice();
  const cv = document.createElement('canvas');
  cv.width = 64;
  cv.height = 512;
  const fg = cv.getContext('2d');
  fg.fillStyle = '#20252b';
  fg.fillRect(0, 0, 64, 512);
  fg.fillStyle = '#c9b46a';
  for (let y = 20; y < 500; y += 18) fg.fillRect(10, y, 44, 6);
  const ft = new THREE.CanvasTexture(cv);
  ft.colorSpace = THREE.SRGBColorSpace;
  const strip = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: ft, roughness: 0.5 }));
  const rootZ = c.z - 1.75;
  const root = new THREE.Group();
  root.position.set(c.x, 0.06, rootZ);
  root.add(strip);
  g.add(root);
  const tab = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.12, 0.4), M.black());
  tab.position.set(c.x, 0.1, rootZ + 0.2);
  g.add(tab);
  for (const H of [A, B]) g.add(lead([H, v3(H.x, H.y + 0.3, H.z), v3(H.x, H.y + 0.3, rootZ + 0.3), v3(H.x, 0.14, rootZ + 0.3)]));
  const pos = geo.attributes.position;
  let bend = -1;
  return finish(g, {
    focus: v3(c.x, 0.5, rootZ - 2.6),
    sceneFocus: v3(c.x, 1, rootZ - 2),
    update(board, env) {
      const k = env && env.flex !== undefined ? env.flex : 0;
      if (Math.abs(k - bend) < 0.002) return;
      bend = k;
      const total = k * Math.PI * 0.75; // up to 135 degrees
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
        const s = -z; // distance along strip
        if (total < 0.001) {
          pos.setXYZ(i, x, y, z);
          continue;
        }
        const R = L / total;
        const th = s / R;
        const ny = R - (R - y) * Math.cos(th);
        const nz = -(R - y) * Math.sin(th);
        pos.setXYZ(i, x, ny, nz);
      }
      pos.needsUpdate = true;
      geo.computeVertexNormals();
    },
  });
}

const FACTORIES = { led, rgbLed, resistor, button, buzzer, pir, ultrasonic, servo, gas, lcd, pot, tmp36, ldr, fsr, flex };

export function buildPart(def, ctx) {
  const f = FACTORIES[def.type];
  if (!f) throw new Error('Unknown part ' + def.type);
  const obj = f(def, ctx);
  if (ctx.zones !== false) {
    const z = buildZone(def, obj, ctx);
    if (z) {
      z.visible = false;
      obj.zone = z;
    }
  }
  return obj;
}

export { rod };
