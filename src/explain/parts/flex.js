// Flex sensor explainer: bending the strip raises its resistance; a 47 kΩ divider turns that into a rising A0 reading.
import { el, group, label, box, flow, loop, slider, toggle, button, readout, C } from '../kit.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const MAX = 135;
// Same model as the Lab 5 simulator: 47 kΩ on the 5 V side, flex sensor to GND.
const readingFor = (deg) => 355 + (clamp(deg, 0, MAX) / MAX) * 388;
const flexOhms = (deg) => {
  const r = readingFor(deg);
  return (47000 * r) / (1023 - r);
};
const fmtK = (r) => `${(r / 1000).toFixed(r < 100000 ? 1 : 0)} kΩ`;

function grad(node, id, stops, { x1 = 0, y1 = 0, x2 = 0, y2 = 1 } = {}) {
  const root = node.ownerSVGElement || node;
  if (!root.querySelector('#' + id)) {
    const d = root.querySelector('defs') || el('defs', {}, root);
    const g = el('linearGradient', { id, x1, y1, x2, y2 }, d);
    stops.forEach(([o, c, op = 1]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op }, g));
  }
  return `url(#${id})`;
}

// Points along the strip. The base sits at x0,y0 heading right and the strip curls upward.
// n is the outward normal (the outside of the curve).
function stripPoints(deg, L, x0, y0, count = 48) {
  const th = Math.max((deg * Math.PI) / 180, 1e-4);
  const R = L / th;
  return Array.from({ length: count + 1 }, (_, i) => {
    const p = (th * i) / count;
    return { x: x0 + R * Math.sin(p), y: y0 - R + R * Math.cos(p), nx: Math.sin(p), ny: Math.cos(p) };
  });
}
const toD = (pts, off = 0, side = 1) => pts.map((p, i) => `${i ? 'L' : 'M'}${(p.x + p.nx * off * side).toFixed(1)} ${(p.y + p.ny * off * side).toFixed(1)}`).join(' ');

// The flex sensor strip with printed stripes. set(deg) bends it. outside = stripes on the outside of the curve.
function flexStrip(parent, x0, y0, L, { stripesOutside = true } = {}) {
  const g = group(parent);
  const zone = el('path', { d: '', fill: 'none', stroke: C.flux, 'stroke-width': 34, 'stroke-linecap': 'round', opacity: 0, filter: 'url(#soft)' }, g);
  const edge = el('path', { d: '', fill: 'none', stroke: '#15171a', 'stroke-width': 20, 'stroke-linecap': 'round' }, g);
  const body = el('path', { d: '', fill: 'none', stroke: '#30353d', 'stroke-width': 16, 'stroke-linecap': 'round' }, g);
  const sheen = el('path', { d: '', fill: 'none', stroke: '#59616c', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.8 }, g);
  const ticks = Array.from({ length: 22 }, () => el('line', { stroke: '#d4d9de', 'stroke-width': 3.2, 'stroke-linecap': 'round' }, g));
  // connector at the base
  el('rect', { x: x0 - 46, y: y0 - 15, width: 46, height: 30, rx: 5, fill: grad(parent, 'flexCrimp', [[0, '#e2e6ea'], [1, '#9aa2aa']]), stroke: '#6f7780' }, g);
  [-6, 6].forEach((dy) => el('rect', { x: x0 - 76, y: y0 + dy - 2.5, width: 30, height: 5, rx: 2, fill: '#d0d5d9' }, g));
  let side = stripesOutside ? 1 : -1;
  let last = 0;
  const api = {
    g,
    zone,
    set(deg) {
      last = deg;
      const pts = stripPoints(deg, L, x0, y0);
      const d = toD(pts);
      zone.setAttribute('d', d);
      edge.setAttribute('d', d);
      body.setAttribute('d', d);
      sheen.setAttribute('d', toD(pts, 3.5, -side));
      ticks.forEach((tk, i) => {
        const p = pts[Math.round(((i + 1) / (ticks.length + 1)) * (pts.length - 1))];
        tk.setAttribute('x1', p.x + p.nx * 4 * side);
        tk.setAttribute('y1', p.y + p.ny * 4 * side);
        tk.setAttribute('x2', p.x + p.nx * 9 * side);
        tk.setAttribute('y2', p.y + p.ny * 9 * side);
      });
    },
    setSide(outside) {
      side = outside ? 1 : -1;
      api.set(last);
    },
  };
  api.set(0);
  return api;
}

function pill(parent, cx, cy, text, { fill = C.panel2, stroke = C.line, color = C.ink, w = 78, size = 15 } = {}) {
  const g = group(parent);
  const b = box(g, cx - w / 2, cy - 15, w, 30, { fill, stroke, r: 15 });
  const t = label(g, cx, cy + 1, text, { size, color });
  return { g, b, t };
}

// 47 kΩ: yellow, violet, orange, gold
function resistorV(parent, x, y, s = 0.45) {
  const g = group(parent, { transform: `translate(${x} ${y}) rotate(90) scale(${s})` });
  el('path', { d: 'M-62 -20 Q-70 -20 -70 -10 L-70 10 Q-70 20 -62 20 L-46 20 Q-40 14 -34 14 L34 14 Q40 14 46 20 L62 20 Q70 20 70 10 L70 -10 Q70 -20 62 -20 L46 -20 Q40 -14 34 -14 L-34 -14 Q-40 -14 -46 -20 Z', fill: '#dcc59a', stroke: '#b79a68', 'stroke-width': 1.5 }, g);
  [['#e8c22a', -52, 38], ['#8a3fc9', -30, 28], ['#e07b1f', -14, 28], ['#c9a227', 50, 38]].forEach(([c, bx, h]) => el('rect', { x: bx - 5, y: -h / 2, width: 10, height: h, fill: c }, g));
  el('ellipse', { cx: 0, cy: -9, rx: 54, ry: 3, fill: '#fff', opacity: 0.25 }, g);
  return g;
}

function led(parent, x, y) {
  const g = group(parent, { transform: `translate(${x} ${y})` });
  const halo = el('circle', { cx: 0, cy: -8, r: 50, fill: C.red, opacity: 0, filter: 'url(#soft)' }, g);
  el('line', { x1: -10, y1: 30, x2: -10, y2: 70, stroke: '#cfd3d6', 'stroke-width': 4 }, g);
  el('line', { x1: 10, y1: 30, x2: 10, y2: 60, stroke: '#cfd3d6', 'stroke-width': 4 }, g);
  const dome = el('path', { d: 'M-22 30 L-22 -10 A22 22 0 0 1 22 -10 L22 30 Z', fill: '#5c1616', stroke: '#ff8f8f', 'stroke-width': 1.5 }, g);
  el('rect', { x: -26, y: 26, width: 52, height: 8, rx: 2, fill: '#4a1212' }, g);
  el('path', { d: 'M-13 18 L-13 -8 A13 13 0 0 1 -2 -21', stroke: '#fff', 'stroke-width': 3, fill: 'none', opacity: 0.3, 'stroke-linecap': 'round' }, g);
  return {
    set(on) {
      dome.setAttribute('fill', on ? '#ff5a5a' : '#5c1616');
      halo.setAttribute('opacity', on ? 0.8 : 0);
    },
  };
}

function buzzer(parent, x, y) {
  const g = group(parent, { transform: `translate(${x} ${y})` });
  el('circle', { cx: 0, cy: 0, r: 34, fill: grad(parent, 'buzz', [[0, '#3a3e45'], [1, '#14161a']]), stroke: '#5a606a', 'stroke-width': 1.5 }, g);
  el('circle', { cx: 0, cy: 0, r: 8, fill: '#07090b' }, g);
  el('circle', { cx: 0, cy: 0, r: 22, fill: 'none', stroke: '#4a4f57', 'stroke-width': 1.5 }, g);
  const waves = [0, 1, 2].map((i) => el('path', { d: `M${42 + i * 12} -16 Q${50 + i * 12} 0 ${42 + i * 12} 16`, fill: 'none', stroke: C.yellow, 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0 }, g));
  return {
    tick(t, on) {
      waves.forEach((w, i) => w.setAttribute('opacity', on ? 0.3 + 0.7 * Math.max(0, Math.sin(t * 12 - i * 1.2)) : 0));
    },
  };
}

export default {
  id: 'flex',
  title: 'Flex Sensor',
  tagline: 'Bend it, ohms go up',
  chapters: [
    {
      title: 'The strip',
      caption: 'The whole strip is the sensor. Bending it is what it measures.',
      build({ svg, tl, setCaption }) {
        const strip = flexStrip(svg, 250, 322, 300);
        label(svg, 227, 366, 'Connector', { size: 15, color: C.ink2 });
        const lblStripes = label(svg, 420, 366, 'Printed stripes', { size: 15, color: C.ink2, opacity: 0 });
        const lblZone = label(svg, 400, 220, 'Bend zone', { size: 18, color: C.flux, opacity: 0 });
        box(svg, 600, 110, 170, 180, { fill: C.panel, stroke: C.line, r: 14 });
        label(svg, 685, 136, 'Bend', { size: 14, color: C.ink2 });
        const aTxt = label(svg, 685, 170, '0°', { size: 28, color: C.ink });
        label(svg, 685, 214, 'Resistance', { size: 14, color: C.ink2 });
        const rTxt = label(svg, 685, 250, fmtK(flexOhms(0)), { size: 28, color: C.copperHi });
        const st = { a: 0 };
        const upd = () => {
          strip.set(st.a);
          aTxt.textContent = `${Math.round(st.a)}°`;
          rTxt.textContent = fmtK(flexOhms(st.a));
        };
        const t = tl({ delay: 0.4 });
        t.to(lblZone, { opacity: 1, duration: 0.5 })
          .to(strip.zone, { opacity: 0.35, duration: 0.6, yoyo: true, repeat: 3 }, '<')
          .to(lblStripes, { opacity: 1, duration: 0.5 })
          .to(lblZone, { opacity: 0, duration: 0.4 }, '+=0.6')
          .call(() => setCaption('Watch: the more it bends, the higher the resistance climbs.'))
          .to(st, { a: MAX, duration: 2.4, ease: 'sine.inOut', onUpdate: upd, repeat: -1, yoyo: true, repeatDelay: 0.8 });
      },
    },
    {
      title: 'Bend it',
      caption: 'Drag the bend. About 25 kΩ flat, over 100 kΩ fully bent.',
      build({ svg, controls, setCaption }) {
        const strip = flexStrip(svg, 130, 350, 280);
        // inside view
        box(svg, 460, 50, 310, 200, { fill: C.panel, stroke: C.line, r: 14 });
        label(svg, 615, 76, 'Inside the ink', { size: 16, color: C.ink2 });
        const links = Array.from({ length: 7 }, () => el('line', { stroke: C.flux, 'stroke-linecap': 'round', filter: 'url(#glow)' }, svg));
        const parts = Array.from({ length: 8 }, () => {
          const g = group(svg);
          el('circle', { cx: 0, cy: 0, r: 11, fill: grad(svg, 'carbon', [[0, '#9aa3ad'], [1, '#3e444c']]), stroke: '#c5ccd3', 'stroke-width': 1 }, g);
          el('circle', { cx: -3, cy: -4, r: 3, fill: '#fff', opacity: 0.4 }, g);
          return g;
        });
        const crack = label(svg, 615, 222, 'Particles touching', { size: 13, color: C.ink3 });
        // resistance gauge
        box(svg, 460, 276, 310, 134, { fill: C.panel, stroke: C.line, r: 14 });
        label(svg, 615, 300, 'Resistance', { size: 15, color: C.ink2 });
        const rTxt = label(svg, 615, 338, '', { size: 30, color: C.copperHi });
        box(svg, 480, 366, 270, 12, { fill: '#0a1917', stroke: C.line, r: 6, sw: 1 });
        const bar = el('rect', { x: 481, y: 367, width: 40, height: 10, rx: 5, fill: C.copper }, svg);
        label(svg, 480, 394, '0', { size: 12, color: C.ink3, anchor: 'start' });
        label(svg, 750, 394, '150 kΩ', { size: 12, color: C.ink3, anchor: 'end' });
        const rOut = readout(controls, 'Resistance');
        let band = '';
        slider(controls, {
          label: 'Bend',
          min: 0,
          max: MAX,
          value: 0,
          unit: '°',
          onInput: (deg) => {
            const k = deg / MAX;
            strip.set(deg);
            strip.zone.setAttribute('opacity', 0.05 + k * 0.25);
            const sp = 24 + k * 12;
            parts.forEach((p, i) => {
              const x = 615 + (i - 3.5) * sp;
              const y = 150 + (i % 2 ? 1 : -1) * (6 + k * 10);
              p.setAttribute('transform', `translate(${x} ${y})`);
              p.cx = x;
              p.cy = y;
            });
            links.forEach((ln, i) => {
              const a = parts[i];
              const b = parts[i + 1];
              ln.setAttribute('x1', a.cx);
              ln.setAttribute('y1', a.cy);
              ln.setAttribute('x2', b.cx);
              ln.setAttribute('y2', b.cy);
              ln.setAttribute('stroke-width', 0.6 + (1 - k) * 5);
              ln.setAttribute('opacity', 0.15 + (1 - k) * 0.85);
            });
            crack.textContent = k < 0.3 ? 'Particles touching' : k < 0.7 ? 'Particles pulling apart' : 'Few paths left';
            const r = flexOhms(deg);
            rTxt.textContent = fmtK(r);
            bar.setAttribute('width', Math.max(10, (r / 150000) * 268));
            rOut.set(fmtK(r));
            const b = deg === 0 ? 'flat' : k < 0.75 ? 'mid' : 'full';
            if (b !== band) {
              band = b;
              setCaption(
                {
                  flat: 'Flat: about 25 kΩ. The ink particles sit close together.',
                  mid: 'Bending stretches the ink. Particles pull apart and resistance climbs.',
                  full: 'Fully bent: over 100 kΩ. Current has far fewer paths.',
                }[b]
              );
            }
          },
        }).set(0);
      },
    },
    {
      title: 'In a divider',
      caption: 'Lab 5 Task 3: 47 kΩ on the 5 V side, the flex sensor to GND.',
      build({ svg, controls, setCaption }) {
        const strip = flexStrip(svg, 110, 380, 220);
        label(svg, 175, 420, 'Your flex sensor', { size: 14, color: C.ink3 });
        const X = 420;
        const under = group(svg);
        const main = el('path', { d: `M${X} 64 L${X} 372`, stroke: C.copper, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }, under);
        el('path', { d: `M${X} 210 L${X + 56} 210`, stroke: C.ok, 'stroke-width': 5, fill: 'none' }, under);
        const f = flow(under, main, { count: 12, r: 4, speed: 0.1 });
        pill(svg, X, 48, '5 V', { fill: '#3a1215', stroke: C.wire5v });
        pill(svg, X, 388, 'GND', { fill: '#1d2024', stroke: '#6b717b' });
        resistorV(svg, X, 130, 0.45);
        label(svg, X + 36, 130, '47 kΩ', { size: 16, color: C.ink, anchor: 'start' });
        // flex symbol: a short striped bar
        el('rect', { x: X - 9, y: 256, width: 18, height: 70, rx: 6, fill: '#30353d', stroke: '#15171a', 'stroke-width': 2 }, svg);
        for (let y = 264; y < 322; y += 9) el('line', { x1: X + 3, y1: y, x2: X + 7, y2: y, stroke: '#d4d9de', 'stroke-width': 2.5 }, svg);
        label(svg, X + 36, 291, 'Flex', { size: 16, color: C.ink, anchor: 'start' });
        el('circle', { cx: X, cy: 210, r: 7, fill: C.flux, filter: 'url(#glow)' }, svg);
        pill(svg, X + 86, 210, 'A0', { fill: '#0f2a1d', stroke: C.ok, w: 58 });
        const num = label(svg, 650, 166, '', { size: 38, color: C.signal, font: 'JetBrains Mono', weight: 600 });
        box(svg, 548, 202, 204, 16, { fill: '#0a1917', stroke: C.line, r: 8, sw: 1 });
        const bar = el('rect', { x: 550, y: 204, width: 20, height: 12, rx: 6, fill: C.signal }, svg);
        label(svg, 548, 240, '0', { size: 12, color: C.ink3, anchor: 'start' });
        label(svg, 752, 240, '1023', { size: 12, color: C.ink3, anchor: 'end' });
        label(svg, 650, 282, 'More bend, higher A0', { size: 14, color: C.ink2 });
        const rOut = readout(controls, 'Flex');
        const aOut = readout(controls, 'A0');
        let band = '';
        slider(controls, {
          label: 'Bend',
          min: 0,
          max: MAX,
          value: 0,
          unit: '°',
          onInput: (deg) => {
            strip.set(deg);
            const reading = Math.round(readingFor(deg));
            num.textContent = `${reading}`;
            bar.setAttribute('width', 10 + (reading / 1023) * 190);
            const r = flexOhms(deg);
            f.setSpeed(0.03 + (5 / (47000 + r)) * 1000 * 0.4);
            rOut.set(fmtK(r));
            aOut.set(`${reading}`);
            const b = deg < 10 ? 'flat' : deg > 110 ? 'full' : 'mid';
            if (b !== band) {
              band = b;
              setCaption(
                {
                  flat: 'Flat: the flex is about 25 kΩ, so A0 reads about 355.',
                  mid: 'Bending raises the flex ohms, so it takes a bigger share of 5 V.',
                  full: 'Full bend: A0 climbs to about 740.',
                }[b]
              );
            }
          },
        }).set(0);
        return () => f.stop();
      },
    },
    {
      title: 'Pick a threshold',
      caption: 'Test it: flat reads about 355, full bend about 740. 550 sits near half bend.',
      build({ svg, controls, setCaption }) {
        // serial monitor
        box(svg, 40, 50, 300, 360, { fill: '#06100f', stroke: C.line, r: 14 });
        el('path', { d: 'M40 64 Q40 50 54 50 L326 50 Q340 50 340 64 L340 82 L40 82 Z', fill: C.panel2 }, svg);
        label(svg, 60, 67, 'Serial Monitor', { size: 14, color: C.ink2, anchor: 'start' });
        const lines = Array.from({ length: 13 }, (_, i) => label(svg, 62, 106 + i * 23, '', { size: 15, color: C.ink2, anchor: 'start', font: 'JetBrains Mono', weight: 500 }));
        // gauge
        const yR = (v) => 380 - (v / 1023) * 310;
        const num = label(svg, 450, 44, '', { size: 22, color: C.signal, font: 'JetBrains Mono', weight: 600 });
        box(svg, 438, 68, 24, 314, { fill: '#0a1917', stroke: C.line, r: 8, sw: 1.5 });
        const bar = el('rect', { x: 441, y: 300, width: 18, height: 80, rx: 5, fill: C.signal }, svg);
        el('line', { x1: 430, y1: yR(550), x2: 470, y2: yR(550), stroke: C.flux, 'stroke-width': 3 }, svg);
        label(svg, 424, yR(550), '550', { size: 15, color: C.flux, anchor: 'end' });
        [[355, 'flat'], [743, 'full']].forEach(([v, n]) => {
          el('line', { x1: 462, y1: yR(v), x2: 472, y2: yR(v), stroke: C.ink3, 'stroke-width': 2 }, svg);
          label(svg, 478, yR(v), `${v} ${n}`, { size: 13, color: C.ink3, anchor: 'start' });
        });
        const ledG = led(svg, 680, 110);
        label(svg, 680, 202, 'LED', { size: 14, color: C.ink2 });
        const bz = buzzer(svg, 660, 300);
        label(svg, 660, 362, 'Buzzer', { size: 14, color: C.ink2 });
        const aOut = readout(controls, 'flexValue');
        let reading = 355;
        let mode = '';
        const sl = slider(controls, {
          label: 'Bend',
          min: 0,
          max: MAX,
          value: 0,
          unit: '°',
          onInput: (deg) => {
            reading = Math.round(readingFor(deg));
            num.textContent = `${reading}`;
            const y = yR(reading);
            bar.setAttribute('y', y);
            bar.setAttribute('height', 380 - y);
            aOut.set(`${reading}`);
            const on = reading > 550;
            ledG.set(on);
            bar.setAttribute('fill', on ? C.flux : C.signal);
            const m = on ? 'on' : 'off';
            if (m !== mode) {
              mode = m;
              if (on) setCaption('Past 550: LED ON and the buzzer sounds.');
              else if (deg > 0) setCaption('Below 550: LED and buzzer stay OFF.');
            }
          },
        });
        sl.set(0);
        button(controls, 'Flat', () => sl.set(0));
        button(controls, 'Half', () => sl.set(74));
        button(controls, 'Full', () => sl.set(MAX));
        const log = [];
        let next = 0;
        const stop = loop((t) => {
          bz.tick(t, reading > 550);
          if (t < next) return;
          next = t + 0.35;
          log.push(reading);
          if (log.length > lines.length) log.shift();
          lines.forEach((ln, i) => {
            const v = log[i];
            ln.textContent = v === undefined ? '' : `Flex: ${v}`;
            ln.setAttribute('fill', v > 550 ? C.flux : C.ink2);
          });
        });
        return stop;
      },
    },
    {
      title: 'Right way round',
      caption: 'Bend it with the printed stripes on the outside of the curve.',
      build({ svg, controls, setCaption }) {
        const strip = flexStrip(svg, 170, 340, 300);
        label(svg, 147, 384, 'Connector', { size: 14, color: C.ink3 });
        box(svg, 540, 80, 230, 260, { fill: C.panel, stroke: C.line, r: 14 });
        const badge = el('circle', { cx: 655, cy: 140, r: 34, fill: C.ok, opacity: 0.18 }, svg);
        const ring = el('circle', { cx: 655, cy: 140, r: 34, fill: 'none', stroke: C.ok, 'stroke-width': 3 }, svg);
        const tick = el('path', { d: 'M640 141 L651 152 L671 128', fill: 'none', stroke: C.ok, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
        const cross = el('path', { d: 'M642 127 L668 153 M668 127 L642 153', fill: 'none', stroke: C.alert, 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0 }, svg);
        const verdict = label(svg, 655, 198, 'Works', { size: 20, color: C.ok });
        label(svg, 655, 246, 'Resistance', { size: 14, color: C.ink2 });
        const rTxt = label(svg, 655, 284, '', { size: 28, color: C.copperHi });
        let outside = true;
        let deg = 0;
        const render = () => {
          strip.set(deg);
          const r = outside ? flexOhms(deg) : 25000 + (deg / MAX) * 2500;
          rTxt.textContent = fmtK(r);
          const bad = !outside && deg > 20;
          const col = bad ? C.alert : C.ok;
          badge.setAttribute('fill', col);
          ring.setAttribute('stroke', col);
          tick.setAttribute('opacity', bad ? 0 : 1);
          cross.setAttribute('opacity', bad ? 1 : 0);
          verdict.textContent = bad ? 'Barely moves' : 'Works';
          verdict.setAttribute('fill', col);
        };
        toggle(controls, {
          label: 'Stripes',
          on: true,
          labels: ['Inside the curve', 'Outside the curve'],
          onChange: (v) => {
            outside = v;
            strip.setSide(v);
            render();
            setCaption(v ? 'Stripes outside the curve: resistance rises clearly as it bends.' : 'Stripes inside the curve: the reading barely changes. Flip the sensor over.');
          },
        });
        slider(controls, { label: 'Bend', min: 0, max: MAX, value: 90, unit: '°', onInput: (v) => { deg = v; render(); } }).set(90);
      },
    },
  ],
};
