import * as THREE from 'three';

const cache = new Map();
function once(key, make) {
  if (!cache.has(key)) cache.set(key, make());
  return cache.get(key);
}

export const M = {
  leg: () => once('leg', () => new THREE.MeshStandardMaterial({ color: 0xd9dce0, metalness: 0.95, roughness: 0.28 })),
  steel: () => once('steel', () => new THREE.MeshStandardMaterial({ color: 0xb9bec4, metalness: 1, roughness: 0.32 })),
  gold: () => once('gold', () => new THREE.MeshStandardMaterial({ color: 0xd8b25a, metalness: 1, roughness: 0.3 })),
  black: () => once('black', () => new THREE.MeshStandardMaterial({ color: 0x1a1c1f, roughness: 0.55, metalness: 0.05 })),
  matteBlack: () => once('mblack', () => new THREE.MeshStandardMaterial({ color: 0x121315, roughness: 0.85 })),
  white: () => once('white', () => new THREE.MeshStandardMaterial({ color: 0xf1f1ec, roughness: 0.45 })),
  plastic: (hex, rough = 0.5) => once('p' + hex + rough, () => new THREE.MeshStandardMaterial({ color: hex, roughness: rough, metalness: 0.02 })),
  pcb: (hex) => once('pcb' + hex, () => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.42, metalness: 0.08 })),
};

let glowTex;
export function glowTexture() {
  if (glowTex) return glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.25, 'rgba(255,255,255,0.55)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 128, 128);
  glowTex = new THREE.CanvasTexture(c);
  glowTex.colorSpace = THREE.SRGBColorSpace;
  return glowTex;
}

export function glowSprite(color, scale = 1) {
  const s = new THREE.Sprite(
    new THREE.SpriteMaterial({ map: glowTexture(), color, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  s.scale.setScalar(scale);
  return s;
}

// Cylinder between two points.
export function rod(a, b, r, mat) {
  const dir = new THREE.Vector3().subVectors(b, a);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(r, r, len, 10);
  const m = new THREE.Mesh(geo, mat);
  m.position.copy(a).addScaledVector(dir, 0.5);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  m.castShadow = true;
  return m;
}

// Bent lead through a list of points with rounded joints.
export function lead(points, r = 0.028, mat = M.leg()) {
  const g = new THREE.Group();
  for (let i = 0; i < points.length - 1; i++) g.add(rod(points[i], points[i + 1], r, mat));
  for (let i = 1; i < points.length - 1; i++) {
    const s = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6), mat);
    s.position.copy(points[i]);
    g.add(s);
  }
  return g;
}

export const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
