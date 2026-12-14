// Sensing zones: what each sensor can "see", drawn as soft translucent shapes with crisp edges.
import * as THREE from 'three';
import { labelTexture } from './textures.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);

function fill(color, opacity = 0.1) {
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending });
}
function edge(color, opacity = 0.6) {
  return new THREE.LineBasicMaterial({ color, transparent: true, opacity, depthWrite: false });
}
function tag(text, color = '#c8ff5a', h = 0.42) {
  const t = labelTexture(text, { size: 56, color, font: 'Oxanium', weight: 700 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(h * t.aspect, h), new THREE.MeshBasicMaterial({ map: t.texture, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  return m;
}
const centroid = (pts) => pts.reduce((s, p) => s.add(p), v3(0, 0, 0)).multiplyScalar(1 / pts.length);

// Flat fan on the desk with range rings, opening toward -z.
function fan(origin, radius, degrees, color, rings, labels) {
  const g = new THREE.Group();
  const half = (degrees * Math.PI) / 360;
  const start = -Math.PI / 2 - half; // centred on -z
  // CircleGeometry lies in XY; after turning flat, angle 90 degrees points to -z.
  const shape = new THREE.Mesh(new THREE.CircleGeometry(radius, 64, Math.PI / 2 - half, half * 2), fill(color, 0.09));
  shape.rotation.x = -Math.PI / 2;
  g.add(shape);
  for (let i = 1; i <= rings; i++) {
    const r = (radius * i) / rings;
    const pts = [];
    for (let k = 0; k <= 48; k++) {
      const a = start + (half * 2 * k) / 48;
      pts.push(v3(Math.cos(a) * r, 0, Math.sin(a) * r));
    }
    g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), edge(color, 0.35 + (i === rings ? 0.3 : 0))));
    if (labels && labels[i - 1]) {
      const t = tag(labels[i - 1], '#' + new THREE.Color(color).getHexString(), 0.36);
      t.rotation.x = -Math.PI / 2;
      t.position.set(0, 0.02, -r + 0.35);
      g.add(t);
    }
  }
  for (const a of [start, start + half * 2]) g.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([v3(0, 0, 0), v3(Math.cos(a) * radius, 0, Math.sin(a) * radius)]), edge(color, 0.7)));
  g.position.copy(origin);
  return g;
}

export function buildZone(def, obj, ctx) {
  const hole = (k) => ctx.hole(def.at[k]);
  switch (def.type) {
    case 'pir': {
      const c = centroid([hole('sig'), hole('pwr'), hole('gnd')]);
      const g = fan(v3(c.x, 0.04, c.z - 0.9), 9, 110, 0xffa35c, 3, ['2 m', '4 m', '6 m']);
      const t = tag('PIR SENSING ZONE  110°', '#ffb37a', 0.4);
      t.rotation.x = -Math.PI / 2;
      t.position.set(c.x, 0.05, c.z - 10.4);
      const z = new THREE.Group();
      z.add(g, t);
      return z;
    }
    case 'ultrasonic': {
      const c = centroid([hole('vcc'), hole('gnd')]);
      const g = new THREE.Group();
      const L = 16.5;
      const half = (15 * Math.PI) / 360;
      const R = Math.tan(half) * L + 0.8;
      const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.8, R, L, 48, 1, true), fill(0x7fe3ff, 0.07));
      cone.rotation.x = Math.PI / 2;
      cone.position.set(c.x, c.y + 1.45, c.z - 1.6 - L / 2);
      g.add(cone);
      const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.CylinderGeometry(0.8, R, L, 12, 1, true), 30), edge(0x7fe3ff, 0.35));
      outline.rotation.copy(cone.rotation);
      outline.position.copy(cone.position);
      g.add(outline);
      [['2 cm', 0.1], ['1 m', 4.5], ['2 m', 9], ['4 m', 16.5]].forEach(([txt, d]) => {
        const t = tag(txt, '#7fe3ff', 0.34);
        t.rotation.x = -Math.PI / 2;
        t.position.set(c.x + R * (d / L) + 1.4, 0.05, c.z - 1.6 - d);
        g.add(t);
        const tick = new THREE.Mesh(new THREE.PlaneGeometry(1.2, 0.04), fill(0x7fe3ff, 0.6));
        tick.rotation.x = -Math.PI / 2;
        tick.position.set(c.x + R * (d / L) + 0.4, 0.04, c.z - 1.6 - d);
        g.add(tick);
      });
      const t = tag('15° BEAM, 2 cm TO 4 m', '#7fe3ff', 0.38);
      t.position.set(c.x, c.y + 4.4, c.z - 6);
      g.add(t);
      return g;
    }
    case 'ldr': {
      const c = centroid([hole('a'), hole('b')]);
      const g = new THREE.Group();
      const cone = new THREE.Mesh(new THREE.ConeGeometry(2.4, 3.6, 48, 1, true), fill(0xffe08a, 0.08));
      cone.position.set(c.x, c.y + 2.6, c.z);
      g.add(cone);
      const t = tag('LIGHT IN', '#ffe08a', 0.36);
      t.position.set(c.x + 2.2, c.y + 2.4, c.z);
      g.add(t);
      return g;
    }
    case 'gas': {
      const c = centroid(['a1', 'h1', 'a2', 'b1', 'h2', 'b2'].map(hole));
      const g = new THREE.Group();
      const s = new THREE.Mesh(new THREE.SphereGeometry(2.6, 40, 24), fill(0xc8ff5a, 0.05));
      s.position.set(c.x, c.y + 1.2, c.z);
      const w = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(2.6, 2)), edge(0xc8ff5a, 0.12));
      w.position.copy(s.position);
      const t = tag('SNIFFS THE AIR AROUND IT', '#c8ff5a', 0.34);
      t.position.set(c.x, c.y + 4.2, c.z);
      g.add(s, w, t);
      return g;
    }
    case 'tmp36': {
      const c = hole('out');
      const g = new THREE.Group();
      const s = new THREE.Mesh(new THREE.SphereGeometry(1.1, 32, 20), fill(0xff8a5c, 0.07));
      s.position.set(c.x, c.y + 0.8, c.z);
      const t = tag('FEELS NEARBY AIR', '#ff9a6c', 0.32);
      t.position.set(c.x, c.y + 2.2, c.z);
      g.add(s, t);
      return g;
    }
    case 'fsr': {
      const f = obj.focus;
      const g = new THREE.Group();
      const d = new THREE.Mesh(new THREE.CircleGeometry(0.78, 48), fill(0xc8ff5a, 0.25));
      d.rotation.x = -Math.PI / 2;
      d.position.set(f.x, 0.09, f.z);
      const r = new THREE.Mesh(new THREE.RingGeometry(0.78, 0.84, 48), fill(0xc8ff5a, 0.8));
      r.rotation.x = -Math.PI / 2;
      r.position.copy(d.position);
      const t = tag('PRESS HERE', '#c8ff5a', 0.34);
      t.rotation.x = -Math.PI / 2;
      t.position.set(f.x, 0.1, f.z - 1.4);
      g.add(d, r, t);
      return g;
    }
    case 'flex': {
      const c = centroid([hole('a'), hole('b')]);
      const g = new THREE.Group();
      const root = v3(c.x, 0.06, c.z - 1.75);
      const arc = new THREE.Mesh(new THREE.CircleGeometry(5.2, 48, 0, (135 * Math.PI) / 180), fill(0xc8ff5a, 0.07));
      arc.rotation.y = Math.PI / 2;
      arc.position.copy(root);
      const t = tag('BEND 0° TO 135°', '#c8ff5a', 0.36);
      t.position.set(c.x + 1.2, 3.4, root.z - 2.6);
      g.add(arc, t);
      return g;
    }
  }
  return null;
}
