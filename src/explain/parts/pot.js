// Potentiometer: knob and track, voltage divider with analogRead, LCD contrast on V0.
import { el, group, label, box, wire, flow, slider, readout, C } from '../kit.js';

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
const rad = (d) => (d * Math.PI) / 180;

function ownDefs(svg) {
  return el('defs', {}, svg);
}

// Pointer position in viewBox units (viewBox 0 0 800 450, default xMidYMid meet)
function toSvg(svg, e) {
  const r = svg.getBoundingClientRect();
  const s = Math.min(r.width / 800, r.height / 450) || 1;
  return { x: (e.clientX - r.left - (r.width - 800 * s) / 2) / s, y: (e.clientY - r.top - (r.height - 450 * s) / 2) / s };
}

// Make a node draggable; fn receives viewBox coordinates while the pointer is down
function draggable(svg, node, fn) {
  node.style.cursor = 'grab';
  node.style.touchAction = 'none';
  let down = false;
  node.addEventListener('pointerdown', (e) => {
    down = true;
    node.setPointerCapture?.(e.pointerId);
    fn(toSvg(svg, e));
  });
  node.addEventListener('pointermove', (e) => {
    if (down) fn(toSvg(svg, e));
  });
  const up = () => {
    down = false;
  };
  node.addEventListener('pointerup', up);
  node.addEventListener('pointercancel', up);
}

function steelGrad(svg) {
  const id = `pot-steel-${++uid}`;
  const g = el('radialGradient', { id, cx: '38%', cy: '35%', r: '70%' }, ownDefs(svg));
  el('stop', { offset: '0%', 'stop-color': '#f1f4f5' }, g);
  el('stop', { offset: '60%', 'stop-color': '#a9b1b5' }, g);
  el('stop', { offset: '100%', 'stop-color': '#5f676b' }, g);
  return `url(#${id})`;
}

function tag(parent, x, y, w, text, { fill = C.wireGnd, stroke = '#5b616b' } = {}) {
  box(parent, x, y, w, 30, { fill, stroke, r: 8 });
  label(parent, x + w / 2, y + 15, text, { size: 13 });
}

export default {
  id: 'pot',
  title: 'Potentiometer',
  tagline: 'The turnable divider',
  chapters: [
    {
      title: 'Knob and track',
      caption: 'Turning the knob slides a wiper along a resistive track. Drag the knob.',
      build({ svg, controls, setCaption: rawCaption }) {
        const setCaption = captioner(rawCaption);
        const CX = 300;
        const CY = 200;
        const R = 110;
        const A0 = 135;
        const SPAN = 270;
        const pt = (a, r = R) => [CX + Math.cos(rad(a)) * r, CY + Math.sin(rad(a)) * r];
        const arcD = (a0, a1, r = R) => {
          const [x0, y0] = pt(a0, r);
          const [x1, y1] = pt(a1, r);
          return `M${x0.toFixed(1)} ${y0.toFixed(1)} A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)}`;
        };
        // legs (behind the body)
        const [t1x, t1y] = pt(A0);
        const [t2x, t2y] = pt(A0 + SPAN);
        const legs = [
          `M${t1x} ${t1y} L250 330 L250 392`,
          `M${CX} ${CY} L${CX} 392`,
          `M${t2x} ${t2y} L350 330 L350 392`,
        ];
        legs.forEach((d) => {
          el('path', { d, fill: 'none', stroke: '#8f989d', 'stroke-width': 7, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
          el('path', { d, fill: 'none', stroke: '#e6eaec', 'stroke-width': 1.5, 'stroke-linejoin': 'round', opacity: 0.55 }, svg);
        });
        label(svg, 250, 414, 'T1', { size: 13, color: C.ink2 });
        label(svg, 300, 414, 'Wiper', { size: 13, color: C.flux });
        label(svg, 350, 414, 'T2', { size: 13, color: C.ink2 });
        // body and track
        const body = el('circle', { cx: CX, cy: CY, r: 150, fill: C.panel2, stroke: C.line, 'stroke-width': 2 }, svg);
        el('circle', { cx: CX, cy: CY, r: 136, fill: 'none', stroke: C.line2, 'stroke-width': 1, 'pointer-events': 'none' }, svg);
        el('path', { d: arcD(A0, A0 + SPAN), fill: 'none', stroke: '#1d1510', 'stroke-width': 26, 'stroke-linecap': 'round', 'pointer-events': 'none' }, svg);
        const segA = el('path', { d: '', fill: 'none', stroke: C.copper, 'stroke-width': 14, 'stroke-linecap': 'round', 'pointer-events': 'none' }, svg);
        const segB = el('path', { d: '', fill: 'none', stroke: C.signal, 'stroke-width': 14, 'stroke-linecap': 'round', opacity: 0.75, 'pointer-events': 'none' }, svg);
        [A0, A0 + SPAN].forEach((a) => {
          const [x, y] = pt(a);
          el('circle', { cx: x, cy: y, r: 9, fill: '#c9ced2', stroke: '#ffffff', 'stroke-width': 1 }, svg);
        });
        // wiper arm and knob
        const arm = group(svg);
        el('line', { x1: CX, y1: CY, x2: CX + R, y2: CY, stroke: '#cfd5d8', 'stroke-width': 7, 'stroke-linecap': 'round' }, arm);
        el('circle', { cx: CX + R, cy: CY, r: 9, fill: C.flux, filter: 'url(#glow)' }, arm);
        el('circle', { cx: CX, cy: CY, r: 40, fill: steelGrad(svg), stroke: '#ffffff', 'stroke-width': 1, 'stroke-opacity': 0.5 }, arm);
        el('rect', { x: CX - 28, y: CY - 4, width: 56, height: 8, rx: 3, fill: '#3a4146' }, arm);
        // right panel: the two halves of the track
        const bar = (y, color) => {
          box(svg, 500, y, 250, 16, { fill: C.panel, stroke: C.line2, r: 8, sw: 1 });
          return el('rect', { x: 500, y, width: 0, height: 16, rx: 8, fill: color }, svg);
        };
        label(svg, 500, 112, 'T1 to wiper', { size: 16, color: C.copperHi, anchor: 'start' });
        const vA = label(svg, 750, 112, '', { size: 16, color: C.ink, anchor: 'end' });
        const bA = bar(130, C.copper);
        label(svg, 500, 202, 'Wiper to T2', { size: 16, color: C.signal, anchor: 'start' });
        const vB = label(svg, 750, 202, '', { size: 16, color: C.ink, anchor: 'end' });
        const bB = bar(220, C.signal);
        label(svg, 500, 292, 'Together: the whole track', { size: 16, color: C.ink2, anchor: 'start' });
        const meter = readout(controls, 'Wiper');
        const apply = (pc) => {
          const p = pc / 100;
          const a = A0 + p * SPAN;
          arm.setAttribute('transform', `rotate(${a} ${CX} ${CY})`);
          segA.setAttribute('d', p > 0.004 ? arcD(A0, a) : '');
          segB.setAttribute('d', p < 0.996 ? arcD(a, A0 + SPAN) : '');
          vA.textContent = `${Math.round(p * 100)} %`;
          vB.textContent = `${100 - Math.round(p * 100)} %`;
          bA.setAttribute('width', 250 * p);
          bB.setAttribute('width', 250 * (1 - p));
          meter.set(`${Math.round(pc)} %`);
          const zone = p < 0.15 ? 0 : p > 0.85 ? 2 : 1;
          setCaption(zone === 0 ? 'Wiper near T1: almost no track between them.' : zone === 2 ? 'Wiper near T2: now most of the track is on the T1 side.' : 'The wiper splits the track in two. Together they are always the whole track.');
        };
        const s = slider(controls, { label: 'Turn the knob', min: 0, max: 100, step: 1, value: 35, unit: '%', onInput: apply });
        s.set(35);
        setCaption.live();
        draggable(svg, body, ({ x, y }) => setAngle(x, y));
        draggable(svg, arm, ({ x, y }) => setAngle(x, y));
        function setAngle(x, y) {
          const ang = ((Math.atan2(y - CY, x - CX) * 180) / Math.PI + 360) % 360;
          let rel = (ang - A0 + 360) % 360;
          if (rel > SPAN) rel = rel > SPAN + 45 ? 0 : SPAN;
          s.set(Math.round((rel / SPAN) * 100));
        }
      },
    },
    {
      title: 'Voltage divider',
      caption: '5 V on one end, GND on the other. The wiper picks a voltage in between.',
      build({ svg, controls, setCaption: rawCaption, cleanup }) {
        const setCaption = captioner(rawCaption);
        const TOP = 110;
        const BOT = 350;
        const SX = 356;
        box(svg, 150, 64, 120, 42, { fill: '#5a1d22', stroke: C.wire5v, r: 10 });
        label(svg, 210, 85, '5 V', { size: 18 });
        box(svg, 150, 364, 120, 42, { fill: C.wireGnd, stroke: '#5b616b', r: 10 });
        label(svg, 210, 385, 'GND 0 V', { size: 16 });
        const path = wire(svg, `M270 85 L${SX} 85 L${SX} ${BOT + 35} L270 ${BOT + 35}`, { color: C.copper, width: 5 });
        const gid = `pot-track-${++uid}`;
        const lg = el('linearGradient', { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 }, ownDefs(svg));
        el('stop', { offset: '0%', 'stop-color': C.wire5v }, lg);
        el('stop', { offset: '50%', 'stop-color': C.copper }, lg);
        el('stop', { offset: '100%', 'stop-color': '#2a3036' }, lg);
        const strip = el('rect', { x: SX - 18, y: TOP, width: 36, height: BOT - TOP, rx: 8, fill: `url(#${gid})`, stroke: '#ffffff', 'stroke-opacity': 0.25 }, svg);
        el('rect', { x: SX - 12, y: TOP + 6, width: 5, height: BOT - TOP - 12, rx: 2.5, fill: '#ffffff', opacity: 0.18 }, svg);
        label(svg, SX - 30, TOP + 8, '5 V', { size: 13, color: C.ink3, anchor: 'end' });
        label(svg, SX - 30, BOT - 8, '0 V', { size: 13, color: C.ink3, anchor: 'end' });
        label(svg, SX - 30, (TOP + BOT) / 2, 'Track', { size: 14, color: C.ink2, anchor: 'end' });
        const f = flow(svg, path, { count: 16, color: C.flux, r: 3.5, speed: 0.12 });
        cleanup(() => f.stop());
        // A0 block
        box(svg, 470, 196, 100, 64, { fill: C.pcb, stroke: '#14a3ae', r: 10 });
        label(svg, 520, 216, 'ARDUINO', { size: 12, color: '#bff4ef' });
        label(svg, 520, 240, 'A0', { size: 18 });
        const wWire = el('path', { d: '', fill: 'none', stroke: C.flux, 'stroke-width': 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
        const arrow = el('path', { d: '', fill: C.flux, stroke: '#ffffff', 'stroke-width': 1, filter: 'url(#glow)' }, svg);
        const hit = el('rect', { x: SX - 30, y: TOP - 10, width: 100, height: BOT - TOP + 20, fill: '#ffffff', opacity: 0 }, svg);
        // readouts
        label(svg, 690, 104, 'Wiper voltage', { size: 13, color: C.ink3 });
        const vTxt = label(svg, 690, 142, '', { size: 34, color: C.flux });
        box(svg, 610, 170, 160, 10, { fill: C.panel, stroke: C.line2, r: 5, sw: 1 });
        const vBar = el('rect', { x: 610, y: 170, width: 0, height: 10, rx: 5, fill: C.flux }, svg);
        label(svg, 690, 244, 'analogRead(A0)', { size: 13, color: C.ink3, font: 'JetBrains Mono', weight: 400 });
        const aTxt = label(svg, 690, 282, '', { size: 34, color: C.signal });
        box(svg, 610, 310, 160, 10, { fill: C.panel, stroke: C.line2, r: 5, sw: 1 });
        const aBar = el('rect', { x: 610, y: 310, width: 0, height: 10, rx: 5, fill: C.signal }, svg);
        label(svg, 690, 352, '0 V = 0,  5 V = 1023', { size: 12, color: C.ink3 });
        const meter = readout(controls, 'analogRead');
        const apply = (pc) => {
          const p = pc / 100;
          const y = BOT - p * (BOT - TOP);
          const tip = SX + 20;
          arrow.setAttribute('d', `M${tip} ${y} L${tip + 22} ${y - 12} L${tip + 22} ${y + 12} Z`);
          wWire.setAttribute('d', `M${tip + 22} ${y} L440 ${y} L440 228 L470 228`);
          const v = 5 * p;
          const a = Math.round((v / 5) * 1023);
          vTxt.textContent = `${v.toFixed(2)} V`;
          aTxt.textContent = String(a);
          vBar.setAttribute('width', 160 * p);
          aBar.setAttribute('width', 160 * p);
          meter.set(String(a));
          const z = p > 0.97 ? 2 : p < 0.03 ? 0 : 1;
          setCaption(z === 2 ? 'Wiper at the top: the full 5 V, analogRead gives 1023.' : z === 0 ? 'Wiper at the bottom: 0 V, analogRead gives 0.' : 'In between, the wiper gets a share of the 5 V.');
        };
        const s = slider(controls, { label: 'Wiper position', min: 0, max: 100, step: 1, value: 50, unit: '%', onInput: apply });
        s.set(50);
        setCaption.live();
        draggable(svg, hit, ({ y }) => s.set(Math.round(clamp((BOT - y) / (BOT - TOP), 0, 1) * 100)));
        void strip;
      },
    },
    {
      title: 'LCD contrast',
      caption: 'In this course the wiper feeds V0, the LCD contrast pin. Turn the knob.',
      build({ svg, controls, setCaption: rawCaption }) {
        const setCaption = captioner(rawCaption);
        // LCD module
        box(svg, 150, 34, 500, 186, { fill: '#17643a', stroke: '#2a8a55', r: 10, sw: 2 });
        [[164, 48], [636, 48], [164, 206], [636, 206]].forEach(([x, y]) => el('circle', { cx: x, cy: y, r: 6, fill: '#0b2a18', stroke: '#c9b46a', 'stroke-width': 2 }, svg));
        box(svg, 178, 58, 444, 130, { fill: '#0d0f10', stroke: '#2a2d31', r: 6 });
        const gid = `pot-lcd-${++uid}`;
        const lg = el('linearGradient', { id: gid, x1: 0, y1: 0, x2: 0, y2: 1 }, ownDefs(svg));
        el('stop', { offset: '0%', 'stop-color': '#a6dc57' }, lg);
        el('stop', { offset: '100%', 'stop-color': '#7fbf3c' }, lg);
        box(svg, 192, 72, 416, 102, { fill: `url(#${gid})`, stroke: 'none', r: 3, sw: 0 });
        const rows = ['  Circuit City  ', ' Hello, Arduino '];
        const blocks = [];
        const chars = [];
        rows.forEach((row, ri) => {
          const y = 79 + ri * 46;
          for (let i = 0; i < 16; i++) {
            const x = 201.5 + i * 25;
            blocks.push(el('rect', { x, y, width: 22, height: 40, rx: 1.5, fill: '#17320c', opacity: 0 }, svg));
            if (row[i] !== ' ') chars.push(label(svg, x + 11, y + 21, row[i], { size: 25, color: '#10260a', font: 'JetBrains Mono', weight: 700, opacity: 0 }));
          }
        });
        // header pads, pin 3 is V0
        for (let i = 0; i < 16; i++) el('rect', { x: 222 + i * 14, y: 196, width: 9, height: 12, rx: 2, fill: i === 2 ? C.flux : '#c9b46a' }, svg);
        label(svg, 266, 238, 'V0', { size: 14, color: C.flux, anchor: 'start', weight: 700 });
        // pot with legs pointing up at the LCD
        const PX = 254;
        const PY = 330;
        el('path', { d: `M${PX} 290 L${PX} 208`, fill: 'none', stroke: C.flux, 'stroke-width': 4 }, svg);
        el('path', { d: `M${PX - 26} 290 L${PX - 26} 262 L160 262`, fill: 'none', stroke: '#9aa0a8', 'stroke-width': 4, 'stroke-linejoin': 'round' }, svg);
        el('path', { d: `M${PX + 26} 290 L${PX + 26} 262 L344 262`, fill: 'none', stroke: C.wire5v, 'stroke-width': 4, 'stroke-linejoin': 'round' }, svg);
        tag(svg, 100, 247, 60, 'GND');
        tag(svg, 344, 247, 60, '5 V', { fill: '#5a1d22', stroke: C.wire5v });
        const potBody = el('circle', { cx: PX, cy: PY, r: 44, fill: '#2357b8', stroke: '#5a8be8', 'stroke-width': 2 }, svg);
        el('circle', { cx: PX, cy: PY, r: 44, fill: 'none', stroke: '#ffffff', 'stroke-width': 3, 'stroke-dasharray': '30 250', opacity: 0.25, transform: `rotate(200 ${PX} ${PY})` }, svg);
        const knob = group(svg);
        el('circle', { cx: PX, cy: PY, r: 24, fill: steelGrad(svg), stroke: '#ffffff', 'stroke-opacity': 0.5 }, knob);
        el('rect', { x: PX - 3, y: PY - 22, width: 6, height: 26, rx: 3, fill: '#2b3136' }, knob);
        el('circle', { cx: PX, cy: PY - 34, r: 3.5, fill: C.flux }, knob);
        label(svg, PX - 58, PY + 44, 'Blank', { size: 12, color: C.ink3 });
        label(svg, PX + 58, PY + 44, 'Blocks', { size: 12, color: C.ink3 });
        // readouts
        label(svg, 590, 262, 'Voltage on V0', { size: 13, color: C.ink3 });
        const vTxt = label(svg, 590, 300, '', { size: 34, color: C.flux });
        const st = label(svg, 590, 350, '', { size: 20, color: C.ok });
        const meter = readout(controls, 'Screen');
        let last = null;
        const apply = (pc) => {
          // knob turned fully left = 5 V on V0 (blank), fully right = 0 V (blocks)
          const p = pc / 100;
          const v0 = 5 * (1 - p);
          knob.setAttribute('transform', `rotate(${-135 + p * 270} ${PX} ${PY})`);
          const c = 1 - v0 / 5;
          const blk = clamp((c - 0.72) / 0.2, 0, 1);
          const txt = clamp((c - 0.3) / 0.15, 0, 1);
          blocks.forEach((b) => b.setAttribute('opacity', 0.04 + blk * 0.88));
          chars.forEach((ch) => ch.setAttribute('opacity', txt * (1 - blk * 0.7)));
          vTxt.textContent = `${v0.toFixed(1)} V`;
          const state = txt < 0.25 ? 'Blank screen' : blk > 0.55 ? 'Solid blocks' : txt < 0.8 || blk > 0.25 ? 'Faint text' : 'Readable';
          st.textContent = state;
          st.setAttribute('fill', state === 'Readable' ? C.ok : state === 'Faint text' ? C.yellow : C.alert);
          meter.set(state);
          if (state !== last) {
            last = state;
            if (state === 'Blank screen') setCaption('Too much voltage on V0: the screen looks blank.');
            else if (state === 'Solid blocks') setCaption('V0 near 0 V: every cell turns into a dark block.');
            else if (state === 'Faint text') setCaption('Almost there. Keep turning for crisp text.');
            else setCaption('Just right: the text is sharp and readable.');
          }
        };
        const s = slider(controls, { label: 'Contrast knob', min: 0, max: 100, step: 1, value: 15, unit: '%', onInput: apply });
        s.set(15);
        setCaption.live();
        draggable(svg, potBody, ({ x, y }) => setKnob(x, y));
        draggable(svg, knob, ({ x, y }) => setKnob(x, y));
        function setKnob(x, y) {
          const deg = (Math.atan2(x - PX, PY - y) * 180) / Math.PI;
          s.set(Math.round((clamp(deg, -135, 135) + 135) / 2.7));
        }
      },
    },
  ],
};
