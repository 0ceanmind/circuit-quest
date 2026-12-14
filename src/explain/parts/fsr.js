// Force sensor (FSR) explainer: only the round pad senses; pressing harder lowers its resistance.
import { el, group, label, box, flow, loop, slider, hold, readout, C } from '../kit.js';

// Same model as the Lab 5 simulator: FSR on the 5 V side, 10 kΩ to GND.
const readingFor = (f) => 914 * (1 - Math.exp(-f / 2.5));
const fsrOhms = (f) => {
  const r = readingFor(f);
  return r < 10 ? Infinity : 10000 * (1023 / r - 1);
};
const fmtOhm = (r) => (!isFinite(r) || r > 1e6 ? 'over 1 MΩ' : r >= 1000 ? `${(r / 1000).toFixed(r < 10000 ? 1 : 0)} kΩ` : `${Math.round(r)} Ω`);

function grad(node, id, stops, { x1 = 0, y1 = 0, x2 = 0, y2 = 1 } = {}) {
  const root = node.ownerSVGElement || node;
  if (!root.querySelector('#' + id)) {
    const d = root.querySelector('defs') || el('defs', {}, root);
    const g = el('linearGradient', { id, x1, y1, x2, y2 }, d);
    stops.forEach(([o, c, op = 1]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op }, g));
  }
  return `url(#${id})`;
}

// FSR lying on the desk, seen at an angle. Pad centred at cx, cy; the tail runs to the right.
function fsrDesk(parent, cx, cy, { tail = 300 } = {}) {
  const g = group(parent);
  const shadow = el('ellipse', { cx: cx + tail / 2, cy: cy + 22, rx: tail / 2 + 90, ry: 14, fill: '#000', opacity: 0.35, filter: 'url(#soft)' }, g);
  void shadow;
  // tail strip with two silver traces
  const tx = cx + 58;
  const te = cx + tail;
  el('path', { d: `M${tx} ${cy - 8} L${te} ${cy - 8} L${te} ${cy + 14} L${tx} ${cy + 14} Z`, fill: '#1f2227' }, g);
  el('path', { d: `M${tx} ${cy - 11} L${te} ${cy - 11} L${te} ${cy + 9} L${tx} ${cy + 9} Z`, fill: grad(parent, 'fsrTail', [[0, '#3a3f47'], [1, '#2a2e35']]), stroke: '#50565f', 'stroke-width': 1 }, g);
  el('line', { x1: tx, y1: cy - 4, x2: te, y2: cy - 4, stroke: '#aeb6bf', 'stroke-width': 1.6, opacity: 0.7 }, g);
  el('line', { x1: tx, y1: cy + 3, x2: te, y2: cy + 3, stroke: '#aeb6bf', 'stroke-width': 1.6, opacity: 0.7 }, g);
  // connector and pins
  el('rect', { x: te, y: cy - 15, width: 30, height: 30, rx: 4, fill: grad(parent, 'fsrCrimp', [[0, '#e2e6ea'], [1, '#9aa2aa']]), stroke: '#6f7780' }, g);
  [-6, 6].forEach((dy) => el('rect', { x: te + 30, y: cy + dy - 2.5, width: 28, height: 5, rx: 2, fill: '#d0d5d9' }, g));
  // pad: side wall, top, rings
  el('ellipse', { cx, cy: cy + 7, rx: 80, ry: 30, fill: '#15171a' }, g);
  el('ellipse', { cx, cy, rx: 80, ry: 30, fill: grad(parent, 'fsrPad', [[0, '#3b4048'], [1, '#202328']]), stroke: '#5a606a', 'stroke-width': 1.5 }, g);
  const zone = el('ellipse', { cx, cy, rx: 66, ry: 24, fill: C.flux, opacity: 0.06 }, g);
  [62, 48, 34, 20].forEach((rx) => el('ellipse', { cx, cy, rx, ry: rx * 0.375, fill: 'none', stroke: '#6a717c', 'stroke-width': 1.2, opacity: 0.7 }, g));
  el('ellipse', { cx: cx - 26, cy: cy - 14, rx: 26, ry: 5, fill: '#fff', opacity: 0.12 }, g);
  const ring = el('ellipse', { cx, cy, rx: 70, ry: 26, fill: 'none', stroke: C.flux, 'stroke-width': 2.5, opacity: 0, filter: 'url(#glow)' }, g);
  return { g, zone, ring, tailX: (cx + te) / 2 };
}

// A finger pointing down; its tip is at the group origin.
function finger(parent) {
  const g = group(parent);
  el('path', { d: 'M-27 -190 L-27 -34 Q-27 4 0 4 Q27 4 27 -34 L27 -190 Z', fill: grad(parent, 'skin', [[0, '#c98d70'], [0.45, '#e7b79c'], [1, '#b87b60']], { x2: 1, y2: 0 }), stroke: '#9c6650', 'stroke-width': 1.2 }, g);
  el('path', { d: 'M-15 -40 Q-15 -14 0 -12 Q15 -14 15 -40 L15 -54 Q0 -60 -15 -54 Z', fill: '#f3d6c7', opacity: 0.85 }, g);
  el('path', { d: 'M-14 -100 Q0 -94 14 -100 M-12 -110 Q0 -105 12 -110', stroke: '#9c6650', 'stroke-width': 1.5, fill: 'none', opacity: 0.6 }, g);
  el('rect', { x: -20, y: -186, width: 6, height: 150, rx: 3, fill: '#fff', opacity: 0.14 }, g);
  return g;
}

function pill(parent, cx, cy, text, { fill = C.panel2, stroke = C.line, color = C.ink, w = 78, size = 15 } = {}) {
  const g = group(parent);
  const b = box(g, cx - w / 2, cy - 15, w, 30, { fill, stroke, r: 15 });
  const t = label(g, cx, cy + 1, text, { size, color });
  return { g, b, t };
}

function resistorV(parent, x, y, s = 0.45) {
  const g = group(parent, { transform: `translate(${x} ${y}) rotate(90) scale(${s})` });
  el('path', { d: 'M-62 -20 Q-70 -20 -70 -10 L-70 10 Q-70 20 -62 20 L-46 20 Q-40 14 -34 14 L34 14 Q40 14 46 20 L62 20 Q70 20 70 10 L70 -10 Q70 -20 62 -20 L46 -20 Q40 -14 34 -14 L-34 -14 Q-40 -14 -46 -20 Z', fill: '#dcc59a', stroke: '#b79a68', 'stroke-width': 1.5 }, g);
  [['#6b3f1d', -52, 38], ['#1c1c1c', -30, 28], ['#e07b1f', -14, 28], ['#c9a227', 50, 38]].forEach(([c, bx, h]) => el('rect', { x: bx - 5, y: -h / 2, width: 10, height: h, fill: c }, g));
  el('ellipse', { cx: 0, cy: -9, rx: 54, ry: 3, fill: '#fff', opacity: 0.25 }, g);
  return g;
}

// LED with legs down; set(0..1)
function led(parent, x, y, color = C.red) {
  const g = group(parent, { transform: `translate(${x} ${y})` });
  const halo = el('circle', { cx: 0, cy: -8, r: 50, fill: color, opacity: 0, filter: 'url(#soft)' }, g);
  el('line', { x1: -10, y1: 30, x2: -10, y2: 70, stroke: '#cfd3d6', 'stroke-width': 4 }, g);
  el('line', { x1: 10, y1: 30, x2: 10, y2: 60, stroke: '#cfd3d6', 'stroke-width': 4 }, g);
  const dome = el('path', { d: 'M-22 30 L-22 -10 A22 22 0 0 1 22 -10 L22 30 Z', fill: '#5c1616', stroke: '#ff8f8f', 'stroke-width': 1.5 }, g);
  el('rect', { x: -26, y: 26, width: 52, height: 8, rx: 2, fill: '#4a1212' }, g);
  el('path', { d: 'M-13 18 L-13 -8 A13 13 0 0 1 -2 -21', stroke: '#fff', 'stroke-width': 3, fill: 'none', opacity: 0.3, 'stroke-linecap': 'round' }, g);
  return {
    g,
    set(k) {
      dome.setAttribute('fill', k > 0.5 ? '#ff5a5a' : '#5c1616');
      halo.setAttribute('opacity', k * 0.8);
    },
  };
}

export default {
  id: 'fsr',
  title: 'Force Sensor (FSR)',
  tagline: 'Press harder, fewer ohms',
  chapters: [
    {
      title: 'The pad',
      caption: 'Only the round pad senses force. The long tail just carries the wires.',
      build({ svg, tl, setCaption }) {
        const cx = 230;
        const cy = 262;
        const s = fsrDesk(svg, cx, cy, { tail: 320 });
        label(svg, cx, 328, 'Sensing pad', { size: 17, color: C.flux });
        const tailTag = label(svg, 440, 312, 'Tail: no sensing', { size: 15, color: C.ink3 });
        // ripple rings on the pad
        const ripples = [0, 1].map(() => el('ellipse', { cx, cy, rx: 10, ry: 4, fill: 'none', stroke: C.flux, 'stroke-width': 2, opacity: 0 }, svg));
        const shade = el('ellipse', { cx, cy: cy + 2, rx: 30, ry: 10, fill: '#000', opacity: 0, filter: 'url(#soft)' }, svg);
        const fg = finger(svg);
        fg.setAttribute('transform', `translate(${cx} 150)`);
        // resistance panel
        box(svg, 590, 50, 180, 110, { fill: C.panel, stroke: C.line, r: 14 });
        label(svg, 680, 76, 'Resistance', { size: 15, color: C.ink2 });
        const rTxt = label(svg, 680, 118, 'over 1 MΩ', { size: 26, color: C.copperHi });
        const noTag = label(svg, 540, 176, 'No change', { size: 16, color: C.alert, opacity: 0 });

        const pos = { x: cx, y: 150 };
        const place = () => fg.setAttribute('transform', `translate(${pos.x} ${pos.y})`);
        const t = tl({ repeat: -1, repeatDelay: 0.4, delay: 0.5 });
        t.to(s.zone, { opacity: 0.22, duration: 0.5, yoyo: true, repeat: 1 })
          .to(pos, { y: cy - 2, duration: 0.7, ease: 'power2.in', onUpdate: place })
          .to(shade, { opacity: 0.5, duration: 0.2 }, '<0.5')
          .call(() => {
            rTxt.textContent = '2.5 kΩ';
            rTxt.setAttribute('fill', C.flux);
            setCaption('Press the pad: resistance drops from over 1 MΩ to a few kΩ.');
          })
          .to(s.ring, { opacity: 1, duration: 0.2 }, '<');
        ripples.forEach((r, i) => {
          t.fromTo(r, { attr: { rx: 12, ry: 4.5 }, opacity: 0.9 }, { attr: { rx: 76, ry: 28 }, opacity: 0, duration: 0.9, ease: 'power1.out' }, i ? '<0.3' : '<');
        });
        t.to(pos, { y: 150, duration: 0.6, ease: 'power2.out', onUpdate: place }, '+=0.6')
          .to([shade, s.ring], { opacity: 0, duration: 0.2 }, '<')
          .call(() => {
            rTxt.textContent = 'over 1 MΩ';
            rTxt.setAttribute('fill', C.copperHi);
          }, null, '<')
          .to(pos, { x: 440, duration: 0.8, ease: 'power2.inOut', onUpdate: place })
          .to(pos, { y: cy - 12, duration: 0.6, ease: 'power2.in', onUpdate: place })
          .to(noTag, { opacity: 1, duration: 0.3 })
          .to(tailTag, { attr: { fill: C.alert }, duration: 0.3 }, '<')
          .call(() => setCaption('Press the tail: nothing happens. The tail is not a sensor.'), null, '<')
          .to(pos, { y: 150, duration: 0.6, ease: 'power2.out', onUpdate: place }, '+=1')
          .to(noTag, { opacity: 0, duration: 0.3 }, '<')
          .to(tailTag, { attr: { fill: C.ink3 }, duration: 0.3 }, '<')
          .to(pos, { x: cx, duration: 0.8, ease: 'power2.inOut', onUpdate: place });
      },
    },
    {
      title: 'Press harder',
      caption: 'Drag the force or hold the button. Watch the layers inside the pad.',
      build({ svg, controls, setCaption }) {
        const cx = 210;
        const cy = 300;
        const s = fsrDesk(svg, cx, cy, { tail: 170 });
        const rings = [0, 1, 2].map(() => el('ellipse', { cx, cy, rx: 20, ry: 7, fill: 'none', stroke: C.flux, 'stroke-width': 2, opacity: 0 }, svg));
        const shade = el('ellipse', { cx, cy: cy + 2, rx: 32, ry: 11, fill: '#000', opacity: 0, filter: 'url(#soft)' }, svg);
        const fg = finger(svg);
        label(svg, cx, 368, 'Sensing pad', { size: 15, color: C.flux });
        // cross-section panel
        box(svg, 460, 50, 310, 290, { fill: C.panel, stroke: C.line, r: 14 });
        label(svg, 615, 76, 'Inside the pad', { size: 16, color: C.ink2 });
        const yT = 140;
        const yB = 216;
        label(svg, 482, 118, 'Top film', { size: 13, color: C.ink3, anchor: 'start' });
        el('rect', { x: 480, y: yT, width: 20, height: yB - yT, fill: '#4a4f57' }, svg);
        el('rect', { x: 730, y: yT, width: 20, height: yB - yT, fill: '#4a4f57' }, svg);
        el('rect', { x: 480, y: yB, width: 270, height: 16, rx: 3, fill: '#2b2f36', stroke: '#50565f' }, svg);
        const pads = [];
        for (let x = 508; x <= 722; x += 12) {
          el('rect', { x: x - 3, y: yB - 4, width: 6, height: 5, fill: '#c9a227' }, svg);
          pads.push({ x, dot: el('circle', { cx: x, cy: yB - 3, r: 4, fill: C.flux, opacity: 0, filter: 'url(#glow)' }, svg) });
        }
        const film = el('path', { d: '', fill: 'none', stroke: '#b9c2cc', 'stroke-width': 7, 'stroke-linecap': 'round' }, svg);
        label(svg, 615, 254, 'Bottom film with contacts', { size: 13, color: C.ink3 });
        const rTxt = label(svg, 615, 298, '', { size: 28, color: C.copperHi });

        const fOut = readout(controls, 'Resistance');
        let target = 0;
        let holding = false;
        let force = 0;
        let band = '';
        const sl = slider(controls, { label: 'Force', min: 0, max: 10, step: 0.1, value: 0, unit: 'N', onInput: (v) => (target = v) });
        hold(controls, 'Hold to press', (v) => (holding = v));
        void sl;
        const stop = loop((t, dt) => {
          const goal = holding ? 8 : target;
          force += (goal - force) * Math.min(1, dt * (holding ? 3 : 8));
          if (Math.abs(goal - force) < 0.01) force = goal;
          // finger
          const touch = Math.min(1, force / 0.4);
          fg.setAttribute('transform', `translate(${cx} ${cy - 80 + touch * 76 + force * 0.6})`);
          shade.setAttribute('opacity', touch * 0.5);
          rings.forEach((r, i) => {
            const k = (t * 0.8 + i / 3) % 1;
            r.setAttribute('rx', 20 + k * 56);
            r.setAttribute('ry', 7 + k * 21);
            r.setAttribute('opacity', force > 0.05 ? (1 - k) * Math.min(1, force / 4) : 0);
          });
          s.zone.setAttribute('opacity', 0.06 + Math.min(1, force / 10) * 0.3);
          // film
          const depth = touch * (yB - 4 - yT);
          const Y = yT + depth;
          const w = touch >= 1 ? 4 + force * 9.6 : 0;
          const L = 615 - w;
          const R = 615 + w;
          film.setAttribute('d', `M500 ${yT} C${500 + (L - 500) * 0.5} ${yT} ${L - (L - 500) * 0.35} ${Y} ${L} ${Y} L${R} ${Y} C${R + (730 - R) * 0.35} ${Y} ${730 - (730 - R) * 0.5} ${yT} 730 ${yT}`);
          pads.forEach((p) => p.dot.setAttribute('opacity', w > 0 && p.x >= L - 2 && p.x <= R + 2 ? 0.95 : 0));
          const r = fsrOhms(force);
          rTxt.textContent = `R = ${fmtOhm(r)}`;
          rTxt.setAttribute('fill', isFinite(r) && r < 20000 ? C.flux : C.copperHi);
          fOut.set(fmtOhm(r));
          const b = force < 0.05 ? 'none' : force < 2 ? 'light' : 'hard';
          if (b !== band) {
            band = b;
            setCaption(
              {
                none: 'No press: the films do not touch, so almost no current gets through.',
                light: 'A light touch: a few contacts meet and the resistance drops.',
                hard: 'Press harder: many contacts touch, resistance falls to a few kΩ.',
              }[b]
            );
          }
        });
        return stop;
      },
    },
    {
      title: 'Light an LED',
      caption: 'Lab 5 Task 2: FSR on the 5 V side, 10 kΩ to GND, LED on pin 13.',
      build({ svg, controls, setCaption }) {
        const X = 170;
        const under = group(svg);
        const main = el('path', { d: `M${X} 64 L${X} 376`, stroke: C.copper, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }, under);
        el('path', { d: `M${X} 220 L${X + 56} 220`, stroke: C.ok, 'stroke-width': 5, fill: 'none' }, under);
        const f = flow(under, main, { count: 12, r: 4, speed: 0.05 });
        pill(svg, X, 48, '5 V', { fill: '#3a1215', stroke: C.wire5v });
        pill(svg, X, 392, 'GND', { fill: '#1d2024', stroke: '#6b717b' });
        // FSR seen from above: round pad
        const fsrG = group(svg);
        const glow = el('circle', { cx: X, cy: 140, r: 46, fill: C.flux, opacity: 0, filter: 'url(#soft)' }, fsrG);
        el('circle', { cx: X, cy: 140, r: 34, fill: grad(svg, 'fsrTop', [[0, '#3b4048'], [1, '#202328']]), stroke: '#5a606a', 'stroke-width': 1.5 }, fsrG);
        [26, 18, 10].forEach((r) => el('circle', { cx: X, cy: 140, r, fill: 'none', stroke: '#6a717c', 'stroke-width': 1.2 }, fsrG));
        label(svg, X + 48, 140, 'FSR', { size: 16, color: C.ink, anchor: 'start' });
        resistorV(svg, X, 300, 0.45);
        label(svg, X + 40, 300, '10 kΩ', { size: 16, color: C.ink, anchor: 'start' });
        el('circle', { cx: X, cy: 220, r: 7, fill: C.flux, filter: 'url(#glow)' }, svg);
        pill(svg, X + 86, 220, 'A0', { fill: '#0f2a1d', stroke: C.ok, w: 58 });
        // gauge with threshold
        const gx0 = 300;
        const gx1 = 560;
        const xR = (v) => gx0 + (v / 1023) * (gx1 - gx0);
        const num = label(svg, 430, 176, '', { size: 36, color: C.signal, font: 'JetBrains Mono', weight: 600 });
        box(svg, gx0, 212, gx1 - gx0, 16, { fill: '#0a1917', stroke: C.line, r: 8, sw: 1 });
        const bar = el('rect', { x: gx0 + 2, y: 214, width: 10, height: 12, rx: 6, fill: C.signal }, svg);
        el('line', { x1: xR(500), y1: 204, x2: xR(500), y2: 236, stroke: C.flux, 'stroke-width': 3 }, svg);
        label(svg, xR(500), 252, '500', { size: 13, color: C.flux });
        label(svg, gx0, 252, '0', { size: 12, color: C.ink3, anchor: 'start' });
        label(svg, gx1, 252, '1023', { size: 12, color: C.ink3, anchor: 'end' });
        // LED and code
        const lamp = led(svg, 680, 140);
        label(svg, 680, 236, 'Pin 13', { size: 14, color: C.ink2 });
        const mono = { font: 'JetBrains Mono', weight: 600, anchor: 'start', size: 14 };
        box(svg, 580, 270, 196, 142, { fill: C.panel, stroke: C.line, r: 14 });
        const hiOn = el('rect', { x: 588, y: 316, width: 180, height: 26, rx: 6, fill: C.red, opacity: 0 }, svg);
        const hiOff = el('rect', { x: 588, y: 368, width: 180, height: 26, rx: 6, fill: C.line, opacity: 0 }, svg);
        label(svg, 596, 303, 'if (force_val > 500)', { ...mono, color: C.ink });
        label(svg, 596, 329, '  LED ON', { ...mono, color: C.ink });
        label(svg, 596, 355, 'else', { ...mono, color: C.ink });
        label(svg, 596, 381, '  LED OFF', { ...mono, color: C.ink });

        const aOut = readout(controls, 'force_val');
        let target = 0;
        let holding = false;
        let force = -1;
        let mode = '';
        slider(controls, { label: 'Force', min: 0, max: 10, step: 0.1, value: 0, unit: 'N', onInput: (v) => (target = v) });
        hold(controls, 'Hold to press', (v) => (holding = v));
        const stop = loop((t, dt) => {
          const goal = holding ? 8 : target;
          force = force < 0 ? goal : force + (goal - force) * Math.min(1, dt * (holding ? 3 : 8));
          const reading = Math.round(readingFor(force));
          num.textContent = `${reading}`;
          bar.setAttribute('width', Math.max(10, xR(reading) - gx0 - 2));
          glow.setAttribute('opacity', Math.min(1, force / 6) * 0.7);
          f.setSpeed(0.02 + (reading / 1023) * 0.35);
          aOut.set(`${reading}`);
          const on = reading > 500;
          lamp.set(on ? 1 : 0);
          hiOn.setAttribute('opacity', on ? 0.25 : 0);
          hiOff.setAttribute('opacity', on ? 0 : 0.5);
          const m = reading < 5 ? 'idle' : on ? 'on' : 'low';
          if (m !== mode) {
            mode = m;
            setCaption(
              {
                idle: 'No press: force_val is 0 and the LED is OFF.',
                low: 'Some force, but 500 or below. The LED stays OFF.',
                on: 'Over 500: the sketch switches the LED ON.',
              }[m]
            );
          }
        });
        return () => {
          stop();
          f.stop();
        };
      },
    },
  ],
};
