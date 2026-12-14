import * as THREE from 'three';
import { glyph } from './font5x7.js';
import { COLS, P, BB, ROWS, RAILS, UNO, UNO_PINS, unoLabel } from '../engine/layout.js';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function tex(c, aniso = 8) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = aniso;
  return t;
}

// Breadboard top face. Canvas x maps to world x, canvas y maps to world z.
export function breadboardTexture() {
  const S = 46 / P; // pixels per cm, keeps the texture under 4096 px wide
  const W = Math.round(BB.width * S);
  const H = Math.round(BB.depth * S);
  const [c, g] = canvas(W, H);
  const X = (x) => (x + BB.width / 2) * S;
  const Z = (z) => (z + BB.depth / 2) * S;

  g.fillStyle = '#ecebe4';
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = Math.random() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(120,110,90,0.05)';
    g.fillRect(Math.random() * W, Math.random() * H, 3, 3);
  }
  // center trench
  g.fillStyle = '#d9d7cd';
  g.fillRect(0, Z(-0.17), W, 0.34 * S);
  // rail lines
  const line = (z, col) => {
    g.fillStyle = col;
    g.fillRect(X(BB.x0 - 0.2), Z(z) - 3, (COLS - 1) * P * S + 0.4 * S, 6);
  };
  line(RAILS['+t'] - 0.24, '#d8434b');
  line(RAILS['-t'] + 0.24, '#2f6fd1');
  line(RAILS['-b'] - 0.24, '#2f6fd1');
  line(RAILS['+b'] + 0.24, '#d8434b');

  // Bevelled square socket: light top lip, shaded inner walls, dark well with a glint of the metal clip.
  const hole = (x, z) => {
    const px = X(x), pz = Z(z), r = 0.072 * S, lip = 5;
    g.fillStyle = '#f4f2ec';
    g.fillRect(px - r - lip, pz - r - lip, (r + lip) * 2, (r + lip) * 2);
    g.fillStyle = '#bdb9ad';
    g.fillRect(px - r - lip + 2, pz - r - lip + 2, (r + lip) * 2 - 2, (r + lip) * 2 - 2);
    const grd = g.createLinearGradient(px, pz - r, px, pz + r);
    grd.addColorStop(0, '#0c0d0f');
    grd.addColorStop(0.65, '#1f2124');
    grd.addColorStop(1, '#3a3d41');
    g.fillStyle = grd;
    g.fillRect(px - r, pz - r, r * 2, r * 2);
    g.fillStyle = 'rgba(210, 205, 190, 0.35)';
    g.fillRect(px - r * 0.45, pz + r * 0.35, r * 0.9, r * 0.25);
  };
  for (let col = 1; col <= COLS; col++) {
    const x = BB.x0 + (col - 1) * P;
    for (const z of Object.values(ROWS)) hole(x, z);
    if (col % 6 !== 0) for (const z of Object.values(RAILS)) hole(x, z);
  }
  g.fillStyle = '#7d7a70';
  g.font = `600 ${0.17 * S}px Barlow, sans-serif`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const [k, z] of Object.entries(ROWS)) {
    g.fillText(k, X(BB.x0 - 0.36), Z(z));
    g.fillText(k, X(BB.x0 + (COLS - 1) * P + 0.36), Z(z));
  }
  for (let col = 1; col <= COLS; col++) {
    if (col === 1 || col % 5 === 0) {
      const x = X(BB.x0 + (col - 1) * P);
      g.fillText(String(col), x, Z(ROWS.a + 0.27));
      g.fillText(String(col), x, Z(ROWS.j - 0.27));
    }
  }
  g.font = `700 ${0.2 * S}px Barlow, sans-serif`;
  g.fillStyle = '#d8434b';
  g.fillText('+', X(BB.x0 - 0.36), Z(RAILS['+b']));
  g.fillText('+', X(BB.x0 - 0.36), Z(RAILS['+t']));
  g.fillStyle = '#2f6fd1';
  g.fillText('-', X(BB.x0 - 0.36), Z(RAILS['-b']));
  g.fillText('-', X(BB.x0 - 0.36), Z(RAILS['-t']));
  return tex(c);
}

// Uno top face silkscreen. Canvas x along board width, y along depth (far edge at top).
export function unoTexture() {
  const S = 300; // px per cm
  const W = Math.round(UNO.w * S), H = Math.round(UNO.d * S);
  const [c, g] = canvas(W, H);
  const grd = g.createLinearGradient(0, 0, W, H);
  grd.addColorStop(0, '#0b7f8a');
  grd.addColorStop(1, '#086470');
  g.fillStyle = grd;
  g.fillRect(0, 0, W, H);
  // copper traces under mask
  g.strokeStyle = 'rgba(120, 230, 225, 0.16)';
  g.lineWidth = 6;
  g.lineCap = 'round';
  const rnd = mulberry(7);
  for (let i = 0; i < 46; i++) {
    let x = rnd() * W, y = rnd() * H;
    g.beginPath();
    g.moveTo(x, y);
    for (let k = 0; k < 3; k++) {
      if (rnd() > 0.5) x += (rnd() - 0.5) * 500; else y += (rnd() - 0.5) * 500;
      g.lineTo(x, y);
    }
    g.stroke();
  }
  g.fillStyle = 'rgba(160, 240, 235, 0.22)';
  for (let i = 0; i < 70; i++) {
    g.beginPath();
    g.arc(rnd() * W, rnd() * H, 9, 0, Math.PI * 2);
    g.fill();
  }
  const IN = 2.54 * S;
  g.fillStyle = '#eef6f2';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  for (const [name, p] of Object.entries(UNO_PINS)) {
    const x = p.x * IN;
    const far = p.edge === 'far';
    const y = H - p.y * IN + (far ? 0.42 * S : -0.42 * S);
    g.save();
    g.translate(x, y);
    g.rotate(-Math.PI / 2);
    g.font = `600 ${0.15 * S}px Barlow, sans-serif`;
    g.textAlign = far ? 'right' : 'left';
    g.fillText(unoLabel(name), 0, 0);
    g.restore();
  }
  g.font = `700 ${0.2 * S}px Oxanium, sans-serif`;
  g.fillText('DIGITAL (PWM ~)', 1.95 * IN, 0.95 * S);
  g.fillText('POWER', 1.44 * IN, H - 0.95 * S);
  g.fillText('ANALOG IN', 2.29 * IN, H - 0.95 * S);
  g.font = `800 ${0.62 * S}px Oxanium, sans-serif`;
  g.fillStyle = 'rgba(238, 246, 242, 0.92)';
  g.fillText('UNO', 1.35 * IN, H * 0.5);
  g.font = `600 ${0.16 * S}px Barlow, sans-serif`;
  g.fillText('MICROCONTROLLER BOARD', 1.35 * IN, H * 0.5 + 0.45 * S);
  // board outline mounting holes
  g.fillStyle = '#d9d2c0';
  for (const [hx, hy] of [[0.55, 0.1], [0.6, 2.0], [2.6, 0.3], [2.6, 1.4]]) {
    g.beginPath();
    g.arc(hx * IN, H - hy * IN, 0.17 * S, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#0b2b2b';
    g.beginPath();
    g.arc(hx * IN, H - hy * IN, 0.11 * S, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#d9d2c0';
  }
  return tex(c);
}

// Desk mat: dark solder-mask green with a fine grid.
export function deskTexture() {
  const [c, g] = canvas(2048, 2048);
  g.fillStyle = '#0b1c1b';
  g.fillRect(0, 0, 2048, 2048);
  g.strokeStyle = 'rgba(126, 190, 172, 0.09)';
  g.lineWidth = 2;
  for (let i = 0; i <= 2048; i += 64) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 2048); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(2048, i); g.stroke();
  }
  g.strokeStyle = 'rgba(126, 190, 172, 0.18)';
  g.lineWidth = 3;
  for (let i = 0; i <= 2048; i += 320) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 2048); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(2048, i); g.stroke();
  }
  const t = tex(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(6, 6);
  return t;
}

// 16x2 character LCD, drawn as a real 5x8 dot matrix.
export class LcdScreen {
  constructor(theme = 'green') {
    this.dot = 7;
    this.gap = 1;
    const cellW = 5 * (this.dot + this.gap) + 6;
    const cellH = 8 * (this.dot + this.gap) + 8;
    this.cellW = cellW;
    this.cellH = cellH;
    this.pad = 18;
    const W = 16 * cellW + this.pad * 2;
    const H = 2 * cellH + this.pad * 2;
    [this.canvas, this.g] = canvas(W, H);
    this.texture = tex(this.canvas);
    this.theme = theme;
    this.draw(['', ''], false);
  }
  draw(rows, on) {
    const g = this.g;
    const lit = on;
    const bg = lit ? '#9bd43a' : '#4c6b2a';
    g.fillStyle = bg;
    g.fillRect(0, 0, this.canvas.width, this.canvas.height);
    for (let r = 0; r < 2; r++) {
      const text = (rows[r] || '').padEnd(16, ' ');
      for (let col = 0; col < 16; col++) {
        const gl = glyph(text[col]);
        const ox = this.pad + col * this.cellW;
        const oy = this.pad + r * this.cellH;
        for (let x = 0; x < 5; x++) {
          for (let y = 0; y < 8; y++) {
            const on = y < 7 && (gl[x] >> y) & 1;
            g.fillStyle = on ? (lit ? '#1b2a0e' : '#26361a') : lit ? 'rgba(40, 70, 10, 0.13)' : 'rgba(0,0,0,0.08)';
            g.fillRect(ox + x * (this.dot + this.gap), oy + y * (this.dot + this.gap), this.dot, this.dot);
          }
        }
      }
    }
    this.texture.needsUpdate = true;
  }
}

export function resistorBands(ohms) {
  const map = { 220: ['#d43c3c', '#d43c3c', '#6b3f1d'], 10000: ['#6b3f1d', '#1a1a1a', '#e08a2c'], 4700: ['#e3c51f', '#7a3fb5', '#d43c3c'], 47000: ['#e3c51f', '#7a3fb5', '#e08a2c'] };
  return [...(map[ohms] || map[220]), '#c9a227'];
}

export function mulberry(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function labelTexture(text, { size = 64, color = '#eef6f2', font = 'Oxanium', weight = 700 } = {}) {
  const [c, g] = canvas(1024, 160);
  g.font = `${weight} ${size}px ${font}, sans-serif`;
  const w = Math.min(1024, Math.ceil(g.measureText(text).width) + 40);
  c.width = w;
  g.font = `${weight} ${size}px ${font}, sans-serif`;
  g.fillStyle = color;
  g.textBaseline = 'middle';
  g.fillText(text, 20, 80);
  return { texture: tex(c), aspect: w / 160 };
}
