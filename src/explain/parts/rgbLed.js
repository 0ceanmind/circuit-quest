// RGB LED (common cathode): three chips in one dome, colour mixing, recipes, PWM brightness.
import { el, group, label, box, loop, slider, button, readout, C } from '../kit.js';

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
const hex2 = (v) => Math.round(clamp(v, 0, 255)).toString(16).padStart(2, '0');
const rgbHex = (r, g, b) => `#${hex2(r)}${hex2(g)}${hex2(b)}`;
function hexRgb(h) {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mix(a, b, k) {
  const A = hexRgb(a);
  const B = hexRgb(b);
  return rgbHex(...A.map((v, i) => v + (B[i] - v) * k));
}

function ownDefs(svg) {
  return el('defs', {}, svg);
}

// Name the colour the eye sees for an r,g,b mix (0..255 each)
function colourName(r, g, b) {
  const hi = Math.max(r, g, b);
  if (hi < 12) return 'Off';
  const t = hi * 0.5;
  const R = r > t;
  const G = g > t;
  const B = b > t;
  if (R && G && B) return 'White';
  if (R && G) return 'Yellow';
  if (R && B) return 'Purple';
  if (G && B) return 'Cyan';
  if (R) return g > hi * 0.22 && b < hi * 0.22 ? 'Orange' : b > hi * 0.22 && g < hi * 0.22 ? 'Pink' : 'Red';
  if (G) return 'Green';
  return 'Blue';
}

// RGB LED drawing centred on x,y. Legs in Tinkercad order: Red, Cathode (longest), Blue, Green.
function rgbDome(parent, svgRoot, x, y, { scale = 1 } = {}) {
  const g = group(parent, { transform: `translate(${x} ${y}) scale(${scale})` });
  const halo = el('circle', { cx: 0, cy: -34, r: 86, fill: '#000', opacity: 0, filter: 'url(#soft)' }, g);
  const legX = [-30, -10, 10, 30];
  const legEnd = [172, 210, 172, 172];
  const legs = legX.map((lx, i) => {
    const ln = el('line', { x1: lx, y1: 50, x2: lx, y2: legEnd[i], stroke: '#aab2b6', 'stroke-width': 5, 'stroke-linecap': 'round' }, g);
    el('line', { x1: lx - 1.2, y1: 52, x2: lx - 1.2, y2: legEnd[i] - 2, stroke: '#f2f5f6', 'stroke-width': 1.1, opacity: 0.6 }, g);
    return ln;
  });
  const domeD = 'M-50 44 L-50 -40 A50 50 0 0 1 50 -40 L50 44 Z';
  const dome = el('path', { d: domeD, fill: '#18242a', stroke: '#c9dde0', 'stroke-width': 1.5, 'stroke-opacity': 0.4 }, g);
  // lead frame posts inside the dome
  legX.forEach((lx) => el('rect', { x: lx - 3, y: 4, width: 6, height: 42, rx: 1, fill: '#9aa3a8', opacity: 0.45 }, g));
  el('path', { d: 'M-20 6 L-20 -12 L-24 -18 L18 -18 L14 -12 L0 -12 L0 6 Z', fill: '#8c969b', opacity: 0.55 }, g);
  const dieX = [-16, -4, 8];
  const dieCol = ['#ff3030', '#30ff60', '#3070ff'];
  const dies = dieX.map((dx, i) => el('rect', { x: dx - 4, y: -27, width: 8, height: 7, rx: 1, fill: mix(dieCol[i], '#101010', 0.7) }, g));
  const cores = dieX.map((dx, i) => el('circle', { cx: dx, cy: -24, r: 7, fill: dieCol[i], opacity: 0, filter: 'url(#glow)' }, g));
  // bond wires from each chip to its own leg post (R, B, G)
  const wires = [
    el('path', { d: 'M-16 -27 Q-30 -36 -30 4', fill: 'none', stroke: '#e1e5e7', 'stroke-width': 1, opacity: 0.7 }, g),
    el('path', { d: 'M-4 -27 Q22 -44 30 4', fill: 'none', stroke: '#e1e5e7', 'stroke-width': 1, opacity: 0.7 }, g),
    el('path', { d: 'M8 -27 Q14 -34 10 4', fill: 'none', stroke: '#e1e5e7', 'stroke-width': 1, opacity: 0.7 }, g),
  ];
  const id = `rgb-glass-${++uid}`;
  const lg = el('linearGradient', { id, x1: 0, y1: 0, x2: 1, y2: 0 }, ownDefs(svgRoot));
  el('stop', { offset: '0%', 'stop-color': '#ffffff', 'stop-opacity': 0.3 }, lg);
  el('stop', { offset: '45%', 'stop-color': '#ffffff', 'stop-opacity': 0.05 }, lg);
  el('stop', { offset: '100%', 'stop-color': '#000000', 'stop-opacity': 0.35 }, lg);
  el('path', { d: domeD, fill: `url(#${id})` }, g);
  el('path', { d: 'M-36 34 L-36 -38 A36 36 0 0 1 -14 -72', fill: 'none', stroke: '#ffffff', 'stroke-width': 5, 'stroke-linecap': 'round', opacity: 0.28 }, g);
  el('path', { d: 'M-54 38 L54 38 Q56 38 56 40 L56 50 Q56 52 54 52 L-54 52 Q-56 52 -56 50 L-56 40 Q-56 38 -54 38 Z', fill: '#26343a', stroke: '#c9dde0', 'stroke-width': 1, 'stroke-opacity': 0.35 }, g);
  return {
    g,
    legs,
    wires,
    dieCenter: (i) => ({ x: x + dieX[i] * scale, y: y - 24 * scale }),
    legTip: (i) => ({ x: x + legX[i] * scale, y: y + legEnd[i] * scale }),
    set(r, gg, b) {
      const vals = [r, gg, b];
      const hi = Math.max(r, gg, b) / 255;
      const col = rgbHex(r, gg, b);
      const bright = hi > 0 ? rgbHex((r / hi), (gg / hi), (b / hi)) : '#000000';
      halo.setAttribute('fill', bright);
      halo.setAttribute('opacity', hi * 0.85);
      dome.setAttribute('fill', mix('#18242a', bright, hi * 0.75));
      vals.forEach((v, i) => {
        dies[i].setAttribute('fill', mix(mix(dieCol[i], '#101010', 0.7), '#ffffff', v / 255));
        cores[i].setAttribute('opacity', (v / 255) * 0.9);
      });
      return col;
    },
  };
}

function callout(parent, { lx, ly, tx, ty, text, sub, anchor = 'start', color = C.ink, subColor = C.ink2, opacity = 0 }) {
  const g = group(parent, { opacity });
  const sx = anchor === 'end' ? lx + 10 : anchor === 'start' ? lx - 10 : lx;
  const sy = anchor === 'middle' ? ly + 12 : ly + (sub ? 12 : 0);
  el('line', { x1: sx, y1: sy, x2: tx, y2: ty, stroke: C.ink3, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, g);
  el('circle', { cx: tx, cy: ty, r: 4, fill: color, filter: 'url(#glow)' }, g);
  label(g, lx, ly, text, { size: 17, color, anchor });
  if (sub) label(g, lx, ly + 24, sub, { size: 14, color: subColor, anchor });
  return g;
}

export default {
  id: 'rgbLed',
  title: 'RGB LED',
  tagline: 'Three lights in one',
  chapters: [
    {
      title: 'Three in one',
      caption: 'Inside one dome sit three tiny LEDs: red, green and blue.',
      build({ svg, setCaption, tl, cleanup }) {
        const led = rgbDome(svg, svg, 400, 165, { scale: 1.1 });
        led.g.setAttribute('opacity', 0);
        const chips = [
          callout(svg, { lx: 250, ly: 110, ...xy(led.dieCenter(0)), text: 'Red chip', anchor: 'end', color: '#ff6b6b' }),
          callout(svg, { lx: 400, ly: 30, ...xy(led.dieCenter(1)), text: 'Green chip', anchor: 'middle', color: C.green }),
          callout(svg, { lx: 550, ly: 110, ...xy(led.dieCenter(2)), text: 'Blue chip', anchor: 'start', color: '#6fa2ff' }),
        ];
        const names = ['R', 'K', 'B', 'G'];
        const cols = ['#ff6b6b', C.ink, '#6fa2ff', C.green];
        const legLbl = group(svg, { opacity: 0 });
        names.forEach((n, i) => {
          const p = led.legTip(i);
          label(legLbl, p.x, p.y + 18, n, { size: 15, color: cols[i] });
        });
        const kTip = led.legTip(1);
        const kCall = callout(svg, { lx: 270, ly: 372, tx: kTip.x, ty: kTip.y - 8, text: 'Longest leg', sub: 'Shared GND (-)', anchor: 'end', subColor: C.flux });
        const state = { r: 0, g: 0, b: 0 };
        let mode = 'intro';
        const t = tl({ delay: 0.2 });
        t.to(led.g, { opacity: 1, duration: 0.8 });
        ['r', 'g', 'b'].forEach((k, i) => {
          t.to(state, { [k]: 255, duration: 0.5 }, '+=0.3')
            .to(chips[i], { opacity: 1, duration: 0.4 }, '<')
            .to(state, { [k]: 0, duration: 0.4 }, '+=0.6');
        });
        t.to(legLbl, { opacity: 1, duration: 0.5 }, '+=0.2')
          .call(() => setCaption('The longest leg is the common cathode. All three chips share it to GND.'))
          .to(kCall, { opacity: 1, duration: 0.5 })
          .call(() => {
            led.legs[1].setAttribute('stroke', C.flux);
            mode = 'cycle';
            setCaption('Each colour leg gets its own pin and resistor. Mix them for any colour.');
          }, null, '+=1.2');
        cleanup(() => t.kill());
        const stop = loop((time) => {
          if (mode === 'cycle') {
            const h = time * 0.6;
            state.r = 127 + 127 * Math.sin(h);
            state.g = 127 + 127 * Math.sin(h + 2.09);
            state.b = 127 + 127 * Math.sin(h + 4.19);
          }
          led.set(state.r, state.g, state.b);
        });
        cleanup(stop);
      },
    },
    {
      title: 'Mix colours',
      caption: 'Slide red, green and blue from 0 to 255. Watch the colours mix.',
      build({ svg, controls, setCaption: rawCaption }) {
        const setCaption = captioner(rawCaption);
        const led = rgbDome(svg, svg, 170, 175, { scale: 0.95 });
        ['R', 'K', 'B', 'G'].forEach((n, i) => {
          const p = led.legTip(i);
          label(svg, p.x, p.y + 16, n, { size: 13, color: C.ink3 });
        });
        const venn = group(svg, { style: 'isolation: isolate' });
        const circ = [
          { cx: 450, cy: 150, fill: '#ff1f1f', n: 'Red', lx: 410, ly: 110 },
          { cx: 540, cy: 150, fill: '#1fff3f', n: 'Green', lx: 580, ly: 110 },
          { cx: 495, cy: 228, fill: '#1f4fff', n: 'Blue', lx: 495, ly: 280 },
        ].map((o) => {
          el('circle', { cx: o.cx, cy: o.cy, r: 78, fill: 'none', stroke: C.line, 'stroke-width': 1.5, 'stroke-dasharray': '5 5' }, svg);
          return el('circle', { cx: o.cx, cy: o.cy, r: 78, fill: o.fill, opacity: 0, style: 'mix-blend-mode: screen' }, venn);
        });
        const tags = [
          label(svg, 384, 70, 'Red', { size: 14, color: '#ff6b6b' }),
          label(svg, 606, 70, 'Green', { size: 14, color: C.green }),
          label(svg, 495, 320, 'Blue', { size: 14, color: '#6fa2ff' }),
        ];
        const name = label(svg, 495, 354, 'Red', { size: 24, color: C.ink });
        const pins = label(svg, 495, 398, '', { size: 13, color: C.ink2, font: 'JetBrains Mono', weight: 400 });
        const val = { r: 255, g: 0, b: 0 };
        const meter = readout(controls, 'Colour');
        const apply = () => {
          const { r, g, b } = val;
          led.set(r, g, b);
          [r, g, b].forEach((v, i) => {
            circ[i].setAttribute('opacity', v / 255);
            tags[i].setAttribute('opacity', 0.35 + (v / 255) * 0.65);
          });
          const n = colourName(r, g, b);
          name.textContent = n;
          const hi = Math.max(r, g, b);
          name.setAttribute('fill', hi > 12 ? mix(rgbHex(r * 255 / hi, g * 255 / hi, b * 255 / hi), '#ffffff', 0.15) : C.ink3);
          pins.textContent = `pin 9 = ${r}   pin 10 = ${g}   pin 11 = ${b}`;
          meter.set(n);
          if (n === 'Yellow') setCaption('Red + Green = Yellow. Light adds up, unlike paint.');
          else if (n === 'Purple') setCaption('Red + Blue = Purple.');
          else if (n === 'Cyan') setCaption('Green + Blue = Cyan.');
          else if (n === 'White') setCaption('All three at full: white light.');
          else if (n === 'Off') setCaption('All at 0: the LED is off.');
          else setCaption('Try adding green to the red.');
        };
        const mk = (key, nm) => slider(controls, { label: nm, min: 0, max: 255, step: 1, value: val[key], onInput: (v) => { val[key] = v; apply(); } });
        mk('r', 'Red');
        mk('g', 'Green');
        mk('b', 'Blue');
        apply();
        setCaption.live();
      },
    },
    {
      title: 'Recipes',
      caption: 'Two colours at once make a new one. Watch the recipes.',
      build({ svg, controls, setCaption, gsap, cleanup }) {
        const src = [
          { y: 120, c: '#ff3b3b', n: 'Red' },
          { y: 225, c: '#2bff5a', n: 'Green' },
          { y: 330, c: '#3b78ff', n: 'Blue' },
        ];
        const led = rgbDome(svg, svg, 620, 190, { scale: 0.8 });
        const beams = src.map((s) => {
          const d = `M150 ${s.y} C330 ${s.y} 420 172 572 172`;
          el('path', { d, fill: 'none', stroke: C.line2, 'stroke-width': 10, 'stroke-linecap': 'round' }, svg);
          const glow = el('path', { d, fill: 'none', stroke: s.c, 'stroke-width': 12, 'stroke-linecap': 'round', opacity: 0, filter: 'url(#glow)' }, svg);
          const dash = el('path', { d, fill: 'none', stroke: '#ffffff', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-dasharray': '10 22', opacity: 0 }, svg);
          return { glow, dash };
        });
        const chips = src.map((s) => {
          const h = el('circle', { cx: 112, cy: s.y, r: 40, fill: s.c, opacity: 0, filter: 'url(#soft)' }, svg);
          box(svg, 92, s.y - 20, 40, 40, { fill: '#121a1d', stroke: s.c, r: 8, sw: 2 });
          const core = el('rect', { x: 100, y: s.y - 12, width: 24, height: 24, rx: 4, fill: s.c, opacity: 0.15 }, svg);
          label(svg, 112, s.y + 38, s.n, { size: 14, color: C.ink2 });
          return { h, core };
        });
        const eq = label(svg, 400, 44, '', { size: 24, color: C.ink });
        const vals = label(svg, 620, 408, '', { size: 14, color: C.ink2, font: 'JetBrains Mono', weight: 400 });
        const recipes = [
          { n: 'Yellow', on: [1, 1, 0], c: '#ffe14d' },
          { n: 'Purple', on: [1, 0, 1], c: '#d36bff' },
          { n: 'Cyan', on: [0, 1, 1], c: '#5ff3ff' },
          { n: 'White', on: [1, 1, 1], c: '#ffffff' },
        ];
        const st = { r: 0, g: 0, b: 0 };
        const draw = () => {
          led.set(st.r, st.g, st.b);
          [st.r, st.g, st.b].forEach((v, i) => {
            const k = v / 255;
            beams[i].glow.setAttribute('opacity', k * 0.85);
            beams[i].dash.setAttribute('opacity', k * 0.7);
            chips[i].h.setAttribute('opacity', k * 0.7);
            chips[i].core.setAttribute('opacity', 0.15 + k * 0.85);
          });
          vals.textContent = `R ${Math.round(st.r)}  G ${Math.round(st.g)}  B ${Math.round(st.b)}`;
        };
        const setEq = (rc) => {
          eq.textContent = '';
          const parts = src.filter((_, i) => rc.on[i]);
          parts.forEach((p, i) => {
            if (i) el('tspan', { fill: C.ink3 }, eq).textContent = '  +  ';
            el('tspan', { fill: p.c }, eq).textContent = p.n;
          });
          el('tspan', { fill: C.ink3 }, eq).textContent = '  =  ';
          el('tspan', { fill: rc.c }, eq).textContent = rc.n;
        };
        let idx = 0;
        let timer = 0;
        const show = (i) => {
          idx = i;
          timer = 0;
          const rc = recipes[i];
          setEq(rc);
          gsap.to(st, { r: rc.on[0] * 255, g: rc.on[1] * 255, b: rc.on[2] * 255, duration: 0.7, ease: 'power2.inOut', onUpdate: draw, overwrite: true });
          const words = src.filter((_, k) => rc.on[k]).map((p) => p.n).join(' + ');
          setCaption(`${words} = ${rc.n}. Each chip glows at full power.`);
        };
        cleanup(() => gsap.killTweensOf(st));
        recipes.forEach((rc, i) => button(controls, rc.n, () => show(i)));
        draw();
        show(0);
        const stop = loop((t, dt) => {
          beams.forEach((b) => b.dash.setAttribute('stroke-dashoffset', -t * 70));
          timer += dt;
          if (timer > 3.4) show((idx + 1) % recipes.length);
        });
        cleanup(stop);
      },
    },
    {
      title: 'PWM brightness',
      caption: 'analogWrite() flicks the pin on and off very fast. More ON time looks brighter.',
      build({ svg, controls, setCaption: rawCaption, cleanup }) {
        const setCaption = captioner(rawCaption);
        const X0 = 100;
        const X1 = 730;
        const HI = 96;
        const LO = 186;
        const PER = 105;
        box(svg, 60, 66, 700, 150, { fill: C.panel, stroke: C.line2, r: 12 });
        label(svg, 70, 46, 'Pin 9 signal', { size: 15, color: C.ink2, anchor: 'start' });
        label(svg, 86, HI, '5 V', { size: 12, color: C.ink3, anchor: 'end' });
        label(svg, 86, LO, '0 V', { size: 12, color: C.ink3, anchor: 'end' });
        const cid = `pwm-clip-${++uid}`;
        const cp = el('clipPath', { id: cid }, ownDefs(svg));
        el('rect', { x: X0, y: 70, width: X1 - X0, height: 142 }, cp);
        const clipG = group(svg, { 'clip-path': `url(#${cid})` });
        el('line', { x1: X0, y1: LO, x2: X1, y2: LO, stroke: C.line2, 'stroke-width': 1.5 }, clipG);
        const fillP = el('path', { d: '', fill: C.flux, opacity: 0.1 }, clipG);
        const waveP = el('path', { d: '', fill: 'none', stroke: C.flux, 'stroke-width': 3, 'stroke-linejoin': 'round' }, clipG);
        const avg = el('line', { x1: X0, y1: LO, x2: X1, y2: LO, stroke: C.copperHi, 'stroke-width': 2, 'stroke-dasharray': '7 6' }, svg);
        const avgTag = label(svg, X1 - 4, LO - 12, 'average', { size: 12, color: C.copperHi, anchor: 'end' });
        label(svg, 400, 236, 'Repeats about 490 times a second', { size: 13, color: C.ink3 });
        const duty = label(svg, 230, 296, '', { size: 34, color: C.flux });
        const avgV = label(svg, 230, 338, '', { size: 18, color: C.copperHi });
        const code = label(svg, 230, 388, '', { size: 16, color: C.ink, font: 'JetBrains Mono', weight: 400 });
        const led = rgbDome(svg, svg, 590, 292, { scale: 0.6 });
        let d = 0.5;
        const meter = readout(controls, 'Brightness');
        slider(controls, {
          label: 'analogWrite value',
          min: 0,
          max: 255,
          step: 1,
          value: 128,
          onInput: (v) => {
            d = v / 255;
            duty.textContent = `${Math.round(d * 100)} % ON`;
            avgV.textContent = `Average ${(d * 5).toFixed(1)} V`;
            code.textContent = `analogWrite(9, ${v});`;
            const y = LO - (LO - HI) * d;
            avg.setAttribute('y1', y);
            avg.setAttribute('y2', y);
            avgTag.setAttribute('y', d > 0.85 ? y + 14 : y - 12);
            led.set(v, 0, 0);
            meter.set(`${Math.round(d * 100)} %`);
            if (v === 0) setCaption('0: the pin stays LOW, so the red chip is off.');
            else if (v === 255) setCaption('255: the pin stays HIGH, full brightness.');
            else setCaption('More ON time in each pulse looks brighter to your eye.');
          },
        }).set(128);
        setCaption.live();
        const stop = loop((t) => {
          const off = (t * 45) % PER;
          let s = '';
          let f = '';
          for (let x = X0 - PER - off; x < X1 + PER; x += PER) {
            const xh = x + PER * d;
            s += `M${x} ${LO} L${x} ${HI} L${xh} ${HI} L${xh} ${LO} L${x + PER} ${LO} `;
            if (d > 0) f += `M${x} ${LO} L${x} ${HI} L${xh} ${HI} L${xh} ${LO} Z `;
          }
          waveP.setAttribute('d', s);
          fillP.setAttribute('d', f);
        });
        cleanup(stop);
      },
    },
  ],
};

function xy(p) {
  return { tx: p.x, ty: p.y };
}
