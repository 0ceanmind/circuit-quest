// A guided tour of the Tinkercad Circuits screen, drawn as a clean mock with an animated hand cursor.
import { el, group, label, box, flow, loop, toggle, button, readout, gsap, C } from '../kit.js';

// Mock UI colours (a light editor screen inside the dark stage)
const U = {
  bar: '#ffffff',
  tool: '#f5f7f9',
  wp: '#ecf1f4',
  grid: '#dce5ea',
  grid2: '#c7d4db',
  panel: '#fbfcfd',
  border: '#d0d9df',
  ink: '#1f2d36',
  ink2: '#5b6b76',
  blue: '#1f7ae0',
  blueSoft: '#e3effc',
};
const UI_FONT = 'Barlow';
const uiLabel = (p, x, y, s, o = {}) => label(p, x, y, s, { font: UI_FONT, weight: 600, color: U.ink, size: 12, ...o });

const CARDS = [
  { kind: 'resistor', name: 'Resistor' },
  { kind: 'led', name: 'LED' },
  { kind: 'button', name: 'Pushbutton' },
  { kind: 'pot', name: 'Potentiometer' },
  { kind: 'uno', name: 'Arduino Uno' },
  { kind: 'breadboard', name: 'Breadboard' },
];
const slot = (i) => ({ x: i % 2 ? 682 : 590, y: 172 + Math.floor(i / 2) * 86 });

// Small part drawings used on cards (s = 1) and on the workplane (bigger s)
function partIcon(kind, parent, x, y, s = 1) {
  const g = group(parent, { transform: `translate(${x} ${y}) scale(${s})` });
  const leg = (x1, y1, x2, y2) => el('line', { x1, y1, x2, y2, stroke: '#98a2a8', 'stroke-width': 2, 'stroke-linecap': 'round' }, g);
  if (kind === 'resistor') {
    leg(-26, 0, 26, 0);
    el('rect', { x: -14, y: -6, width: 28, height: 12, rx: 5, fill: '#dcc59a', stroke: '#b79a68', 'stroke-width': 1 }, g);
    ['#d43c3c', '#d43c3c', '#6b3f1d'].forEach((c, i) => el('rect', { x: -9 + i * 5, y: -6, width: 2.6, height: 12, fill: c }, g));
    el('rect', { x: 8, y: -6, width: 2.6, height: 12, fill: '#c9a227' }, g);
  } else if (kind === 'led') {
    leg(-3, 6, -3, 18);
    leg(3, 6, 3, 15);
    el('path', { d: 'M-8 6 L-8 -4 A8 8 0 0 1 8 -4 L8 6 Z', fill: '#e0393e', stroke: '#a3171c', 'stroke-width': 1 }, g);
    el('rect', { x: -10, y: 5, width: 20, height: 3, rx: 1, fill: '#b82428' }, g);
    el('path', { d: 'M-4.5 3 L-4.5 -4 A4.5 4.5 0 0 1 -1 -8', fill: 'none', stroke: '#fff', 'stroke-width': 1.4, opacity: 0.45, 'stroke-linecap': 'round' }, g);
  } else if (kind === 'button') {
    [[-11, -8, -16, -8], [11, -8, 16, -8], [-11, 8, -16, 8], [11, 8, 16, 8]].forEach((a) => leg(...a));
    el('rect', { x: -11, y: -11, width: 22, height: 22, rx: 2.5, fill: '#2b3035', stroke: '#15181b', 'stroke-width': 1 }, g);
    el('circle', { cx: 0, cy: 0, r: 6, fill: '#5a6470', stroke: '#8592a0', 'stroke-width': 1 }, g);
  } else if (kind === 'pot') {
    [-6, 0, 6].forEach((lx) => leg(lx, 10, lx, 18));
    el('circle', { cx: 0, cy: 0, r: 12, fill: '#1d6e8f', stroke: '#47b4d8', 'stroke-width': 1 }, g);
    el('circle', { cx: 0, cy: 0, r: 7, fill: '#26323a' }, g);
    el('line', { x1: 0, y1: -6, x2: 0, y2: -1, stroke: '#fff', 'stroke-width': 1.6, 'stroke-linecap': 'round' }, g);
  } else if (kind === 'uno') {
    el('rect', { x: -28, y: -9, width: 10, height: 8, rx: 1, fill: '#b7bec4' }, g);
    el('rect', { x: -24, y: -16, width: 48, height: 32, rx: 2.5, fill: C.pcb, stroke: '#0a5d66', 'stroke-width': 1 }, g);
    el('rect', { x: -12, y: -14, width: 32, height: 4, fill: '#1b1f22' }, g);
    el('rect', { x: -6, y: 12, width: 24, height: 3, fill: '#1b1f22' }, g);
    el('rect', { x: -2, y: 1, width: 16, height: 6, rx: 1, fill: '#1b1f22' }, g);
  } else if (kind === 'breadboard') {
    el('rect', { x: -25, y: -15, width: 50, height: 30, rx: 2, fill: '#f1efe7', stroke: '#c9c4b5', 'stroke-width': 1 }, g);
    el('line', { x1: -22, y1: -12, x2: 22, y2: -12, stroke: '#e5343f', 'stroke-width': 1 }, g);
    el('line', { x1: -22, y1: 12, x2: 22, y2: 12, stroke: '#2f6fe0', 'stroke-width': 1 }, g);
    for (let cx = -21; cx <= 21; cx += 3.5) for (const cy of [-7, -4, 4, 7]) el('circle', { cx, cy, r: 0.8, fill: '#8f8a7c' }, g);
  }
  return g;
}

// Toolbar icon paths (rotate, delete, undo, redo)
function toolIcon(parent, kind, x, y) {
  const st = { fill: 'none', stroke: U.ink2, 'stroke-width': 1.8, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
  const hit = el('rect', { x: x - 11, y: y - 11, width: 22, height: 22, rx: 4, fill: 'transparent' }, parent);
  if (kind === 'rotate') {
    el('path', { d: `M${x + 6} ${y} A6 6 0 1 1 ${x} ${y - 6}`, ...st }, parent);
    el('path', { d: `M${x - 3} ${y - 9} L${x} ${y - 6} L${x - 3} ${y - 3}`, ...st }, parent);
  } else if (kind === 'delete') {
    el('path', { d: `M${x - 5} ${y - 3} L${x + 5} ${y - 3} L${x + 4} ${y + 7} L${x - 4} ${y + 7} Z M${x - 7} ${y - 5} L${x + 7} ${y - 5} M${x - 2} ${y - 7} L${x + 2} ${y - 7}`, ...st }, parent);
  } else {
    const m = kind === 'undo' ? 1 : -1;
    el('path', { d: `M${x + 6 * m} ${y + 6} Q${x + 6 * m} ${y - 4} ${x - 4 * m} ${y - 4}`, ...st }, parent);
    el('path', { d: `M${x - 1 * m} ${y - 7} L${x - 4 * m} ${y - 4} L${x - 1 * m} ${y - 1}`, ...st }, parent);
  }
  return hit;
}

// The whole editor screen. Returns handles to the parts each chapter animates.
function screen(svg) {
  const d = el('defs', {}, svg);
  const cp = el('clipPath', { id: 'tk-clip' }, d);
  el('rect', { x: 20, y: 16, width: 760, height: 420, rx: 10 }, cp);
  el('rect', { x: 18, y: 18, width: 768, height: 428, rx: 14, fill: '#000', opacity: 0.55, filter: 'url(#soft)' }, svg);
  el('rect', { x: 16, y: 12, width: 768, height: 428, rx: 13, fill: '#09110f', stroke: C.line, 'stroke-width': 1.5 }, svg);
  const ui = group(svg, { 'clip-path': 'url(#tk-clip)' });
  // workplane
  el('rect', { x: 20, y: 80, width: 554, height: 356, fill: U.wp }, ui);
  for (let x = 40; x < 574; x += 20) el('line', { x1: x, y1: 80, x2: x, y2: 436, stroke: x % 100 === 0 ? U.grid2 : U.grid, 'stroke-width': 1 }, ui);
  for (let y = 100; y < 436; y += 20) el('line', { x1: 20, y1: y, x2: 574, y2: y, stroke: y % 100 === 0 ? U.grid2 : U.grid, 'stroke-width': 1 }, ui);
  const wp = group(ui);
  // components panel
  const panel = group(ui);
  el('rect', { x: 574, y: 80, width: 206, height: 356, fill: U.panel }, panel);
  el('line', { x1: 574.5, y1: 80, x2: 574.5, y2: 436, stroke: U.border }, panel);
  uiLabel(panel, 590, 97, 'Components', { size: 13, anchor: 'start', weight: 700 });
  box(panel, 590, 110, 174, 22, { fill: '#fff', stroke: U.border, r: 4, sw: 1 });
  const dd = uiLabel(panel, 600, 121, 'Basic', { anchor: 'start' });
  el('path', { d: 'M744 118 L749 124 L754 118', fill: 'none', stroke: U.ink2, 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, panel);
  const searchBox = box(panel, 590, 140, 174, 22, { fill: '#fff', stroke: U.border, r: 4, sw: 1 });
  el('circle', { cx: 603, cy: 150, r: 4.5, fill: 'none', stroke: U.ink2, 'stroke-width': 1.5 }, panel);
  el('line', { x1: 606.5, y1: 153.5, x2: 610, y2: 157, stroke: U.ink2, 'stroke-width': 1.5, 'stroke-linecap': 'round' }, panel);
  const ph = uiLabel(panel, 616, 151, 'Search', { anchor: 'start', color: '#9aa8b1', weight: 500 });
  const search = uiLabel(panel, 616, 151, '', { anchor: 'start' });
  const cards = CARDS.map((c, i) => {
    const s = slot(i);
    const g = group(panel, { transform: `translate(${s.x} ${s.y})` });
    const glow = el('rect', { x: -3, y: -3, width: 88, height: 84, rx: 8, fill: 'none', stroke: U.blue, 'stroke-width': 2.5, opacity: 0 }, g);
    const bg = el('rect', { x: 0, y: 0, width: 82, height: 78, rx: 6, fill: '#fff', stroke: U.border, 'stroke-width': 1 }, g);
    partIcon(c.kind, g, 41, 32, 1);
    uiLabel(g, 41, 64, c.name, { size: 10, color: U.ink2 });
    return { ...c, g, glow, bg, i };
  });
  // toolbar
  el('rect', { x: 20, y: 52, width: 760, height: 28, fill: U.tool }, ui);
  el('line', { x1: 20, y1: 79.5, x2: 780, y2: 79.5, stroke: U.border }, ui);
  const tools = {};
  [['rotate', 40], ['delete', 68], ['undo', 96], ['redo', 124]].forEach(([k, x]) => { tools[k] = toolIcon(ui, k, x, 66); });
  // title bar
  el('rect', { x: 20, y: 16, width: 760, height: 36, fill: U.bar }, ui);
  el('line', { x1: 20, y1: 51.5, x2: 780, y2: 51.5, stroke: U.border }, ui);
  box(ui, 32, 23, 22, 22, { fill: C.pcb, stroke: '#0a5d66', r: 5, sw: 1 });
  el('rect', { x: 38, y: 29, width: 10, height: 10, rx: 1.5, fill: '#e9f1ec' }, ui);
  uiLabel(ui, 64, 34, 'My circuit', { size: 14, anchor: 'start', weight: 700 });
  const timer = uiLabel(ui, 462, 34, '', { size: 12, anchor: 'end', font: 'JetBrains Mono', weight: 500, color: U.ink2 });
  const codeRect = box(ui, 474, 22, 70, 24, { fill: '#f2f5f7', stroke: U.border, r: 5, sw: 1 });
  uiLabel(ui, 509, 34, 'Code', { size: 12 });
  const simRect = box(ui, 552, 22, 148, 24, { fill: '#f2f5f7', stroke: U.border, r: 5, sw: 1 });
  const simIcon = el('path', { d: 'M564 28 L564 40 L574 34 Z', fill: '#2fae5b' }, ui);
  const simTxt = uiLabel(ui, 580, 34, 'Start Simulation', { size: 12, anchor: 'start' });
  // overlay layer (above the clipped UI) and code layer inside the UI
  const codeLayer = group(ui);
  const over = group(svg);
  return { ui, wp, panel, dd, searchBox, ph, search, cards, tools, timer, codeRect, simRect, simIcon, simTxt, codeLayer, over };
}

// Pointing hand cursor with press + ripple. Tip of the finger is the hot spot.
const HAND = 'M0 0 C3 0 5 2 5 5 L5 16 C6 14 9 13 11 15 C12 13 15 13 16 16 C17 14 20 15 20 18 L20 28 C20 34 16 38 10 38 L4 38 C0 38 -3 35 -5 32 L-11 22 C-13 19 -10 16 -7 18 L-5 21 L-5 5 C-5 2 -3 0 0 0 Z';
function makeHand(layer, x, y) {
  const fx = group(layer);
  const g = group(layer, { 'pointer-events': 'none' });
  const press = group(g);
  const inner = group(press, { transform: 'scale(1.2)' });
  el('path', { d: HAND, fill: '#000', opacity: 0.3, transform: 'translate(3 4)' }, inner);
  el('path', { d: HAND, fill: '#ffffff', stroke: '#14201e', 'stroke-width': 1.5, 'stroke-linejoin': 'round' }, inner);
  el('path', { d: 'M5 16 L5 22 M11 15 L11 22 M16 16 L16 22', stroke: '#14201e', 'stroke-width': 1.1, opacity: 0.45, 'stroke-linecap': 'round', fill: 'none' }, inner);
  gsap.set(g, { x, y });
  const st = { s: 1 };
  const draw = () => press.setAttribute('transform', `scale(${st.s})`);
  const ripple = (px, py) => {
    const c = el('circle', { cx: px, cy: py, r: 4, fill: 'none', stroke: C.copper, 'stroke-width': 3 }, fx);
    gsap.to(c, { attr: { r: 28 }, opacity: 0, duration: 0.6, ease: 'power2.out', onComplete: () => c.remove() });
  };
  const h = {
    g,
    move(t, nx, ny, dur = 0.8, pos, onUpdate) {
      t.to(g, { x: nx, y: ny, duration: dur, ease: 'power2.inOut', onUpdate }, pos);
      return h;
    },
    down(t, pos) { t.to(st, { s: 0.86, duration: 0.09, onUpdate: draw }, pos); return h; },
    up(t, pos) { t.to(st, { s: 1, duration: 0.16, onUpdate: draw }, pos); return h; },
    tap(t, px, py, pos) {
      h.down(t, pos);
      t.call(() => ripple(px, py));
      h.up(t);
      return h;
    },
    pos: () => ({ x: gsap.getProperty(g, 'x'), y: gsap.getProperty(g, 'y') }),
  };
  return h;
}

// Small dark tooltip like the editor shows on hover
function tooltip(layer) {
  const g = group(layer, { opacity: 0, 'pointer-events': 'none' });
  const r = box(g, 0, 0, 10, 24, { fill: '#1d2a33', stroke: '#1d2a33', r: 5, sw: 1 });
  const t = uiLabel(g, 0, 12, '', { color: '#fff', size: 12 });
  return {
    g,
    set(text, x, y) {
      const w = text.length * 7 + 20;
      t.textContent = text;
      t.setAttribute('x', w / 2);
      r.setAttribute('width', w);
      g.setAttribute('transform', `translate(${x - w / 2} ${y - 12})`);
    },
  };
}

// Big Arduino, LED and resistor on the workplane (shared by Wires and Simulate)
const PIN13 = { x: 150, y: 166 };
const GND = { x: 180, y: 322 };
const ANODE = { x: 446, y: 290, tx: 510, ty: 282 };
const CATH = { x: 414, y: 290 };
const RL = { x: 282, y: 360, tx: 282, ty: 330 };
const RR = { x: 378, y: 360 };
function circuit(layer) {
  const g = group(layer);
  // board
  el('rect', { x: 64, y: 156, width: 190, height: 180, rx: 8, fill: '#000', opacity: 0.18 }, g);
  el('rect', { x: 46, y: 188, width: 26, height: 30, rx: 3, fill: '#b7bec4', stroke: '#8d969c' }, g);
  el('rect', { x: 50, y: 262, width: 22, height: 26, rx: 3, fill: '#2a2f33' }, g);
  el('rect', { x: 60, y: 150, width: 190, height: 180, rx: 8, fill: C.pcb, stroke: '#0a5d66', 'stroke-width': 1.5 }, g);
  el('rect', { x: 96, y: 158, width: 146, height: 16, rx: 2, fill: '#1b1f22' }, g);
  el('rect', { x: 120, y: 314, width: 120, height: 16, rx: 2, fill: '#1b1f22' }, g);
  for (let x = 106; x <= 236; x += 20) el('rect', { x: x - 4, y: 162, width: 8, height: 8, rx: 1, fill: '#4a5258' }, g);
  for (let x = 130; x <= 230; x += 20) el('rect', { x: x - 4, y: 318, width: 8, height: 8, rx: 1, fill: '#4a5258' }, g);
  el('rect', { x: 140, y: 262, width: 96, height: 26, rx: 2, fill: '#1b1f22' }, g);
  label(g, 160, 210, 'ARDUINO', { size: 15, color: '#e9fbff', font: UI_FONT, weight: 800 });
  label(g, 160, 232, 'UNO', { size: 13, color: '#bff4ef', font: UI_FONT, weight: 700 });
  // resistor
  el('line', { x1: RL.x, y1: RL.y, x2: RR.x, y2: RR.y, stroke: '#98a2a8', 'stroke-width': 3.5, 'stroke-linecap': 'round' }, g);
  el('rect', { x: 306, y: 348, width: 48, height: 24, rx: 9, fill: '#dcc59a', stroke: '#b79a68' }, g);
  ['#d43c3c', '#d43c3c', '#6b3f1d'].forEach((c, i) => el('rect', { x: 314 + i * 9, y: 348, width: 5, height: 24, fill: c }, g));
  el('rect', { x: 342, y: 348, width: 5, height: 24, fill: '#c9a227' }, g);
  // LED
  el('line', { x1: 422, y1: 256, x2: CATH.x, y2: CATH.y, stroke: '#98a2a8', 'stroke-width': 3.5, 'stroke-linecap': 'round' }, g);
  el('path', { d: `M438 256 L438 270 L${ANODE.x} 278 L${ANODE.x} ${ANODE.y}`, fill: 'none', stroke: '#98a2a8', 'stroke-width': 3.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
  const halo = el('circle', { cx: 430, cy: 232, r: 46, fill: C.red, opacity: 0, filter: 'url(#soft)' }, g);
  const dome = el('path', { d: 'M412 254 L412 230 A18 18 0 0 1 448 230 L448 254 Z', fill: '#b3262b', stroke: '#7d1418', 'stroke-width': 1.2 }, g);
  el('rect', { x: 408, y: 250, width: 44, height: 7, rx: 2, fill: '#8f1c20' }, g);
  el('path', { d: 'M420 248 L420 230 A10 10 0 0 1 426 220', fill: 'none', stroke: '#fff', 'stroke-width': 2.5, opacity: 0.4, 'stroke-linecap': 'round' }, g);
  // terminals
  const terms = {};
  [['pin13', PIN13], ['gnd', GND], ['anode', ANODE], ['cath', CATH], ['rl', RL], ['rr', RR]].forEach(([k, p]) => {
    terms[k] = el('circle', { cx: p.x, cy: p.y, r: 9, fill: 'none', stroke: C.alert, 'stroke-width': 2.5, opacity: 0 }, g);
  });
  return {
    g,
    terms,
    setLed(k) {
      dome.setAttribute('fill', k > 0.5 ? '#ff5a5a' : '#b3262b');
      halo.setAttribute('opacity', k * 0.85);
    },
  };
}

// A wire with a darker outline, recolourable
function tkWire(layer, d, color) {
  const g = group(layer);
  const shade = el('path', { d, fill: 'none', stroke: '#000', 'stroke-width': 7.5, 'stroke-linecap': 'round', opacity: 0.25 }, g);
  const core = el('path', { d, fill: 'none', stroke: color, 'stroke-width': 4.5, 'stroke-linecap': 'round' }, g);
  return {
    g,
    core,
    setD(v) { shade.setAttribute('d', v); core.setAttribute('d', v); },
    setColor(c) { core.setAttribute('stroke', c); },
  };
}
const line = (a, b) => `M${a.x} ${a.y} L${b.x} ${b.y}`;
const SWATCH = [
  ['Red', '#e5343f'],
  ['Black', '#2a2d33'],
  ['Blue', '#2f6fe0'],
  ['Green', '#2fae5b'],
  ['Yellow', '#f2c230'],
];

export default {
  id: 'tinkercad',
  title: 'Tinkercad Circuits',
  tagline: 'Tour of the editor',
  chapters: [
    {
      title: 'The screen',
      caption: 'This is the Tinkercad Circuits editor. Watch the spotlight tour.',
      build({ svg, controls, setCaption, tl }) {
        const S = screen(svg);
        const shade = el('path', { d: '', fill: '#02090a', opacity: 0.6, 'fill-rule': 'evenodd', 'pointer-events': 'none' }, S.over);
        const ring = el('rect', { fill: 'none', stroke: C.flux, 'stroke-width': 3, rx: 8, filter: 'url(#glow)', 'pointer-events': 'none' }, S.over);
        const tag = group(S.over, { opacity: 0 });
        const tagBox = box(tag, 0, 0, 10, 32, { fill: C.panel, stroke: C.flux, r: 16, sw: 1.5 });
        const tagTxt = label(tag, 0, 16, '', { size: 15, color: C.flux });
        const AREAS = [
          { name: 'Workplane', r: [24, 84, 546, 348], at: [677, 258], cap: 'The big grid in the middle is the workplane. You build here.' },
          { name: 'Components', r: [578, 84, 198, 348], at: [440, 258], cap: 'The Components panel on the right holds the parts you can use.' },
          { name: 'Code and Start', r: [470, 19, 234, 30], at: [587, 112], cap: 'Code opens the program. Start Simulation makes everything run.' },
          { name: 'Toolbar', r: [26, 54, 112, 24], at: [230, 112], cap: 'The toolbar can rotate, delete, undo and redo.' },
        ];
        const st = { x: 24, y: 84, w: 546, h: 348 };
        const apply = () => {
          shade.setAttribute('d', `M20 16 H780 V436 H20 Z M${st.x} ${st.y} h${st.w} v${st.h} h${-st.w} Z`);
          ['x', 'y'].forEach((k) => ring.setAttribute(k, st[k]));
          ring.setAttribute('width', st.w);
          ring.setAttribute('height', st.h);
        };
        apply();
        const setTag = (a) => {
          const w = a.name.length * 8.6 + 30;
          tagTxt.textContent = a.name;
          tagTxt.setAttribute('x', w / 2);
          tagBox.setAttribute('width', w);
          tag.setAttribute('transform', `translate(${a.at[0] - w / 2} ${a.at[1] - 16})`);
        };
        const goTo = (t, i) => {
          const a = AREAS[i];
          t.to(tag, { opacity: 0, duration: 0.2 })
            .to(st, { x: a.r[0], y: a.r[1], w: a.r[2], h: a.r[3], duration: 0.8, ease: 'power3.inOut', onUpdate: apply })
            .call(() => { setTag(a); setCaption(a.cap); })
            .to(tag, { opacity: 1, duration: 0.35 });
        };
        let auto = tl({ repeat: -1, delay: 0.8 });
        AREAS.forEach((a, i) => {
          goTo(auto, i);
          auto.to({}, { duration: 2.6 });
        });
        AREAS.forEach((a, i) => button(controls, a.name, () => {
          auto.kill();
          auto = tl();
          goTo(auto, i);
        }));
      },
    },
    {
      title: 'Find parts',
      caption: 'Parts live in the Components panel. Watch how to find one.',
      build({ svg, controls, setCaption, tl }) {
        const S = screen(svg);
        const menu = group(S.over, { opacity: 0 });
        el('rect', { x: 592, y: 138, width: 174, height: 56, rx: 6, fill: '#000', opacity: 0.18 }, menu);
        box(menu, 590, 134, 174, 56, { fill: '#fff', stroke: U.border, r: 6, sw: 1 });
        const hi = el('rect', { x: 594, y: 164, width: 166, height: 22, rx: 4, fill: U.blueSoft, opacity: 0 }, menu);
        uiLabel(menu, 604, 149, 'Basic', { anchor: 'start' });
        uiLabel(menu, 604, 175, 'All', { anchor: 'start' });
        const h = makeHand(S.over, 300, 320);
        const led = S.cards[1];
        const others = S.cards.filter((c) => c !== led).map((c) => c.g);
        const t = tl({ repeat: -1, repeatDelay: 1.6, delay: 0.6 });
        t.call(() => {
          S.dd.textContent = 'Basic';
          S.search.textContent = '';
          S.ph.setAttribute('opacity', 1);
          S.searchBox.setAttribute('stroke', U.border);
          setCaption('Parts live in the Components panel. Watch how to find one.');
        });
        t.set(others, { opacity: 1 }).set(led.g, { x: 682, y: 172 }).set(led.glow, { opacity: 0 }).set(hi, { opacity: 0 });
        h.move(t, 748, 121, 0.9);
        h.tap(t, 748, 121);
        t.to(menu, { opacity: 1, duration: 0.2 }).call(() => setCaption('Basic shows common parts. All shows every part there is.'));
        h.move(t, 640, 175, 0.6);
        t.to(hi, { opacity: 1, duration: 0.15 });
        h.tap(t, 640, 175);
        t.call(() => { S.dd.textContent = 'All'; }).to(menu, { opacity: 0, duration: 0.2 }, '+=0.15');
        h.move(t, 650, 151, 0.8, '+=0.6');
        h.tap(t, 650, 151);
        t.call(() => {
          S.ph.setAttribute('opacity', 0);
          S.searchBox.setAttribute('stroke', U.blue);
          setCaption('Type a name in Search to find a part fast.');
        });
        ['L', 'LE', 'LED'].forEach((s, i) => t.call(() => { S.search.textContent = s; }, null, i ? '+=0.3' : '+=0.2'));
        t.to(others, { opacity: 0, duration: 0.4 }, '+=0.25')
          .to(led.g, { x: 590, y: 172, duration: 0.6, ease: 'power2.inOut' }, '<')
          .to(led.glow, { opacity: 1, duration: 0.3 })
          .call(() => setCaption('Found it. The LED card is ready to drag out.'));
        h.move(t, 480, 300, 0.9, '+=0.3');
        t.to({}, { duration: 1.6 });
        button(controls, 'Replay', () => t.restart());
      },
    },
    {
      title: 'Drag and drop',
      caption: 'Press on a card, drag it onto the workplane, then let go.',
      build({ svg, controls, setCaption, tl, cleanup }) {
        const S = screen(svg);
        const h = makeHand(S.over, 320, 330);
        // demo parts that appear on the workplane
        const demoParts = [
          { card: S.cards[1], to: [330, 230] },
          { card: S.cards[4], to: [150, 250] },
        ].map((p) => {
          const outer = group(S.wp, { opacity: 0 });
          partIcon(p.card.kind, outer, p.to[0], p.to[1], p.card.kind === 'uno' ? 2.6 : 2.4);
          const ghost = group(S.over, { opacity: 0, 'pointer-events': 'none' });
          partIcon(p.card.kind, ghost, 0, 0, p.card.kind === 'uno' ? 2.6 : 2.4);
          return { ...p, outer, ghost };
        });
        const t = tl({ delay: 0.6 });
        demoParts.forEach((p, i) => {
          const s = slot(p.card.i);
          const cx = s.x + 41;
          const cy = s.y + 34;
          h.move(t, cx, cy, 0.9, i ? '+=0.5' : undefined);
          t.to(p.card.glow, { opacity: 1, duration: 0.2 });
          h.down(t);
          t.set(p.ghost, { x: cx, y: cy, opacity: 0.85 });
          h.move(t, p.to[0], p.to[1], 1.1);
          t.to(p.ghost, { x: p.to[0], y: p.to[1], duration: 1.1, ease: 'power2.inOut' }, '<');
          t.to(p.card.glow, { opacity: 0, duration: 0.3 }, '<');
          h.up(t);
          t.set(p.ghost, { opacity: 0 })
            .fromTo(p.outer, { opacity: 0, y: -16 }, { opacity: 1, y: 0, duration: 0.45, ease: 'back.out(2.2)' });
          if (i === 0) t.call(() => setCaption('Let go over the workplane and the part lands there.'));
        });
        h.move(t, 500, 400, 0.8, '+=0.4');
        t.call(() => setCaption('Your turn: drag any card from the panel onto the workplane.'));
        t.to(h.g, { opacity: 0, duration: 0.4 });
        // learner drag
        const toSvg = (e) => {
          const m = svg.getScreenCTM && svg.getScreenCTM();
          if (!m || !m.inverse || !svg.createSVGPoint) return null;
          const p = svg.createSVGPoint();
          p.x = e.clientX;
          p.y = e.clientY;
          return p.matrixTransform(m.inverse());
        };
        const placed = [];
        let drag = null;
        const place = (kind, x, y) => {
          const outer = group(S.wp);
          partIcon(kind, outer, x, y, kind === 'uno' ? 2.6 : 2.4);
          gsap.fromTo(outer, { opacity: 0, y: -16 }, { opacity: 1, y: 0, duration: 0.45, ease: 'back.out(2.2)' });
          placed.push(outer);
          if (placed.length > 8) placed.shift().remove();
        };
        S.cards.forEach((c) => {
          c.g.style.cursor = 'grab';
          c.g.addEventListener('pointerdown', (e) => {
            const p = toSvg(e);
            if (!p) return;
            e.preventDefault();
            t.progress(1);
            drag = { kind: c.kind, p, g: group(S.over, { opacity: 0.85, 'pointer-events': 'none' }) };
            partIcon(c.kind, drag.g, 0, 0, c.kind === 'uno' ? 2.6 : 2.4);
            drag.g.setAttribute('transform', `translate(${p.x} ${p.y})`);
          });
        });
        const onMove = (e) => {
          if (!drag) return;
          const p = toSvg(e);
          if (!p) return;
          drag.p = p;
          drag.g.setAttribute('transform', `translate(${p.x} ${p.y})`);
        };
        const onUp = () => {
          if (!drag) return;
          const { p, kind } = drag;
          drag.g.remove();
          drag = null;
          if (p.x > 60 && p.x < 540 && p.y > 110 && p.y < 410) {
            place(kind, p.x, p.y);
            setCaption('Nice drop. Parts can go anywhere on the workplane.');
          } else setCaption('Let go over the grid on the left to place the part.');
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        cleanup(() => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
        });
        button(controls, 'Clear workplane', () => {
          placed.splice(0).forEach((g) => g.remove());
          demoParts.forEach((p) => gsap.set(p.outer, { opacity: 0 }));
        });
      },
    },
    {
      title: 'Rotate',
      caption: 'Click a part to select it, then use Rotate to turn it.',
      build({ svg, controls, setCaption, tl }) {
        const S = screen(svg);
        const holder = group(S.wp, { transform: 'translate(297 258)' });
        const spin = group(holder);
        const sel = el('rect', { x: -88, y: -28, width: 176, height: 56, rx: 6, fill: 'none', stroke: U.blue, 'stroke-width': 2, 'stroke-dasharray': '6 5', opacity: 0 }, spin);
        partIcon('resistor', spin, 0, 0, 3);
        const tip = tooltip(S.over);
        tip.set('Rotate', 110, 100);
        const h = makeHand(S.over, 300, 380);
        const st = { a: 0 };
        const draw = () => spin.setAttribute('transform', `rotate(${st.a})`);
        const rotateStep = (t) => {
          h.tap(t, 40, 66);
          t.to(st, { a: '+=30', duration: 0.4, ease: 'back.out(1.6)', onUpdate: draw }, '-=0.1');
        };
        let t = tl({ delay: 0.6 });
        h.move(t, 297, 262, 0.9);
        h.tap(t, 297, 262);
        t.to(sel, { opacity: 1, duration: 0.25 }).call(() => setCaption('Selected: the blue box shows which part will turn.'));
        h.move(t, 40, 66, 1, '+=0.3');
        t.to(tip.g, { opacity: 1, duration: 0.2 });
        for (let i = 0; i < 3; i++) {
          rotateStep(t);
          t.to({}, { duration: 0.45 });
        }
        t.call(() => setCaption('Each click turns it a bit more. Your turn: press Rotate.'));
        t.to(tip.g, { opacity: 0, duration: 0.2 });
        h.move(t, 200, 200, 0.8);
        button(controls, 'Rotate', () => {
          t.progress(1);
          t = tl();
          const p = h.pos();
          if (Math.hypot(p.x - 40, p.y - 66) > 2) h.move(t, 40, 66, 0.5);
          t.set(sel, { opacity: 1 }).to(tip.g, { opacity: 1, duration: 0.15 });
          rotateStep(t);
          t.to(tip.g, { opacity: 0, duration: 0.3 }, '+=0.6');
        });
      },
    },
    {
      title: 'Wires',
      caption: 'A wire is two clicks: one terminal, then another terminal.',
      build({ svg, controls, setCaption, tl }) {
        const S = screen(svg);
        const cir = circuit(S.wp);
        tkWire(S.wp, line(CATH, RR), '#2a2d33');
        const w1 = tkWire(S.wp, '', '#36a25a');
        const w2 = tkWire(S.wp, '', '#36a25a');
        const ends = group(S.wp);
        const tip = tooltip(S.over);
        // colour inspector
        const insp = group(S.over, { opacity: 0 });
        el('rect', { x: 232, y: 100, width: 236, height: 44, rx: 8, fill: '#000', opacity: 0.2 }, insp);
        box(insp, 230, 96, 236, 44, { fill: '#fff', stroke: U.border, r: 8, sw: 1 });
        uiLabel(insp, 246, 118, 'Color', { anchor: 'start', weight: 700 });
        const swX = (i) => 316 + i * 32;
        SWATCH.forEach(([, c], i) => el('circle', { cx: swX(i), cy: 118, r: 10, fill: c, stroke: '#fff', 'stroke-width': 2 }, insp));
        const pick = el('circle', { cx: swX(0), cy: 118, r: 14, fill: 'none', stroke: U.blue, 'stroke-width': 2, opacity: 0 }, insp);
        const h = makeHand(S.over, 330, 420);
        const drawWire = (t, w, a, b, nameA, nameB, ta, tb) => {
          h.move(t, a.x, a.y, 0.9);
          t.call(() => tip.set(nameA, a.x, a.y - 26)).to([tip.g, ta], { opacity: 1, duration: 0.2 });
          h.tap(t, a.x, a.y);
          t.to([tip.g, ta], { opacity: 0, duration: 0.2 });
          h.move(t, b.x, b.y, 1.3, '+=0.1', () => {
            const p = h.pos();
            w.setD(`M${a.x} ${a.y} L${p.x} ${p.y}`);
          });
          t.call(() => tip.set(nameB, b.tx ?? b.x, b.ty ?? b.y - 28)).to([tip.g, tb], { opacity: 1, duration: 0.2 });
          h.tap(t, b.x, b.y);
          t.call(() => {
            w.setD(line(a, b));
            [a, b].forEach((p) => el('circle', { cx: p.x, cy: p.y, r: 4, fill: '#fff', stroke: '#2a2d33', 'stroke-width': 1.5 }, ends));
          });
          t.to([tip.g, tb], { opacity: 0, duration: 0.2 }, '+=0.3');
        };
        const recolour = (t, w, mid, idx) => {
          h.move(t, mid.x, mid.y, 0.8);
          h.tap(t, mid.x, mid.y);
          t.set(pick, { attr: { cx: swX(idx) }, opacity: 0 }).to(insp, { opacity: 1, duration: 0.25 });
          h.move(t, swX(idx), 118, 0.7);
          h.tap(t, swX(idx), 118);
          t.to(pick, { opacity: 1, duration: 0.15 }).call(() => w.setColor(SWATCH[idx][1]));
          t.to(insp, { opacity: 0, duration: 0.25 }, '+=0.5');
        };
        const M1 = { x: (PIN13.x + ANODE.x) / 2, y: (PIN13.y + ANODE.y) / 2 };
        let t = tl({ delay: 0.6 });
        drawWire(t, w1, PIN13, ANODE, 'Pin 13', 'Anode', cir.terms.pin13, cir.terms.anode);
        t.call(() => setCaption('Done. The wire joins pin 13 to the LED. One more.'));
        drawWire(t, w2, GND, RL, 'GND', 'Terminal 1', cir.terms.gnd, cir.terms.rl);
        t.call(() => setCaption('Click a wire to pick its colour. Red for signal, black for GND.'));
        recolour(t, w1, M1, 0);
        recolour(t, w2, { x: (GND.x + RL.x) / 2, y: (GND.y + RL.y) / 2 }, 1);
        h.move(t, 520, 400, 0.8);
        t.call(() => setCaption('Colours do not change the circuit. They keep it easy to read.'));
        const pickColour = (idx) => {
          t.progress(1);
          t = tl();
          recolour(t, w1, M1, idx);
          h.move(t, 520, 400, 0.8);
        };
        SWATCH.slice(0, 4).forEach(([n], i) => button(controls, n, () => pickColour(i)));
      },
    },
    {
      title: 'Code panel',
      caption: 'The Code button opens the code panel, where you build with blocks.',
      build({ svg, controls, setCaption, tl, cleanup }) {
        const S = screen(svg);
        const cp = group(S.codeLayer);
        gsap.set(cp, { x: 430 });
        el('rect', { x: 360, y: 80, width: 420, height: 356, fill: U.panel }, cp);
        el('line', { x1: 360.5, y1: 80, x2: 360.5, y2: 436, stroke: U.border }, cp);
        box(cp, 374, 92, 100, 24, { fill: '#fff', stroke: U.border, r: 4, sw: 1 });
        uiLabel(cp, 386, 104, 'Blocks', { anchor: 'start' });
        el('path', { d: 'M456 101 L461 107 L466 101', fill: 'none', stroke: U.ink2, 'stroke-width': 1.6, 'stroke-linecap': 'round' }, cp);
        [['Output', '#3d7be0'], ['Input', '#9b59d0'], ['Control', '#f0932b'], ['Math', '#3fae5a'], ['Variables', '#e0474c']].forEach(([n, c], i) => {
          el('circle', { cx: 386, cy: 142 + i * 30, r: 7, fill: c }, cp);
          uiLabel(cp, 400, 142 + i * 30, n, { anchor: 'start' });
        });
        el('line', { x1: 486.5, y1: 88, x2: 486.5, y2: 400, stroke: U.border }, cp);
        const BL = [
          ['set built-in LED to HIGH', '#3d7be0'],
          ['wait 1 secs', '#f0932b'],
          ['set built-in LED to LOW', '#3d7be0'],
          ['wait 1 secs', '#f0932b'],
          ['print to serial monitor  Hello', '#3d7be0'],
        ];
        BL.forEach(([txt, c], i) => {
          const y = 96 + i * 34;
          const w = txt.length * 6.6 + 28;
          const g = group(cp);
          el('path', { d: `M502 ${y} h10 l4 4 h12 l4 -4 h${w - 30} a4 4 0 0 1 4 4 v24 a4 4 0 0 1 -4 4 h${-(w - 30)} l-4 4 h-12 l-4 -4 h-10 a4 4 0 0 1 -4 -4 v-24 a4 4 0 0 1 4 -4 Z`, fill: c, stroke: 'rgba(0,0,0,0.25)', 'stroke-width': 1 }, g);
          uiLabel(g, 512, y + 16, txt, { anchor: 'start', color: '#fff' });
        });
        const printGlow = el('rect', { x: 496, y: 230, width: 236, height: 36, rx: 6, fill: 'none', stroke: C.flux, 'stroke-width': 3, opacity: 0, filter: 'url(#glow)' }, cp);
        // serial monitor
        const mon = group(cp, { opacity: 0 });
        el('rect', { x: 360, y: 292, width: 420, height: 118, fill: '#0d171c' }, mon);
        el('line', { x1: 360, y1: 292.5, x2: 780, y2: 292.5, stroke: U.border }, mon);
        const lines = [0, 1, 2, 3].map((i) => label(mon, 380, 312 + i * 24, '', { size: 13, color: C.flux, anchor: 'start', font: 'JetBrains Mono', weight: 500 }));
        el('rect', { x: 360, y: 410, width: 420, height: 26, fill: '#eef2f4' }, cp);
        el('line', { x1: 360, y1: 410.5, x2: 780, y2: 410.5, stroke: U.border }, cp);
        el('rect', { x: 380, y: 416, width: 16, height: 13, rx: 2, fill: 'none', stroke: U.ink2, 'stroke-width': 1.5 }, cp);
        el('line', { x1: 383, y1: 425, x2: 393, y2: 425, stroke: U.ink2, 'stroke-width': 1.5 }, cp);
        uiLabel(cp, 404, 423, 'Serial Monitor', { anchor: 'start' });
        const h = makeHand(S.over, 300, 330);
        let codeOpen = false;
        let serOpen = false;
        let anim = null;
        const act = (fn) => {
          if (anim) anim.progress(1);
          anim = tl();
          fn(anim);
        };
        const codeT = toggle(controls, {
          label: 'Code panel',
          labels: ['Closed', 'Open'],
          onChange: (v) => {
            codeOpen = v;
            act((t) => {
              h.move(t, 509, 34, 0.7);
              h.tap(t, 509, 34);
              t.call(() => S.codeRect.setAttribute('fill', v ? U.blueSoft : '#f2f5f7'));
              t.to(cp, { x: v ? 0 : 430, duration: 0.6, ease: 'power3.inOut' });
              h.move(t, v ? 420 : 300, v ? 380 : 330, 0.6);
            });
            setCaption(v ? 'Blocks are sorted by colour. Snap them into a stack on the right.' : 'Closed. Click Code again any time to see your program.');
          },
        });
        const serT = toggle(controls, {
          label: 'Serial Monitor',
          labels: ['Closed', 'Open'],
          onChange: (v) => {
            serOpen = v;
            if (v && !codeOpen) codeT.set(true);
            act((t) => {
              h.move(t, 450, 423, 0.7);
              h.tap(t, 450, 423);
              t.to(mon, { opacity: v ? 1 : 0, duration: 0.35 });
            });
            setCaption(v ? 'The Serial Monitor shows text your program prints. Hello, hello, hello.' : 'Serial Monitor closed. The program still runs behind it.');
          },
        });
        const auto = tl({ delay: 0.8 });
        auto.call(() => codeT.set(true)).call(() => serT.set(true), null, '+=3.2');
        let acc = 0;
        let n = 0;
        const stop = loop((time, dt) => {
          if (!(serOpen && codeOpen)) return;
          acc += dt;
          if (acc < 1.1) return;
          acc = 0;
          n++;
          const shown = Math.min(n, 4);
          for (let i = 0; i < 4; i++) lines[i].textContent = i < shown ? 'Hello' : '';
          gsap.fromTo(printGlow, { opacity: 1 }, { opacity: 0, duration: 0.8 });
        });
        cleanup(stop);
      },
    },
    {
      title: 'Simulate',
      caption: 'Start Simulation brings the circuit and the code to life.',
      build({ svg, controls, setCaption, tl }) {
        const S = screen(svg);
        const cir = circuit(S.wp);
        const path = `M${PIN13.x} ${PIN13.y} L${ANODE.x} ${ANODE.y} L${CATH.x} ${CATH.y} L${RR.x} ${RR.y} L${RL.x} ${RL.y} L${GND.x} ${GND.y}`;
        tkWire(S.wp, line(PIN13, ANODE), '#e5343f');
        tkWire(S.wp, line(CATH, RR), '#2a2d33');
        tkWire(S.wp, line(GND, RL), '#2a2d33');
        const dots = group(S.wp);
        const fp = el('path', { d: path, fill: 'none', stroke: 'none' }, S.wp);
        const f = flow(dots, fp, { count: 16, color: C.flux, r: 3.5, speed: 0.25 });
        f.show(false);
        const h = makeHand(S.over, 330, 400);
        const time = readout(controls, 'Sim time');
        time.set('0.0 s');
        let running = false;
        let simT = 0;
        let anim = null;
        const simTg = toggle(controls, {
          label: 'Simulation',
          labels: ['Stopped', 'Running'],
          onChange: (v) => {
            if (anim) anim.progress(1);
            anim = tl();
            h.move(anim, 626, 34, 0.8);
            h.tap(anim, 626, 34);
            anim.call(() => {
              running = v;
              if (v) simT = 0;
              S.simTxt.textContent = v ? 'Stop Simulation' : 'Start Simulation';
              S.simIcon.setAttribute('d', v ? 'M564 29 h10 v10 h-10 Z' : 'M564 28 L564 40 L574 34 Z');
              S.simIcon.setAttribute('fill', v ? '#e5343f' : '#2fae5b');
              S.simRect.setAttribute('fill', v ? '#fdecec' : '#f2f5f7');
              setCaption(v ? 'Running: the code sets pin 13 HIGH, then LOW, once a second.' : 'Stopped. Now you can move parts and edit the code again.');
            });
            h.move(anim, 470, 400, 0.8, '+=0.3');
          },
        });
        const auto = tl({ delay: 1 });
        auto.call(() => simTg.set(true));
        const stop = loop((t, dt) => {
          if (running) simT += dt;
          const on = running && Math.floor(simT) % 2 === 0;
          cir.setLed(on ? 1 : 0);
          f.show(on);
          const s = Math.floor(simT);
          S.timer.textContent = running ? `00:00:${String(s % 60).padStart(2, '0')}` : '';
          time.set(`${simT.toFixed(1)} s`);
        });
        return () => {
          stop();
          f.stop();
        };
      },
    },
  ],
};
