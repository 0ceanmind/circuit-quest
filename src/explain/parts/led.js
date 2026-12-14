// LED explainer: legs, one-way current, the resistor, colour and brightness, HIGH and LOW.
import { el, group, label, box, wire, flow, loop, slider, toggle, readout, C } from '../kit.js';

let uid = 0;

// Caption that stays on the chapter's own text until the learner interacts, and only swaps when it changes
function captioner(setCaption) {
  let last = null;
  let live = false;
  const say = (t) => {
    if (live && t !== last) {
      last = t;
      setCaption(t);
    }
  };
  say.live = () => {
    live = true;
  };
  return say;
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function hexRgb(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a, b, k) {
  const A = hexRgb(a);
  const B = hexRgb(b);
  return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * k).toString(16).padStart(2, '0')).join('');
}

// Glass shading gradient for domes (own defs block, unique id)
function glassGrad(svg) {
  const id = `led-glass-${++uid}`;
  const d = el('defs', {}, svg);
  const g = el('linearGradient', { id, x1: 0, y1: 0, x2: 1, y2: 0 }, d);
  el('stop', { offset: '0%', 'stop-color': '#ffffff', 'stop-opacity': 0.28 }, g);
  el('stop', { offset: '45%', 'stop-color': '#ffffff', 'stop-opacity': 0.04 }, g);
  el('stop', { offset: '100%', 'stop-color': '#000000', 'stop-opacity': 0.35 }, g);
  return `url(#${id})`;
}

// A detailed 5 mm LED, upright, centred on x,y. Anode (long) on the left, flat rim edge on the cathode side.
function bigLed(parent, svgRoot, x, y, { scale = 1, color = C.red } = {}) {
  const g = group(parent, { transform: `translate(${x} ${y}) scale(${scale})` });
  const halo = el('circle', { cx: 0, cy: -24, r: 72, fill: color, opacity: 0, filter: 'url(#soft)' }, g);
  // legs with a thin highlight
  el('line', { x1: -14, y1: 44, x2: -14, y2: 170, stroke: '#aab2b6', 'stroke-width': 5, 'stroke-linecap': 'round' }, g);
  el('line', { x1: -15.2, y1: 46, x2: -15.2, y2: 168, stroke: '#f2f5f6', 'stroke-width': 1.2, opacity: 0.7 }, g);
  el('line', { x1: 14, y1: 44, x2: 14, y2: 135, stroke: '#aab2b6', 'stroke-width': 5, 'stroke-linecap': 'round' }, g);
  el('line', { x1: 12.8, y1: 46, x2: 12.8, y2: 133, stroke: '#f2f5f6', 'stroke-width': 1.2, opacity: 0.7 }, g);
  const domeD = 'M-36 40 L-36 -30 A36 36 0 0 1 36 -30 L36 40 Z';
  const dome = el('path', { d: domeD, fill: mix(color, '#0a0f0e', 0.72), stroke: mix(color, '#ffffff', 0.45), 'stroke-width': 1.5, 'stroke-opacity': 0.6 }, g);
  // lead frame inside the epoxy
  el('rect', { x: -17, y: -8, width: 6, height: 48, rx: 1, fill: '#9aa3a8', opacity: 0.55 }, g);
  el('path', { d: 'M4 40 L4 -2 L-4 -12 L22 -12 L22 40 Z', fill: '#8c969b', opacity: 0.6 }, g);
  const die = el('rect', { x: 1, y: -19, width: 10, height: 7, rx: 1, fill: mix(color, '#ffffff', 0.2) }, g);
  el('path', { d: 'M6 -19 Q-4 -34 -14 -8', fill: 'none', stroke: '#e1e5e7', 'stroke-width': 1, opacity: 0.8 }, g);
  const core = el('circle', { cx: 6, cy: -16, r: 10, fill: '#ffffff', opacity: 0, filter: 'url(#glow)' }, g);
  el('path', { d: domeD, fill: glassGrad(svgRoot) }, g);
  el('path', { d: 'M-25 30 L-25 -28 A25 25 0 0 1 -8 -51', fill: 'none', stroke: '#ffffff', 'stroke-width': 4, 'stroke-linecap': 'round', opacity: 0.32 }, g);
  // rim with the flat edge on the right (cathode side)
  el('path', { d: 'M-42 34 L40 34 L40 47 L-42 47 Q-45 47 -45 44 L-45 37 Q-45 34 -42 34 Z', fill: mix(color, '#0a0f0e', 0.6), stroke: mix(color, '#ffffff', 0.3), 'stroke-width': 1, 'stroke-opacity': 0.5 }, g);
  let col = color;
  let lvl = 0;
  const api = {
    g,
    set(level) {
      lvl = level;
      const k = clamp(level, 0, 1);
      dome.setAttribute('fill', mix(mix(col, '#0a0f0e', 0.72), col, k * 0.9));
      halo.setAttribute('opacity', k * 0.8);
      core.setAttribute('opacity', clamp(level, 0, 1.4) * 0.8);
      die.setAttribute('fill', k > 0.05 ? '#ffffff' : mix(col, '#ffffff', 0.2));
    },
    color(c) {
      col = c;
      halo.setAttribute('fill', c);
      api.set(lvl);
    },
  };
  api.set(0);
  return api;
}

// Rotate an element about (cx, cy) by tweening a proxy angle (keeps transforms explicit)
function spinner(gsap, node, cx, cy, start = 0) {
  const st = { a: start };
  const draw = () => node.setAttribute('transform', `rotate(${st.a} ${cx} ${cy})`);
  draw();
  return {
    to(a, opts = {}) { gsap.to(st, { a, duration: 0.6, ease: 'power2.inOut', ...opts, onUpdate: draw, overwrite: true }); },
    kill() { gsap.killTweensOf(st); },
  };
}

// Arrow line with a dot on the target and a one or two line label
function callout(parent, { lx, ly, tx, ty, text, sub, anchor = 'start', color = C.ink, subColor = C.flux }) {
  const g = group(parent, { opacity: 0 });
  const sx = anchor === 'end' ? lx + 10 : lx - 10;
  el('line', { x1: sx, y1: ly + (sub ? 12 : 0), x2: tx, y2: ty, stroke: C.ink3, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, g);
  el('circle', { cx: tx, cy: ty, r: 4.5, fill: C.flux, filter: 'url(#glow)' }, g);
  label(g, lx, ly, text, { size: 17, color, anchor });
  if (sub) label(g, lx, ly + 24, sub, { size: 15, color: subColor, anchor });
  return g;
}

function sideBlock(parent, x, y, title, text, { fill = C.pcb, stroke = '#14a3ae', w = 120 } = {}) {
  const g = group(parent);
  box(g, x, y, w, 70, { fill, stroke, r: 10 });
  label(g, x + w / 2, y + 22, title, { size: 12, color: '#bff4ef' });
  const t = label(g, x + w / 2, y + 47, text, { size: 17, color: C.ink });
  return { g, t };
}

function gndBlock(parent, x, y) {
  const g = group(parent);
  box(g, x, y, 120, 70, { fill: C.wireGnd, stroke: '#5b616b', r: 10 });
  label(g, x + 60, y + 22, 'GROUND', { size: 12, color: C.ink2 });
  label(g, x + 60, y + 47, 'GND 0 V', { size: 17, color: C.ink });
  return g;
}

// Little resistor body, horizontal, centred on x,y
function resistorBody(parent, x, y, scale = 0.6) {
  const g = group(parent, { transform: `translate(${x} ${y}) scale(${scale})` });
  el('line', { x1: -120, y1: 0, x2: 120, y2: 0, stroke: '#cfd3d6', 'stroke-width': 5, 'stroke-linecap': 'round' }, g);
  el('path', { d: 'M-62 -20 Q-70 -20 -70 -10 L-70 10 Q-70 20 -62 20 L-46 20 Q-40 14 -34 14 L34 14 Q40 14 46 20 L62 20 Q70 20 70 10 L70 -10 Q70 -20 62 -20 L46 -20 Q40 -14 34 -14 L-34 -14 Q-40 -14 -46 -20 Z', fill: '#dcc59a', stroke: '#b79a68', 'stroke-width': 1.5 }, g);
  const xs = [-52, -30, -14, 50];
  ['#d43c3c', '#d43c3c', '#6b3f1d', '#c9a227'].forEach((c, i) => el('rect', { x: xs[i] - 5, y: i === 0 || i === 3 ? -19 : -14, width: 10, height: i === 0 || i === 3 ? 38 : 28, fill: c }, g));
  el('ellipse', { cx: 0, cy: -9, rx: 54, ry: 3, fill: '#fff', opacity: 0.25 }, g);
  return g;
}

// Code panel with a moving highlight bar
function codePanel(parent, x, y, w, lines, { size = 14, lh = 30, title = 'loop()' } = {}) {
  const g = group(parent);
  const h = lines.length * lh + 46;
  box(g, x, y, w, h, { fill: '#08130f', stroke: C.line, r: 12 });
  label(g, x + 16, y + 20, title, { size: 12, color: C.ink3, anchor: 'start', font: 'JetBrains Mono', weight: 400 });
  const hl = el('rect', { x: x + 8, y: y + 34, width: w - 16, height: lh - 4, rx: 6, fill: C.flux, opacity: 0.14 }, g);
  const texts = lines.map((s, i) => label(g, x + 18, y + 32 + lh / 2 + i * lh, s, { size, color: C.ink2, anchor: 'start', font: 'JetBrains Mono', weight: 400 }));
  return {
    g,
    hl(i) {
      hl.setAttribute('y', y + 34 + i * lh);
      texts.forEach((t, k) => t.setAttribute('fill', k === i ? C.ink : C.ink2));
    },
  };
}

export default {
  id: 'led',
  title: 'LED',
  tagline: 'The one-way light',
  chapters: [
    {
      title: 'Two legs',
      caption: 'Long leg is + (anode), short leg is - (cathode). Light comes from the chip.',
      build({ svg, controls, setCaption, tl }) {
        const led = bigLed(svg, svg, 400, 170, { scale: 1.25, color: C.red });
        led.g.setAttribute('opacity', 0);
        const parts = [
          callout(svg, { lx: 250, ly: 112, tx: 404, ty: 150, text: 'Light chip', anchor: 'end' }),
          callout(svg, { lx: 250, ly: 296, tx: 382, ty: 322, text: 'Long leg', sub: 'Anode +', anchor: 'end' }),
          callout(svg, { lx: 560, ly: 282, tx: 418, ty: 306, text: 'Short leg', sub: 'Cathode -', anchor: 'start', subColor: C.signal }),
          callout(svg, { lx: 560, ly: 196, tx: 450, ty: 220, text: 'Flat edge', sub: 'also the - side', anchor: 'start', subColor: C.signal }),
        ];
        let glow = 0;
        let target = 0;
        const t = tl({ delay: 0.2 });
        t.fromTo(led.g, { opacity: 0 }, { opacity: 1, duration: 0.8 });
        parts.forEach((p) => t.to(p, { opacity: 1, duration: 0.5 }, '+=0.45'));
        t.call(() => {
          target = 1;
          sw.set(true);
        }, null, '+=0.5');
        const stop = loop((time, dt) => {
          glow += (target - glow) * Math.min(1, dt * 6);
          led.set(glow * (0.9 + Math.sin(time * 3) * 0.08));
        });
        const sw = toggle(controls, {
          label: 'Power',
          on: false,
          onChange: (v) => {
            target = v ? 1 : 0;
            setCaption(v ? 'Current goes in the long leg and out the short leg. The chip glows.' : 'No current, no light. The LED just sits there.');
          },
        });
        return stop;
      },
    },
    {
      title: 'One way only',
      caption: 'Current can pass an LED in one direction only. Flip it and see.',
      build({ svg, controls, setCaption, gsap, cleanup }) {
        sideBlock(svg, 30, 190, 'SUPPLY', '5 V', { fill: '#5a1d22', stroke: C.wire5v });
        gndBlock(svg, 650, 190);
        wire(svg, 'M150 225 L650 225', { color: C.copper, width: 6 });
        const halo = el('circle', { cx: 400, cy: 222, r: 80, fill: C.red, opacity: 0, filter: 'url(#soft)' }, svg);
        const sym = group(svg);
        const tri = el('path', { d: 'M362 185 L362 265 L432 225 Z', fill: '#4a1616', stroke: '#ff8f8f', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, sym);
        el('line', { x1: 436, y1: 183, x2: 436, y2: 267, stroke: '#ff8f8f', 'stroke-width': 6, 'stroke-linecap': 'round' }, sym);
        const rays = group(svg, { opacity: 0 });
        [[408, 176], [428, 182]].forEach(([ax, ay]) => {
          el('line', { x1: ax, y1: ay, x2: ax + 16, y2: ay - 26, stroke: C.red, 'stroke-width': 3, 'stroke-linecap': 'round' }, rays);
          el('path', { d: `M${ax + 9} ${ay - 25} L${ax + 17} ${ay - 28} L${ax + 18} ${ay - 19}`, fill: 'none', stroke: C.red, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, rays);
        });
        const lLeft = label(svg, 352, 290, 'Anode +', { size: 15, color: C.flux });
        const lRight = label(svg, 452, 290, 'Cathode -', { size: 15, color: C.signal });
        const status = label(svg, 400, 104, 'Lights up', { size: 22, color: C.ok });
        // the valve analogy
        label(svg, 400, 326, 'Like a one-way valve', { size: 15, color: C.ink3 });
        box(svg, 230, 350, 340, 40, { fill: C.panel, stroke: C.line, r: 20 });
        const valve = group(svg);
        el('rect', { x: 388, y: 344, width: 24, height: 8, rx: 2, fill: C.line }, valve);
        el('rect', { x: 389, y: 378, width: 7, height: 12, rx: 2, fill: C.ink3 }, valve);
        const flap = el('line', { x1: 400, y1: 352, x2: 400, y2: 387, stroke: C.copperHi, 'stroke-width': 5, 'stroke-linecap': 'round' }, valve);
        el('circle', { cx: 400, cy: 352, r: 4, fill: C.ink2 }, valve);
        const eDots = group(svg);
        const wDots = group(svg);
        const N = 16;
        const ex = Array.from({ length: N }, (_, i) => ({ x: 150 + (i * 500) / N, c: el('circle', { r: 4.5, fill: C.flux }, eDots) }));
        const wx = Array.from({ length: 12 }, (_, i) => ({ x: 240 + (i * 320) / 12, c: el('circle', { r: 5, fill: C.signal, opacity: 0.85 }, wDots) }));
        let flipped = false;
        const step = (arr, dt, v, x0, x1, barrier, gap) => {
          if (!flipped) {
            // each dot speeds up when the gap ahead is large, so a clump spreads out evenly again
            const L = x1 - x0;
            const ideal = L / arr.length;
            const sorted = [...arr].sort((a, b) => a.x - b.x);
            const speeds = sorted.map((d, i) => {
              const ahead = i + 1 < sorted.length ? sorted[i + 1].x - d.x : sorted[0].x + L - d.x;
              return v * clamp(0.5 + (0.5 * ahead) / ideal, 0.5, 1.8);
            });
            sorted.forEach((d, i) => {
              d.x += speeds[i] * dt;
              if (d.x > x1) d.x -= L;
            });
            return;
          }
          const queue = arr.filter((d) => d.x <= barrier).sort((a, b) => b.x - a.x);
          queue.forEach((d, i) => {
            d.x = Math.max(x0, Math.min(d.x + v * dt, barrier - i * gap));
          });
          arr.filter((d) => d.x > barrier).forEach((d) => {
            d.x += v * dt;
            if (d.x > x1) d.x = x0;
          });
        };
        let glow = 1;
        const stop = loop((t, dt) => {
          step(ex, dt, 90, 150, 650, 352, 12);
          step(wx, dt, 70, 240, 560, 388, 12);
          ex.forEach((d, i) => {
            const held = flipped && d.x <= 352;
            d.c.setAttribute('cx', d.x);
            d.c.setAttribute('cy', 225 + (held ? Math.sin(t * 18 + i) * 1.6 : 0));
          });
          wx.forEach((d) => {
            d.c.setAttribute('cx', d.x);
            d.c.setAttribute('cy', 370);
          });
          glow += ((flipped ? 0 : 1) - glow) * Math.min(1, dt * 6);
          halo.setAttribute('opacity', glow * 0.7);
          rays.setAttribute('opacity', glow);
          tri.setAttribute('fill', mix('#4a1616', '#ff5a5a', glow));
        });
        cleanup(stop);
        const symSpin = spinner(gsap, sym, 399, 225);
        const valveSpin = spinner(gsap, valve, 400, 370);
        const flapSpin = spinner(gsap, flap, 400, 352);
        cleanup(() => [symSpin, valveSpin, flapSpin].forEach((s) => s.kill()));
        flapSpin.to(-70, { duration: 0.5, ease: 'power2.out' });
        toggle(controls, {
          label: 'LED',
          on: false,
          labels: ['Right way', 'Flipped'],
          onChange: (v) => {
            flipped = v;
            symSpin.to(v ? 180 : 0, { duration: 0.7, ease: 'back.inOut(1.4)' });
            valveSpin.to(v ? 180 : 0, { duration: 0.7, ease: 'back.inOut(1.4)' });
            flapSpin.to(v ? 0 : -70, { duration: 0.4, delay: v ? 0 : 0.6 });
            lLeft.textContent = v ? 'Cathode -' : 'Anode +';
            lLeft.setAttribute('fill', v ? C.signal : C.flux);
            lRight.textContent = v ? 'Anode +' : 'Cathode -';
            lRight.setAttribute('fill', v ? C.flux : C.signal);
            status.textContent = v ? 'Blocked: stays dark' : 'Lights up';
            status.setAttribute('fill', v ? C.alert : C.ok);
            setCaption(v ? 'Flipped: the current is blocked, so the LED stays dark.' : 'Right way round: current flows and the LED glows.');
          },
        });
      },
    },
    {
      title: 'Needs a resistor',
      caption: 'An LED cannot limit its own current. A resistor keeps it safe.',
      build({ svg, controls, setCaption, gsap, cleanup }) {
        sideBlock(svg, 30, 190, 'ARDUINO', 'PIN 13');
        gndBlock(svg, 650, 190);
        const path = wire(svg, 'M150 225 L650 225', { color: C.copper, width: 6 });
        const res = resistorBody(svg, 300, 225, 0.6);
        const resTxt = label(svg, 300, 192, '220 Ω', { size: 16, color: C.copperHi });
        const halo = el('circle', { cx: 515, cy: 222, r: 60, fill: C.red, opacity: 0.6, filter: 'url(#soft)' }, svg);
        const tri = el('path', { d: 'M492 198 L492 252 L538 225 Z', fill: '#ff5a5a', stroke: '#ff8f8f', 'stroke-width': 2, 'stroke-linejoin': 'round' }, svg);
        el('line', { x1: 541, y1: 196, x2: 541, y2: 254, stroke: '#ff8f8f', 'stroke-width': 5, 'stroke-linecap': 'round' }, svg);
        const warn = label(svg, 515, 290, 'Far too much current', { size: 16, color: C.alert, opacity: 0 });
        // current gauge
        const cx = 400;
        const cy = 140;
        const R = 78;
        const pt = (f, r = R) => [cx + Math.cos(Math.PI + f * Math.PI) * r, cy + Math.sin(Math.PI + f * Math.PI) * r];
        const arc = (f0, f1, color) => {
          const [x0, y0] = pt(f0);
          const [x1, y1] = pt(f1);
          el('path', { d: `M${x0} ${y0} A${R} ${R} 0 0 1 ${x1} ${y1}`, fill: 'none', stroke: color, 'stroke-width': 10, 'stroke-linecap': 'butt' }, svg);
        };
        arc(0, 0.2, C.ok);
        arc(0.2, 0.3, C.yellow);
        arc(0.3, 1, C.alert);
        label(svg, 314, 156, '0', { size: 13, color: C.ink3 });
        label(svg, 486, 156, '100', { size: 13, color: C.ink3 });
        const needle = el('line', { x1: cx, y1: cy, x2: cx - R + 14, y2: cy, stroke: C.ink, 'stroke-width': 3.5, 'stroke-linecap': 'round' }, svg);
        el('circle', { cx, cy, r: 6, fill: C.ink }, svg);
        const val = label(svg, 400, 165, '14 mA', { size: 18, color: C.ok });
        const f = flow(svg, path, { count: 18, color: C.flux, r: 4.5, speed: 0.12 });
        cleanup(() => f.stop());
        const meter = readout(controls, 'Current');
        const state = { mA: 14 };
        let withRes = true;
        const apply = () => {
          const frac = clamp(state.mA / 100, 0, 1);
          needle.setAttribute('transform', `rotate(${frac * 180} ${cx} ${cy})`);
          val.textContent = `${Math.round(state.mA)} mA`;
          val.setAttribute('fill', state.mA > 30 ? C.alert : state.mA > 20 ? C.yellow : C.ok);
          meter.set(`${Math.round(state.mA)} mA`);
          f.setSpeed(0.05 + state.mA * 0.006);
        };
        const stop = loop((t) => {
          if (!withRes) {
            const flick = 0.75 + Math.sin(t * 40) * 0.25;
            tri.setAttribute('fill', '#ffffff');
            halo.setAttribute('fill', '#ffd9d9');
            halo.setAttribute('opacity', flick);
          } else {
            tri.setAttribute('fill', '#ff5a5a');
            halo.setAttribute('fill', C.red);
            halo.setAttribute('opacity', 0.6);
          }
        });
        cleanup(stop);
        apply();
        toggle(controls, {
          label: 'Resistor',
          on: true,
          labels: ['Removed', 'In circuit'],
          onChange: (v) => {
            withRes = v;
            gsap.to(state, { mA: v ? 14 : 92, duration: v ? 0.6 : 1.2, ease: v ? 'power2.out' : 'power2.in', onUpdate: apply, overwrite: true });
            gsap.to([res, resTxt], { opacity: v ? 1 : 0.12, duration: 0.4 });
            gsap.to(warn, { opacity: v ? 0 : 1, duration: 0.4 });
            setCaption(v ? 'With 220 Ω the current is about 14 mA: bright and safe.' : 'No resistor: the current shoots up and can destroy the LED.');
          },
        });
        cleanup(() => gsap.killTweensOf(state));
      },
    },
    {
      title: 'Colour and glow',
      caption: 'The chip material sets the colour. More current makes it brighter.',
      build({ svg, controls, setCaption: rawCaption }) {
        const setCaption = captioner(rawCaption);
        label(svg, 400, 48, 'Same current, four chips', { size: 17, color: C.ink2 });
        const cols = [
          { c: C.red, n: 'Red' },
          { c: C.yellow, n: 'Yellow' },
          { c: C.green, n: 'Green' },
          { c: C.blue, n: 'Blue' },
        ];
        const leds = cols.map((o, i) => {
          const x = 160 + i * 160;
          const l = bigLed(svg, svg, x, 190, { scale: 0.72, color: o.c });
          label(svg, x, 352, o.n, { size: 17, color: o.c });
          return l;
        });
        const meter = readout(controls, 'Brightness');
        slider(controls, {
          label: 'Current',
          min: 0,
          max: 20,
          step: 1,
          value: 10,
          unit: 'mA',
          onInput: (mA) => {
            const k = mA / 15;
            leds.forEach((l) => l.set(k));
            meter.set(`${Math.round(clamp(k, 0, 1) * 100)} %`);
            if (mA === 0) setCaption('Zero current: every LED is dark.');
            else if (mA < 6) setCaption('A small current gives a soft glow.');
            else setCaption('More current, more light. Around 15 mA is plenty.');
          },
        }).set(10);
        setCaption.live();
      },
    },
    {
      title: 'HIGH and LOW',
      caption: 'HIGH puts 5 V on pin 13, lighting the LED. LOW drops it to 0 V.',
      build({ svg, controls, setCaption, cleanup }) {
        const code = codePanel(svg, 30, 56, 300, ['digitalWrite(13, HIGH);', 'delay(500);', 'digitalWrite(13, LOW);', 'delay(1500);']);
        const pin = sideBlock(svg, 380, 112, 'ARDUINO PIN 13', '0 V', { w: 130 });
        wire(svg, 'M510 147 L560 147 L560 300 L616 300 L616 264', { color: C.copper, width: 5 });
        wire(svg, 'M636 240 L636 280 L690 280', { color: C.wireGnd, width: 5 });
        box(svg, 690, 262, 80, 36, { fill: C.wireGnd, stroke: '#5b616b', r: 8 });
        label(svg, 730, 280, 'GND', { size: 14 });
        const led = bigLed(svg, svg, 626, 146, { scale: 0.7, color: C.red });
        // timeline
        const X0 = 110;
        const W = 630;
        const HI = 340;
        const LO = 392;
        box(svg, 30, 318, 740, 100, { fill: C.panel, stroke: C.line2, r: 12 });
        label(svg, 70, HI, '5 V', { size: 13, color: C.ink3 });
        label(svg, 70, LO, '0 V', { size: 13, color: C.ink3 });
        el('path', { d: `M${X0} ${LO} L${X0} ${HI} L${X0 + W * 0.25} ${HI} L${X0 + W * 0.25} ${LO} L${X0 + W} ${LO}`, fill: 'none', stroke: C.line, 'stroke-width': 3 }, svg);
        const lit = el('path', { d: '', fill: 'none', stroke: C.flux, 'stroke-width': 4, 'stroke-linejoin': 'round', filter: 'url(#glow)' }, svg);
        label(svg, X0 + W * 0.125, HI + 22, '500 ms ON', { size: 13, color: C.flux });
        label(svg, X0 + W * 0.625, LO - 18, '1500 ms OFF', { size: 13, color: C.ink2 });
        const head = el('line', { x1: X0, y1: 328, x2: X0, y2: 408, stroke: C.ink, 'stroke-width': 2, opacity: 0.8 }, svg);
        const meter = readout(controls, 'Pin 13');
        let last = null;
        let glow = 0;
        const stop = loop((t, dt) => {
          const ph = t % 2;
          const on = ph < 0.5;
          const x = X0 + (ph / 2) * W;
          head.setAttribute('x1', x);
          head.setAttribute('x2', x);
          const xh = X0 + W * 0.25;
          lit.setAttribute('d', on ? `M${X0} ${LO} L${X0} ${HI} L${x} ${HI}` : `M${X0} ${LO} L${X0} ${HI} L${xh} ${HI} L${xh} ${LO} L${x} ${LO}`);
          code.hl(on ? (ph < 0.15 ? 0 : 1) : ph < 0.65 ? 2 : 3);
          glow += ((on ? 1 : 0) - glow) * Math.min(1, dt * 18);
          led.set(glow);
          if (on !== last) {
            last = on;
            pin.t.textContent = on ? '5 V' : '0 V';
            pin.t.setAttribute('fill', on ? C.flux : C.ink);
            meter.set(on ? 'HIGH 5 V' : 'LOW 0 V');
            setCaption(on ? 'HIGH: 5 V on pin 13, the LED is on for 500 ms.' : 'LOW: 0 V on pin 13, the LED is off for 1500 ms.');
          }
        });
        cleanup(stop);
      },
    },
  ],
};
