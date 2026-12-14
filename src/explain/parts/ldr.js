// Photoresistor (LDR) explainer: light lowers its resistance, a divider turns that into a number, 500 splits day from night.
import { el, group, label, box, flow, loop, slider, readout, C } from '../kit.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Same model as the Lab 5 simulator: LDR on the 5 V side, 10 kΩ to GND.
const readingFor = (light) => 20 + light * 950;
const ldrOhms = (light) => 10000 * (1023 / readingFor(light) - 1);
const fmtOhm = (r) => (r >= 1000 ? `${(r / 1000).toFixed(r < 10000 ? 1 : 0)} kΩ` : `${Math.round(r)} Ω`);

function grad(node, id, stops, { x1 = 0, y1 = 0, x2 = 0, y2 = 1 } = {}) {
  const root = node.ownerSVGElement || node;
  if (!root.querySelector('#' + id)) {
    const d = root.querySelector('defs') || el('defs', {}, root);
    const g = el('linearGradient', { id, x1, y1, x2, y2 }, d);
    stops.forEach(([o, c, op = 1]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op }, g));
  }
  return `url(#${id})`;
}
function radial(node, id, stops) {
  const root = node.ownerSVGElement || node;
  if (!root.querySelector('#' + id)) {
    const d = root.querySelector('defs') || el('defs', {}, root);
    const g = el('radialGradient', { id, cx: 0.5, cy: 0.5, r: 0.5 }, d);
    stops.forEach(([o, c, op = 1]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op }, g));
  }
  return `url(#${id})`;
}

// Serpentine track that fits inside the round face
function trackPath() {
  const ys = [-24, -16, -8, 0, 8, 16, 24];
  const ws = ys.map((y) => Math.sqrt(31 * 31 - y * y) - 5);
  const conn = ys.slice(0, -1).map((_, i) => (i % 2 ? -1 : 1) * Math.min(ws[i], ws[i + 1]));
  let d = `M${-ws[0]} ${ys[0]}`;
  ys.forEach((y, i) => {
    const end = i < conn.length ? conn[i] : (i % 2 ? -1 : 1) * ws[i];
    d += ` H${end.toFixed(1)}`;
    if (i < conn.length) d += ` V${ys[i + 1]}`;
  });
  return d;
}

// LDR seen from the front. leads: 'down' (two legs, like the real part) or 'vertical' (one lead up, one down)
function ldrBody(parent, x, y, s = 1, { leads = 'down', legLen = 60 } = {}) {
  const g = group(parent, { transform: `translate(${x} ${y}) scale(${s})` });
  const halo = el('circle', { cx: 0, cy: 0, r: 58, fill: C.yellow, opacity: 0, filter: 'url(#soft)' }, g);
  const leg = (d) => {
    el('path', { d, stroke: '#7d858b', 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }, g);
    el('path', { d, stroke: '#e4e8ea', 'stroke-width': 1.8, fill: 'none', 'stroke-linecap': 'round', opacity: 0.8 }, g);
  };
  if (leads === 'down') {
    leg(`M-13 34 L-13 ${34 + legLen}`);
    leg(`M13 34 L13 ${34 + legLen}`);
  } else {
    leg(`M0 -38 L0 ${-38 - legLen}`);
    leg(`M0 38 L0 ${38 + legLen}`);
  }
  el('circle', { cx: 0, cy: 0, r: 40, fill: grad(parent, 'ldrRim', [[0, '#e08a4c'], [1, '#7c3a1b']]), stroke: '#5a2a12', 'stroke-width': 1.5 }, g);
  el('circle', { cx: 0, cy: 0, r: 34, fill: grad(parent, 'ldrFace', [[0, '#f6ecd8'], [1, '#d9c7a6']]) }, g);
  const d = trackPath();
  el('path', { d, fill: 'none', stroke: '#b5452a', 'stroke-width': 4.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
  const glow = el('path', { d, fill: 'none', stroke: C.yellow, 'stroke-width': 4.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0, filter: 'url(#glow)' }, g);
  el('ellipse', { cx: -10, cy: -22, rx: 16, ry: 5, fill: '#fff', opacity: 0.35 }, g);
  return {
    g,
    set(light) {
      glow.setAttribute('opacity', light * 0.9);
      halo.setAttribute('opacity', light * 0.35);
    },
  };
}

// A light source: glowing core with turning spikes. set(level 0..1)
function lamp(parent, x, y, r = 30) {
  const g = group(parent, { transform: `translate(${x} ${y})` });
  const halo = el('circle', { cx: 0, cy: 0, r: r * 2.2, fill: C.yellow, opacity: 0.4, filter: 'url(#soft)' }, g);
  const spikes = group(g);
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    el('line', { x1: Math.cos(a) * (r + 8), y1: Math.sin(a) * (r + 8), x2: Math.cos(a) * (r + 20), y2: Math.sin(a) * (r + 20), stroke: C.yellow, 'stroke-width': 3, 'stroke-linecap': 'round' }, spikes);
  }
  const core = el('circle', { cx: 0, cy: 0, r, fill: radial(parent, 'sunCore', [[0, '#fffbe0'], [0.55, '#ffd23a'], [1, '#e8925a']]) }, g);
  return {
    g,
    set(level) {
      halo.setAttribute('opacity', 0.08 + level * 0.55);
      core.setAttribute('opacity', 0.3 + level * 0.7);
      spikes.setAttribute('opacity', level);
    },
    spin(t) {
      spikes.setAttribute('transform', `rotate(${t * 12})`);
    },
  };
}

// Small vertical resistor body (10 kΩ: brown, black, orange, gold)
function resistorV(parent, x, y, s = 0.5) {
  const g = group(parent, { transform: `translate(${x} ${y}) rotate(90) scale(${s})` });
  el('path', { d: 'M-62 -20 Q-70 -20 -70 -10 L-70 10 Q-70 20 -62 20 L-46 20 Q-40 14 -34 14 L34 14 Q40 14 46 20 L62 20 Q70 20 70 10 L70 -10 Q70 -20 62 -20 L46 -20 Q40 -14 34 -14 L-34 -14 Q-40 -14 -46 -20 Z', fill: '#dcc59a', stroke: '#b79a68', 'stroke-width': 1.5 }, g);
  [['#6b3f1d', -52, 38], ['#1c1c1c', -30, 28], ['#e07b1f', -14, 28], ['#c9a227', 50, 38]].forEach(([c, bx, h]) => el('rect', { x: bx - 5, y: -h / 2, width: 10, height: h, fill: c }, g));
  el('ellipse', { cx: 0, cy: -9, rx: 54, ry: 3, fill: '#fff', opacity: 0.25 }, g);
  return g;
}

function pill(parent, cx, cy, text, { fill = C.panel2, stroke = C.line, color = C.ink, w = 78, size = 15 } = {}) {
  const g = group(parent);
  const b = box(g, cx - w / 2, cy - 15, w, 30, { fill, stroke, r: 15 });
  const t = label(g, cx, cy + 1, text, { size, color });
  return { g, b, t };
}

// Animated rays (dashes and photons) from a lamp to targets. set(level) and tick(t)
function rays(parent, from, targets, { startR = 40 } = {}) {
  const g = group(parent);
  const items = targets.map(([tx, ty]) => {
    const dx = tx - from[0];
    const dy = ty - from[1];
    const len = Math.hypot(dx, dy);
    const sx = from[0] + (dx / len) * startR;
    const sy = from[1] + (dy / len) * startR;
    const line = el('line', { x1: sx, y1: sy, x2: tx, y2: ty, stroke: C.yellow, 'stroke-width': 2.5, 'stroke-dasharray': '14 12', 'stroke-linecap': 'round', opacity: 0.4 }, g);
    const dots = [0, 1, 2].map(() => el('circle', { r: 3.5, fill: '#fff6c2', filter: 'url(#glow)' }, g));
    return { line, dots, sx, sy, tx, ty };
  });
  let level = 1;
  return {
    set(v) {
      level = v;
      items.forEach((it) => it.line.setAttribute('opacity', 0.06 + v * 0.5));
    },
    tick(t) {
      items.forEach((it, i) => {
        it.line.setAttribute('stroke-dashoffset', -t * 40);
        it.dots.forEach((d, k) => {
          const f = (t * 0.7 + k / 3 + i * 0.13) % 1;
          d.setAttribute('cx', it.sx + (it.tx - it.sx) * f);
          d.setAttribute('cy', it.sy + (it.ty - it.sy) * f);
          d.setAttribute('opacity', level * (f < 0.85 ? 1 : (1 - f) / 0.15));
        });
      });
    },
  };
}

export default {
  id: 'ldr',
  title: 'Photoresistor (LDR)',
  tagline: 'More light, fewer ohms',
  chapters: [
    {
      title: 'What it senses',
      caption: 'The wavy track on its face reacts to light landing on it.',
      build({ svg, controls, setCaption }) {
        const room = el('rect', { x: 30, y: 30, width: 540, height: 400, rx: 20, fill: C.yellow, opacity: 0.05 }, svg);
        const sun = lamp(svg, 140, 120, 34);
        const ldr = ldrBody(svg, 450, 230, 2, { legLen: 58 });
        const targets = [[-30, -40], [-48, -12], [-14, -20], [-40, 18], [6, -46], [-18, 10], [20, -18]].map(([dx, dy]) => [450 + dx, 230 + dy]);
        const beam = rays(svg, [140, 120], targets, { startR: 48 });
        // Sensing track call-out
        el('line', { x1: 492, y1: 258, x2: 606, y2: 332, stroke: C.flux, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, svg);
        el('circle', { cx: 492, cy: 258, r: 4, fill: C.flux }, svg);
        label(svg, 614, 334, 'Sensing track', { size: 16, color: C.flux, anchor: 'start' });
        // Resistance panel
        box(svg, 600, 96, 170, 168, { fill: C.panel, stroke: C.line, r: 14 });
        label(svg, 685, 122, 'Resistance', { size: 15, color: C.ink2 });
        const rTxt = label(svg, 685, 170, '', { size: 32, color: C.copperHi });
        box(svg, 618, 214, 134, 12, { fill: '#0a1917', stroke: C.line, r: 6, sw: 1 });
        const rBar = el('rect', { x: 619, y: 215, width: 60, height: 10, rx: 5, fill: C.copper }, svg);
        label(svg, 618, 244, 'low', { size: 12, color: C.ink3, anchor: 'start' });
        label(svg, 752, 244, 'high', { size: 12, color: C.ink3, anchor: 'end' });
        const out = readout(controls, 'Resistance');
        let band = '';
        slider(controls, {
          label: 'Brightness',
          min: 0,
          max: 100,
          value: 60,
          unit: '%',
          onInput: (p) => {
            const l = p / 100;
            const r = ldrOhms(l);
            sun.set(l);
            beam.set(l);
            ldr.set(l);
            room.setAttribute('opacity', 0.01 + l * 0.08);
            rTxt.textContent = fmtOhm(r);
            out.set(fmtOhm(r));
            // log scale bar: 500 Ω to 500 kΩ
            const k = clamp((Math.log10(r) - Math.log10(500)) / 3, 0, 1);
            rBar.setAttribute('width', 10 + k * 122);
            const b = p < 15 ? 'dark' : p > 80 ? 'bright' : 'mid';
            if (b !== band) {
              band = b;
              setCaption(
                {
                  dark: 'Nearly dark: the track blocks current with hundreds of kilo-ohms.',
                  mid: 'More light on the track means less resistance. Keep dragging.',
                  bright: 'Bright light: resistance falls to a few kilo-ohms or less.',
                }[b]
              );
            }
          },
        });
        const stop = loop((t) => {
          sun.spin(t);
          beam.tick(t);
        });
        return stop;
      },
    },
    {
      title: 'In a divider',
      caption: 'LDR on the 5 V side, 10 kΩ to GND. The middle point goes to A0.',
      build({ svg, controls, setCaption }) {
        const under = group(svg);
        const main = el('path', { d: 'M330 64 L330 386', stroke: C.copper, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }, under);
        el('path', { d: 'M330 230 L472 230', stroke: C.ok, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }, under);
        const f = flow(under, main, { count: 12, r: 4, speed: 0.15 });
        pill(svg, 330, 48, '5 V', { fill: '#3a1215', stroke: C.wire5v });
        pill(svg, 330, 402, 'GND', { fill: '#1d2024', stroke: '#6b717b' });
        const sun = lamp(svg, 140, 150, 22);
        const beam = rays(svg, [140, 150], [[302, 138], [300, 152], [304, 166]], { startR: 36 });
        const ldr = ldrBody(svg, 330, 150, 0.8, { leads: 'vertical', legLen: 14 });
        label(svg, 372, 150, 'LDR', { size: 16, color: C.ink, anchor: 'start' });
        resistorV(svg, 330, 310, 0.45);
        label(svg, 372, 310, '10 kΩ', { size: 16, color: C.ink, anchor: 'start' });
        el('circle', { cx: 330, cy: 230, r: 7, fill: C.flux, filter: 'url(#glow)' }, svg);
        const vTxt = label(svg, 316, 230, '', { size: 15, color: C.flux, anchor: 'end' });
        pill(svg, 502, 230, 'A0', { fill: '#0f2a1d', stroke: C.ok, w: 60 });
        // reading gauge
        const num = label(svg, 650, 180, '', { size: 38, color: C.signal, font: 'JetBrains Mono', weight: 600 });
        box(svg, 548, 222, 204, 16, { fill: '#0a1917', stroke: C.line, r: 8, sw: 1 });
        const bar = el('rect', { x: 550, y: 224, width: 20, height: 12, rx: 6, fill: C.signal }, svg);
        label(svg, 548, 260, '0', { size: 12, color: C.ink3, anchor: 'start' });
        label(svg, 752, 260, '1023', { size: 12, color: C.ink3, anchor: 'end' });
        label(svg, 650, 300, 'More light, higher A0', { size: 14, color: C.ink2 });
        const rOut = readout(controls, 'LDR');
        const aOut = readout(controls, 'A0');
        let band = '';
        slider(controls, {
          label: 'Brightness',
          min: 0,
          max: 100,
          value: 50,
          unit: '%',
          onInput: (p) => {
            const l = p / 100;
            const r = ldrOhms(l);
            const reading = Math.round(readingFor(l));
            const v = (reading * 5) / 1023;
            sun.set(l);
            beam.set(l);
            ldr.set(l);
            vTxt.textContent = `${v.toFixed(2)} V`;
            num.textContent = `${reading}`;
            bar.setAttribute('width', 10 + (reading / 1023) * 190);
            const mA = (5 / (r + 10000)) * 1000;
            f.setSpeed(0.02 + (mA / 0.48) * 0.3);
            rOut.set(fmtOhm(r));
            aOut.set(`${reading}`);
            const b = p < 30 ? 'dark' : p > 70 ? 'bright' : 'mid';
            if (b !== band) {
              band = b;
              setCaption(
                {
                  dark: 'Dark: the LDR takes most of the 5 V, so A0 reads low.',
                  mid: 'The two parts share the 5 V. A0 measures the middle point.',
                  bright: 'Bright: LDR ohms drop, the 10 kΩ gets most volts, A0 reads high.',
                }[b]
              );
            }
          },
        }).set(50);
        const stop = loop((t) => {
          sun.spin(t);
          beam.tick(t);
        });
        return () => {
          stop();
          f.stop();
        };
      },
    },
    {
      title: 'Day or night',
      caption: 'Lab 5 Task 1: a streetlight that switches on when the reading drops to 500.',
      build({ svg, controls, setCaption, gsap }) {
        const d = svg.querySelector('defs');
        const clip = el('clipPath', { id: 'streetClip' }, d);
        el('rect', { x: 40, y: 40, width: 380, height: 370, rx: 18 }, clip);
        const scene = group(svg, { 'clip-path': 'url(#streetClip)' });
        el('rect', { x: 40, y: 40, width: 380, height: 370, fill: grad(svg, 'night', [[0, '#060d1f'], [1, '#18264a']]) }, scene);
        const day = el('rect', { x: 40, y: 40, width: 380, height: 370, fill: grad(svg, 'day', [[0, '#4ea7f0'], [1, '#bfe4ff']]) }, scene);
        const stars = group(scene);
        [[80, 70], [140, 110], [200, 64], [370, 90], [330, 60], [110, 170], [250, 120], [390, 160]].forEach(([x, y], i) => el('circle', { cx: x, cy: y, r: i % 3 ? 1.6 : 2.4, fill: '#fff' }, stars));
        const mask = el('mask', { id: 'moonCut' }, d);
        el('rect', { x: 80, y: 70, width: 60, height: 60, fill: '#fff' }, mask);
        el('circle', { cx: 122, cy: 92, r: 22, fill: '#000' }, mask);
        const moon = group(scene);
        el('circle', { cx: 110, cy: 100, r: 30, fill: '#e9eef5', opacity: 0.15, filter: 'url(#soft)' }, moon);
        el('circle', { cx: 110, cy: 100, r: 24, fill: '#e9eef5', mask: 'url(#moonCut)' }, moon);
        const sunG = group(scene);
        el('circle', { cx: 0, cy: 0, r: 46, fill: C.yellow, opacity: 0.35, filter: 'url(#soft)' }, sunG);
        el('circle', { cx: 0, cy: 0, r: 24, fill: radial(svg, 'sunCore', [[0, '#fffbe0'], [0.55, '#ffd23a'], [1, '#e8925a']]) }, sunG);
        el('rect', { x: 40, y: 330, width: 380, height: 80, fill: '#12231f' }, scene);
        el('rect', { x: 40, y: 352, width: 380, height: 30, fill: '#1c2b2e' }, scene);
        for (let x = 60; x < 420; x += 50) el('rect', { x, y: 365, width: 26, height: 4, fill: '#d9dde2', opacity: 0.6 }, scene);
        // streetlight
        const cone = el('path', { d: 'M236 146 L264 146 L320 352 L180 352 Z', fill: grad(svg, 'cone', [[0, '#ffe7a0', 0.75], [1, '#ffe7a0', 0]]), opacity: 0 }, scene);
        el('rect', { x: 296, y: 108, width: 8, height: 244, rx: 3, fill: '#3b4550' }, scene);
        el('path', { d: 'M300 126 Q300 112 286 112 L250 112', stroke: '#3b4550', 'stroke-width': 7, fill: 'none', 'stroke-linecap': 'round' }, scene);
        el('path', { d: 'M232 120 L268 120 L262 140 L238 140 Z', fill: '#4a5560', stroke: '#2a3138', 'stroke-width': 1.5 }, scene);
        const bulb = el('ellipse', { cx: 250, cy: 143, rx: 13, ry: 5, fill: '#59606a' }, scene);
        const bulbGlow = el('circle', { cx: 250, cy: 146, r: 30, fill: C.yellow, opacity: 0, filter: 'url(#soft)' }, scene);
        ldrBody(scene, 300, 90, 0.3, { legLen: 22 });
        label(scene, 318, 90, 'LDR', { size: 13, color: C.ink, anchor: 'start' });
        box(svg, 40, 40, 380, 370, { fill: 'none', stroke: C.line, r: 18, sw: 2 });
        // gauge
        const yR = (v) => 380 - (v / 1023) * 300;
        const num = label(svg, 490, 54, '', { size: 22, color: C.signal, font: 'JetBrains Mono', weight: 600 });
        box(svg, 478, 78, 24, 304, { fill: '#0a1917', stroke: C.line, r: 8, sw: 1.5 });
        const bar = el('rect', { x: 481, y: 300, width: 18, height: 80, rx: 5, fill: C.signal }, svg);
        el('line', { x1: 470, y1: yR(500), x2: 510, y2: yR(500), stroke: C.flux, 'stroke-width': 3 }, svg);
        label(svg, 464, yR(500), '500', { size: 14, color: C.flux, anchor: 'end' });
        label(svg, 518, yR(1023) + 4, 'bright', { size: 12, color: C.ink3, anchor: 'start' });
        label(svg, 518, yR(0) - 4, 'dark', { size: 12, color: C.ink3, anchor: 'start' });
        // code card
        const mono = { font: 'JetBrains Mono', weight: 600, anchor: 'start' };
        box(svg, 560, 78, 210, 226, { fill: C.panel, stroke: C.line, r: 14 });
        label(svg, 665, 102, 'Your sketch', { size: 13, color: C.ink3 });
        const hiOff = el('rect', { x: 568, y: 164, width: 194, height: 30, rx: 6, fill: C.flux, opacity: 0 }, svg);
        const hiOn = el('rect', { x: 568, y: 228, width: 194, height: 30, rx: 6, fill: C.yellow, opacity: 0 }, svg);
        label(svg, 576, 146, 'if (LDR_val > 500) {', { size: 14, color: C.ink, ...mono });
        label(svg, 576, 179, '  LIGHT OFF', { size: 14, color: C.ink, ...mono });
        label(svg, 576, 211, '} else {', { size: 14, color: C.ink, ...mono });
        label(svg, 576, 243, '  LIGHT ON', { size: 14, color: C.ink, ...mono });
        label(svg, 576, 275, '}', { size: 14, color: C.ink, ...mono });
        const state = pill(svg, 665, 360, 'LIGHT OFF', { w: 190, size: 20 });
        const aOut = readout(controls, 'LDR_val');
        let mode = '';
        slider(controls, {
          label: 'Daylight',
          min: 0,
          max: 100,
          value: 80,
          unit: '%',
          onInput: (p) => {
            const l = p / 100;
            const reading = Math.round(readingFor(l));
            day.setAttribute('opacity', clamp((l - 0.15) / 0.7, 0, 1));
            stars.setAttribute('opacity', clamp(1 - l * 2, 0, 1));
            moon.setAttribute('opacity', clamp(1 - l * 1.8, 0, 1));
            sunG.setAttribute('transform', `translate(120 ${350 - l * 240})`);
            num.textContent = `${reading}`;
            const y = yR(reading);
            bar.setAttribute('y', y);
            bar.setAttribute('height', 380 - y);
            aOut.set(`${reading}`);
            const bright = reading > 500;
            const m = bright ? 'off' : 'on';
            if (m !== mode) {
              mode = m;
              gsap.to(cone, { opacity: bright ? 0 : 1, duration: 0.5 });
              gsap.to(bulbGlow, { opacity: bright ? 0 : 0.9, duration: 0.5 });
              bulb.setAttribute('fill', bright ? '#59606a' : '#fff3c0');
              hiOff.setAttribute('opacity', bright ? 0.22 : 0);
              hiOn.setAttribute('opacity', bright ? 0 : 0.22);
              state.t.textContent = bright ? 'LIGHT OFF' : 'LIGHT ON';
              state.t.setAttribute('fill', bright ? C.ink2 : C.yellow);
              state.b.setAttribute('stroke', bright ? C.line : C.yellow);
              setCaption(bright ? 'Above 500 means bright daylight, so the streetlight stays OFF.' : '500 or below means dark, so the streetlight turns ON.');
            }
          },
        }).set(80);
      },
    },
    {
      title: 'Which side?',
      caption: 'Same light, two wirings. Where the LDR sits decides which way A0 moves.',
      build({ svg, controls, setCaption }) {
        const cols = [
          { cx: 220, top: 'ldr', title: 'LDR on top (Lab 5)', color: C.signal },
          { cx: 610, top: 'res', title: 'LDR on bottom', color: C.copperHi },
        ];
        const parts = cols.map((c) => {
          const under = group(svg);
          el('path', { d: `M${c.cx} 64 L${c.cx} 366`, stroke: C.copper, 'stroke-width': 4, fill: 'none' }, under);
          el('path', { d: `M${c.cx} 210 L${c.cx + 48} 210`, stroke: C.ok, 'stroke-width': 4, fill: 'none' }, under);
          pill(svg, c.cx, 50, '5 V', { fill: '#3a1215', stroke: C.wire5v, w: 64, size: 14 });
          pill(svg, c.cx, 380, 'GND', { fill: '#1d2024', stroke: '#6b717b', w: 64, size: 14 });
          const ldrY = c.top === 'ldr' ? 130 : 290;
          const resY = c.top === 'ldr' ? 290 : 130;
          const sun = lamp(svg, c.cx - 110, ldrY, 16);
          const beam = rays(svg, [c.cx - 110, ldrY], [[c.cx - 22, ldrY - 8], [c.cx - 24, ldrY + 8]], { startR: 28 });
          const ldr = ldrBody(svg, c.cx, ldrY, 0.6, { leads: 'vertical', legLen: 16 });
          label(svg, c.cx + 36, ldrY, 'LDR', { size: 14, color: C.ink, anchor: 'start' });
          resistorV(svg, c.cx, resY, 0.38);
          label(svg, c.cx + 36, resY, '10 kΩ', { size: 14, color: C.ink, anchor: 'start' });
          el('circle', { cx: c.cx, cy: 210, r: 6, fill: C.flux, filter: 'url(#glow)' }, svg);
          pill(svg, c.cx + 76, 210, 'A0', { fill: '#0f2a1d', stroke: C.ok, w: 52, size: 14 });
          const bx = c.cx + 140;
          box(svg, bx - 12, 98, 24, 224, { fill: '#0a1917', stroke: C.line, r: 8, sw: 1.5 });
          const bar = el('rect', { x: bx - 9, y: 200, width: 18, height: 100, rx: 5, fill: c.color }, svg);
          const num = label(svg, bx, 78, '', { size: 18, color: c.color, font: 'JetBrains Mono', weight: 600 });
          label(svg, c.cx + 40, 426, c.title, { size: 16, color: c.color });
          return { ...c, sun, beam, ldr, bar, num };
        });
        let band = '';
        slider(controls, {
          label: 'Brightness',
          min: 0,
          max: 100,
          value: 70,
          unit: '%',
          onInput: (p) => {
            const l = p / 100;
            const top = Math.round(readingFor(l));
            const vals = [top, 1023 - top];
            parts.forEach((c, i) => {
              c.sun.set(l);
              c.beam.set(l);
              c.ldr.set(l);
              c.num.textContent = `${vals[i]}`;
              const h = (vals[i] / 1023) * 220;
              c.bar.setAttribute('y', 320 - h);
              c.bar.setAttribute('height', h);
            });
            const b = p > 50 ? 'bright' : 'dark';
            if (b !== band) {
              band = b;
              setCaption(b === 'bright' ? 'Bright: high on the left, low on the right. Lab 5 uses the left one.' : 'Dark: now the left reads low and the right reads high.');
            }
          },
        }).set(70);
        const stop = loop((t) => parts.forEach((c) => {
          c.sun.spin(t);
          c.beam.tick(t);
        }));
        return stop;
      },
    },
  ],
};
