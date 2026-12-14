// Piezo buzzer: the bending crystal disc, pitch, tone() and noTone(), the + and - legs.
import { el, group, label, box, wire, loop, slider, toggle, hold, readout, C } from '../kit.js';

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

function ownDefs(svg) {
  return el('defs', {}, svg);
}

function block(parent, x, y, w, h, title, text, { fill = C.pcb, stroke = '#14a3ae' } = {}) {
  const g = group(parent);
  box(g, x, y, w, h, { fill, stroke, r: 10 });
  label(g, x + w / 2, y + 20, title, { size: 12, color: '#bff4ef' });
  const t = label(g, x + w / 2, y + h - 22, text, { size: 17, color: C.ink });
  return { g, t };
}

function codePanel(parent, x, y, w, lines, { size = 15, lh = 32, title = 'loop()' } = {}) {
  const g = group(parent);
  box(g, x, y, w, lines.length * lh + 46, { fill: '#08130f', stroke: C.line, r: 12 });
  label(g, x + 16, y + 20, title, { size: 12, color: C.ink3, anchor: 'start', font: 'JetBrains Mono', weight: 400 });
  const hl = el('rect', { x: x + 8, y: y + 34, width: w - 16, height: lh - 4, rx: 6, fill: C.flux, opacity: 0.14 }, g);
  const texts = lines.map((s, i) => label(g, x + 18, y + 32 + lh / 2 + i * lh, s, { size, color: C.ink2, anchor: 'start', font: 'JetBrains Mono', weight: 400 }));
  return {
    hl(i) {
      hl.setAttribute('y', y + 34 + i * lh);
      texts.forEach((t, k) => t.setAttribute('fill', k === i ? C.ink : C.ink2));
    },
  };
}

// Face-on buzzer (black can with the sound hole), centred on x,y
function buzzerFace(parent, svgRoot, x, y, r = 60) {
  const id = `bz-face-${++uid}`;
  const rg = el('radialGradient', { id, cx: '40%', cy: '35%', r: '70%' }, ownDefs(svgRoot));
  el('stop', { offset: '0%', 'stop-color': '#3a3d44' }, rg);
  el('stop', { offset: '100%', 'stop-color': '#121316' }, rg);
  const g = group(parent);
  el('circle', { cx: x, cy: y + 6, r, fill: '#000', opacity: 0.35, filter: 'url(#soft)' }, g);
  el('circle', { cx: x, cy: y, r, fill: `url(#${id})`, stroke: '#4a4f58', 'stroke-width': 2 }, g);
  el('circle', { cx: x, cy: y, r: r * 0.36, fill: 'none', stroke: '#2a2c31', 'stroke-width': 5 }, g);
  const inner = el('circle', { cx: x, cy: y, r: r * 0.24, fill: '#050506', stroke: '#5a606a', 'stroke-width': 1.5 }, g);
  el('path', { d: `M${x - r * 0.7} ${y - r * 0.35} A${r * 0.8} ${r * 0.8} 0 0 1 ${x - r * 0.1} ${y - r * 0.78}`, fill: 'none', stroke: '#ffffff', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.18 }, g);
  label(g, x + r * 0.55, y + r * 0.5, '+', { size: r * 0.3, color: '#d8dad6' });
  return { g, inner };
}

export default {
  id: 'buzzer',
  title: 'Piezo buzzer',
  tagline: 'A crystal that clicks into sound',
  chapters: [
    {
      title: 'Crystal disc',
      caption: 'Voltage on: the crystal bends the disc. Voltage off: it springs back.',
      build({ svg, controls, setCaption, cleanup }) {
        const pin = block(svg, 30, 150, 130, 70, 'ARDUINO PIN 8', '5 V');
        block(svg, 30, 300, 130, 70, 'GROUND', 'GND 0 V', { fill: C.wireGnd, stroke: '#5b616b' });
        const CX = 440;
        const BASE = 262;
        const HALF = 180;
        const dy = (x, b) => -b * (1 - ((x - CX) / HALF) ** 2);
        // supports
        [CX - HALF + 6, CX + HALF - 6].forEach((x) => el('path', { d: `M${x - 12} 300 L${x} 271 L${x + 12} 300 Z`, fill: '#3a3f47', stroke: '#565c66' }, svg));
        const pinWire = el('path', { d: '', fill: 'none', stroke: C.copper, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
        const gndWire = el('path', { d: '', fill: 'none', stroke: C.wireGnd, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
        const brass = el('path', { d: '', fill: '#c9a227', stroke: '#f0cf63', 'stroke-width': 1 }, svg);
        const ceramic = el('path', { d: '', fill: '#e7ece9', stroke: '#ffffff', 'stroke-width': 1 }, svg);
        const shine = el('path', { d: '', fill: 'none', stroke: '#ffffff', 'stroke-width': 2, opacity: 0.5 }, svg);
        const waves = group(svg);
        const sw = label(svg, CX, 66, 'Sound waves', { size: 15, color: C.signal, opacity: 0 });
        // callouts
        el('line', { x1: 630, y1: 180, x2: 548, y2: 244, stroke: C.ink3, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, svg);
        label(svg, 640, 180, 'Crystal', { size: 16, color: C.ink, anchor: 'start' });
        label(svg, 640, 202, 'ceramic layer', { size: 13, color: C.ink2, anchor: 'start' });
        el('line', { x1: 630, y1: 330, x2: 600, y2: 270, stroke: C.ink3, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, svg);
        label(svg, 640, 330, 'Brass disc', { size: 16, color: C.ink, anchor: 'start' });
        const strip = (x0, x1, b, top, th) => {
          let up = '';
          let lo = '';
          for (let i = 0; i <= 24; i++) {
            const x = x0 + ((x1 - x0) * i) / 24;
            up += `${i ? 'L' : 'M'}${x.toFixed(1)} ${(top + dy(x, b)).toFixed(1)} `;
          }
          for (let i = 24; i >= 0; i--) {
            const x = x0 + ((x1 - x0) * i) / 24;
            lo += `L${x.toFixed(1)} ${(top + th + dy(x, b)).toFixed(1)} `;
          }
          return up + lo + 'Z';
        };
        let on = true;
        let pos = 0;
        let vel = 0;
        let lastHigh = null;
        const rings = [];
        const stop = loop((t, dt) => {
          const step = Math.min(dt, 0.033);
          const high = on && t % 1.2 < 0.6;
          const target = high ? 26 : 0;
          vel += (-260 * (pos - target) - 9 * vel) * step;
          pos += vel * step;
          brass.setAttribute('d', strip(CX - HALF, CX + HALF, pos, BASE, 8));
          ceramic.setAttribute('d', strip(CX - 115, CX + 115, pos, BASE - 11, 11));
          let s = '';
          for (let i = 0; i <= 12; i++) {
            const x = CX - 100 + (200 * i) / 12;
            s += `${i ? 'L' : 'M'}${x.toFixed(1)} ${(BASE - 8 + dy(x, pos)).toFixed(1)} `;
          }
          shine.setAttribute('d', s);
          const xc = 340;
          pinWire.setAttribute('d', `M160 185 L${xc} 185 L${xc} ${(BASE - 11 + dy(xc, pos)).toFixed(1)}`);
          const xg = 290;
          gndWire.setAttribute('d', `M160 335 L${xg} 335 L${xg} ${(BASE + 8 + dy(xg, pos)).toFixed(1)}`);
          if (high !== lastHigh) {
            lastHigh = high;
            pin.t.textContent = high ? '5 V' : '0 V';
            pin.t.setAttribute('fill', high ? C.flux : C.ink);
            pinWire.setAttribute('stroke', high ? C.copperHi : C.copper);
            if (on) {
              const node = el('path', { d: '', fill: 'none', stroke: C.signal, 'stroke-width': 3, 'stroke-linecap': 'round' }, waves);
              rings.push({ node, r: 30, a: high ? 1 : 0.55 });
            }
          }
          for (let i = rings.length - 1; i >= 0; i--) {
            const w = rings[i];
            w.r += dt * 80;
            const k = 1 - (w.r - 30) / 90;
            if (k <= 0) {
              w.node.remove();
              rings.splice(i, 1);
              continue;
            }
            const cy = BASE - 40 - (w.r - 30) * 0.9;
            w.node.setAttribute('d', `M${CX - w.r} ${cy} A${w.r} ${w.r * 0.4} 0 0 1 ${CX + w.r} ${cy}`);
            w.node.setAttribute('opacity', k * w.a);
          }
          sw.setAttribute('opacity', rings.length ? 0.9 : 0);
        });
        cleanup(stop);
        toggle(controls, {
          label: 'Signal',
          on: true,
          onChange: (v) => {
            on = v;
            setCaption(v ? 'Voltage on: the crystal bends the disc. Voltage off: it springs back.' : 'No signal: the disc rests, so the air is still and silent.');
          },
        });
      },
    },
    {
      title: 'Pitch',
      caption: 'Frequency is how many times a second the disc vibrates. Slide it.',
      build({ svg, controls, setCaption: rawCaption, cleanup }) {
        const setCaption = captioner(rawCaption);
        const BX = 150;
        const BY = 175;
        const cid = `bz-clip-${++uid}`;
        const cp = el('clipPath', { id: cid }, ownDefs(svg));
        el('rect', { x: BX + 66, y: 30, width: 770 - BX - 66, height: 260 }, cp);
        const ringG = group(svg, { 'clip-path': `url(#${cid})` });
        const face = buzzerFace(svg, svg, BX, BY, 62);
        const pitch = label(svg, BX, 270, '', { size: 18, color: C.signal });
        // pin signal scope
        box(svg, 30, 316, 740, 112, { fill: C.panel, stroke: C.line2, r: 12 });
        label(svg, 50, 334, 'Pin 8 signal, 20 ms shown', { size: 12, color: C.ink3, anchor: 'start' });
        label(svg, 86, 356, '5 V', { size: 12, color: C.ink3, anchor: 'end' });
        label(svg, 86, 408, '0 V', { size: 12, color: C.ink3, anchor: 'end' });
        const sq = el('path', { d: '', fill: 'none', stroke: C.flux, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, svg);
        const NR = 26;
        const rings = Array.from({ length: NR }, () => el('path', { d: '', fill: 'none', stroke: C.signal, 'stroke-width': 3, 'stroke-linecap': 'round' }, ringG));
        const fr = readout(controls, 'Period');
        let f = 440;
        let phase = 0;
        let ringOff = 0;
        const norm = () => (f - 100) / 1900;
        slider(controls, {
          label: 'Frequency',
          min: 100,
          max: 2000,
          step: 10,
          value: 440,
          unit: 'Hz',
          onInput: (v) => {
            f = v;
            fr.set(`${(1000 / v).toFixed(2)} ms`);
            pitch.textContent = v < 400 ? 'Low pitch' : v > 1200 ? 'High pitch' : 'Middle pitch';
            if (v < 400) setCaption('Slow vibration: a low, deep pitch.');
            else if (v > 1200) setCaption('Fast vibration: a high, sharp pitch.');
            else setCaption('More vibrations per second means a higher pitch.');
            // square wave over a 20 ms window
            const cycles = v * 0.02;
            const X0 = 100;
            const W = 650;
            const per = W / cycles;
            let d = `M${X0} 408`;
            for (let x = X0; x < X0 + W - 0.01; x += per) {
              const xm = Math.min(x + per / 2, X0 + W);
              const xe = Math.min(x + per, X0 + W);
              d += ` L${x.toFixed(1)} 356 L${xm.toFixed(1)} 356 L${xm.toFixed(1)} 408 L${xe.toFixed(1)} 408`;
            }
            sq.setAttribute('d', d);
          },
        }).set(440);
        setCaption.live();
        const stop = loop((t, dt) => {
          const n = norm();
          const visHz = 1 + n * 7;
          const spacing = 26 + 110 * (1 - n) ** 1.6;
          phase += dt * visHz * Math.PI * 2;
          face.inner.setAttribute('r', 62 * 0.24 + Math.sin(phase) * 3.5);
          ringOff = (ringOff + dt * visHz * spacing) % spacing;
          rings.forEach((node, i) => {
            const r = 70 + i * spacing + ringOff;
            if (r > 700) {
              node.setAttribute('opacity', 0);
              return;
            }
            const a = 0.75;
            const x0 = BX + Math.cos(a) * r;
            const y0 = BY - Math.sin(a) * r;
            const y1 = BY + Math.sin(a) * r;
            node.setAttribute('d', `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r.toFixed(1)} ${r.toFixed(1)} 0 0 1 ${x0.toFixed(1)} ${y1.toFixed(1)}`);
            node.setAttribute('opacity', clamp(1 - (r - 70) / 600, 0, 1) * 0.9);
          });
        });
        cleanup(stop);
      },
    },
    {
      title: 'tone() and noTone()',
      caption: 'tone(8, 1000) starts a 1000 Hz note on pin 8. noTone(8) stops it.',
      build({ svg, controls, setCaption, cleanup }) {
        const code = codePanel(svg, 30, 60, 290, ['tone(8, 1000);', 'delay(500);', 'noTone(8);', 'delay(500);']);
        const BX = 560;
        const BY = 160;
        const ringG = group(svg);
        const halo = el('circle', { cx: BX, cy: BY, r: 90, fill: C.signal, opacity: 0, filter: 'url(#soft)' }, svg);
        buzzerFace(svg, svg, BX, BY, 60);
        const state = label(svg, 175, 266, 'Silent', { size: 20, color: C.ink2 });
        box(svg, 30, 300, 740, 128, { fill: C.panel, stroke: C.line2, r: 12 });
        label(svg, 50, 318, 'Pin 8 over the last 2 seconds', { size: 12, color: C.ink3, anchor: 'start' });
        label(svg, 96, 346, '5 V', { size: 12, color: C.ink3, anchor: 'end' });
        label(svg, 96, 404, '0 V', { size: 12, color: C.ink3, anchor: 'end' });
        const sq = el('path', { d: '', fill: 'none', stroke: C.flux, 'stroke-width': 2, 'stroke-linejoin': 'round' }, svg);
        const meter = readout(controls, 'Pin 8');
        const rings = Array.from({ length: 4 }, () => el('circle', { cx: BX, cy: BY, r: 70, fill: 'none', stroke: C.signal, 'stroke-width': 3, opacity: 0 }, ringG));
        let last = null;
        let ringT = 0;
        const X0 = 110;
        const X1 = 750;
        const HS = 0.02;
        const stop = loop((t, dt) => {
          const ph = t % 1;
          const on = ph < 0.5;
          code.hl(on ? (ph < 0.1 ? 0 : 1) : ph < 0.6 ? 2 : 3);
          if (on !== last) {
            last = on;
            state.textContent = on ? 'Playing 1000 Hz' : 'Silent';
            state.setAttribute('fill', on ? C.signal : C.ink2);
            meter.set(on ? 'tone: 1000 Hz' : 'noTone: 0 V');
            setCaption(on ? 'tone(8, 1000): pin 8 switches on and off 1000 times a second.' : 'noTone(8): pin 8 rests at 0 V. Silence.');
          }
          halo.setAttribute('opacity', on ? 0.35 : 0);
          ringT += dt;
          rings.forEach((c, i) => {
            const k = ((ringT * 0.9 + i / rings.length) % 1);
            c.setAttribute('r', 66 + k * 70);
            c.setAttribute('opacity', on ? (1 - k) * 0.8 : 0);
          });
          // scrolling scope: window [t - 2, t]
          const start = Math.floor((t - 2) / HS) * HS;
          let d = '';
          for (let k = 0; k <= 2 / HS + 1; k++) {
            const tau = start + k * HS;
            const x = X0 + ((tau - (t - 2)) / 2) * (X1 - X0);
            const xc = clamp(x, X0, X1);
            const xn = clamp(x + (HS / 2) * (X1 - X0), X0, X1);
            const toneOn = tau >= 0 && tau % 1 < 0.5;
            const hi = toneOn && Math.round(tau / HS) % 2 === 0;
            const y = hi ? 346 : 404;
            d += `${k ? 'L' : 'M'}${xc.toFixed(1)} ${y} L${xn.toFixed(1)} ${y} `;
          }
          sq.setAttribute('d', d);
        });
        cleanup(stop);
      },
    },
    {
      title: 'Plus and minus',
      caption: 'The longer + leg goes to the Arduino pin. The - leg goes to GND.',
      build({ svg, controls, setCaption, gsap, tl, cleanup }) {
        const id = `bz-side-${++uid}`;
        const lg = el('linearGradient', { id, x1: 0, y1: 0, x2: 1, y2: 0 }, ownDefs(svg));
        el('stop', { offset: '0%', 'stop-color': '#111214' }, lg);
        el('stop', { offset: '35%', 'stop-color': '#3a3d44' }, lg);
        el('stop', { offset: '100%', 'stop-color': '#0d0e10' }, lg);
        const part = group(svg, { opacity: 0 });
        // legs
        el('line', { x1: 375, y1: 236, x2: 375, y2: 330, stroke: '#aab2b6', 'stroke-width': 5, 'stroke-linecap': 'round' }, part);
        el('line', { x1: 425, y1: 236, x2: 425, y2: 365, stroke: '#aab2b6', 'stroke-width': 5, 'stroke-linecap': 'round' }, part);
        // can body
        el('path', { d: 'M320 150 L320 230 A80 22 0 0 0 480 230 L480 150 Z', fill: `url(#${id})`, stroke: '#4a4f58', 'stroke-width': 1.5 }, part);
        el('ellipse', { cx: 400, cy: 150, rx: 80, ry: 22, fill: '#2a2d33', stroke: '#5a606a', 'stroke-width': 1.5 }, part);
        el('ellipse', { cx: 400, cy: 150, rx: 26, ry: 8, fill: 'none', stroke: '#1a1b1e', 'stroke-width': 4 }, part);
        el('ellipse', { cx: 400, cy: 150, rx: 13, ry: 4, fill: '#050506' }, part);
        label(part, 452, 151, '+', { size: 18, color: '#d8dad6' });
        const calls = group(svg, { opacity: 0 });
        el('line', { x1: 250, y1: 300, x2: 371, y2: 300, stroke: C.ink3, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, calls);
        label(calls, 240, 300, 'Shorter leg -', { size: 16, color: C.ink2, anchor: 'end' });
        el('line', { x1: 550, y1: 330, x2: 429, y2: 330, stroke: C.ink3, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, calls);
        label(calls, 560, 330, 'Longer leg +', { size: 16, color: C.flux, anchor: 'start' });
        // wires and blocks
        const pin = block(svg, 630, 110, 130, 70, 'ARDUINO', 'PIN 8');
        block(svg, 40, 368, 130, 68, 'GROUND', 'GND', { fill: C.wireGnd, stroke: '#5b616b' });
        pin.g.setAttribute('opacity', 0);
        const gW = wire(svg, 'M375 330 L375 405 L170 405', { color: '#9aa0a8', width: 5 });
        const pW = wire(svg, 'M425 365 L425 420 L695 420 L695 180', { color: C.copper, width: 5 });
        [gW, pW].forEach((p) => {
          const len = p.getTotalLength();
          p.setAttribute('stroke-dasharray', `${len} ${len}`);
          p.setAttribute('stroke-dashoffset', len);
        });
        const ringG = group(svg);
        const rings = Array.from({ length: 4 }, () => el('path', { d: '', fill: 'none', stroke: C.signal, 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0 }, ringG));
        let ready = false;
        let playing = false;
        const t = tl({ delay: 0.2 });
        t.to(part, { opacity: 1, duration: 0.8 })
          .to(calls, { opacity: 1, duration: 0.6 }, '+=0.3')
          .to(pin.g, { opacity: 1, duration: 0.5 }, '+=0.6')
          .to(gW, { attr: { 'stroke-dashoffset': 0 }, duration: 1 })
          .to(pW, { attr: { 'stroke-dashoffset': 0 }, duration: 1.2 }, '<0.2')
          .call(() => {
            ready = true;
            setCaption('Wired up. Hold the button to play a tone on pin 8.');
          });
        const meter = readout(controls, 'Pin 8');
        meter.set('noTone');
        let rt = 0;
        const stop = loop((tt, dt) => {
          rt += dt;
          rings.forEach((node, i) => {
            const k = (rt * 0.8 + i / rings.length) % 1;
            const r = 30 + k * 130;
            const cy = 140 - k * 40;
            node.setAttribute('d', `M${400 - r} ${cy} A${r} ${r * 0.3} 0 0 1 ${400 + r} ${cy}`);
            node.setAttribute('opacity', playing ? (1 - k) * 0.85 : 0);
          });
        });
        cleanup(stop);
        cleanup(() => gsap.killTweensOf([gW, pW]));
        hold(controls, 'Hold to play', (v) => {
          playing = v && ready;
          meter.set(playing ? 'tone(8, 1000)' : 'noTone');
          if (ready) setCaption(playing ? 'tone(8, 1000): the disc buzzes and you hear a beep.' : 'Released: noTone(8), silence again.');
        });
      },
    },
  ],
};
