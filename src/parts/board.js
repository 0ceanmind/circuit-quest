import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { M, glowSprite, v3, lead } from './materials.js';
import { unoTexture, breadboardTexture } from './textures.js';
import { UNO, UNO_PINS, BB, unoPin } from '../engine/layout.js';

function shadowAll(o) {
  o.traverse((c) => {
    if (c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
  return o;
}

export function buildBreadboard() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    new RoundedBoxGeometry(BB.width, BB.top, BB.depth, 4, 0.12),
    new THREE.MeshStandardMaterial({ color: 0xcfccc2, roughness: 0.7 })
  );
  body.position.y = BB.top / 2;
  g.add(body);
  const top = new THREE.Mesh(
    new THREE.PlaneGeometry(BB.width - 0.08, BB.depth - 0.08),
    new THREE.MeshStandardMaterial({ map: breadboardTexture(), roughness: 0.72, color: 0xd9d6cc })
  );
  top.rotation.x = -Math.PI / 2;
  top.position.y = BB.top + 0.002;
  g.add(top);
  return shadowAll(g);
}

// Arduino Uno with live "L" and "ON" LEDs.
export function buildUno() {
  const g = new THREE.Group();
  const { w, d, pcbY } = UNO;
  const shape = new THREE.Shape();
  const r = 0.12;
  const x0 = -w / 2, z0 = -d / 2;
  shape.moveTo(x0 + r, z0);
  shape.lineTo(x0 + w - 0.5, z0);
  shape.lineTo(x0 + w, z0 + 0.4);
  shape.lineTo(x0 + w, z0 + d - 0.3);
  shape.lineTo(x0 + w - 0.3, z0 + d);
  shape.lineTo(x0 + r, z0 + d);
  shape.quadraticCurveTo(x0, z0 + d, x0, z0 + d - r);
  shape.lineTo(x0, z0 + r);
  shape.quadraticCurveTo(x0, z0, x0 + r, z0);
  const pcb = new THREE.Mesh(
    new THREE.ExtrudeGeometry(shape, { depth: 0.16, bevelEnabled: false }),
    new THREE.MeshPhysicalMaterial({ color: 0x07707b, roughness: 0.4, metalness: 0.05, clearcoat: 0.7, clearcoatRoughness: 0.25 })
  );
  pcb.rotation.x = Math.PI / 2;
  pcb.position.y = pcbY;
  g.add(pcb);

  const top = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshPhysicalMaterial({ map: unoTexture(), roughness: 0.38, metalness: 0.05, clearcoat: 0.8, clearcoatRoughness: 0.2 })
  );
  top.rotation.x = -Math.PI / 2;
  top.position.y = pcbY + 0.002;
  g.add(top);

  // standoffs
  for (const [sx, sz] of [[-w / 2 + 0.5, -d / 2 + 0.5], [-w / 2 + 0.5, d / 2 - 0.5], [w / 2 - 0.5, -d / 2 + 0.5], [w / 2 - 0.5, d / 2 - 0.5]]) {
    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, pcbY - 0.16, 12), M.plastic(0x2a2d31));
    s.position.set(sx, (pcbY - 0.16) / 2, sz);
    g.add(s);
  }

  // headers (each pin gets a socket)
  const holeMat = new THREE.MeshBasicMaterial({ color: 0x050505 });
  const headerMat = M.plastic(0x161719, 0.6);
  const groups = { far: [], near: [] };
  for (const name of Object.keys(UNO_PINS)) {
    const p = unoPin(name);
    groups[p.edge].push(p);
    const lx = p.x - UNO.cx, lz = p.z - UNO.cz;
    const block = new THREE.Mesh(new THREE.BoxGeometry(0.25, UNO.headerH, 0.25), headerMat);
    block.position.set(lx, pcbY + UNO.headerH / 2, lz);
    g.add(block);
    const hole = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.1), holeMat);
    hole.rotation.x = -Math.PI / 2;
    hole.position.set(lx, pcbY + UNO.headerH + 0.002, lz);
    g.add(hole);
    const contact = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.06), M.gold());
    contact.position.set(lx, pcbY + UNO.headerH - 0.05, lz);
    g.add(contact);
  }

  // USB-B and barrel jack on the left edge
  const usb = new THREE.Mesh(new RoundedBoxGeometry(1.6, 1.1, 1.2, 2, 0.05), M.steel());
  usb.position.set(-w / 2 + 0.55, pcbY + 0.55, -d / 2 + 1.35);
  g.add(usb);
  const usbHole = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.7, 0.8), M.matteBlack());
  usbHole.position.set(-w / 2 - 0.26, pcbY + 0.55, -d / 2 + 1.35);
  g.add(usbHole);
  const jack = new THREE.Mesh(new RoundedBoxGeometry(1.4, 1.05, 0.9, 2, 0.08), M.black());
  jack.position.set(-w / 2 + 0.45, pcbY + 0.52, d / 2 - 0.85);
  g.add(jack);

  // ATmega328P in DIP socket
  const chip = new THREE.Mesh(new RoundedBoxGeometry(3.55, 0.36, 0.78, 2, 0.04), M.black());
  chip.position.set(0.95, pcbY + 0.36, d / 2 - 1.55);
  g.add(chip);
  const sock = new THREE.Mesh(new THREE.BoxGeometry(3.7, 0.18, 1.0), M.plastic(0x2a2b2e));
  sock.position.set(0.95, pcbY + 0.09, d / 2 - 1.55);
  g.add(sock);
  for (let i = 0; i < 14; i++) {
    for (const side of [-1, 1]) {
      const pin = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.16, 0.08), M.steel());
      pin.position.set(0.95 - 1.65 + i * 0.254, pcbY + 0.22, d / 2 - 1.55 + side * 0.44);
      g.add(pin);
    }
  }
  const dot = new THREE.Mesh(new THREE.CircleGeometry(0.06, 16), M.plastic(0x3a3c40));
  dot.rotation.x = -Math.PI / 2;
  dot.position.set(0.95 - 1.55, pcbY + 0.545, d / 2 - 1.55);
  g.add(dot);

  // crystal, regulator, capacitors, reset button
  const xtal = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.35, 0.45, 3, 0.17), M.steel());
  xtal.position.set(-0.35, pcbY + 0.18, -0.3);
  g.add(xtal);
  for (const [cx, cz] of [[-1.7, d / 2 - 0.55], [-1.05, d / 2 - 0.55]]) {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.75, 20), M.plastic(0x2a2c30, 0.35));
    cap.position.set(cx, pcbY + 0.375, cz);
    g.add(cap);
    const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.01, 20), M.steel());
    capTop.position.set(cx, pcbY + 0.755, cz);
    g.add(capTop);
  }
  const reg = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.25, 0.55), M.black());
  reg.position.set(-2.1, pcbY + 0.13, d / 2 - 1.9);
  g.add(reg);
  const rst = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.3, 0.6), M.plastic(0xc9c9c2));
  rst.position.set(-w / 2 + 0.75, pcbY + 0.15, -d / 2 + 0.55);
  g.add(rst);
  const rstCap = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.15, 16), M.plastic(0xc0392b, 0.4));
  rstCap.position.set(-w / 2 + 0.75, pcbY + 0.37, -d / 2 + 0.55);
  g.add(rstCap);

  // ICSP headers (2 x 3 gold pins on black bases)
  const icsp = (x, z) => {
    const base = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.12, 0.8), M.black());
    base.position.set(x, pcbY + 0.06, z);
    g.add(base);
    for (let i = 0; i < 2; i++) for (let k = 0; k < 3; k++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.55, 0.06), M.gold());
      p.position.set(x - 0.127 + i * 0.254, pcbY + 0.3, z - 0.254 + k * 0.254);
      g.add(p);
    }
  };
  icsp(w / 2 - 0.35, 0.15);
  icsp(-0.55, -d / 2 + 1.35);
  // USB interface chip (ATmega16U2)
  const u2 = new THREE.Mesh(new RoundedBoxGeometry(0.75, 0.12, 0.75, 2, 0.02), M.black());
  u2.position.set(-1.25, pcbY + 0.06, -d / 2 + 1.25);
  g.add(u2);
  // SMD resistors and capacitors
  const rnd = (() => { let a = 11; return () => ((a = (a * 16807) % 2147483647) / 2147483647); })();
  const smdBody = M.plastic(0x1d1f22, 0.5);
  const capBody = M.plastic(0xb08a5a, 0.5);
  for (let i = 0; i < 22; i++) {
    const x = -2.6 + rnd() * 4.6, z = -1.4 + rnd() * 1.9;
    if (x > -0.9 && x < 0.3 && z > -0.6 && z < 0) continue;
    const cap = rnd() > 0.55;
    const part = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.11), cap ? capBody : smdBody);
    part.position.set(x, pcbY + 0.035, z);
    part.rotation.y = rnd() > 0.5 ? Math.PI / 2 : 0;
    g.add(part);
    for (const e of [-0.085, 0.085]) {
      const end = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.075, 0.115), M.steel());
      end.position.set(e, 0, 0);
      part.add(end);
    }
  }
  // chip marking
  const mark = document.createElement('canvas');
  mark.width = 512;
  mark.height = 112;
  const mg = mark.getContext('2d');
  mg.fillStyle = '#1a1c1f';
  mg.fillRect(0, 0, 512, 112);
  mg.fillStyle = '#9aa0a6';
  mg.font = '700 40px Barlow, sans-serif';
  mg.textBaseline = 'middle';
  mg.fillText('ATMEGA328P-PU', 40, 40);
  mg.font = '500 26px Barlow, sans-serif';
  mg.fillText('1841   AVR', 40, 82);
  const mt = new THREE.CanvasTexture(mark);
  mt.colorSpace = THREE.SRGBColorSpace;
  const chipTop = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.7), new THREE.MeshStandardMaterial({ map: mt, roughness: 0.6 }));
  chipTop.rotation.x = -Math.PI / 2;
  chipTop.position.set(0.95, pcbY + 0.542, d / 2 - 1.55);
  g.add(chipTop);

  // status LEDs
  const smd = (color, x, z) => {
    const mat = new THREE.MeshStandardMaterial({ color: 0x333333, emissive: color, emissiveIntensity: 0, roughness: 0.3 });
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.08, 0.1), mat);
    m.position.set(x, pcbY + 0.04, z);
    g.add(m);
    const glow = glowSprite(color, 0.9);
    glow.position.set(x, pcbY + 0.15, z);
    g.add(glow);
    return { mat, glow };
  };
  const ledL = smd(0xff9a3c, -0.95, -d / 2 + 1.25);
  const ledOn = smd(0x5dff8a, 2.55, -0.25);
  const ledTx = smd(0xffcc55, -0.95, -d / 2 + 1.6);

  g.position.set(UNO.cx, 0, UNO.cz);
  shadowAll(g);

  let txUntil = 0;
  let lastSerial = 0;
  return {
    group: g,
    update(board, t) {
      const powered = !!board;
      ledOn.mat.emissiveIntensity = powered ? 3 : 0;
      ledOn.glow.material.opacity = powered ? 0.6 : 0;
      const l = powered && board.out[13] ? 1 : 0;
      ledL.mat.emissiveIntensity = l * 3;
      ledL.glow.material.opacity = l * 0.7;
      if (board && board.serialVersion !== lastSerial) {
        lastSerial = board.serialVersion;
        txUntil = t + 0.08;
      }
      const tx = t < txUntil ? 1 : 0;
      ledTx.mat.emissiveIntensity = tx * 3;
      ledTx.glow.material.opacity = tx * 0.6;
    },
  };
}

// Little reusable jumper end: plastic housing with a metal tip pointing down.
export function jumperEnd(pos, color, dir) {
  const g = new THREE.Group();
  const housing = new THREE.Mesh(new RoundedBoxGeometry(0.2, 0.42, 0.2, 2, 0.03), M.plastic(color, 0.45));
  housing.position.set(0, 0.36, 0);
  g.add(housing);
  const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.2, 8), M.leg());
  tip.position.set(0, 0.06, 0);
  g.add(tip);
  g.position.copy(pos);
  if (dir) g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  return shadowAll(g);
}

export { lead, v3 };
