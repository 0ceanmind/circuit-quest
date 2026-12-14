// LCD 16x2 with I2C backpack: dot cells, the four I2C wires, the backpack, setCursor/print and trailing spaces.
import { el, group, label, box, loop, slider, button, readout, C } from '../kit.js';

// 5x7 glyphs (the 8th row of each cell is kept for the cursor), close to the LCD's own character set.
const F = {
  A: '01110 10001 10001 10001 11111 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110', C: '01110 10001 10000 10000 10000 10001 01110',
  D: '11100 10010 10001 10001 10001 10010 11100', E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000',
  G: '01110 10001 10000 10111 10001 10001 01111', H: '10001 10001 10001 11111 10001 10001 10001', I: '01110 00100 00100 00100 00100 00100 01110',
  J: '00111 00010 00010 00010 00010 10010 01100', K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111',
  M: '10001 11011 10101 10101 10001 10001 10001', N: '10001 10001 11001 10101 10011 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110',
  P: '11110 10001 10001 11110 10000 10000 10000', Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001',
  S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100', U: '10001 10001 10001 10001 10001 10001 01110',
  V: '10001 10001 10001 10001 10001 01010 00100', W: '10001 10001 10001 10101 10101 10101 01010', X: '10001 10001 01010 00100 01010 10001 10001',
  Y: '10001 10001 10001 01010 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111',
  a: '00000 00000 01110 00001 01111 10001 01111', b: '10000 10000 10110 11001 10001 10001 11110', c: '00000 00000 01110 10000 10000 10001 01110',
  d: '00001 00001 01101 10011 10001 10001 01111', e: '00000 00000 01110 10001 11111 10000 01110', f: '00110 01001 01000 11100 01000 01000 01000',
  g: '00000 01111 10001 10001 01111 00001 01110', h: '10000 10000 10110 11001 10001 10001 10001', i: '00100 00000 01100 00100 00100 00100 01110',
  j: '00010 00000 00110 00010 00010 10010 01100', k: '10000 10000 10010 10100 11000 10100 10010', l: '01100 00100 00100 00100 00100 00100 01110',
  m: '00000 00000 11010 10101 10101 10001 10001', n: '00000 00000 10110 11001 10001 10001 10001', o: '00000 00000 01110 10001 10001 10001 01110',
  p: '00000 00000 11110 10001 11110 10000 10000', q: '00000 00000 01101 10011 01111 00001 00001', r: '00000 00000 10110 11001 10000 10000 10000',
  s: '00000 00000 01110 10000 01110 00001 11110', t: '01000 01000 11100 01000 01000 01001 00110', u: '00000 00000 10001 10001 10001 10011 01101',
  v: '00000 00000 10001 10001 10001 01010 00100', w: '00000 00000 10001 10001 10101 10101 01010', x: '00000 00000 10001 01010 00100 01010 10001',
  y: '00000 00000 10001 10001 01111 00001 01110', z: '00000 00000 11111 00010 00100 01000 11111',
  0: '01110 10001 10011 10101 11001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110', 2: '01110 10001 00001 00010 00100 01000 11111',
  3: '11111 00010 00100 00010 00001 10001 01110', 4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110',
  6: '00110 01000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000', 8: '01110 10001 10001 01110 10001 10001 01110',
  9: '01110 10001 10001 01111 00001 00010 01100', ' ': '00000 00000 00000 00000 00000 00000 00000', ':': '00000 01100 01100 00000 01100 01100 00000',
  '!': '00100 00100 00100 00100 00100 00000 00100', '.': '00000 00000 00000 00000 00000 01100 01100', '?': '01110 10001 00001 00010 00100 00000 00100',
};
const BITS = {};
const glyph = (ch) => {
  const k = F[ch] ? ch : '?';
  if (!BITS[k]) BITS[k] = F[k].replace(/ /g, '').split('').map(Number).concat([0, 0, 0, 0, 0]);
  return BITS[k];
};

const DOT_OFF = '#8cc23e';
const DOT_ON = '#1c3510';

function paints(svg) {
  const d = el('defs', {}, svg);
  const add = (tag, id, stops, attrs = {}) => {
    const g = el(tag, { id, ...attrs }, d);
    stops.forEach(([o, c, op = 1]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op }, g));
  };
  add('linearGradient', 'lcGlass', [['0%', '#b4e25a'], ['100%', '#86bd34']], { x1: 0, y1: 0, x2: 0, y2: 1 });
  add('linearGradient', 'lcPcb', [['0%', '#1e7a4c'], ['100%', '#0f4a2d']], { x1: 0, y1: 0, x2: 0, y2: 1 });
  add('linearGradient', 'lcPack', [['0%', '#2a5fbf'], ['100%', '#173a7e']], { x1: 0, y1: 0, x2: 0, y2: 1 });
  return d;
}

// A 16x2 dot-matrix screen whose cells start at x,y, W wide. Returns a small API.
function lcd(parent, x, y, W, { cols = 16, rows = 2, bezel = true } = {}) {
  const p = W / (cols * 5 + (cols - 1) * 1.2);
  const cw = 5 * p;
  const chh = 8 * p;
  const gx = 1.2 * p;
  const gy = 2 * p;
  const H = rows * chh + (rows - 1) * gy;
  const pad = 3 * p;
  const g = group(parent);
  if (bezel) {
    el('rect', { x: x - pad - 12, y: y - pad - 12, width: W + 2 * pad + 24, height: H + 2 * pad + 24, rx: 8, fill: '#0b0f0e', stroke: '#2b3533', 'stroke-width': 1.5 }, g);
    el('rect', { x: x - pad, y: y - pad, width: W + 2 * pad, height: H + 2 * pad, rx: 4, fill: C.flux, opacity: 0.18, filter: 'url(#soft)' }, g);
  }
  el('rect', { x: x - pad, y: y - pad, width: W + 2 * pad, height: H + 2 * pad, rx: 4, fill: 'url(#lcGlass)' }, g);
  const dotsG = group(g);
  const cells = [];
  for (let r = 0; r < rows; r++) {
    cells.push([]);
    for (let c = 0; c < cols; c++) {
      const cx = x + c * (cw + gx);
      const cy = y + r * (chh + gy);
      const dots = [];
      for (let i = 0; i < 40; i++) {
        const dx = cx + (i % 5) * p;
        const dy = cy + Math.floor(i / 5) * p;
        dots.push(el('rect', { x: dx + p * 0.08, y: dy + p * 0.08, width: p * 0.84, height: p * 0.84, rx: p * 0.15, fill: DOT_OFF }, dotsG));
      }
      cells[r].push({ dots, x: cx, y: cy, ch: ' ' });
    }
  }
  el('rect', { x: x - pad, y: y - pad, width: W + 2 * pad, height: (H + 2 * pad) * 0.35, rx: 4, fill: '#fff', opacity: 0.07 }, g);
  let onCol = DOT_ON;
  let offCol = DOT_OFF;
  let onOp = 1;
  const api = {
    g,
    p,
    W,
    H,
    cw,
    chh,
    cells,
    // light the first n dots (raster order) of a character
    put(c, r, ch, n = 40) {
      if (c < 0 || c >= cols || r < 0 || r >= rows) return;
      const cell = cells[r][c];
      const b = glyph(ch);
      cell.ch = ch;
      cell.dots.forEach((d, i) => {
        const on = b[i] && i < n;
        d.setAttribute('fill', on ? onCol : offCol);
        d.setAttribute('opacity', on ? onOp : 1);
      });
    },
    text(r, str, start = 0) {
      for (let i = 0; i < str.length; i++) api.put(start + i, r, str[i]);
    },
    clear() {
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) api.put(c, r, ' ');
    },
    box(c, r) {
      return { x: x + c * (cw + gx), y: y + r * (chh + gy), w: cw, h: chh };
    },
    // contrast look: on-dot opacity and off-dot colour
    look(on, off, op = 1) {
      onCol = on;
      offCol = off;
      onOp = op;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) api.put(c, r, cells[r][c].ch);
    },
    read(r) {
      return cells[r].map((c) => c.ch).join('');
    },
  };
  return api;
}

function mixHex(a, b, k) {
  const pp = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = pp(a);
  const y = pp(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * k).toString(16).padStart(2, '0')).join('');
}

export default {
  id: 'lcd',
  title: 'LCD 16x2 (I2C)',
  tagline: 'Two rows of tiny dot letters',
  chapters: [
    {
      title: 'Dot letters',
      caption: 'The screen has 2 rows of 16 cells, each a tiny 5 x 8 dot grid.',
      build({ svg }) {
        paints(svg);
        el('rect', { x: 70, y: 14, width: 660, height: 186, rx: 14, fill: 'url(#lcPcb)', stroke: '#35b07a' }, svg);
        [[84, 28], [716, 28], [84, 186], [716, 186]].forEach(([hx, hy]) => el('circle', { cx: hx, cy: hy, r: 6, fill: '#06261a', stroke: '#d6b13a', 'stroke-width': 2 }, svg));
        const scr = lcd(svg, 120, 60, 560);
        const hl = el('rect', { fill: 'none', stroke: C.copperHi, 'stroke-width': 2.5, rx: 3, filter: 'url(#glow)' }, svg);

        // zoomed cell
        box(svg, 120, 222, 150, 206, { fill: C.panel, stroke: C.copper, r: 12 });
        const Z = 20;
        const zx = 145;
        const zy = 246;
        const zd = [];
        for (let i = 0; i < 40; i++) zd.push(el('rect', { x: zx + (i % 5) * Z + 2, y: zy + Math.floor(i / 5) * Z + 2, width: Z - 4, height: Z - 4, rx: 3, fill: '#24402a' }, svg));
        label(svg, 300, 252, 'One cell', { size: 20, color: C.ink, anchor: 'start' });
        label(svg, 300, 280, '5 x 8 dots', { size: 16, color: C.copperHi, anchor: 'start' });
        label(svg, 300, 304, 'lit dots draw letters', { size: 13, color: C.ink3, anchor: 'start', weight: 600 });
        const stats = [['16', 'columns'], ['2', 'rows'], ['32', 'cells in total']];
        stats.forEach(([n, w], i) => {
          const y = 250 + i * 58;
          box(svg, 540, y - 24, 220, 48, { fill: C.panel, stroke: C.line, r: 10 });
          label(svg, 590, y, n, { size: 26, color: C.flux });
          label(svg, 630, y, w, { size: 15, color: C.ink2, anchor: 'start' });
        });

        const lines = [['HELLO', 0, 0], ['Circuit City', 0, 1]];
        const queue = [];
        lines.forEach(([s, c0, r]) => [...s].forEach((ch, i) => { if (ch !== ' ') queue.push({ c: c0 + i, r, ch }); }));
        let qi = 0;
        let tIn = 0;
        let wait = 0;
        const stop = loop((time, dt) => {
          if (wait > 0) {
            wait -= dt;
            if (wait <= 0) {
              scr.clear();
              qi = 0;
              tIn = 0;
            }
            hl.setAttribute('opacity', 0);
            return;
          }
          const item = queue[qi];
          const dur = qi === 0 ? 2.2 : 0.45;
          tIn += dt;
          const n = Math.min(40, Math.floor((tIn / dur) * 40));
          scr.put(item.c, item.r, item.ch, n);
          const b = glyph(item.ch);
          zd.forEach((d, i) => d.setAttribute('fill', b[i] && i < n ? C.flux : '#24402a'));
          const bx = scr.box(item.c, item.r);
          hl.setAttribute('x', bx.x - 3);
          hl.setAttribute('y', bx.y - 3);
          hl.setAttribute('width', bx.w + 6);
          hl.setAttribute('height', bx.h + 6);
          hl.setAttribute('opacity', 1);
          if (tIn >= dur + (qi === 0 ? 0.6 : 0.1)) {
            qi++;
            tIn = 0;
            if (qi >= queue.length) wait = 3;
          }
        });
        return stop;
      },
    },
    {
      title: 'Four wires',
      caption: 'Only 4 wires: power, ground, and two I2C lines. SDA to A4, SCL to A5.',
      build({ svg, setCaption }) {
        paints(svg);
        box(svg, 40, 60, 160, 180, { fill: C.pcb, stroke: '#14a3ae', r: 12 });
        label(svg, 100, 150, 'ARDUINO', { size: 14, color: '#bff4ef' });
        const W = [
          { y: 90, c: '#8d939c', pin: 'GND', name: 'GND' },
          { y: 130, c: C.wire5v, pin: '5V', name: 'VCC: 5 V' },
          { y: 170, c: C.blue, pin: 'A4', name: 'SDA: data, to A4' },
          { y: 210, c: C.yellow, pin: 'A5', name: 'SCL: clock, to A5' },
        ];
        const paths = W.map((w) => {
          el('rect', { x: 192, y: w.y - 7, width: 14, height: 14, rx: 2, fill: '#111', stroke: '#566064' }, svg);
          label(svg, 184, w.y, w.pin, { size: 13, color: C.ink, anchor: 'end' });
          el('path', { d: `M206 ${w.y} L444 ${w.y}`, stroke: w.c, 'stroke-width': 12, opacity: 0.12, 'stroke-linecap': 'round' }, svg);
          const pth = el('path', { d: `M206 ${w.y} L444 ${w.y}`, fill: 'none', stroke: w.c, 'stroke-width': 5, 'stroke-linecap': 'round' }, svg);
          label(svg, 325, w.y - 15, w.name, { size: 14, color: w.c === '#8d939c' ? C.ink2 : w.c });
          return pth;
        });
        void paths;
        // module
        el('rect', { x: 458, y: 64, width: 322, height: 172, rx: 12, fill: 'url(#lcPcb)', stroke: '#35b07a' }, svg);
        el('rect', { x: 440, y: 76, width: 20, height: 148, rx: 4, fill: '#1c1f22', stroke: '#566064' }, svg);
        W.forEach((w) => el('circle', { cx: 450, cy: w.y, r: 4, fill: '#d6b13a' }, svg));
        const scr = lcd(svg, 492, 127, 256);

        // timing traces
        box(svg, 40, 262, 740, 170, { fill: C.panel, stroke: C.line, r: 12 });
        const head = label(svg, 60, 282, '', { size: 13, color: C.ink2, anchor: 'start', font: 'JetBrains Mono', weight: 500 });
        label(svg, 118, 309, 'SCL', { size: 15, color: C.yellow, anchor: 'end' });
        label(svg, 118, 326, 'clock', { size: 11, color: C.ink3, anchor: 'end', weight: 600 });
        label(svg, 118, 374, 'SDA', { size: 15, color: C.blue, anchor: 'end' });
        label(svg, 118, 391, 'data', { size: 11, color: C.ink3, anchor: 'end', weight: 600 });
        el('line', { x1: 136, y1: 330, x2: 760, y2: 330, stroke: C.line2, 'stroke-dasharray': '3 6' }, svg);
        el('line', { x1: 136, y1: 395, x2: 760, y2: 395, stroke: C.line2, 'stroke-dasharray': '3 6' }, svg);
        const clip = el('clipPath', { id: 'lcClip' }, svg);
        const clipRect = el('rect', { x: 130, y: 290, width: 0, height: 140 }, clip);
        const tr = group(svg, { 'clip-path': 'url(#lcClip)' });
        const sclLine = el('polyline', { fill: 'none', stroke: C.yellow, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, tr);
        const sdaGlow = el('polyline', { fill: 'none', stroke: C.blue, 'stroke-width': 8, opacity: 0.2 }, tr);
        const sdaLine = el('polyline', { fill: 'none', stroke: C.blue, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, tr);
        const bitTxt = [];
        for (let i = 0; i < 8; i++) bitTxt.push(label(tr, 136 + i * 78 + 58, 352, '', { size: 14, color: '#cfe0ff', font: 'JetBrains Mono', weight: 700 }));
        const sample = el('circle', { r: 6, fill: C.flux, opacity: 0, filter: 'url(#glow)' }, svg);
        const cursor = el('line', { y1: 292, y2: 404, stroke: C.ink, 'stroke-width': 1.2, opacity: 0.4 }, svg);
        const movers = group(svg);

        const msg = 'I2C';
        const S = 78;
        let ci = 0;
        let x = 136;
        let pause = 0;
        let ticked = -1;
        const dots = [];
        const setByte = () => {
          const code = msg.charCodeAt(ci);
          const bits = code.toString(2).padStart(8, '0').split('').map(Number);
          const scl = ['136,330'];
          const sda = [];
          bits.forEach((b, i) => {
            const s = 136 + i * S;
            scl.push(`${s},330`, `${s + 39},330`, `${s + 39},300`, `${s + 78},300`, `${s + 78},330`);
            const y = b ? 365 : 395;
            if (i === 0) sda.push(`136,${y}`);
            else sda.push(`${s},${sda[sda.length - 1].split(',')[1]}`, `${s},${y}`);
            sda.push(`${s + 78},${y}`);
            bitTxt[i].textContent = String(b);
          });
          sclLine.setAttribute('points', scl.join(' '));
          sdaLine.setAttribute('points', sda.join(' '));
          sdaGlow.setAttribute('points', sda.join(' '));
          head.textContent = `Sending '${msg[ci]}' = ${bits.slice(0, 4).join('')} ${bits.slice(4).join('')}`;
          return bits;
        };
        let bits = setByte();
        const spawn = (y, color) => {
          const c = el('circle', { cx: 206, cy: y, r: 5, fill: color, filter: 'url(#glow)' }, movers);
          dots.push({ c, x: 206 });
        };
        const stop = loop((time, dt) => {
          dots.forEach((d) => {
            d.x += 300 * dt;
            d.c.setAttribute('cx', d.x);
          });
          for (let i = dots.length - 1; i >= 0; i--) {
            if (dots[i].x > 444) {
              dots[i].c.remove();
              dots.splice(i, 1);
            }
          }
          if (pause > 0) {
            pause -= dt;
            if (pause <= 0) {
              ci++;
              if (ci >= msg.length) {
                ci = 0;
                scr.clear();
              }
              bits = setByte();
              x = 136;
              ticked = -1;
            }
            return;
          }
          x += 170 * dt;
          clipRect.setAttribute('width', Math.max(0, x - 130));
          cursor.setAttribute('x1', x);
          cursor.setAttribute('x2', x);
          const slot = Math.floor((x - 136) / S);
          if (slot < 8 && x - 136 - slot * S >= 39 && ticked < slot) {
            ticked = slot;
            spawn(210, C.yellow);
            spawn(170, bits[slot] ? '#cfe0ff' : '#3b5f9a');
            sample.setAttribute('cx', 136 + slot * S + 39);
            sample.setAttribute('cy', bits[slot] ? 365 : 395);
          }
          sample.setAttribute('opacity', ticked >= 0 && x - (136 + ticked * S + 39) < 25 ? 1 : 0);
          if (x >= 760) {
            scr.put(ci, 0, msg[ci]);
            pause = ci === msg.length - 1 ? 2.6 : 0.8;
            if (ci === 0) setCaption('Each SCL tick, the screen reads one SDA bit. 8 bits make one character.');
          }
        });
        return stop;
      },
    },
    {
      title: 'The backpack',
      caption: 'On the back, a small I2C chip turns 2 data wires into the 16 LCD pins.',
      build({ svg, controls, tl, setCaption }) {
        paints(svg);
        // back of the LCD
        el('rect', { x: 60, y: 40, width: 410, height: 220, rx: 14, fill: 'url(#lcPcb)', stroke: '#35b07a' }, svg);
        label(svg, 265, 248, 'BACK OF THE LCD', { size: 11, color: '#9fe0bf' });
        const holes = [];
        for (let i = 0; i < 16; i++) holes.push(el('circle', { cx: 110 + i * 22, cy: 62, r: 6, fill: '#0b1f14', stroke: '#d6b13a', 'stroke-width': 2.5 }, svg));
        el('rect', { x: 84, y: 80, width: 370, height: 150, rx: 10, fill: 'url(#lcPack)', stroke: '#6fa2ff' }, svg);
        const traces = group(svg);
        const tEls = [];
        for (let i = 0; i < 16; i++) {
          const sx = 236 + i * 4.5;
          tEls.push(el('path', { d: `M${sx} 132 L${sx} 112 L${110 + i * 22} 74`, fill: 'none', stroke: '#e8c35a', 'stroke-width': 1.6, opacity: 0.35 }, traces));
        }
        el('rect', { x: 226, y: 132, width: 90, height: 52, rx: 4, fill: '#15191b', stroke: '#566064' }, svg);
        label(svg, 271, 158, 'I2C chip', { size: 12, color: C.ink2 });
        const chipGlow = el('rect', { x: 222, y: 128, width: 98, height: 60, rx: 6, fill: 'none', stroke: C.flux, 'stroke-width': 2, opacity: 0, filter: 'url(#glow)' }, svg);
        // 4 pin header
        [['GND', '#8d939c'], ['VCC', C.wire5v], ['SDA', C.blue], ['SCL', C.yellow]].forEach(([n, c], i) => {
          const y = 104 + i * 32;
          el('rect', { x: 98, y: y - 6, width: 12, height: 12, rx: 2, fill: '#d6b13a' }, svg);
          label(svg, 118, y, n, { size: 12, color: c, anchor: 'start' });
        });
        // trimmer
        el('rect', { x: 360, y: 120, width: 56, height: 56, rx: 6, fill: '#2f6fd6', stroke: '#9cc0ff' }, svg);
        el('circle', { cx: 388, cy: 148, r: 18, fill: '#e9eef0', stroke: '#9aa4a8' }, svg);
        const knob = group(svg);
        el('rect', { x: -3, y: -14, width: 6, height: 28, rx: 2, fill: '#6b7478' }, knob);
        el('rect', { x: -14, y: -3, width: 28, height: 6, rx: 2, fill: '#6b7478' }, knob);
        label(svg, 388, 198, 'Contrast', { size: 12, color: C.ink });
        label(svg, 388, 214, 'trimmer', { size: 12, color: C.ink });

        // front preview
        box(svg, 490, 40, 290, 220, { fill: C.panel, stroke: C.line, r: 12 });
        label(svg, 635, 62, 'FRONT VIEW', { size: 12, color: C.ink3 });
        const scr = lcd(svg, 522, 126, 226);
        scr.text(0, 'Contrast');
        scr.text(1, 'Turn the knob');
        const look = label(svg, 635, 228, '', { size: 14, color: C.ink2 });

        // the 16 pins it hides
        const names = ['VSS', 'VDD', 'V0', 'RS', 'RW', 'E', 'D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'A', 'K'];
        const used = new Set(['RS', 'E', 'D4', 'D5', 'D6', 'D7']);
        label(svg, 400, 286, 'PINS THE BACKPACK DRIVES', { size: 12, color: C.ink3 });
        const chips = names.map((n, i) => {
          const x = 70 + i * 44;
          const r = el('rect', { x: x - 19, y: 300, width: 38, height: 26, rx: 6, fill: C.panel2, stroke: C.line }, svg);
          const t = label(svg, x, 313, n, { size: 12, color: C.ink2 });
          return { r, t, n };
        });
        const groups = [[0, 1, 'Power'], [2, 2, 'Contrast'], [3, 5, 'Control'], [6, 13, 'Data'], [14, 15, 'Backlight']];
        groups.forEach(([a, b, n]) => {
          const x0 = 70 + a * 44 - 18;
          const x1 = 70 + b * 44 + 18;
          el('path', { d: `M${x0} 336 L${x0} 342 L${x1} 342 L${x1} 336`, fill: 'none', stroke: C.ink3, 'stroke-width': 1.5 }, svg);
          label(svg, (x0 + x1) / 2, 360, n, { size: 13, color: C.ink2 });
        });
        const note = label(svg, 400, 404, '', { size: 15, color: C.flux, opacity: 0 });

        const t = tl({ delay: 0.6 });
        t.to(tEls, { opacity: 1, stroke: '#ffd27a', duration: 0.2, stagger: 0.08 })
          .to(chipGlow, { opacity: 1, duration: 0.4 }, '<')
          .call(() => {
            chips.forEach((c) => {
              const on = used.has(c.n) || c.n === 'V0';
              c.r.setAttribute('stroke', on ? C.flux : C.line);
              c.r.setAttribute('fill', on ? '#1d3a1a' : C.panel2);
              c.t.setAttribute('fill', on ? C.flux : C.ink3);
            });
            note.textContent = 'Bare LCD: wire these yourself';
            setCaption('Without a backpack you would wire RS, E, D4 to D7 and a contrast pot.');
          })
          .to(note, { opacity: 1, duration: 0.5 })
          .call(() => setCaption('The trimmer on the back sets the contrast. Try the slider.'), null, '+=3');

        const setContrast = (v) => {
          const k = v / 100;
          knob.setAttribute('transform', `translate(388 148) rotate(${-135 + k * 270})`);
          const onOp = Math.min(1, Math.max(0, (k - 0.12) / 0.3));
          const off = mixHex(DOT_OFF, '#3d5a1c', Math.min(1, Math.max(0, (k - 0.62) / 0.38)));
          scr.look(DOT_ON, off, onOp);
          look.textContent = k < 0.25 ? 'Too low: text fades' : k > 0.75 ? 'Too high: dark blocks' : 'Just right';
          look.setAttribute('fill', k < 0.25 || k > 0.75 ? C.alert : C.ok);
        };
        slider(controls, { label: 'Contrast trimmer', min: 0, max: 100, step: 1, value: 50, format: (v) => `${v}%`, onInput: setContrast }).set(50);
      },
    },
    {
      title: 'Cursor and print',
      caption: 'setCursor(column, row) picks a cell. print() writes from there to the right.',
      build({ svg, controls }) {
        paints(svg);
        el('rect', { x: 56, y: 52, width: 728, height: 210, rx: 14, fill: 'url(#lcPcb)', stroke: '#35b07a' }, svg);
        const scr = lcd(svg, 100, 102, 640);
        for (let c = 0; c < 16; c++) {
          const b = scr.box(c, 0);
          label(svg, b.x + b.w / 2, 30, String(c), { size: 12, color: C.ink3 });
        }
        label(svg, 30, 30, 'col', { size: 11, color: C.ink3 });
        [0, 1].forEach((r) => {
          const b = scr.box(0, r);
          label(svg, 30, b.y + b.h / 2, `row ${r}`, { size: 11, color: C.ink3 });
        });
        const colMark = el('rect', { width: 0, height: 4, rx: 2, fill: C.copperHi }, svg);
        const rowMark = el('rect', { width: 4, height: 0, rx: 2, fill: C.copperHi }, svg);
        const cell = el('rect', { fill: 'none', stroke: C.copperHi, 'stroke-width': 2.5, rx: 3, filter: 'url(#glow)' }, svg);
        const under = el('rect', { fill: DOT_ON }, svg);

        box(svg, 56, 290, 728, 140, { fill: C.panel, stroke: C.line, r: 12 });
        const l1 = label(svg, 86, 330, '', { size: 20, color: C.flux, anchor: 'start', font: 'JetBrains Mono', weight: 600 });
        const l2 = label(svg, 86, 368, 'lcd_1.print("Hi");', { size: 20, color: C.ink2, anchor: 'start', font: 'JetBrains Mono', weight: 600 });
        label(svg, 86, 404, 'Counting starts at 0', { size: 13, color: C.ink3, anchor: 'start' });

        let col = 0;
        let row = 0;
        let typing = null;
        let flash = 0;
        const place = () => {
          const b = scr.box(col, row);
          cell.setAttribute('x', b.x - 4);
          cell.setAttribute('y', b.y - 4);
          cell.setAttribute('width', b.w + 8);
          cell.setAttribute('height', b.h + 8);
          under.setAttribute('x', b.x);
          under.setAttribute('y', b.y + 7 * scr.p + scr.p * 0.08);
          under.setAttribute('width', b.w);
          under.setAttribute('height', scr.p * 0.84);
          const top = scr.box(col, 0);
          colMark.setAttribute('x', top.x);
          colMark.setAttribute('y', 40);
          colMark.setAttribute('width', top.w);
          rowMark.setAttribute('x', 50);
          rowMark.setAttribute('y', b.y);
          rowMark.setAttribute('height', b.h);
          l1.textContent = `lcd_1.setCursor(${col}, ${row});`;
        };
        const stop = loop((time, dt) => {
          const visible = col < 16;
          cell.setAttribute('opacity', visible ? 1 : 0);
          under.setAttribute('opacity', visible && Math.floor(time * 2.2) % 2 === 0 ? 1 : 0);
          if (typing) {
            typing.t += dt;
            const k = Math.min(40, Math.floor((typing.t / 0.35) * 40));
            scr.put(col, row, typing.s[typing.i], k);
            if (typing.t > 0.45) {
              typing.i++;
              col++;
              typing.t = 0;
              if (col < 16) place();
              if (typing.i >= typing.s.length || col >= 16) typing = null;
            }
          }
          flash = Math.max(0, flash - dt);
          l2.setAttribute('fill', flash > 0 ? C.copperHi : C.ink2);
        });
        const cs = slider(controls, { label: 'Column', min: 0, max: 15, step: 1, value: 0, onInput: (v) => { typing = null; col = v; place(); } });
        const rs = slider(controls, { label: 'Row', min: 0, max: 1, step: 1, value: 0, onInput: (v) => { typing = null; row = v; if (col > 15) col = 15; place(); } });
        button(controls, 'print("Hi")', () => {
          if (col > 15) return;
          typing = { s: 'Hi', i: 0, t: 0 };
          flash = 1;
        });
        button(controls, 'clear()', () => {
          typing = null;
          scr.clear();
          col = 0;
          row = 0;
          cs.set(0);
          rs.set(0);
        });
        cs.set(5);
        rs.set(1);
        return stop;
      },
    },
    {
      title: 'Clear old text',
      caption: 'Both screens show Motion Detected. Now both print No Motion over it.',
      build({ svg, controls, setCaption }) {
        paints(svg);
        const make = (y, title, sub, color, code) => {
          el('rect', { x: 232, y: y - 34, width: 548, height: 154, rx: 12, fill: 'url(#lcPcb)', stroke: '#35b07a' }, svg);
          const s = lcd(svg, 270, y, 470);
          label(svg, 40, y + 16, title, { size: 18, color, anchor: 'start' });
          label(svg, 40, y + 42, sub, { size: 13, color: C.ink3, anchor: 'start', weight: 600 });
          const codeT = label(svg, 506, y + 140, code, { size: 14, color: C.ink2, font: 'JetBrains Mono', weight: 500 });
          return { s, codeT };
        };
        const A = make(50, 'Without spaces', 'old letters stay', C.alert, 'lcd_1.print("No Motion");');
        const B = make(278, 'With spaces', 'padded to 16', C.ok, 'lcd_1.print("No Motion       ");');
        const junk = el('rect', { fill: C.alert, opacity: 0, rx: 4 }, svg);
        const junkLine = el('rect', { fill: 'none', stroke: C.alert, 'stroke-width': 2.5, rx: 4, opacity: 0, filter: 'url(#glow)' }, svg);
        const b9 = A.s.box(9, 0);
        const b14 = A.s.box(14, 0);
        [junk, junkLine].forEach((r) => {
          r.setAttribute('x', b9.x - 4);
          r.setAttribute('y', b9.y - 4);
          r.setAttribute('width', b14.x + b14.w - b9.x + 8);
          r.setAttribute('height', b9.h + 8);
        });
        const result = label(svg, 506, 214, '', { size: 14, color: C.alert, font: 'JetBrains Mono', weight: 600 });

        const first = 'Motion Detected';
        const nA = 'No Motion';
        const nB = 'No Motion       ';
        let t = 0;
        let stage = '';
        const stop = loop((time, dt) => {
          t += dt;
          const ty = 0.07;
          if (t < 1.4) {
            if (stage !== 'first') {
              stage = 'first';
              A.s.clear();
              B.s.clear();
              junk.setAttribute('opacity', 0);
              junkLine.setAttribute('opacity', 0);
              result.textContent = '';
              setCaption('Both screens show Motion Detected. Now both print No Motion over it.');
            }
            const n = Math.min(first.length, Math.floor(t / ty));
            A.s.text(0, first.slice(0, n));
            B.s.text(0, first.slice(0, n));
          } else if (t < 3) {
            A.s.text(0, first);
            B.s.text(0, first);
          } else if (t < 3 + nB.length * 0.22 + 0.2) {
            if (stage !== 'second') {
              stage = 'second';
              A.codeT.setAttribute('fill', C.copperHi);
              B.codeT.setAttribute('fill', C.copperHi);
            }
            const n = Math.floor((t - 3) / 0.22);
            A.s.text(0, nA.slice(0, Math.min(n, nA.length)));
            B.s.text(0, nB.slice(0, Math.min(n, nB.length)));
          } else if (t < 11) {
            if (stage !== 'done') {
              stage = 'done';
              A.s.text(0, nA);
              B.s.text(0, nB);
              A.codeT.setAttribute('fill', C.ink2);
              B.codeT.setAttribute('fill', C.ink2);
              result.textContent = `Screen shows: "${A.s.read(0).trimEnd()}"`;
              setCaption('Top: 9 letters replaced only 9 cells, so "tected" is left over.');
            }
            const k = 0.5 + Math.sin(time * 5) * 0.5;
            junk.setAttribute('opacity', 0.15 + k * 0.15);
            junkLine.setAttribute('opacity', 0.6 + k * 0.4);
            if (t > 7 && stage === 'done') {
              stage = 'done2';
              setCaption('Bottom: trailing spaces wipe every old cell. Always pad to 16 characters.');
            }
          } else {
            t = 0;
          }
        });
        button(controls, 'Replay', () => { t = 0; stage = ''; });
        return stop;
      },
    },
  ],
};
