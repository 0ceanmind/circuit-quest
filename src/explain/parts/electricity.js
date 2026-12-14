// Electricity from zero: loops, voltage, ground, shorts, digital, analog and PWM.
import { el, group, label, box, wire, flow, loop, slider, toggle, readout, C } from '../kit.js';

// ---------- shared drawing helpers (local to this file) ----------
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
function mix(a, b, t) {
  const A = hex(a);
  const B = hex(b);
  const k = Math.max(0, Math.min(1, t));
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * k)).join(',')})`;
}

// Gradients used by this lesson (ids prefixed to stay unique)
function paint(svg) {
  const d = el('defs', {}, svg);
  const lg = (id, stops, x2 = 1, y2 = 0) => {
    const g = el('linearGradient', { id, x1: 0, y1: 0, x2, y2 }, d);
    stops.forEach(([o, c, op = 1]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op }, g));
  };
  lg('el-cell', [[0, '#161c21'], [0.42, '#3d4852'], [1, '#11161a']]);
  lg('el-cap', [[0, '#9a4f24'], [0.45, '#f4ae78'], [1, '#86421d']]);
  lg('el-water', [[0, '#6fdcff', 0.9], [1, '#1a5f93', 0.95]], 0, 1);
  lg('el-steel', [[0, '#80888f'], [0.5, '#e6eaed'], [1, '#727a81']]);
  lg('el-scope', [[0, '#04100f'], [1, '#0a1f1c']], 0, 1);
  lg('el-board', [[0, '#0d8d99'], [1, '#08656e']], 0, 1);
  const cp = el('clipPath', { id: 'el-scope-clip' }, d);
  el('rect', { x: 332, y: 82, width: 436, height: 236 }, cp);
  return d;
}

// Cylindrical battery cell. Top terminal at y = top - 11, bottom at y = top + h.
function cell(parent, cx, top, h = 190, { plus = '5 V', minus = '0 V' } = {}) {
  const g = group(parent);
  el('ellipse', { cx, cy: top + h + 8, rx: 56, ry: 9, fill: '#000', opacity: 0.45, filter: 'url(#soft)' }, g);
  el('rect', { x: cx - 13, y: top - 11, width: 26, height: 14, rx: 3, fill: 'url(#el-steel)' }, g);
  el('rect', { x: cx - 42, y: top, width: 84, height: h, rx: 12, fill: 'url(#el-cell)', stroke: '#56626d', 'stroke-width': 1.5 }, g);
  const capH = h * 0.3;
  el('path', { d: `M${cx - 42} ${top + capH} L${cx - 42} ${top + 12} Q${cx - 42} ${top} ${cx - 30} ${top} L${cx + 30} ${top} Q${cx + 42} ${top} ${cx + 42} ${top + 12} L${cx + 42} ${top + capH} Z`, fill: 'url(#el-cap)' }, g);
  el('rect', { x: cx - 32, y: top + 8, width: 7, height: h - 16, rx: 3.5, fill: '#fff', opacity: 0.13 }, g);
  label(g, cx, top + capH / 2 + 1, '+', { size: 26, color: '#2a1405', weight: 800 });
  label(g, cx, top + h - 24, '-', { size: 30, color: C.ink2, weight: 800 });
  const plusTxt = label(g, cx - 58, top + 8, plus, { size: 15, color: C.copperHi, anchor: 'end' });
  const minusTxt = label(g, cx - 58, top + h - 8, minus, { size: 15, color: C.ink3, anchor: 'end' });
  return { g, plusTxt, minusTxt, top: top - 11, bottom: top + h };
}

// LED drawn over a vertical wire (the wire acts as its legs)
const LEDS = {
  red: { dark: '#5c1a1a', lit: '#ff6060', glow: C.red, edge: '#ff8f8f' },
  green: { dark: '#14402a', lit: '#63ffa4', glow: C.green, edge: '#7dffb4' },
  yellow: { dark: '#4d4010', lit: '#ffe46a', glow: C.yellow, edge: '#ffe58f' },
};
function led(parent, x, y, color = 'red') {
  const p = LEDS[color];
  const g = group(parent, { transform: `translate(${x} ${y})` });
  const halo = el('circle', { cx: 0, cy: -6, r: 52, fill: p.glow, opacity: 0, filter: 'url(#soft)' }, g);
  const dome = el('path', { d: 'M-22 30 L-22 -10 A22 22 0 0 1 22 -10 L22 30 Z', fill: p.dark, stroke: p.edge, 'stroke-width': 1.5 }, g);
  el('rect', { x: -26, y: 26, width: 52, height: 8, rx: 2, fill: mix(p.dark, '#000000', 0.35), stroke: p.edge, 'stroke-width': 1, opacity: 0.9 }, g);
  el('path', { d: 'M-13 18 L-13 -10 A13 13 0 0 1 -4 -22', fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.28 }, g);
  const core = el('circle', { cx: 0, cy: -4, r: 8, fill: '#fff', opacity: 0, filter: 'url(#glow)' }, g);
  return {
    g,
    set(k) {
      const v = Math.max(0, Math.min(1, k));
      dome.setAttribute('fill', mix(p.dark, p.lit, v));
      halo.setAttribute('opacity', v * 0.8);
      core.setAttribute('opacity', v * 0.75);
    },
  };
}

// Small resistor body for circuit drawings
function resistor(parent, x, y, scale = 0.6) {
  const g = group(parent, { transform: `translate(${x} ${y}) scale(${scale})` });
  el('path', { d: 'M-62 -20 Q-70 -20 -70 -10 L-70 10 Q-70 20 -62 20 L-46 20 Q-40 14 -34 14 L34 14 Q40 14 46 20 L62 20 Q70 20 70 10 L70 -10 Q70 -20 62 -20 L46 -20 Q40 -14 34 -14 L-34 -14 Q-40 -14 -46 -20 Z', fill: '#dcc59a', stroke: '#b79a68', 'stroke-width': 1.5 }, g);
  [['#d43c3c', -52, 38], ['#d43c3c', -30, 28], ['#6b3f1d', -14, 28], ['#c9a227', 50, 38]].forEach(([c, bx, bh]) => el('rect', { x: bx - 5, y: -bh / 2, width: 10, height: bh, fill: c }, g));
  el('ellipse', { cx: 0, cy: -9, rx: 54, ry: 3, fill: '#fff', opacity: 0.25 }, g);
  return g;
}

// Arduino-style board block
function board(parent, x, y, w, h, lines) {
  const g = group(parent);
  el('rect', { x: x + 4, y: y + 8, width: w, height: h, rx: 12, fill: '#000', opacity: 0.4, filter: 'url(#soft)' }, g);
  box(g, x, y, w, h, { fill: 'url(#el-board)', stroke: '#19b3bf', r: 12 });
  el('rect', { x: x + 6, y: y + 6, width: w - 12, height: 3, rx: 1.5, fill: '#fff', opacity: 0.12 }, g);
  const txt = lines.map((ln, i) => label(g, x + w / 2, y + 26 + i * 28, ln.text, { size: ln.size || 14, color: ln.color || '#bff4ef' }));
  return { g, txt };
}

// Smoothly ease a flow's speed toward a target; dots freeze in place at "zero"
function speedEaser(f, initial) {
  let cur = initial;
  let target = initial;
  return {
    to(v) { target = v; },
    tick(dt) {
      cur += (target - cur) * Math.min(1, dt * 5);
      f.setSpeed(Math.max(cur, 0.0015));
    },
  };
}

export default {
  id: 'electricity',
  title: 'Electricity',
  tagline: 'From zero to PWM',
  chapters: [
    {
      title: 'Closed loop',
      caption: 'Current only flows around a closed loop. Flip the switch and watch.',
      build({ svg, controls, setCaption, gsap: g }) {
        paint(svg);
        wire(svg, 'M150 129 L150 90 L330 90', { color: C.copper, width: 6 });
        wire(svg, 'M440 90 L650 90 L650 360 L150 360 L150 330', { color: C.copper, width: 6 });
        const dots = group(svg);
        const path = el('path', { d: 'M150 129 L150 90 L650 90 L650 360 L150 360 L150 330', fill: 'none', stroke: 'none' }, svg);
        const f = flow(dots, path, { count: 22, color: C.flux, r: 4.5, speed: 0.12 });
        const sp = speedEaser(f, 0.12);
        cell(svg, 150, 140, 190);
        const lamp = led(svg, 650, 220, 'red');
        // switch
        box(svg, 312, 104, 146, 12, { fill: C.panel2, stroke: C.line2, r: 5 });
        el('circle', { cx: 440, cy: 90, r: 8, fill: 'url(#el-steel)', stroke: '#3c444b' }, svg);
        const lever = el('line', { x1: 330, y1: 90, x2: 438, y2: 90, stroke: '#dfe4e7', 'stroke-width': 7, 'stroke-linecap': 'round' }, svg);
        el('circle', { cx: 330, cy: 90, r: 9, fill: 'url(#el-steel)', stroke: '#3c444b' }, svg);
        const spark = el('circle', { cx: 440, cy: 90, r: 14, fill: C.flux, opacity: 0, filter: 'url(#glow)' }, svg);
        label(svg, 385, 52, 'Switch', { size: 16, color: C.ink2 });
        label(svg, 150, 400, 'Battery', { size: 16, color: C.ink2 });
        label(svg, 690, 220, 'LED', { size: 16, color: C.ink2, anchor: 'start' });
        label(svg, 400, 392, 'Current flow', { size: 15, color: C.flux });
        const meter = readout(controls, 'Current');
        meter.set('20 mA');
        let closed = true;
        toggle(controls, {
          label: 'Switch',
          on: true,
          labels: ['Open', 'Closed'],
          onChange: (v) => {
            closed = v;
            g.to(lever, { rotation: v ? 0 : -34, svgOrigin: '330 90', duration: 0.45, ease: v ? 'back.out(2)' : 'power2.out' });
            if (v) g.fromTo(spark, { opacity: 0.9 }, { opacity: 0, duration: 0.5, delay: 0.3 });
            sp.to(v ? 0.12 : 0);
            meter.set(v ? '20 mA' : '0 mA');
            setCaption(v ? 'Closed loop: charges flow from + through the LED back to minus.' : 'Open switch: the loop is broken, so the flow stops everywhere at once.');
          },
        });
        let lit = 1;
        const stop = loop((t, dt) => {
          sp.tick(dt);
          lit += ((closed ? 1 : 0) - lit) * Math.min(1, dt * 8);
          lamp.set(lit * 0.92);
        });
        return () => {
          stop();
          f.stop();
        };
      },
    },
    {
      title: 'Voltage',
      caption: 'Voltage is the push. Higher water pushes harder, just like more volts.',
      build({ svg, controls, setCaption, tl }) {
        paint(svg);
        // ----- water side -----
        const water = group(svg, { opacity: 0 });
        label(water, 145, 56, 'Height = push', { size: 18, color: C.signal });
        el('path', { d: 'M226 280 L298 280', stroke: '#2e4b55', 'stroke-width': 18, 'stroke-linecap': 'round', fill: 'none' }, water);
        el('path', { d: 'M226 280 L298 280', stroke: '#4d7280', 'stroke-width': 4, opacity: 0.6, fill: 'none', transform: 'translate(0 -5)' }, water);
        const tankBack = el('rect', { x: 60, y: 90, width: 166, height: 214, rx: 10, fill: '#0b2026', stroke: '#3f6c78', 'stroke-width': 2 }, water);
        void tankBack;
        const waterRect = el('rect', { x: 64, y: 110, width: 158, height: 190, rx: 6, fill: 'url(#el-water)' }, water);
        const surf = el('rect', { x: 64, y: 110, width: 158, height: 4, rx: 2, fill: '#c9f3ff', opacity: 0.8 }, water);
        el('rect', { x: 70, y: 96, width: 8, height: 200, rx: 4, fill: '#fff', opacity: 0.1 }, water);
        el('ellipse', { cx: 330, cy: 410, rx: 60, ry: 10, fill: '#1a5f93', opacity: 0.5 }, water);
        // water wheel
        const wheel = group(water);
        el('circle', { cx: 340, cy: 336, r: 42, fill: 'none', stroke: '#c7a06a', 'stroke-width': 5 }, wheel);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          el('line', { x1: 340, y1: 336, x2: 340 + Math.cos(a) * 50, y2: 336 + Math.sin(a) * 50, stroke: '#e0b57a', 'stroke-width': 5, 'stroke-linecap': 'round' }, wheel);
        }
        el('circle', { cx: 340, cy: 336, r: 8, fill: 'url(#el-steel)' }, water);
        const streamLayer = group(water);
        const streamPath = el('path', { d: 'M228 280 L296 280 Q302 281 302 292 L302 404', fill: 'none', stroke: 'none' }, svg);
        const ws = flow(streamLayer, streamPath, { count: 16, color: '#8fe6ff', r: 4.5, speed: 0.4 });
        // ----- circuit side -----
        const circ = group(svg, { opacity: 0 });
        label(circ, 615, 56, 'Voltage = push', { size: 18, color: C.copperHi });
        wire(circ, 'M520 129 L520 100 L710 100 L710 190', { color: C.copper, width: 6 });
        wire(circ, 'M710 262 L710 360 L520 360 L520 330', { color: C.copper, width: 6 });
        const cDots = group(circ);
        const cPath = el('path', { d: 'M520 129 L520 100 L710 100 L710 360 L520 360 L520 330', fill: 'none', stroke: 'none' }, svg);
        const cf = flow(cDots, cPath, { count: 18, color: C.flux, r: 4.5, speed: 0.2 });
        const bat = cell(circ, 520, 140, 190, { plus: '5 V', minus: '0 V' });
        // motor with a fan
        el('circle', { cx: 710, cy: 226, r: 40, fill: '#1b2429', stroke: '#6f7c84', 'stroke-width': 2 }, circ);
        el('circle', { cx: 710, cy: 226, r: 33, fill: '#0e1418' }, circ);
        const fan = group(circ);
        for (let i = 0; i < 3; i++) el('path', { d: 'M710 226 Q722 206 710 196 Q700 206 710 226 Z', fill: C.copperHi, opacity: 0.9, transform: `rotate(${i * 120} 710 226)` }, fan);
        el('circle', { cx: 710, cy: 226, r: 6, fill: 'url(#el-steel)' }, circ);
        label(circ, 658, 226, 'Motor', { size: 14, color: C.ink2, anchor: 'end' });
        const t = tl();
        t.to(water, { opacity: 1, duration: 0.8 }).to(circ, { opacity: 1, duration: 0.8 }, '+=0.9');
        let k = 1;
        let shown = 1;
        let bucket = '';
        const vRead = readout(controls, 'Push');
        const iRead = readout(controls, 'Current');
        const sl = slider(controls, {
          label: 'Voltage',
          min: 0,
          max: 5,
          step: 0.5,
          value: 5,
          format: (v) => `${v.toFixed(1)} V`,
          onInput: (v) => {
            k = v / 5;
            bat.plusTxt.textContent = `${v.toFixed(1)} V`;
            vRead.set(`${v.toFixed(1)} V`);
            iRead.set(`${Math.round(v * 4)} mA`);
            const b = v === 0 ? 'zero' : v >= 4.5 ? 'high' : 'mid';
            if (b !== bucket) {
              bucket = b;
              setCaption(b === 'zero' ? '0 V means no push at all, so nothing flows and nothing spins.' : b === 'high' ? 'Full push: strong flow, fast spin. 5 V is the Arduino level.' : 'Less push means less flow. The wheel and the motor slow down.');
            }
          },
        });
        sl.set(5);
        let ang = 0;
        const stop = loop((time, dt) => {
          shown += (k - shown) * Math.min(1, dt * 4);
          const hgt = 190 * shown;
          waterRect.setAttribute('y', 300 - hgt);
          waterRect.setAttribute('height', Math.max(hgt, 0.01));
          surf.setAttribute('y', 300 - hgt);
          surf.setAttribute('opacity', shown > 0.02 ? 0.8 : 0);
          ws.setSpeed(shown > 0.02 ? 0.12 + shown * 0.5 : 0.0015);
          ws.show(shown > 0.02);
          cf.setSpeed(Math.max(0.0015, shown * 0.24));
          ang = (ang + dt * shown * 260) % 360;
          wheel.setAttribute('transform', `rotate(${ang} 340 336)`);
          fan.setAttribute('transform', `rotate(${ang * 2.2} 710 226)`);
        });
        return () => {
          stop();
          ws.stop();
          cf.stop();
        };
      },
    },
    {
      title: 'Ground',
      caption: 'GND is 0 V. Every part sends its current back home through it.',
      build({ svg, controls, setCaption, tl, gsap: g }) {
        paint(svg);
        const ard = board(svg, 40, 120, 140, 220, [{ text: 'ARDUINO', size: 14 }]);
        void ard;
        // pin headers
        [[170, '5V', C.wire5v], [300, 'GND', C.ink2]].forEach(([y, n, c]) => {
          label(svg, 150, y, n, { size: 14, color: c, anchor: 'end' });
          el('rect', { x: 160, y: y - 8, width: 16, height: 16, rx: 2, fill: '#0b0f12', stroke: '#4b5359' }, svg);
        });
        const xs = [340, 500, 660];
        wire(svg, 'M176 170 L230 170 L230 110 L700 110', { color: C.wire5v, width: 6 });
        xs.forEach((x) => wire(svg, `M${x} 110 L${x} 370`, { color: C.copper, width: 5 }));
        wire(svg, 'M230 370 L700 370', { color: '#5b626c', width: 7 });
        const stub = wire(svg, 'M176 300 L230 300 L230 370', { color: '#5b626c', width: 7 });
        const dots = group(svg);
        const flows = xs.map((x, i) => {
          const p = el('path', { d: `M176 170 L230 170 L230 110 L${x} 110 L${x} 370 L230 370 L230 300 L176 300`, fill: 'none', stroke: 'none' }, svg);
          return flow(dots, p, { count: 14, color: C.flux, r: 4, speed: 0.09 + i * 0.005 });
        });
        const easers = flows.map((f) => speedEaser(f, 0.09));
        const l1 = led(svg, 340, 232, 'red');
        const l2 = led(svg, 660, 232, 'green');
        // buzzer
        el('circle', { cx: 500, cy: 236, r: 36, fill: '#151a1e', stroke: '#59636b', 'stroke-width': 2 }, svg);
        el('circle', { cx: 500, cy: 236, r: 25, fill: 'none', stroke: '#2e363c', 'stroke-width': 3 }, svg);
        el('circle', { cx: 500, cy: 236, r: 6, fill: '#05080a' }, svg);
        el('path', { d: 'M478 214 A30 30 0 0 1 512 204', fill: 'none', stroke: '#fff', 'stroke-width': 2.5, opacity: 0.18, 'stroke-linecap': 'round' }, svg);
        const waves = group(svg, { opacity: 0 });
        [0, 1].forEach((i) => el('path', { d: `M${548 + i * 12} ${212 - i * 6} Q${560 + i * 16} 236 ${548 + i * 12} ${260 + i * 6}`, fill: 'none', stroke: C.signal, 'stroke-width': 3, 'stroke-linecap': 'round' }, waves));
        label(svg, 372, 232, 'LED', { size: 14, color: C.ink2, anchor: 'start' });
        label(svg, 540, 292, 'Buzzer', { size: 14, color: C.ink2, anchor: 'start' });
        label(svg, 692, 232, 'LED', { size: 14, color: C.ink2, anchor: 'start' });
        // 0 V chips
        const chips = group(svg);
        xs.forEach((x) => {
          box(chips, x + 10, 328, 42, 22, { fill: '#1b2328', stroke: '#6b7680', r: 11, sw: 1 });
          label(chips, x + 31, 339, '0 V', { size: 12, color: C.ink, font: 'JetBrains Mono', weight: 600 });
        });
        label(svg, 742, 110, '5 V', { size: 16, color: C.wire5v });
        label(svg, 742, 370, 'GND', { size: 16, color: C.ink });
        label(svg, 742, 392, 'shared', { size: 12, color: C.ink3 });
        const cut = group(svg, { opacity: 0 });
        el('line', { x1: 192, y1: 286, x2: 214, y2: 314, stroke: C.alert, 'stroke-width': 5, 'stroke-linecap': 'round' }, cut);
        el('line', { x1: 214, y1: 286, x2: 192, y2: 314, stroke: C.alert, 'stroke-width': 5, 'stroke-linecap': 'round' }, cut);
        const pulse = tl({ repeat: -1, yoyo: true });
        pulse.to(chips, { opacity: 0.45, duration: 0.9, ease: 'sine.inOut' });
        let ok = true;
        let lvl = 1;
        toggle(controls, {
          label: 'GND wire',
          on: true,
          labels: ['Missing', 'Connected'],
          onChange: (v) => {
            ok = v;
            g.to(stub, { opacity: v ? 1 : 0.12, duration: 0.4 });
            g.to(cut, { opacity: v ? 0 : 1, duration: 0.3 });
            easers.forEach((e) => e.to(v ? 0.09 : 0));
            setCaption(v ? 'Connected: every part shares the same GND path back to the board.' : 'No GND wire means no way back, so nothing works at all.');
          },
        });
        const stop = loop((t, dt) => {
          easers.forEach((e) => e.tick(dt));
          lvl += ((ok ? 1 : 0) - lvl) * Math.min(1, dt * 8);
          l1.set(lvl * 0.9);
          l2.set(lvl * 0.9);
          waves.setAttribute('opacity', lvl * (0.55 + 0.45 * Math.sin(t * 14)));
        });
        return () => {
          stop();
          flows.forEach((f) => f.stop());
        };
      },
    },
    {
      title: 'Short circuit',
      caption: 'A short is a wire straight from + to minus. Add one and watch.',
      build({ svg, controls, setCaption, gsap: g }) {
        paint(svg);
        wire(svg, 'M140 129 L140 90 L680 90 L680 370 L140 370 L140 330', { color: C.copper, width: 6 });
        const glowW = el('path', { d: 'M290 90 L290 370', stroke: '#ff7a2a', 'stroke-width': 22, opacity: 0, filter: 'url(#glow)', 'stroke-linecap': 'round' }, svg);
        const shortW = el('path', { d: 'M290 90 L290 370', stroke: C.copper, 'stroke-width': 6, 'stroke-linecap': 'round', 'stroke-dasharray': 280, 'stroke-dashoffset': 280, fill: 'none' }, svg);
        const joints = [90, 370].map((y) => el('circle', { cx: 290, cy: y, r: 7, fill: C.copperHi, opacity: 0 }, svg));
        const dots = group(svg);
        const mainP = el('path', { d: 'M140 129 L140 90 L680 90 L680 370 L140 370 L140 330', fill: 'none', stroke: 'none' }, svg);
        const shortP = el('path', { d: 'M140 129 L140 90 L290 90 L290 370 L140 370 L140 330', fill: 'none', stroke: 'none' }, svg);
        const mf = flow(dots, mainP, { count: 22, color: C.flux, r: 4.5, speed: 0.1 });
        const sf = flow(dots, shortP, { count: 18, color: '#fff1b8', r: 4.5, speed: 0.6 });
        sf.show(false);
        const me = speedEaser(mf, 0.1);
        const heatHalo = el('circle', { cx: 140, cy: 235, r: 80, fill: C.alert, opacity: 0, filter: 'url(#soft)' }, svg);
        cell(svg, 140, 140, 190);
        resistor(svg, 480, 90, 0.6);
        const lamp = led(svg, 680, 225, 'red');
        label(svg, 480, 56, 'Resistor', { size: 15, color: C.ink2 });
        label(svg, 720, 225, 'LED', { size: 15, color: C.ink2, anchor: 'start' });
        const warn = label(svg, 290, 56, 'SHORT', { size: 18, color: C.alert, weight: 800 });
        warn.setAttribute('opacity', 0);
        const easy = label(svg, 312, 230, 'Easy path', { size: 15, color: C.copperHi, anchor: 'start', opacity: 0 });
        const sparks = group(svg);
        const sparkLines = Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2;
          return el('line', { x1: 290 + Math.cos(a) * 10, y1: 90 + Math.sin(a) * 10, x2: 290 + Math.cos(a) * 22, y2: 90 + Math.sin(a) * 22, stroke: C.yellow, 'stroke-width': 2.5, 'stroke-linecap': 'round', opacity: 0 }, sparks);
        });
        const meter = readout(controls, 'Current');
        let shorted = false;
        let heat = 0;
        let lit = 1;
        toggle(controls, {
          label: 'Short wire',
          on: false,
          labels: ['None', 'Connected'],
          onChange: (v) => {
            shorted = v;
            g.to(shortW, { attr: { 'stroke-dashoffset': v ? 0 : 280 }, duration: 0.6, ease: 'power2.inOut' });
            joints.forEach((j) => g.to(j, { opacity: v ? 1 : 0, duration: 0.3, delay: v ? 0.5 : 0 }));
            g.to([warn, easy], { opacity: v ? 1 : 0, duration: 0.4, delay: v ? 0.5 : 0 });
            sf.show(v);
            me.to(v ? 0 : 0.1);
            setCaption(v ? 'The short is an easy path: huge current, a hot wire, a dark LED.' : 'Normal path: the resistor and LED keep the current small and safe.');
          },
        });
        const stop = loop((t, dt) => {
          me.tick(dt);
          heat = shorted ? Math.min(1, heat + dt * 0.45) : Math.max(0, heat - dt * 0.6);
          lit += ((shorted ? 0 : 1) - lit) * Math.min(1, dt * 6);
          lamp.set(lit * 0.9);
          sf.setSpeed(0.5 + heat * 0.9);
          const col = heat < 0.5 ? mix('#e8925a', '#ff5a1f', heat * 2) : mix('#ff5a1f', '#fff2c4', (heat - 0.5) * 2);
          shortW.setAttribute('stroke', col);
          glowW.setAttribute('opacity', heat * 0.7);
          heatHalo.setAttribute('opacity', heat * 0.35);
          sparkLines.forEach((s) => s.setAttribute('opacity', heat > 0.3 && Math.random() < 0.35 ? 1 : 0));
          meter.set(shorted ? `${Math.round(20 + heat * 2980)} mA` : '14 mA');
        });
        return () => {
          stop();
          mf.stop();
          sf.stop();
        };
      },
    },
    {
      title: 'HIGH and LOW',
      caption: 'A digital pin has only two states: HIGH is 5 V, LOW is 0 V.',
      build({ svg, controls, setCaption }) {
        paint(svg);
        const brd = board(svg, 40, 90, 170, 100, [{ text: 'ARDUINO', size: 13 }, { text: 'PIN 13', size: 15, color: C.ink }, { text: 'LOW', size: 18, color: C.ink3 }]);
        wire(svg, 'M125 190 L125 385', { color: C.copper, width: 6 });
        const dots = group(svg);
        const p = el('path', { d: 'M125 190 L125 385', fill: 'none', stroke: 'none' }, svg);
        const f = flow(dots, p, { count: 8, color: C.flux, r: 4, speed: 0.4 });
        f.show(false);
        const lamp = led(svg, 125, 290, 'red');
        box(svg, 85, 385, 80, 30, { fill: '#2a2f35', stroke: '#5b616b', r: 8 });
        label(svg, 125, 400, 'GND', { size: 14 });
        // scope
        el('rect', { x: 330, y: 80, width: 440, height: 240, rx: 12, fill: 'url(#el-scope)', stroke: C.line, 'stroke-width': 1.5 }, svg);
        for (let x = 374; x < 770; x += 44) el('line', { x1: x, y1: 84, x2: x, y2: 316, stroke: C.line2, 'stroke-width': 1 }, svg);
        for (let y = 120; y < 320; y += 40) el('line', { x1: 334, y1: y, x2: 766, y2: y, stroke: C.line2, 'stroke-width': 1 }, svg);
        const HI = 130;
        const LO = 290;
        label(svg, 320, HI, 'HIGH 5 V', { size: 14, color: C.flux, anchor: 'end' });
        label(svg, 320, LO, 'LOW 0 V', { size: 14, color: C.ink3, anchor: 'end' });
        label(svg, 550, 345, 'Time', { size: 14, color: C.ink3 });
        el('path', { d: 'M580 345 L640 345 M632 339 L640 345 L632 351', fill: 'none', stroke: C.ink3, 'stroke-width': 2, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
        const traceGlow = el('path', { d: '', fill: 'none', stroke: C.flux, 'stroke-width': 8, opacity: 0.18, 'clip-path': 'url(#el-scope-clip)' }, svg);
        const trace = el('path', { d: '', fill: 'none', stroke: C.flux, 'stroke-width': 3, 'stroke-linejoin': 'round', 'clip-path': 'url(#el-scope-clip)' }, svg);
        const head = el('circle', { cx: 766, cy: LO, r: 6, fill: C.flux, filter: 'url(#glow)' }, svg);
        const N = 220;
        const samples = new Array(N).fill(0);
        let state = false;
        let auto = false;
        let acc = 0;
        let blinkAcc = 0;
        const volts = readout(controls, 'Pin 13');
        volts.set('0 V');
        const pinT = toggle(controls, {
          label: 'Pin 13',
          on: false,
          labels: ['LOW', 'HIGH'],
          onChange: (v) => {
            state = v;
            brd.txt[2].textContent = v ? 'HIGH' : 'LOW';
            brd.txt[2].setAttribute('fill', v ? C.flux : C.ink3);
            volts.set(v ? '5 V' : '0 V');
            f.show(v);
            lamp.set(v ? 0.92 : 0);
            if (!auto) setCaption(v ? 'HIGH: the pin gives 5 V and the LED turns on.' : 'LOW: the pin gives 0 V and the LED turns off.');
          },
        });
        toggle(controls, {
          label: 'Auto blink',
          on: false,
          labels: ['Off', 'On'],
          onChange: (v) => {
            auto = v;
            blinkAcc = 0;
            setCaption(v ? 'Auto blink: HIGH, LOW, HIGH, LOW. That shape is a square wave.' : 'Your turn: flip the pin yourself and draw the wave.');
          },
        });
        const stop = loop((t, dt) => {
          if (auto) {
            blinkAcc += dt;
            if (blinkAcc >= 0.5) {
              blinkAcc = 0;
              pinT.set(!state);
            }
          }
          acc += dt;
          while (acc >= 0.02) {
            acc -= 0.02;
            samples.shift();
            samples.push(state ? 1 : 0);
          }
          const yOf = (v) => (v ? HI : LO);
          let d = `M334 ${yOf(samples[0])}`;
          for (let i = 1; i < N; i++) {
            const x = 334 + (i / (N - 1)) * 432;
            d += ` L${x.toFixed(1)} ${yOf(samples[i - 1])} L${x.toFixed(1)} ${yOf(samples[i])}`;
          }
          trace.setAttribute('d', d);
          traceGlow.setAttribute('d', d);
          head.setAttribute('cy', yOf(samples[N - 1]));
        });
        return () => {
          stop();
          f.stop();
        };
      },
    },
    {
      title: 'Analog',
      caption: 'An analog pin reads any voltage from 0 to 5 V as 0 to 1023.',
      build({ svg, controls, setCaption, tl }) {
        paint(svg);
        // potentiometer
        el('circle', { cx: 150, cy: 214, r: 80, fill: '#000', opacity: 0.4, filter: 'url(#soft)' }, svg);
        [110, 150, 190].forEach((x, i) => {
          el('rect', { x: x - 4, y: 280, width: 8, height: 52, rx: 2, fill: 'url(#el-steel)' }, svg);
          label(svg, x, 352, ['5V', 'A0', 'GND'][i], { size: 13, color: i === 1 ? C.signal : C.ink2 });
        });
        el('circle', { cx: 150, cy: 210, r: 74, fill: '#1d6e8f', stroke: '#47b4d8', 'stroke-width': 2 }, svg);
        el('circle', { cx: 150, cy: 210, r: 62, fill: 'none', stroke: '#0d3b4d', 'stroke-width': 6, 'stroke-dasharray': '2 8' }, svg);
        const arc = el('path', { d: '', fill: 'none', stroke: C.signal, 'stroke-width': 5, 'stroke-linecap': 'round', filter: 'url(#glow)' }, svg);
        const knob = group(svg);
        el('circle', { cx: 150, cy: 210, r: 44, fill: '#26323a', stroke: '#8fa3ad', 'stroke-width': 2 }, knob);
        el('circle', { cx: 150, cy: 210, r: 34, fill: '#1a2329' }, knob);
        el('rect', { x: 146, y: 170, width: 8, height: 30, rx: 4, fill: C.ink }, knob);
        el('path', { d: 'M124 192 A34 34 0 0 1 152 176', fill: 'none', stroke: '#fff', 'stroke-width': 3, opacity: 0.2, 'stroke-linecap': 'round' }, knob);
        label(svg, 150, 110, 'Knob', { size: 16, color: C.ink2 });
        // scales
        const top = 90;
        const bot = 370;
        const H = bot - top;
        label(svg, 330, 62, 'Voltage', { size: 16, color: C.copperHi });
        label(svg, 520, 62, 'Number', { size: 16, color: C.flux });
        box(svg, 318, top, 24, H, { fill: '#0a1716', stroke: C.line, r: 12 });
        box(svg, 508, top, 24, H, { fill: '#0a1716', stroke: C.line, r: 12 });
        const vFill = el('rect', { x: 321, y: bot, width: 18, height: 0, rx: 9, fill: C.copper }, svg);
        const nFill = el('rect', { x: 511, y: bot, width: 18, height: 0, rx: 9, fill: C.flux, opacity: 0.85 }, svg);
        for (let i = 0; i <= 5; i++) {
          const y = bot - (i / 5) * H;
          el('line', { x1: 308, y1: y, x2: 316, y2: y, stroke: C.ink3, 'stroke-width': 2 }, svg);
          label(svg, 302, y, `${i} V`, { size: 13, color: C.ink2, anchor: 'end', font: 'JetBrains Mono', weight: 500 });
        }
        [0, 256, 512, 768, 1023].forEach((n) => {
          const y = bot - (n / 1023) * H;
          el('line', { x1: 534, y1: y, x2: 542, y2: y, stroke: C.ink3, 'stroke-width': 2 }, svg);
          label(svg, 548, y, String(n), { size: 13, color: C.ink2, anchor: 'start', font: 'JetBrains Mono', weight: 500 });
        });
        const link = el('line', { x1: 342, y1: bot, x2: 508, y2: bot, stroke: C.signal, 'stroke-width': 2, 'stroke-dasharray': '6 6' }, svg);
        const mV = el('circle', { cx: 330, cy: bot, r: 9, fill: C.copperHi, filter: 'url(#glow)' }, svg);
        const mN = el('circle', { cx: 520, cy: bot, r: 9, fill: C.flux, filter: 'url(#glow)' }, svg);
        const readAs = label(svg, 425, bot - 16, 'read as', { size: 13, color: C.signal });
        // big number panel
        box(svg, 612, 150, 160, 140, { fill: C.panel, stroke: C.line, r: 12 });
        label(svg, 692, 178, 'analogRead(A0)', { size: 13, color: C.ink3, font: 'JetBrains Mono', weight: 500 });
        const big = label(svg, 692, 226, '0', { size: 44, color: C.flux, weight: 800 });
        const vTxt = label(svg, 692, 268, '0.00 V', { size: 16, color: C.copperHi, font: 'JetBrains Mono', weight: 500 });
        let bucket = 'low';
        let driving = false;
        let demo;
        const apply = (n) => {
          const k = n / 1023;
          const v = k * 5;
          const y = bot - k * H;
          knob.setAttribute('transform', `rotate(${-135 + 270 * k} 150 210)`);
          const a0 = (-135 - 90) * (Math.PI / 180);
          const a1 = (-135 + 270 * k - 90) * (Math.PI / 180);
          const large = 270 * k > 180 ? 1 : 0;
          arc.setAttribute('d', k > 0.003 ? `M${150 + 62 * Math.cos(a0)} ${210 + 62 * Math.sin(a0)} A62 62 0 ${large} 1 ${150 + 62 * Math.cos(a1)} ${210 + 62 * Math.sin(a1)}` : '');
          vFill.setAttribute('y', y);
          vFill.setAttribute('height', bot - y);
          nFill.setAttribute('y', y);
          nFill.setAttribute('height', bot - y);
          [mV, mN].forEach((m) => m.setAttribute('cy', y));
          link.setAttribute('y1', y);
          link.setAttribute('y2', y);
          readAs.setAttribute('y', y - 16);
          big.textContent = String(n);
          vTxt.textContent = `${v.toFixed(2)} V`;
          const b = n <= 5 ? 'low' : n >= 1018 ? 'high' : 'mid';
          if (b !== bucket) {
            bucket = b;
            setCaption(b === 'low' ? '0 V reads as 0, the very bottom of the range.' : b === 'high' ? '5 V reads as 1023, the very top of the range.' : 'Any voltage in between gives a number in between. Not just 0 or 1.');
          }
        };
        const sl = slider(controls, {
          label: 'Turn the knob',
          min: 0,
          max: 1023,
          step: 1,
          value: 0,
          format: (v) => `${(v * 5 / 1023).toFixed(2)} V`,
          onInput: (v) => {
            apply(v);
            if (!driving && demo) demo.kill();
          },
        });
        const drive = (v) => {
          driving = true;
          sl.set(Math.round(v));
          driving = false;
        };
        drive(0);
        const st = { v: 0 };
        demo = tl({ delay: 0.6 });
        demo.to(st, { v: 1023, duration: 2.2, ease: 'power1.inOut', onUpdate: () => drive(st.v) })
          .to(st, { v: 512, duration: 1.4, ease: 'power2.inOut', onUpdate: () => drive(st.v) }, '+=0.5');
      },
    },
    {
      title: 'PWM',
      caption: 'PWM flicks a ~ pin on and off fast. More ON time looks brighter.',
      build({ svg, controls, setCaption }) {
        paint(svg);
        board(svg, 40, 90, 170, 100, [{ text: 'ARDUINO', size: 13 }, { text: 'PIN ~9', size: 16, color: C.ink }, { text: 'PWM', size: 15, color: C.flux }]);
        wire(svg, 'M125 190 L125 385', { color: C.copper, width: 6 });
        const lamp = led(svg, 125, 290, 'yellow');
        box(svg, 85, 385, 80, 30, { fill: '#2a2f35', stroke: '#5b616b', r: 8 });
        label(svg, 125, 400, 'GND', { size: 14 });
        el('rect', { x: 330, y: 80, width: 440, height: 240, rx: 12, fill: 'url(#el-scope)', stroke: C.line, 'stroke-width': 1.5 }, svg);
        for (let x = 374; x < 770; x += 44) el('line', { x1: x, y1: 84, x2: x, y2: 316, stroke: C.line2, 'stroke-width': 1 }, svg);
        const HI = 120;
        const LO = 280;
        label(svg, 320, HI, '5 V', { size: 14, color: C.flux, anchor: 'end' });
        label(svg, 320, LO, '0 V', { size: 14, color: C.ink3, anchor: 'end' });
        const traceGlow = el('path', { d: '', fill: 'none', stroke: C.flux, 'stroke-width': 8, opacity: 0.18, 'clip-path': 'url(#el-scope-clip)' }, svg);
        const trace = el('path', { d: '', fill: 'none', stroke: C.flux, 'stroke-width': 3, 'stroke-linejoin': 'round', 'clip-path': 'url(#el-scope-clip)' }, svg);
        const avg = el('line', { x1: 334, y1: LO, x2: 766, y2: LO, stroke: C.yellow, 'stroke-width': 2, 'stroke-dasharray': '8 6' }, svg);
        el('line', { x1: 470, y1: 382, x2: 506, y2: 382, stroke: C.yellow, 'stroke-width': 2, 'stroke-dasharray': '8 6' }, svg);
        label(svg, 516, 382, 'Average level', { size: 13, color: C.yellow, anchor: 'start' });
        const code = label(svg, 550, 345, 'analogWrite(9, 64)', { size: 16, color: C.flux, font: 'JetBrains Mono', weight: 600 });
        const duty = readout(controls, 'ON time');
        const avR = readout(controls, 'Average');
        let d = 0.25;
        let bucket = 'mid';
        slider(controls, {
          label: 'Value',
          min: 0,
          max: 255,
          step: 1,
          value: 64,
          onInput: (v) => {
            d = v / 255;
            code.textContent = `analogWrite(9, ${v})`;
            duty.set(`${Math.round(d * 100)} %`);
            avR.set(`${(d * 5).toFixed(2)} V`);
            lamp.set(d);
            const y = LO - d * (LO - HI);
            avg.setAttribute('y1', y);
            avg.setAttribute('y2', y);
            const b = v === 0 ? 'off' : v === 255 ? 'on' : 'mid';
            if (b !== bucket) {
              bucket = b;
              setCaption(b === 'off' ? '0 means always OFF, so the LED stays dark.' : b === 'on' ? '255 means always ON: full 5 V, full brightness.' : 'The pin blinks about 490 times a second. Your eye sees the average.');
            }
          },
        }).set(64);
        const P = 88;
        const stop = loop((t) => {
          const phase = (t * 40) % P;
          const on = P * d;
          let path = '';
          for (let k = -1; k < 7; k++) {
            const x0 = 334 + k * P - phase;
            path += `${k === -1 ? 'M' : 'L'}${x0.toFixed(1)} ${LO} L${x0.toFixed(1)} ${HI} L${(x0 + on).toFixed(1)} ${HI} L${(x0 + on).toFixed(1)} ${LO} `;
          }
          if (d === 0) path = `M334 ${LO} L766 ${LO}`;
          if (d === 1) path = `M334 ${HI} L766 ${HI}`;
          trace.setAttribute('d', path);
          traceGlow.setAttribute('d', path);
        });
        return () => stop();
      },
    },
  ],
};

