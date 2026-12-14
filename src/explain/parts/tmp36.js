// TMP36 explainer: the air warms the chip, the chip outputs a voltage, the Arduino turns it into a number.
import { el, group, label, box, flow, loop, slider, toggle, button, readout, C } from '../kit.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, k) => a + (b - a) * k;
const toV = (t) => 0.5 + t / 100; // 0.5 V at 0 °C, plus 10 mV per degree
const toRead = (v) => Math.round((v * 1023) / 5);

// Gradients live in the stage <defs>, which is rebuilt for every chapter.
function grad(node, id, stops, { x1 = 0, y1 = 0, x2 = 0, y2 = 1 } = {}) {
  const root = node.ownerSVGElement || node;
  if (!root.querySelector('#' + id)) {
    const d = root.querySelector('defs') || el('defs', {}, root);
    const g = el('linearGradient', { id, x1, y1, x2, y2 }, d);
    stops.forEach(([o, c, op = 1]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op }, g));
  }
  return `url(#${id})`;
}

// Cold blue, room amber, hot red
function tempRGB(t) {
  const k = clamp((t + 40) / 165, 0, 1);
  const a = [77, 141, 255];
  const b = [255, 196, 90];
  const c = [255, 77, 77];
  const [p, q, m] = k < 0.4 ? [a, b, k / 0.4] : [b, c, (k - 0.4) / 0.6];
  return `rgb(${Math.round(lerp(p[0], q[0], m))}, ${Math.round(lerp(p[1], q[1], m))}, ${Math.round(lerp(p[2], q[2], m))})`;
}

// TO-92 package seen with its flat face toward you. fan = 1 spreads the legs for labelling.
function tmpBody(parent, x, y, s = 1, { fan = 0 } = {}) {
  const g = group(parent, { transform: `translate(${x} ${y}) scale(${s})` });
  const halo = el('ellipse', { cx: 0, cy: -6, rx: 58, ry: 58, fill: C.copper, opacity: 0, filter: 'url(#soft)' }, g);
  const legs = [-20, 0, 20].map((lx) => {
    const fx = lx * (1 + fan * 2);
    const d = `M${lx} 30 L${lx} 52 L${fx} 100 L${fx} 120`;
    el('path', { d, fill: 'none', stroke: '#7d858b', 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
    el('path', { d, fill: 'none', stroke: '#e4e8ea', 'stroke-width': 2.2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.8 }, g);
    return { x: x + fx * s, y: y + 120 * s };
  });
  const shape = 'M-32 30 L-32 -28 Q-32 -40 -20 -40 L20 -40 Q32 -40 32 -28 L32 30 Z';
  el('path', { d: shape, fill: grad(parent, 'tmpFace', [[0, '#3c4048'], [0.45, '#2a2d33'], [1, '#1b1d21']], { x2: 1, y2: 0 }), stroke: '#555b64', 'stroke-width': 1.5 }, g);
  const heat = el('path', { d: shape, fill: C.red, opacity: 0 }, g);
  el('path', { d: 'M-26 26 L-26 -26 Q-26 -34 -18 -34', fill: 'none', stroke: '#fff', 'stroke-width': 2, opacity: 0.18, 'stroke-linecap': 'round' }, g);
  label(g, 0, -12, 'TMP', { size: 12, color: '#c9d1d6', weight: 600 });
  label(g, 0, 6, '36', { size: 12, color: '#c9d1d6', weight: 600 });
  return { g, legs, halo, heat };
}

// Glass thermometer; set(t) moves the liquid
function thermometer(parent, x, top, bottom, { min = -40, max = 125, ticks = [-40, 0, 50, 100] } = {}) {
  const g = group(parent);
  const yFor = (t) => bottom - ((clamp(t, min, max) - min) / (max - min)) * (bottom - top - 14);
  el('rect', { x: x - 15, y: top - 4, width: 30, height: bottom - top + 30, rx: 15, fill: '#0a1917', stroke: C.line, 'stroke-width': 2 }, g);
  el('circle', { cx: x, cy: bottom + 26, r: 27, fill: '#0a1917', stroke: C.line, 'stroke-width': 2 }, g);
  const glow = el('circle', { cx: x, cy: bottom + 26, r: 30, fill: C.copper, opacity: 0.25, filter: 'url(#soft)' }, g);
  const bulb = el('circle', { cx: x, cy: bottom + 26, r: 19, fill: C.copper }, g);
  const col = el('rect', { x: x - 7, y: top, width: 14, height: 10, rx: 7, fill: C.copper }, g);
  el('rect', { x: x - 10, y: top + 2, width: 4, height: bottom - top + 6, rx: 2, fill: '#fff', opacity: 0.12 }, g);
  ticks.forEach((t) => {
    el('line', { x1: x + 18, y1: yFor(t), x2: x + 28, y2: yFor(t), stroke: C.ink3, 'stroke-width': 1.5 }, g);
    label(g, x + 34, yFor(t), `${t}`, { size: 12, color: C.ink3, anchor: 'start', weight: 600 });
  });
  return {
    g,
    yFor,
    set(t) {
      const y = yFor(t);
      const c = tempRGB(t);
      col.setAttribute('y', y);
      col.setAttribute('height', bottom + 20 - y);
      [col, bulb, glow].forEach((e) => e.setAttribute('fill', c));
    },
  };
}

function pill(parent, cx, cy, text, { fill = C.panel2, stroke = C.line, color = C.ink, w = 78, size = 15 } = {}) {
  const g = group(parent);
  box(g, cx - w / 2, cy - 15, w, 30, { fill, stroke, r: 15 });
  const t = label(g, cx, cy + 1, text, { size, color });
  return { g, t };
}

function arrow(parent, x1, y, x2, color = C.line) {
  const g = group(parent);
  el('line', { x1, y1: y, x2: x2 - 10, y2: y, stroke: color, 'stroke-width': 3, 'stroke-linecap': 'round' }, g);
  el('path', { d: `M${x2 - 14} ${y - 8} L${x2} ${y} L${x2 - 14} ${y + 8} Z`, fill: color }, g);
  return el('path', { d: `M${x1} ${y} L${x2 - 12} ${y}`, fill: 'none', stroke: 'none' }, g);
}

export default {
  id: 'tmp36',
  title: 'TMP36 Temperature Sensor',
  tagline: 'Heat in, voltage out',
  chapters: [
    {
      title: 'What it senses',
      caption: 'The TMP36 feels the temperature of the air touching it.',
      build({ svg, controls, setCaption }) {
        label(svg, 60, 44, 'Air around the sensor', { size: 16, color: C.ink2, anchor: 'start' });
        box(svg, 40, 66, 500, 346, { fill: grad(svg, 'airBox', [[0, '#0f2624'], [1, '#081614']]), stroke: C.line, r: 18 });
        const tint = el('rect', { x: 42, y: 68, width: 496, height: 342, rx: 17, fill: C.blue, opacity: 0.08 }, svg);
        const mols = Array.from({ length: 36 }, () => {
          const a = Math.random() * Math.PI * 2;
          return { x: 70 + Math.random() * 440, y: 90 + Math.random() * 300, dx: Math.cos(a), dy: Math.sin(a), e: el('circle', { r: 4.5, fill: C.signal, opacity: 0.75 }, svg) };
        });
        const zone = el('circle', { cx: 290, cy: 172, r: 66, fill: 'none', stroke: C.flux, 'stroke-width': 2, 'stroke-dasharray': '8 10', opacity: 0.8 }, svg);
        const sensor = tmpBody(svg, 290, 172, 1.25);
        const tag = group(svg);
        box(tag, 222, 76, 136, 26, { fill: C.bg, stroke: C.flux, r: 13, sw: 1 });
        label(tag, 290, 90, 'Sensing zone', { size: 14, color: C.flux });
        const th = thermometer(svg, 670, 92, 320, { ticks: [-40, 0, 50, 100] });
        const tVal = label(svg, 670, 408, '25 °C', { size: 22, color: C.copperHi });

        let temp = 25;
        let band = '';
        slider(controls, {
          label: 'Air temperature',
          min: -40,
          max: 125,
          value: 25,
          unit: '°C',
          onInput: (t) => {
            temp = t;
            th.set(t);
            tVal.textContent = `${t} °C`;
            const c = tempRGB(t);
            tint.setAttribute('fill', c);
            tint.setAttribute('opacity', 0.06 + Math.abs(t - 25) / 900);
            mols.forEach((m) => m.e.setAttribute('fill', c));
            sensor.halo.setAttribute('fill', c);
            sensor.halo.setAttribute('opacity', 0.25 + clamp((t - 25) / 200, 0, 0.4));
            const b = t < 5 ? 'cold' : t > 45 ? 'hot' : 'room';
            if (b !== band) {
              band = b;
              setCaption(
                b === 'cold'
                  ? 'Cold air: the molecules crawl and the sensor cools down.'
                  : b === 'hot'
                    ? 'Hot air: fast molecules bump the sensor and heat it up.'
                    : 'Room air: the molecules jostle gently around the sensor.'
              );
            }
          },
        });
        const stop = loop((t, dt) => {
          const v = 25 + clamp((temp + 40) / 165, 0, 1) * 230;
          mols.forEach((m) => {
            m.x += m.dx * v * dt;
            m.y += m.dy * v * dt;
            if (m.x < 54 || m.x > 526) m.dx *= -1;
            if (m.y < 80 || m.y > 398) m.dy *= -1;
            m.x = clamp(m.x, 54, 526);
            m.y = clamp(m.y, 80, 398);
            m.e.setAttribute('cx', m.x);
            m.e.setAttribute('cy', m.y);
          });
          zone.setAttribute('stroke-dashoffset', -t * 18);
          zone.setAttribute('r', 66 + Math.sin(t * 2.4) * 3);
        });
        return stop;
      },
    },
    {
      title: 'Heat to volts',
      caption: 'Drag the temperature. Every degree adds 10 mV to the output voltage.',
      build({ svg, controls, setCaption }) {
        // Column 1: temperature
        label(svg, 120, 40, 'Temperature', { size: 17, color: C.ink });
        const th = thermometer(svg, 120, 84, 320, { ticks: [-40, 0, 50, 100] });
        const tTxt = label(svg, 120, 412, '25 °C', { size: 20, color: C.copperHi });
        // Arrow 1
        label(svg, 245, 192, '+10 mV per °C', { size: 13, color: C.ink2 });
        const a1 = arrow(svg, 205, 215, 290, C.line);
        // Column 2: Vout bar
        label(svg, 360, 40, 'Vout', { size: 17, color: C.ink });
        label(svg, 360, 62, '0.5 V + 10 mV per °C', { size: 12, color: C.ink3, weight: 600 });
        box(svg, 338, 80, 44, 284, { fill: '#0a1917', stroke: C.line, r: 8, sw: 2 });
        const vBar = el('rect', { x: 344, y: 300, width: 32, height: 60, rx: 4, fill: grad(svg, 'vGrad', [[0, C.flux], [1, C.ok]]) }, svg);
        const vGlow = el('rect', { x: 344, y: 300, width: 32, height: 8, rx: 4, fill: C.flux, filter: 'url(#glow)' }, svg);
        const yV = (v) => 360 - (clamp(v, 0, 2) / 2) * 276;
        [0, 0.5, 1, 1.5, 2].forEach((v) => {
          el('line', { x1: 386, y1: yV(v), x2: 394, y2: yV(v), stroke: C.ink3, 'stroke-width': 1.5 }, svg);
          label(svg, 400, yV(v), `${v.toFixed(1)} V`, { size: 12, color: C.ink3, anchor: 'start', weight: 600 });
        });
        el('line', { x1: 338, y1: yV(0.5), x2: 382, y2: yV(0.5), stroke: C.signal, 'stroke-width': 2, 'stroke-dasharray': '4 4' }, svg);
        label(svg, 330, yV(0.5), '0 °C', { size: 13, color: C.signal, anchor: 'end' });
        const vTxt = label(svg, 360, 396, '0.75 V', { size: 20, color: C.flux });
        // Arrow 2
        label(svg, 495, 192, 'x 1023 / 5', { size: 13, color: C.ink2 });
        const a2 = arrow(svg, 455, 215, 540, C.line);
        // Column 3: the number
        label(svg, 655, 40, 'analogRead(A0)', { size: 17, color: C.ink });
        box(svg, 565, 140, 180, 110, { fill: '#06100f', stroke: C.signal, r: 14, sw: 2 });
        el('rect', { x: 575, y: 150, width: 160, height: 90, rx: 10, fill: C.signal, opacity: 0.05 }, svg);
        const rTxt = label(svg, 655, 196, '153', { size: 50, color: C.signal, font: 'JetBrains Mono', weight: 600 });
        label(svg, 655, 276, 'out of 1023', { size: 13, color: C.ink3 });
        box(svg, 565, 300, 180, 12, { fill: '#0a1917', stroke: C.line, r: 6, sw: 1 });
        const rBar = el('rect', { x: 566, y: 301, width: 20, height: 10, rx: 5, fill: C.signal }, svg);
        label(svg, 565, 330, '0', { size: 12, color: C.ink3, anchor: 'start' });
        label(svg, 745, 330, '1023', { size: 12, color: C.ink3, anchor: 'end' });

        const f1 = flow(svg, a1, { count: 3, r: 3.5, speed: 0.6 });
        const f2 = flow(svg, a2, { count: 3, r: 3.5, speed: 0.6, color: C.signal });
        const vOut = readout(controls, 'Vout');
        const rOut = readout(controls, 'Reading');
        let band = '';
        slider(controls, {
          label: 'Temperature',
          min: -40,
          max: 125,
          value: 25,
          unit: '°C',
          onInput: (t) => {
            const v = toV(t);
            const r = toRead(v);
            th.set(t);
            tTxt.textContent = `${t} °C`;
            const y = yV(v);
            vBar.setAttribute('y', y);
            vBar.setAttribute('height', 360 - y);
            vGlow.setAttribute('y', y - 2);
            vTxt.textContent = `${v.toFixed(2)} V`;
            rTxt.textContent = `${r}`;
            rBar.setAttribute('width', Math.max(10, (r / 1023) * 178));
            vOut.set(`${v.toFixed(2)} V`);
            rOut.set(`${r}`);
            const b = t === 0 ? 'zero' : t < 0 ? 'neg' : t >= 100 ? 'high' : 'pos';
            if (b !== band) {
              band = b;
              setCaption(
                {
                  zero: 'At exactly 0 °C the TMP36 outputs 0.5 V.',
                  neg: 'Below zero the output drops under 0.5 V, but never below 0 V.',
                  pos: 'Warmer air, higher voltage, bigger number on A0.',
                  high: 'Near the top: 125 °C gives 1.75 V, read as about 358.',
                }[b]
              );
            }
          },
        }).set(25);
        return () => {
          f1.stop();
          f2.stop();
        };
      },
    },
    {
      title: 'Two formulas',
      caption: 'Watch a raw reading turn into volts, then into degrees.',
      build({ svg, controls, tl, gsap, setCaption }) {
        const mono = { font: 'JetBrains Mono', weight: 600 };
        label(svg, 60, 58, 'analogRead(A0)', { size: 16, color: C.ink2, anchor: 'start' });
        // Row 1: Voltage = reading x 5.0 / 1023.0
        label(svg, 60, 150, 'Voltage', { size: 20, color: C.ink, anchor: 'start' });
        label(svg, 160, 150, '=', { size: 22, color: C.ink3 });
        const s1 = box(svg, 180, 126, 100, 48, { fill: '#06100f', stroke: C.line, r: 10, sw: 2 });
        const opA = label(svg, 300, 150, 'x 5.0', { size: 22, color: C.ink2, anchor: 'start', ...mono });
        const opB = label(svg, 380, 150, '/ 1023.0', { size: 22, color: C.ink2, anchor: 'start', ...mono });
        label(svg, 503, 150, '=', { size: 22, color: C.ink3 });
        const r1 = box(svg, 522, 126, 150, 48, { fill: '#06100f', stroke: C.line, r: 10, sw: 2 });
        const r1Txt = label(svg, 597, 151, '', { size: 21, color: C.flux, ...mono });
        const note1 = label(svg, 380, 206, '', { size: 15, color: C.ink3, ...mono });
        // Row 2: Temp = (Voltage - 0.5) x 100
        label(svg, 60, 280, 'Temp', { size: 20, color: C.ink, anchor: 'start' });
        label(svg, 160, 280, '=', { size: 22, color: C.ink3 });
        label(svg, 186, 280, '(', { size: 24, color: C.ink2, ...mono });
        const s2 = box(svg, 200, 256, 120, 48, { fill: '#06100f', stroke: C.line, r: 10, sw: 2 });
        const opC = label(svg, 332, 280, '- 0.5 )', { size: 22, color: C.ink2, anchor: 'start', ...mono });
        const opD = label(svg, 436, 280, 'x 100', { size: 22, color: C.ink2, anchor: 'start', ...mono });
        label(svg, 523, 280, '=', { size: 22, color: C.ink3 });
        const r2 = box(svg, 542, 256, 170, 48, { fill: '#06100f', stroke: C.line, r: 10, sw: 2 });
        const r2Txt = label(svg, 627, 281, '', { size: 21, color: C.copperHi, ...mono });
        const note2 = label(svg, 380, 334, '', { size: 15, color: C.ink3, ...mono });
        // LCD at the end
        const lcd = group(svg, { opacity: 0.25 });
        box(lcd, 250, 368, 300, 58, { fill: '#1d3b12', stroke: '#4d7a2a', r: 8, sw: 2 });
        box(lcd, 262, 378, 276, 38, { fill: '#9fd86a', stroke: 'none', r: 4 });
        const lcdTxt = label(lcd, 400, 398, 'Temp:', { size: 20, color: '#16300c', ...mono });
        // Moving tokens
        const tokA = group(svg, { opacity: 0 });
        box(tokA, -42, -20, 84, 40, { fill: C.signal, stroke: 'none', r: 10 });
        const tokATxt = label(tokA, 0, 1, '', { size: 21, color: C.bg, ...mono });
        const tokB = group(svg, { opacity: 0 });
        box(tokB, -50, -20, 100, 40, { fill: C.flux, stroke: 'none', r: 10 });
        const tokBTxt = label(tokB, 0, 1, '', { size: 19, color: C.bg, ...mono });

        const readings = [153, 205, 102, 72, 307];
        let idx = 0;
        let cur = null;
        const flash = (t, node) => {
          t.to(node, { attr: { fill: C.flux }, duration: 0.25 }, '<');
          t.to(node, { attr: { fill: C.ink2 }, duration: 0.4 }, '+=0.9');
        };
        const play = () => {
          if (cur) cur.kill();
          const r = readings[idx % readings.length];
          const v = (r * 5.0) / 1023.0;
          const temp = (v - 0.5) * 100;
          const vS = v.toFixed(4);
          const dS = (v - 0.5).toFixed(4);
          const tS = temp.toFixed(2);
          setCaption(`Reading ${r} comes in from A0. Follow it through both formulas.`);
          [r1Txt, r2Txt, note1, note2].forEach((n) => (n.textContent = ''));
          tokATxt.textContent = `${r}`;
          tokBTxt.textContent = vS;
          lcdTxt.textContent = 'Temp:';
          gsap.set(lcd, { opacity: 0.25 });
          gsap.set(tokA, { opacity: 0, attr: { transform: 'translate(260 58)' } });
          gsap.set(tokB, { opacity: 0, attr: { transform: 'translate(597 150)' } });
          [s1, s2, r1, r2].forEach((b) => b.setAttribute('stroke', C.line));
          const t = tl();
          cur = t;
          t.to(tokA, { opacity: 1, duration: 0.4 })
            .to(tokA, { attr: { transform: 'translate(230 150)' }, duration: 0.8, ease: 'power2.inOut' }, '+=0.3')
            .set(s1, { attr: { stroke: C.signal } });
          t.call(() => (note1.textContent = `${r} x 5.0 = ${r * 5}`), null, '+=0.3');
          flash(t, opA);
          t.call(() => (note1.textContent = `${r * 5} / 1023.0 = ${vS}`), null, '+=0.3');
          flash(t, opB);
          t.call(() => {
            r1Txt.textContent = `${vS} V`;
            setCaption(`Formula 1 gives ${vS} volts on the sensor pin.`);
          }, null, '+=0.5')
            .set(r1, { attr: { stroke: C.flux } })
            .to(tokB, { opacity: 1, duration: 0.3 }, '+=0.5')
            .to(tokB, { attr: { transform: 'translate(260 280)' }, duration: 1, ease: 'power2.inOut' })
            .set(s2, { attr: { stroke: C.flux } });
          t.call(() => (note2.textContent = `${vS} - 0.5 = ${dS}`), null, '+=0.3');
          flash(t, opC);
          t.call(() => (note2.textContent = `${dS} x 100 = ${tS}`), null, '+=0.3');
          flash(t, opD);
          t.call(() => {
            r2Txt.textContent = `${tS} °C`;
            lcdTxt.textContent = `Temp: ${tS} °C`;
            setCaption(`Formula 2 gives ${tS} °C. The LCD shows it.`);
          }, null, '+=0.5')
            .set(r2, { attr: { stroke: C.copperHi } })
            .to(lcd, { opacity: 1, duration: 0.5 });
        };
        button(controls, 'Replay', play);
        button(controls, 'New reading', () => {
          idx++;
          play();
        });
        play();
      },
    },
    {
      title: 'Pin order',
      caption: 'Hold it with the flat face toward you: +Vs, Vout, GND from left to right.',
      build({ svg, tl }) {
        const s = tmpBody(svg, 300, 120, 1.5, { fan: 1 });
        label(svg, 300, 40, 'Flat face toward you', { size: 16, color: C.ink2 });
        const pins = [
          { name: '+Vs', to: '5 V', color: C.wire5v, fill: '#3a1215', stroke: C.wire5v },
          { name: 'Vout', to: 'A0', color: C.ok, fill: '#0f2a1d', stroke: C.ok },
          { name: 'GND', to: 'GND', color: '#8a909a', fill: '#1d2024', stroke: '#6b717b' },
        ];
        const t = tl({ delay: 0.4 });
        const paths = [];
        pins.forEach((p, i) => {
          const { x, y } = s.legs[i];
          const g = group(svg, { opacity: 0 });
          el('circle', { cx: x, cy: y, r: 9, fill: p.color, opacity: 0.35, filter: 'url(#glow)' }, g);
          label(g, x, y + 22, p.name, { size: 17, color: p.color === '#8a909a' ? C.ink : p.color });
          const w = el('path', { d: `M${x} ${y + 38} L${x} ${y + 62}`, stroke: p.color, 'stroke-width': 5, 'stroke-linecap': 'round', fill: 'none' }, g);
          paths.push(w);
          pill(g, x, y + 80, p.to, { fill: p.fill, stroke: p.stroke, w: 76 });
          t.to(g, { opacity: 1, duration: 0.5 }, i ? '+=0.45' : 0);
        });
        // Top view inset
        const inset = group(svg, { opacity: 0 });
        box(inset, 520, 70, 240, 250, { fill: C.panel, stroke: C.line, r: 14 });
        label(inset, 640, 96, 'Seen from above', { size: 15, color: C.ink2 });
        el('path', { d: 'M580 200 A60 60 0 0 1 700 200 Z', fill: grad(svg, 'topFace', [[0, '#3c4048'], [1, '#1b1d21']]), stroke: '#555b64', 'stroke-width': 1.5 }, inset);
        el('line', { x1: 580, y1: 200, x2: 700, y2: 200, stroke: C.flux, 'stroke-width': 4, 'stroke-linecap': 'round' }, inset);
        [610, 640, 670].forEach((x, i) => el('circle', { cx: x, cy: 186, r: 5, fill: pins[i].color }, inset));
        label(inset, 640, 222, 'Flat face', { size: 14, color: C.flux });
        el('path', { d: 'M640 268 L640 244 M632 252 L640 242 L648 252', stroke: C.ink2, 'stroke-width': 2.5, fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, inset);
        el('ellipse', { cx: 640, cy: 288, rx: 16, ry: 9, fill: 'none', stroke: C.ink, 'stroke-width': 2 }, inset);
        el('circle', { cx: 640, cy: 288, r: 4, fill: C.ink }, inset);
        label(inset, 676, 288, 'You', { size: 13, color: C.ink2, anchor: 'start' });
        t.to(inset, { opacity: 1, duration: 0.6 }, '+=0.5');
        // A soft pulse travelling along each lead in turn
        t.to(s.halo, { opacity: 0.35, duration: 0.6, yoyo: true, repeat: 1, attr: { fill: C.signal } }, '+=0.2');
        void paths;
      },
    },
    {
      title: 'Swapped legs',
      caption: 'Flip the wiring and see what a reversed TMP36 does.',
      build({ svg, controls, setCaption, gsap }) {
        const s = tmpBody(svg, 240, 150, 1.4, { fan: 1 });
        const names = ['+Vs', 'Vout', 'GND'];
        s.legs.forEach((p, i) => label(svg, p.x, p.y + 20, names[i], { size: 15, color: C.ink2 }));
        const wires = s.legs.map((p) => el('path', { d: `M${p.x} ${p.y + 34} L${p.x} ${p.y + 58}`, stroke: C.ok, 'stroke-width': 5, 'stroke-linecap': 'round' }, svg));
        const pills = s.legs.map((p) => pill(svg, p.x, p.y + 76, '', { w: 74 }));
        const setPill = (i, kind) => {
          const k = { v: ['5 V', C.wire5v, '#3a1215'], a: ['A0', C.ok, '#0f2a1d'], g: ['GND', '#8a909a', '#1d2024'] }[kind];
          pills[i].t.textContent = k[0];
          pills[i].g.firstChild.setAttribute('stroke', k[1]);
          pills[i].g.firstChild.setAttribute('fill', k[2]);
          wires[i].setAttribute('stroke', k[1]);
          gsap.fromTo(pills[i].g, { opacity: 0.2 }, { opacity: 1, duration: 0.4 });
        };
        // heat shimmer above the body
        const waves = [0, 1, 2].map((i) => el('path', { d: '', fill: 'none', stroke: C.alert, 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0 }, svg));
        // Chip temperature panel
        box(svg, 430, 50, 340, 250, { fill: C.panel, stroke: C.line, r: 14 });
        label(svg, 600, 78, 'Chip temperature', { size: 16, color: C.ink2 });
        const cTxt = label(svg, 600, 132, '25 °C', { size: 42, color: C.ok });
        box(svg, 460, 178, 280, 16, { fill: '#0a1917', stroke: C.line, r: 8, sw: 1 });
        const cBar = el('rect', { x: 462, y: 180, width: 30, height: 12, rx: 6, fill: C.ok }, svg);
        const warn = group(svg, { opacity: 0 });
        el('path', { d: 'M510 268 L532 230 L554 268 Z', fill: C.alert, stroke: '#ffb0b4', 'stroke-width': 2, 'stroke-linejoin': 'round' }, warn);
        label(warn, 532, 256, '!', { size: 20, color: C.bg, weight: 800 });
        label(warn, 568, 250, 'Too hot', { size: 22, color: C.alert, anchor: 'start' });
        box(svg, 430, 320, 340, 90, { fill: C.panel, stroke: C.line, r: 14 });
        label(svg, 520, 365, 'A0 reads', { size: 16, color: C.ink2 });
        const aTxt = label(svg, 670, 365, '153', { size: 30, color: C.signal, font: 'JetBrains Mono', weight: 600 });

        let swapped = false;
        let chipT = 25;
        let stage = '';
        const apply = () => {
          setPill(0, swapped ? 'g' : 'v');
          setPill(1, 'a');
          setPill(2, swapped ? 'v' : 'g');
        };
        apply();
        toggle(controls, {
          label: 'Wiring',
          on: false,
          labels: ['Correct', 'Swapped'],
          onChange: (v) => {
            swapped = v;
            stage = '';
            apply();
          },
        });
        const stop = loop((t, dt) => {
          chipT = swapped ? Math.min(150, chipT + dt * 22) : Math.max(25, chipT - dt * 40);
          const k = clamp((chipT - 25) / 125, 0, 1);
          cTxt.textContent = `${Math.round(chipT)} °C`;
          const col = chipT > 70 ? C.alert : chipT > 40 ? C.yellow : C.ok;
          cTxt.setAttribute('fill', col);
          cBar.setAttribute('fill', col);
          cBar.setAttribute('width', 30 + k * 246);
          s.heat.setAttribute('opacity', k * 0.75);
          s.halo.setAttribute('fill', C.red);
          s.halo.setAttribute('opacity', k * 0.8);
          warn.setAttribute('opacity', chipT > 70 ? 0.6 + Math.sin(t * 8) * 0.4 : 0);
          waves.forEach((w, i) => {
            const x = 212 + i * 28;
            const ph = t * 4 + i;
            const rise = ((t * 0.9 + i * 0.33) % 1) * 18;
            w.setAttribute('d', `M${x} ${78 - rise} q6 -8 0 -16 q-6 -8 0 -16 q6 -8 0 -16`);
            w.setAttribute('opacity', k * (0.5 + Math.sin(ph) * 0.3));
          });
          aTxt.textContent = swapped ? `${Math.round(400 + Math.sin(t * 7) * 300)}` : '153';
          aTxt.setAttribute('fill', swapped ? C.alert : C.signal);
          const st = !swapped ? (chipT > 30 ? 'cool' : 'ok') : chipT > 70 ? 'hot' : 'warm';
          if (st !== stage) {
            stage = st;
            setCaption(
              {
                ok: 'Correct: +Vs to 5 V and GND to GND. The chip stays cool.',
                cool: 'Fixed. Power is the right way round and the chip cools down.',
                warm: 'Reversed power: current flows the wrong way and the chip heats up.',
                hot: 'Unplug now! A swapped TMP36 can burn your finger and die.',
              }[st]
            );
          }
        });
        return stop;
      },
    },
  ],
};
