// Micro servo: what is inside, the three wires, pulse width sets the angle, and holding position.
import { el, group, label, box, wire, flow, loop, slider, hold, readout, C } from '../kit.js';

const RAD = Math.PI / 180;
const BROWN = '#9a6436';
const ORANGE = '#ff9a2e';

function paints(svg) {
  const d = el('defs', {}, svg);
  const add = (tag, id, stops, attrs = {}) => {
    const g = el(tag, { id, ...attrs }, d);
    stops.forEach(([o, c, op = 1]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op }, g));
  };
  add('linearGradient', 'svBody', [['0%', '#3f7fe0'], ['100%', '#1b4796']], { x1: 0, y1: 0, x2: 0, y2: 1 });
  add('linearGradient', 'svMotor', [['0%', '#e4e9ec'], ['45%', '#a7b1b6'], ['100%', '#58626a']], { x1: 0, y1: 0, x2: 0, y2: 1 });
  add('linearGradient', 'svGear', [['0%', '#fff2c4'], ['100%', '#d8b04a']], { x1: 0, y1: 0, x2: 1, y2: 1 });
  add('linearGradient', 'svHorn', [['0%', '#ffffff'], ['100%', '#cfd6da']], { x1: 0, y1: 0, x2: 0, y2: 1 });
  add('radialGradient', 'svChip', [['0%', '#3a4246'], ['100%', '#14191b']], { cx: '35%', cy: '30%', r: '80%' });
  return d;
}

// Gear outline centred on 0,0
function gearPath(r, teeth, depth = 5) {
  const step = (Math.PI * 2) / teeth;
  const pts = [];
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    const P = (ang, rr) => `${(Math.cos(ang) * rr).toFixed(2)} ${(Math.sin(ang) * rr).toFixed(2)}`;
    pts.push(P(a, r - depth), P(a + step * 0.18, r), P(a + step * 0.5, r), P(a + step * 0.68, r - depth));
  }
  return 'M' + pts.join(' L') + ' Z';
}

function gear(parent, cx, cy, r, teeth) {
  const outer = group(parent, { transform: `translate(${cx} ${cy})` });
  const g = group(outer);
  el('path', { d: gearPath(r, teeth, Math.max(3, r * 0.14)), fill: 'url(#svGear)', stroke: '#8a6a1e', 'stroke-width': 1.2 }, g);
  el('circle', { r: r * 0.62, fill: 'none', stroke: '#b8902e', 'stroke-width': 1.2, opacity: 0.7 }, g);
  if (r > 20) for (let k = 0; k < 4; k++) el('circle', { cx: Math.cos(k * Math.PI / 2) * r * 0.4, cy: Math.sin(k * Math.PI / 2) * r * 0.4, r: r * 0.1, fill: '#9c7a26', opacity: 0.8 }, g);
  el('circle', { r: Math.max(3, r * 0.16), fill: '#5b4a1c' }, g);
  return { set(a) { g.setAttribute('transform', `rotate(${a})`); } };
}

// White servo horn pointing right from 0,0 with length len
function horn(parent, len = 95) {
  const g = group(parent);
  el('path', { d: `M0 -10 L${len} -5.5 A5.5 5.5 0 0 1 ${len} 5.5 L0 10 A10 10 0 0 1 0 -10 Z`, fill: 'url(#svHorn)', stroke: '#9aa4a8', 'stroke-width': 1.2 }, g);
  for (let x = 30; x < len; x += 18) el('circle', { cx: x, cy: 0, r: 2.2, fill: '#9aa4a8' }, g);
  el('circle', { r: 6, fill: '#e6ebee', stroke: '#9aa4a8' }, g);
  el('circle', { r: 2.5, fill: '#6b7478' }, g);
  return g;
}

// Top view of the servo body. Shaft at sx, sy.
function servoTop(parent, sx, sy, w = 130, h = 56) {
  const g = group(parent);
  const x0 = sx - 30;
  el('rect', { x: x0 - 16, y: sy - 8, width: w + 32, height: 16, rx: 4, fill: '#2a5fbf', stroke: '#6fa2ff', 'stroke-width': 1 }, g);
  el('circle', { cx: x0 - 8, cy: sy, r: 3.5, fill: '#0b1f40' }, g);
  el('circle', { cx: x0 + w + 8, cy: sy, r: 3.5, fill: '#0b1f40' }, g);
  const y0 = sy - 18;
  el('rect', { x: x0, y: y0, width: w, height: h, rx: 7, fill: 'url(#svBody)', stroke: '#6fa2ff', 'stroke-width': 1.5 }, g);
  el('rect', { x: x0 + 6, y: y0 + 5, width: w - 12, height: 6, rx: 3, fill: '#fff', opacity: 0.18 }, g);
  el('circle', { cx: sx, cy: sy, r: 16, fill: '#24539f', stroke: '#6fa2ff' }, g);
  return g;
}

function protractor(parent, cx, cy, r, { labelR = r + 20, step = 15 } = {}) {
  const g = group(parent);
  el('path', { d: `M${cx + r} ${cy} A${r} ${r} 0 0 0 ${cx - r} ${cy} Z`, fill: C.signal, opacity: 0.06 }, g);
  el('path', { d: `M${cx + r} ${cy} A${r} ${r} 0 0 0 ${cx - r} ${cy}`, fill: 'none', stroke: C.line, 'stroke-width': 2 }, g);
  for (let a = 0; a <= 180; a += step) {
    const big = a % 45 === 0;
    const c = Math.cos(a * RAD);
    const s = Math.sin(a * RAD);
    el('line', { x1: cx + c * (r - (big ? 12 : 6)), y1: cy - s * (r - (big ? 12 : 6)), x2: cx + c * r, y2: cy - s * r, stroke: big ? C.ink2 : C.ink3, 'stroke-width': big ? 2 : 1 }, g);
    if (big) label(g, cx + c * labelR, cy - s * labelR, `${a}°`, { size: 13, color: C.ink3 });
  }
  const sector = el('path', { fill: C.copper, opacity: 0.16 }, g);
  return {
    set(a) {
      const x = cx + r * Math.cos(a * RAD);
      const y = cy - r * Math.sin(a * RAD);
      sector.setAttribute('d', a < 0.5 ? '' : `M${cx} ${cy} L${cx + r} ${cy} A${r} ${r} 0 0 0 ${x} ${y} Z`);
    },
  };
}

export default {
  id: 'servo',
  title: 'Micro servo',
  tagline: 'A motor that goes to an angle',
  chapters: [
    {
      title: 'Inside view',
      caption: 'Inside: a small motor, slowing gears, an arm and a sensor that reports the angle.',
      build({ svg, tl }) {
        paints(svg);
        box(svg, 40, 70, 720, 320, { fill: C.panel, stroke: C.line, r: 26, opacity: 0.55 });
        el('rect', { x: 40, y: 70, width: 720, height: 320, rx: 26, fill: 'none', stroke: C.line, 'stroke-width': 1.5, 'stroke-dasharray': '6 8' }, svg);
        label(svg, 736, 92, 'INSIDE THE CASE', { size: 12, color: C.ink3, anchor: 'end' });

        const parts = [];
        // signal in
        const sIn = group(svg);
        el('path', { d: 'M120 30 L120 148', stroke: ORANGE, 'stroke-width': 4, 'stroke-linecap': 'round' }, sIn);
        el('path', { d: 'M112 146 L120 160 L128 146 Z', fill: ORANGE }, sIn);
        label(sIn, 134, 30, 'Signal in', { size: 14, color: ORANGE, anchor: 'start' });
        parts.push(sIn);
        // chip
        const chip = group(svg);
        const chipGlow = el('rect', { x: 70, y: 162, width: 100, height: 76, rx: 10, fill: C.flux, opacity: 0, filter: 'url(#soft)' }, chip);
        for (let i = 0; i < 5; i++) {
          el('rect', { x: 84 + i * 16, y: 162, width: 6, height: 8, fill: '#c9d0d3' }, chip);
          el('rect', { x: 84 + i * 16, y: 230, width: 6, height: 8, fill: '#c9d0d3' }, chip);
        }
        el('rect', { x: 75, y: 168, width: 90, height: 64, rx: 5, fill: 'url(#svChip)', stroke: '#566064' }, chip);
        el('circle', { cx: 86, cy: 179, r: 3, fill: '#566064' }, chip);
        label(chip, 120, 272, 'Control chip', { size: 15, color: C.ink });
        parts.push(chip);
        const a1 = group(svg);
        el('path', { d: 'M170 200 L206 200', stroke: C.flux, 'stroke-width': 3 }, a1);
        el('path', { d: 'M202 194 L212 200 L202 206 Z', fill: C.flux }, a1);
        parts.push(a1);
        // motor
        const motor = group(svg);
        el('rect', { x: 218, y: 168, width: 100, height: 64, rx: 8, fill: 'url(#svMotor)', stroke: '#4d565c' }, motor);
        const stripes = group(motor);
        const stripeEls = [0, 1, 2, 3].map(() => el('rect', { x: 224, width: 88, height: 3, rx: 1.5, fill: '#4d565c', opacity: 0.5 }, stripes));
        el('ellipse', { cx: 318, cy: 200, rx: 8, ry: 32, fill: '#c3cbcf', stroke: '#4d565c' }, motor);
        el('rect', { x: 324, y: 197, width: 22, height: 6, fill: '#c3cbcf' }, motor);
        label(motor, 268, 272, 'Motor', { size: 15, color: C.ink });
        parts.push(motor);
        // gears
        const gears = group(svg);
        const gP = gear(gears, 350, 200, 12, 8);
        const g2 = gear(gears, 388, 200, 26, 16);
        const g3 = gear(gears, 460, 200, 46, 28);
        label(gears, 410, 272, 'Gears', { size: 15, color: C.ink });
        parts.push(gears);
        // arm on the output gear
        const armG = group(svg);
        const armRot = group(armG);
        horn(armRot, 80);
        label(armG, 460, 100, 'Output arm', { size: 15, color: C.ink });
        parts.push(armG);
        // position sensor
        const pot = group(svg);
        el('path', { d: 'M512 200 L600 200', stroke: C.ink3, 'stroke-width': 2, 'stroke-dasharray': '4 5' }, pot);
        label(pot, 556, 186, 'same shaft', { size: 11, color: C.ink3 });
        el('circle', { cx: 640, cy: 200, r: 38, fill: '#1b3a7a', stroke: '#6fa2ff', 'stroke-width': 1.5 }, pot);
        el('circle', { cx: 640, cy: 200, r: 24, fill: '#d8dde0', stroke: '#8d979c' }, pot);
        const knob = el('line', { x1: 640, y1: 200, x2: 640, y2: 180, stroke: C.alert, 'stroke-width': 4, 'stroke-linecap': 'round' }, pot);
        label(pot, 640, 272, 'Position sensor', { size: 15, color: C.ink });
        parts.push(pot);
        // feedback
        const fb = group(svg);
        const fbPath = wire(fb, 'M678 200 L716 200 L716 330 L120 330 L120 298', { color: C.signal, width: 3 });
        el('path', { d: 'M113 298 L120 286 L127 298 Z', fill: C.signal }, fb);
        label(fb, 380, 350, 'Angle reported back', { size: 14, color: C.signal });
        parts.push(fb);
        const dots = flow(fb, fbPath, { count: 8, color: C.signal, r: 3.5, speed: 0.18 });

        parts.forEach((p) => p.setAttribute('opacity', 0));
        const t = tl();
        t.to(parts, { opacity: 1, duration: 0.5, stagger: 0.45 });

        let prev = -90;
        const stop = loop((time, dt) => {
          const th = -90 + 45 * Math.sin(time * 0.9);
          const speed = Math.abs(th - prev) / Math.max(dt, 0.001);
          prev = th;
          armRot.setAttribute('transform', `translate(460 200) rotate(${th})`);
          g3.set(th);
          g2.set((-th * 46) / 26);
          gP.set((th * 46) / 12);
          const off = ((th * 46) / 12) * 0.25;
          stripeEls.forEach((s, i) => s.setAttribute('y', 172 + ((((off + i * 14) % 56) + 56) % 56)));
          const kn = th + 90;
          knob.setAttribute('x2', 640 + Math.sin(kn * RAD) * 20);
          knob.setAttribute('y2', 200 - Math.cos(kn * RAD) * 20);
          chipGlow.setAttribute('opacity', Math.min(0.7, speed / 60));
        });
        return () => {
          stop();
          dots.stop();
        };
      },
    },
    {
      title: 'Three wires',
      caption: 'Brown is ground, red is 5 V, orange carries the signal from pin 9.',
      build({ svg, tl }) {
        paints(svg);
        box(svg, 40, 110, 170, 230, { fill: C.pcb, stroke: '#14a3ae', r: 12 });
        label(svg, 125, 136, 'ARDUINO', { size: 14, color: '#bff4ef' });
        const ws = [
          { y: 175, c: BROWN, pin: 'GND', name: 'Brown: GND' },
          { y: 225, c: C.wire5v, pin: '5V', name: 'Red: 5 V' },
          { y: 275, c: ORANGE, pin: 'Pin 9', name: 'Orange: signal' },
        ];
        const paths = [];
        const labels = [];
        ws.forEach((w) => {
          el('rect', { x: 200, y: w.y - 7, width: 14, height: 14, rx: 2, fill: '#111', stroke: '#566064' }, svg);
          label(svg, 190, w.y, w.pin, { size: 14, color: C.ink, anchor: 'end' });
          el('path', { d: `M214 ${w.y} L500 ${w.y}`, stroke: w.c, 'stroke-width': 14, opacity: 0.12, 'stroke-linecap': 'round' }, svg);
          const p = el('path', { d: `M214 ${w.y} L500 ${w.y}`, fill: 'none', stroke: w.c, 'stroke-width': 6, 'stroke-linecap': 'round' }, svg);
          p.setAttribute('stroke-dasharray', 286);
          p.setAttribute('stroke-dashoffset', 286);
          paths.push(p);
          labels.push(label(svg, 357, w.y - 18, w.name, { size: 15, color: w.c === BROWN ? '#d6a070' : w.c, opacity: 0 }));
        });
        el('rect', { x: 500, y: 160, width: 30, height: 130, rx: 5, fill: '#1c1f22', stroke: '#566064' }, svg);
        [219, 225, 231].forEach((y, i) => el('path', { d: `M530 ${ws[i].y} C560 ${ws[i].y} 560 ${y} 590 ${y}`, fill: 'none', stroke: ws[i].c, 'stroke-width': 3 }, svg));
        servoTop(svg, 630, 225, 130, 60);
        const armRot = group(svg);
        horn(armRot, 66);
        label(svg, 680, 300, 'Micro servo', { size: 14, color: C.ink2 });

        const sigPath = el('path', { d: 'M214 275 L500 275', fill: 'none', stroke: 'none' }, svg);
        let pulses = null;
        const t = tl();
        paths.forEach((p, i) => {
          t.to(p, { attr: { 'stroke-dashoffset': 0 }, duration: 0.8, ease: 'power2.inOut' }, i === 0 ? '+=0.3' : '+=0.25');
          t.to(labels[i], { opacity: 1, duration: 0.4 }, '<0.4');
        });
        t.call(() => {
          pulses = flow(svg, sigPath, { count: 3, color: '#ffe0b0', r: 5, speed: 0.5 });
        });
        const stop = loop((time) => {
          const a = 90 + 70 * Math.sin(time * 0.8);
          armRot.setAttribute('transform', `translate(630 225) rotate(${-a})`);
        });
        return () => {
          stop();
          if (pulses) pulses.stop();
        };
      },
    },
    {
      title: 'Pulse = angle',
      caption: 'Every 20 ms the Arduino sends one pulse. Its width sets the angle.',
      build({ svg, controls }) {
        paints(svg);
        // 20 ms frame
        box(svg, 40, 40, 460, 140, { fill: C.panel, stroke: C.line, r: 12 });
        label(svg, 60, 60, 'EVERY 20 MS', { size: 12, color: C.ink3, anchor: 'start' });
        el('line', { x1: 60, y1: 150, x2: 494, y2: 150, stroke: C.line2, 'stroke-dasharray': '3 6' }, svg);
        const fGlow = el('polyline', { fill: 'none', stroke: ORANGE, 'stroke-width': 7, opacity: 0.18 }, svg);
        const frame = el('polyline', { fill: 'none', stroke: ORANGE, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, svg);
        el('path', { d: 'M60 160 L60 172 M200 160 L200 172 M60 166 L200 166', stroke: C.ink3, 'stroke-width': 1.5, fill: 'none' }, svg);
        el('rect', { x: 108, y: 158, width: 44, height: 16, fill: C.panel }, svg);
        label(svg, 130, 166, '20 ms', { size: 12, color: C.ink2 });
        const scan = el('line', { y1: 90, y2: 152, stroke: C.ink, 'stroke-width': 1, opacity: 0.35 }, svg);

        // zoom
        box(svg, 40, 195, 460, 150, { fill: C.panel, stroke: C.line, r: 12 });
        label(svg, 60, 213, 'ZOOM: FIRST 3 MS', { size: 12, color: C.ink3, anchor: 'start' });
        const area = el('rect', { x: 60, y: 248, height: 67, fill: ORANGE, opacity: 0.14 }, svg);
        const zGlow = el('polyline', { fill: 'none', stroke: ORANGE, 'stroke-width': 8, opacity: 0.18 }, svg);
        const zoom = el('polyline', { fill: 'none', stroke: ORANGE, 'stroke-width': 3, 'stroke-linejoin': 'round' }, svg);
        const marks = [[130, '0°'], [270, '90°'], [410, '180°']].map(([x, t]) => {
          el('line', { x1: x, y1: 240, x2: x, y2: 315, stroke: C.ink3, 'stroke-dasharray': '3 5', opacity: 0.7 }, svg);
          return label(svg, x, 231, t, { size: 12, color: C.ink3 });
        });
        [[60, '0'], [200, '1 ms'], [340, '2 ms'], [480, '3 ms']].forEach(([x, t]) => {
          el('line', { x1: x, y1: 318, x2: x, y2: 325, stroke: C.ink3, 'stroke-width': 1.5 }, svg);
          label(svg, x, 334, t, { size: 11, color: C.ink3 });
        });
        const wTxt = label(svg, 130, 284, '', { size: 17, color: '#fff' });

        box(svg, 40, 360, 460, 72, { fill: C.panel, stroke: C.line, r: 12 });
        const code = label(svg, 60, 385, '', { size: 17, color: C.flux, anchor: 'start', font: 'JetBrains Mono', weight: 600 });
        const codeSub = label(svg, 60, 413, '', { size: 13, color: C.ink3, anchor: 'start' });

        // servo + protractor
        label(svg, 655, 56, 'ARM ANGLE', { size: 12, color: C.ink3 });
        const big = label(svg, 655, 100, '90°', { size: 44, color: C.flux });
        const pr = protractor(svg, 655, 300, 120, { labelR: 132 });
        servoTop(svg, 655, 300, 100, 56);
        label(svg, 690, 320, 'Micro servo', { size: 11, color: '#cfe0ff' });
        const armRot = group(svg);
        horn(armRot, 96);

        const view = { a: 90, shown: 90 };
        const draw = () => {
          const a = view.shown;
          // Tinkercad attaches the servo with 500 to 2500 microseconds: 0.5 ms is 0 degrees, 2.5 ms is 180
          const w = 0.5 + (view.a / 180) * 2;
          const pts = ['60,150'];
          for (let k = 0; k < 4; k++) {
            const x0 = 60 + k * 140;
            const x1 = x0 + w * 7;
            pts.push(`${x0},150`, `${x0},100`, `${x1},100`, `${x1},150`);
          }
          pts.push('494,150');
          frame.setAttribute('points', pts.join(' '));
          fGlow.setAttribute('points', pts.join(' '));
          const zx = 60 + w * 140;
          const zp = `60,315 60,248 ${zx},248 ${zx},315 480,315`;
          zoom.setAttribute('points', zp);
          zGlow.setAttribute('points', zp);
          area.setAttribute('width', zx - 60);
          wTxt.setAttribute('x', (60 + zx) / 2);
          wTxt.textContent = `${w.toFixed(2)} ms`;
          marks.forEach((m, i) => m.setAttribute('fill', Math.abs(view.a - i * 90) < 1 ? C.flux : C.ink3));
          armRot.setAttribute('transform', `translate(655 300) rotate(${-a})`);
          pr.set(a);
          big.textContent = `${Math.round(a)}°`;
          code.textContent = `servo_9.write(${view.a});`;
          codeSub.textContent = `${w.toFixed(2)} ms, every 20 ms`;
        };
        const stop = loop((time, dt) => {
          view.shown += (view.a - view.shown) * Math.min(1, dt * 5);
          scan.setAttribute('x1', 60 + ((time * 120) % 434));
          scan.setAttribute('x2', 60 + ((time * 120) % 434));
          draw();
        });
        const pw = readout(controls, 'Pulse width');
        slider(controls, {
          label: 'Angle',
          min: 0,
          max: 180,
          step: 1,
          value: 90,
          unit: '°',
          onInput: (v) => {
            view.a = v;
            pw.set(`${(0.5 + (v / 180) * 2).toFixed(2)} ms`);
          },
        }).set(90);
        return stop;
      },
    },
    {
      title: 'Holding on',
      caption: 'Hold Push the arm. The servo feels the error and fights back.',
      build({ svg, controls, setCaption }) {
        paints(svg);
        const CX = 290;
        const CY = 320;
        const pr = protractor(svg, CX, CY, 150, { labelR: 172 });
        servoTop(svg, CX, CY, 140, 64);
        const targetMark = el('line', { stroke: C.flux, 'stroke-width': 3, 'stroke-dasharray': '6 5', 'stroke-linecap': 'round' }, svg);
        const armRot = group(svg);
        horn(armRot, 128);
        const push = group(svg, { opacity: 0 });
        const pushArrow = el('path', { fill: C.copperHi, filter: 'url(#glow)' }, push);

        box(svg, 520, 70, 260, 300, { fill: C.panel, stroke: C.line, r: 12 });
        label(svg, 650, 94, 'FEEDBACK LOOP', { size: 12, color: C.ink3 });
        const rows = [['Target', C.flux], ['Measured', C.signal], ['Error', C.alert]].map(([n, c], i) => {
          const y = 134 + i * 44;
          label(svg, 540, y, n, { size: 15, color: C.ink2, anchor: 'start' });
          if (i < 2) el('line', { x1: 540, y1: y + 22, x2: 760, y2: y + 22, stroke: C.line2 }, svg);
          return label(svg, 760, y, '', { size: 18, color: c, anchor: 'end', font: 'JetBrains Mono', weight: 600 });
        });
        label(svg, 540, 270, 'Motor effort', { size: 14, color: C.ink2, anchor: 'start' });
        el('rect', { x: 540, y: 286, width: 220, height: 18, rx: 9, fill: C.panel2, stroke: C.line }, svg);
        const bar = el('rect', { x: 540, y: 286, width: 0, height: 18, rx: 9, fill: C.copper }, svg);
        const barGlow = el('rect', { x: 540, y: 286, width: 0, height: 18, rx: 9, fill: C.copper, opacity: 0, filter: 'url(#glow)' }, svg);
        const state = label(svg, 650, 338, '', { size: 14, color: C.ink3 });

        let target = 90;
        let a = 90;
        let pushing = false;
        let mode = '';
        const stop = loop((time, dt) => {
          const goal = pushing ? Math.max(0, target - 28) : target;
          a += (goal - a) * Math.min(1, dt * (pushing ? 2.5 : 6));
          const err = target - a;
          const effort = Math.min(1, Math.abs(err) / 28 + (pushing ? 0.35 : 0));
          armRot.setAttribute('transform', `translate(${CX} ${CY}) rotate(${-a})`);
          pr.set(a);
          const tx = CX + Math.cos(target * RAD) * 150;
          const ty = CY - Math.sin(target * RAD) * 150;
          targetMark.setAttribute('x1', CX + Math.cos(target * RAD) * 136);
          targetMark.setAttribute('y1', CY - Math.sin(target * RAD) * 136);
          targetMark.setAttribute('x2', tx + Math.cos(target * RAD) * 10);
          targetMark.setAttribute('y2', ty - Math.sin(target * RAD) * 10);
          // push arrow at the arm tip, pointing towards smaller angles
          const ux = Math.cos(a * RAD);
          const uy = -Math.sin(a * RAD);
          const nx = Math.sin(a * RAD);
          const ny = Math.cos(a * RAD);
          const bx = CX + ux * 112 - nx * 46;
          const by = CY + uy * 112 - ny * 46;
          const P = (s, q) => `${(bx + nx * s + ux * q).toFixed(1)} ${(by + ny * s + uy * q).toFixed(1)}`;
          pushArrow.setAttribute('d', `M${P(0, -6)} L${P(22, -6)} L${P(22, -14)} L${P(36, 0)} L${P(22, 14)} L${P(22, 6)} L${P(0, 6)} Z`);
          push.setAttribute('opacity', pushing ? 1 : 0);
          rows[0].textContent = `${Math.round(target)}°`;
          rows[1].textContent = `${Math.round(a)}°`;
          rows[2].textContent = `${Math.round(Math.abs(err))}°`;
          bar.setAttribute('width', 220 * effort);
          barGlow.setAttribute('width', 220 * effort);
          barGlow.setAttribute('opacity', effort > 0.5 ? 0.6 + Math.sin(time * 20) * 0.2 : 0);
          state.textContent = pushing ? 'Pushing back hard' : Math.abs(err) > 2 ? 'Moving to target' : 'Holding steady';
          state.setAttribute('fill', pushing ? C.copperHi : C.ink3);
          const m = pushing ? 'push' : Math.abs(err) > 2 ? 'move' : 'hold';
          if (m !== mode && time > 0.3) {
            mode = m;
            setCaption(m === 'push' ? 'You push, the sensor sees the error, the motor pushes back.' : m === 'move' ? 'The motor turns until the measured angle matches the target.' : 'No error left: the servo holds the arm at the target.');
          }
        });
        slider(controls, { label: 'Target angle', min: 0, max: 180, step: 1, value: 90, unit: '°', onInput: (v) => { target = v; } });
        hold(controls, 'Push the arm', (v) => { pushing = v; });
        return stop;
      },
    },
  ],
};
