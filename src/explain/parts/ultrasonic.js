// HC-SR04 ultrasonic sensor: ping and echo, TRIG and ECHO timing, measuring and bad readings.
import { el, group, label, box, loop, slider, button, readout, C } from '../kit.js';

function paints(svg) {
  const d = el('defs', {}, svg);
  const add = (tag, id, stops, attrs = {}) => {
    const g = el(tag, { id, ...attrs }, d);
    stops.forEach(([o, c, op = 1]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op }, g));
  };
  add('radialGradient', 'usCan', [['0%', '#f4f7f8'], ['55%', '#b9c2c6'], ['85%', '#7d878c'], ['100%', '#5b6468']], { cx: '40%', cy: '36%', r: '70%' });
  add('linearGradient', 'usCanSide', [['0%', '#eef2f3'], ['45%', '#b5bec2'], ['100%', '#5d666a']], { x1: 0, y1: 0, x2: 0, y2: 1 });
  add('linearGradient', 'usBoard', [['0%', '#2f74d0'], ['100%', '#173f7e']], { x1: 0, y1: 0, x2: 0, y2: 1 });
  add('linearGradient', 'usBox', [['0%', '#e8925a'], ['100%', '#9c5530']], { x1: 0, y1: 0, x2: 1, y2: 1 });
  const mesh = el('pattern', { id: 'usMesh', width: 6, height: 6, patternUnits: 'userSpaceOnUse' }, d);
  el('circle', { cx: 3, cy: 3, r: 1.3, fill: '#2a2f33', opacity: 0.7 }, mesh);
  return d;
}

// Front view of the module, centred at cx,cy. Returns the two cans' halos.
function usFront(parent, cx, cy) {
  const g = group(parent, { transform: `translate(${cx} ${cy})` });
  el('rect', { x: -130, y: -65, width: 260, height: 130, rx: 10, fill: 'url(#usBoard)', stroke: '#5b9cf0', 'stroke-width': 1.5 }, g);
  for (const [hx, hy] of [[-116, -51], [116, -51], [-116, 51], [116, 51]]) el('circle', { cx: hx, cy: hy, r: 6, fill: '#0b1f40', stroke: '#c9d3db', 'stroke-width': 2 }, g);
  el('rect', { x: -14, y: -56, width: 28, height: 12, rx: 5, fill: '#cfd6da', stroke: '#8d979c' }, g);
  const halos = [-65, 65].map((x, i) => {
    const h = el('circle', { cx: x, cy: 0, r: 62, fill: i === 0 ? C.signal : C.flux, opacity: 0, filter: 'url(#soft)' }, g);
    el('circle', { cx: x, cy: 0, r: 50, fill: 'url(#usCan)', stroke: '#4b5458', 'stroke-width': 1.5 }, g);
    el('circle', { cx: x, cy: 0, r: 36, fill: '#1d2225' }, g);
    el('circle', { cx: x, cy: 0, r: 36, fill: 'url(#usMesh)' }, g);
    el('ellipse', { cx: x - 16, cy: -22, rx: 14, ry: 6, fill: '#fff', opacity: 0.55, transform: `rotate(-30 ${x - 16} -22)` }, g);
    label(g, x, -57.5, i === 0 ? 'T' : 'R', { size: 11, color: '#dbe8ff' });
    return h;
  });
  [-45, -15, 15, 45].forEach((x) => el('rect', { x: x - 3, y: 65, width: 6, height: 26, rx: 1.5, fill: '#d6b13a' }, g));
  return { g, halos };
}

// Side view of the module: board at x, cans pointing right. Beam leaves at (x + 44, cy).
function usSide(parent, x, cy) {
  const g = group(parent);
  el('rect', { x, y: cy - 70, width: 10, height: 140, rx: 2, fill: 'url(#usBoard)', stroke: '#5b9cf0' }, g);
  const glows = [-38, 38].map((dy, i) => {
    const h = el('rect', { x: x + 10, y: cy + dy - 26, width: 40, height: 52, rx: 10, fill: i === 0 ? C.signal : C.flux, opacity: 0, filter: 'url(#soft)' }, g);
    el('rect', { x: x + 10, y: cy + dy - 24, width: 34, height: 48, rx: 3, fill: 'url(#usCanSide)', stroke: '#4b5458' }, g);
    el('ellipse', { cx: x + 44, cy: cy + dy, rx: 5, ry: 24, fill: '#2a3034', stroke: '#8d979c' }, g);
    return h;
  });
  el('rect', { x: x + 2, y: cy + 70, width: 6, height: 18, fill: '#d6b13a' }, g);
  return { g, glows, apex: [x + 50, cy] };
}

// ")))" ping glyph at x,cy. dir 1 = travelling right, -1 = left.
function pingArcs(parent, color) {
  const g = group(parent, { filter: 'url(#glow)' });
  const arcs = [0, 1, 2].map(() => el('path', { fill: 'none', stroke: color, 'stroke-width': 3.5, 'stroke-linecap': 'round' }, g));
  return {
    g,
    at(x, cy, h, dir, op = 1) {
      arcs.forEach((a, i) => {
        const xx = x - dir * i * 9;
        a.setAttribute('d', `M${xx} ${cy - h} Q${xx + dir * h * 0.7} ${cy} ${xx} ${cy + h}`);
        a.setAttribute('opacity', op * (1 - i * 0.28));
      });
    },
    hide() { arcs.forEach((a) => a.setAttribute('opacity', 0)); },
  };
}

// The 15 degree beam cone from apex to xEnd
function cone(parent, ax, ay, xEnd) {
  const half = Math.tan(7.5 * Math.PI / 180) * (xEnd - ax);
  const lg = el('linearGradient', { id: 'usCone', gradientUnits: 'userSpaceOnUse', x1: ax, y1: 0, x2: xEnd, y2: 0 }, parent);
  el('stop', { offset: '0%', 'stop-color': C.signal, 'stop-opacity': 0.35 }, lg);
  el('stop', { offset: '100%', 'stop-color': C.signal, 'stop-opacity': 0.04 }, lg);
  el('path', { d: `M${ax} ${ay} L${xEnd} ${ay - half} L${xEnd} ${ay + half} Z`, fill: 'url(#usCone)' }, parent);
  el('path', { d: `M${ax} ${ay} L${xEnd} ${ay - half} M${ax} ${ay} L${xEnd} ${ay + half}`, fill: 'none', stroke: C.signal, 'stroke-width': 1.2, 'stroke-dasharray': '4 6', opacity: 0.6 }, parent);
  return (x) => Math.tan(7.5 * Math.PI / 180) * (x - ax);
}

// A box-shaped object (front face + top face) at x, between y0 and y1
function objectBox(parent) {
  const g = group(parent);
  const top = el('path', { fill: '#f0a874', opacity: 0.9 }, g);
  const face = el('rect', { width: 26, rx: 3, fill: 'url(#usBox)', stroke: '#ffb37a', 'stroke-width': 1.2 }, g);
  return {
    g,
    place(x, y0, y1) {
      face.setAttribute('x', x);
      face.setAttribute('y', y0);
      face.setAttribute('height', y1 - y0);
      top.setAttribute('d', `M${x} ${y0} L${x + 8} ${y0 - 7} L${x + 34} ${y0 - 7} L${x + 26} ${y0} Z`);
    },
  };
}

function arrowLine(parent, color) {
  const g = group(parent);
  const line = el('line', { stroke: color, 'stroke-width': 3, 'stroke-linecap': 'round' }, g);
  const head = el('path', { fill: color }, g);
  return {
    set(x1, x2, y) {
      const show = Math.abs(x2 - x1) > 4;
      g.setAttribute('opacity', show ? 1 : 0);
      line.setAttribute('x1', x1);
      line.setAttribute('x2', x2);
      line.setAttribute('y1', y);
      line.setAttribute('y2', y);
      const s = Math.sign(x2 - x1) || 1;
      head.setAttribute('d', `M${x2} ${y} L${x2 - s * 10} ${y - 6} L${x2 - s * 10} ${y + 6} Z`);
    },
  };
}

export default {
  id: 'ultrasonic',
  title: 'Ultrasonic sensor HC-SR04',
  tagline: 'It measures distance with echoes',
  chapters: [
    {
      title: 'Ping and echo',
      caption: 'One can shouts a ping, the other listens for the echo. Like a bat.',
      build({ svg, tl }) {
        paints(svg);
        const front = usFront(svg, 230, 190);
        label(svg, 165, 104, 'Sends', { size: 15, color: C.signal });
        label(svg, 295, 104, 'Listens', { size: 15, color: C.flux });
        const pins = [
          { px: 185, lx: 115, name: 'VCC', sub: '5 V', c: C.wire5v },
          { px: 215, lx: 190, name: 'TRIG', sub: 'start ping', c: C.signal },
          { px: 245, lx: 270, name: 'ECHO', sub: 'echo time', c: C.flux },
          { px: 275, lx: 345, name: 'GND', sub: '0 V', c: '#8d939c' },
        ];
        const pinG = pins.map((p) => {
          const g = group(svg, { opacity: 0 });
          el('path', { d: `M${p.px} 282 L${p.px} 292 L${p.lx} 312`, fill: 'none', stroke: p.c, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
          label(g, p.lx, 330, p.name, { size: 16, color: p.c === '#8d939c' ? C.ink : p.c });
          label(g, p.lx, 352, p.sub, { size: 12, color: C.ink3, weight: 600 });
          return g;
        });

        // wave box
        const wb = group(svg, { opacity: 0 });
        box(wb, 430, 50, 340, 120, { fill: C.panel, stroke: C.line, r: 12 });
        label(wb, 600, 72, '8 PULSES, 40 kHz', { size: 12, color: C.ink3 });
        const wave = el('polyline', { fill: 'none', stroke: C.signal, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, wb);
        const waveGlow = el('polyline', { fill: 'none', stroke: C.signal, 'stroke-width': 8, opacity: 0.18 }, wb);
        el('line', { x1: 450, y1: 145, x2: 750, y2: 145, stroke: C.line2, 'stroke-dasharray': '3 6' }, wb);

        // hearing scale
        const hb = group(svg, { opacity: 0 });
        const fx = (f) => 450 + ((Math.log10(f) - 1) / 4) * 300;
        el('rect', { x: 450, y: 252, width: 300, height: 16, rx: 8, fill: C.panel2, stroke: C.line }, hb);
        el('rect', { x: fx(20), y: 252, width: fx(20000) - fx(20), height: 16, rx: 8, fill: C.ok, opacity: 0.55 }, hb);
        label(hb, (fx(20) + fx(20000)) / 2, 236, 'You can hear', { size: 14, color: C.ok });
        label(hb, fx(20), 290, '20 Hz', { size: 12, color: C.ink3 });
        label(hb, fx(20000), 290, '20 kHz', { size: 12, color: C.ink3 });
        el('line', { x1: fx(40000), y1: 244, x2: fx(40000), y2: 276, stroke: C.flux, 'stroke-width': 4, filter: 'url(#glow)' }, hb);
        label(hb, fx(40000), 236, '40 kHz', { size: 14, color: C.flux });

        const sp = group(svg, { opacity: 0 });
        box(sp, 450, 320, 300, 90, { fill: C.panel, stroke: C.line, r: 12 });
        label(sp, 600, 346, 'SOUND TRAVELS', { size: 12, color: C.ink3 });
        label(sp, 600, 382, '0.034 cm per µs', { size: 24, color: C.copperHi });

        const t = tl();
        t.from(front.g, { opacity: 0, duration: 0.8 })
          .to(pinG, { opacity: 1, duration: 0.4, stagger: 0.25 })
          .to(wb, { opacity: 1, duration: 0.5 })
          .to(hb, { opacity: 1, duration: 0.5 }, '+=0.3')
          .to(sp, { opacity: 1, duration: 0.5 }, '+=0.3');

        const stop = loop((time) => {
          const c = time % 3;
          const k = Math.min(1, c / 0.8);
          const pts = [];
          const cycles = 8 * k;
          pts.push('450,145');
          for (let i = 0; i < Math.floor(cycles); i++) {
            const x0 = 450 + i * 37.5;
            pts.push(`${x0},145`, `${x0},100`, `${x0 + 18.75},100`, `${x0 + 18.75},145`);
          }
          pts.push(`${450 + cycles * 37.5},145`);
          const fade = c < 2 ? 1 : Math.max(0, 1 - (c - 2) / 0.6);
          wave.setAttribute('points', pts.join(' '));
          waveGlow.setAttribute('points', pts.join(' '));
          wave.setAttribute('opacity', fade);
          waveGlow.setAttribute('opacity', fade * 0.18);
          front.halos[0].setAttribute('opacity', c < 0.8 ? 0.7 : 0);
          front.halos[1].setAttribute('opacity', c > 1.4 && c < 2.1 ? 0.75 : 0);
        });
        return stop;
      },
    },
    {
      title: 'Trig and echo',
      caption: 'Press Fire. Watch the three signals step by step.',
      build({ svg, controls, tl, setCaption, gsap }) {
        paints(svg);
        const side = usSide(svg, 40, 105);
        el('rect', { x: 700, y: 40, width: 26, height: 130, rx: 3, fill: '#3a4644', stroke: C.ink3 }, svg);
        for (let y = 48; y < 168; y += 14) el('line', { x1: 704, y1: y + 8, x2: 722, y2: y - 2, stroke: C.ink3, 'stroke-width': 1.2, opacity: 0.6 }, svg);
        label(svg, 713, 186, 'Wall', { size: 13, color: C.ink3 });
        const out = pingArcs(svg, C.signal);
        const back = pingArcs(svg, C.flux);
        out.hide();
        back.hide();

        const rows = [
          { name: 'TRIG', sub: 'Arduino out', y: 215, c: C.signal },
          { name: 'PING', sub: 'sound', y: 285, c: C.copperHi },
          { name: 'ECHO', sub: 'Arduino in', y: 355, c: C.flux },
        ];
        rows.forEach((r) => {
          label(svg, 128, r.y - 7, r.name, { size: 15, color: r.c, anchor: 'end' });
          label(svg, 128, r.y + 11, r.sub, { size: 11, color: C.ink3, anchor: 'end', weight: 600 });
          el('line', { x1: 150, y1: r.y + 15, x2: 760, y2: r.y + 15, stroke: C.line2, 'stroke-dasharray': '3 6' }, svg);
        });
        const clip = el('clipPath', { id: 'usClip' }, svg);
        const clipRect = el('rect', { x: 146, y: 180, width: 0, height: 210 }, clip);
        const traces = group(svg, { 'clip-path': 'url(#usClip)' });
        const burst = ['150,300', '205,300'];
        for (let i = 0; i < 8; i++) {
          const x0 = 205 + i * 10;
          burst.push(`${x0},300`, `${x0},270`, `${x0 + 5},270`, `${x0 + 5},300`);
        }
        burst.push('760,300');
        const tr = [
          ['150,230 160,230 160,200 195,200 195,230 760,230', C.signal],
          [burst.join(' '), C.copperHi],
          ['150,370 290,370 290,340 690,340 690,370 760,370', C.flux],
        ];
        tr.forEach(([pts, c]) => {
          el('polyline', { points: pts, fill: 'none', stroke: c, 'stroke-width': 8, opacity: 0.15 }, traces);
          el('polyline', { points: pts, fill: 'none', stroke: c, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, traces);
        });
        const cursor = el('line', { x1: 150, y1: 185, x2: 150, y2: 385, stroke: C.ink, 'stroke-width': 1.5, opacity: 0.5 }, svg);
        const l1 = label(svg, 178, 188, '10 µs', { size: 13, color: C.signal, opacity: 0 });
        const l2 = label(svg, 298, 285, '8 pulses at 40 kHz', { size: 13, color: C.copperHi, anchor: 'start', opacity: 0 });
        const l3 = label(svg, 490, 326, 'HIGH for the round trip', { size: 13, color: C.flux, opacity: 0 });
        const code = label(svg, 455, 418, 'duration = pulseIn(echoPin, HIGH);', { size: 15, color: C.ink, font: 'JetBrains Mono', weight: 500, opacity: 0 });

        const p = { x: 150 };
        const update = () => {
          const x = p.x;
          clipRect.setAttribute('width', x - 146);
          cursor.setAttribute('x1', x);
          cursor.setAttribute('x2', x);
          side.glows[0].setAttribute('opacity', x > 205 && x < 288 ? 0.8 : 0);
          side.glows[1].setAttribute('opacity', x > 670 && x < 700 ? 0.8 : 0);
          if (x > 290 && x < 690) {
            const f = (x - 290) / 400;
            if (f < 0.5) {
              out.at(96 + (f / 0.5) * (690 - 96), 82, 18, 1);
              back.hide();
            } else {
              out.hide();
              back.at(690 - ((f - 0.5) / 0.5) * (690 - 96), 128, 18, -1);
            }
          } else {
            out.hide();
            back.hide();
          }
        };
        let cur = null;
        const fire = () => {
          if (cur) cur.kill();
          p.x = 150;
          gsap.set([l1, l2, l3, code], { opacity: 0 });
          update();
          const t = tl();
          cur = t;
          t.call(setCaption, ['TRIG: the Arduino sends a 10 microsecond HIGH pulse.'])
            .to(p, { x: 200, duration: 1.0, ease: 'none', onUpdate: update })
            .to(l1, { opacity: 1, duration: 0.3 }, '<0.5')
            .call(setCaption, ['The sensor answers by shouting 8 quick pulses of 40 kHz sound.'])
            .to(p, { x: 288, duration: 1.2, ease: 'none', onUpdate: update })
            .to(l2, { opacity: 1, duration: 0.3 }, '<0.6')
            .call(setCaption, ['ECHO goes HIGH and stays HIGH while the sound flies there and back.'])
            .to(p, { x: 690, duration: 3.4, ease: 'none', onUpdate: update })
            .to(l3, { opacity: 1, duration: 0.4 }, '<1')
            .call(setCaption, ['Echo heard: ECHO drops LOW. pulseIn() measures how long it was HIGH.'])
            .to(p, { x: 760, duration: 0.6, ease: 'none', onUpdate: update })
            .to(code, { opacity: 1, duration: 0.5 });
        };
        button(controls, 'Fire again', fire);
        fire();
      },
    },
    {
      title: 'Measure it',
      caption: 'Move the object. Echo time grows with distance; halve it, the sound went there and back.',
      build({ svg, controls }) {
        paints(svg);
        const AX = 90;
        const AY = 165;
        const side = usSide(svg, 40, AY);
        cone(svg, AX, AY, 770);
        label(svg, 700, 58, '15° beam', { size: 13, color: C.signal });
        const obj = objectBox(svg);
        const out = pingArcs(svg, C.signal);
        const back = pingArcs(svg, C.flux);
        const there = arrowLine(svg, C.signal);
        const ret = arrowLine(svg, C.flux);
        label(svg, 62, 288, 'there', { size: 13, color: C.signal });
        label(svg, 62, 312, 'back', { size: 13, color: C.flux });

        // stopwatch
        const sw = group(svg);
        el('rect', { x: 84, y: 340, width: 12, height: 8, rx: 2, fill: C.ink3 }, sw);
        el('circle', { cx: 90, cy: 388, r: 40, fill: C.panel, stroke: C.ink2, 'stroke-width': 3 }, sw);
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          el('line', { x1: 90 + Math.sin(a) * 31, y1: 388 - Math.cos(a) * 31, x2: 90 + Math.sin(a) * 36, y2: 388 - Math.cos(a) * 36, stroke: C.ink3, 'stroke-width': 2 }, sw);
        }
        const hand = el('line', { x1: 90, y1: 388, x2: 90, y2: 358, stroke: C.flux, 'stroke-width': 3, 'stroke-linecap': 'round' }, sw);
        el('circle', { cx: 90, cy: 388, r: 4, fill: C.flux }, sw);
        const usTxt = label(svg, 150, 376, '0 µs', { size: 28, color: C.flux, anchor: 'start' });
        label(svg, 150, 406, 'echo time', { size: 13, color: C.ink3, anchor: 'start' });

        box(svg, 340, 338, 440, 100, { fill: C.panel, stroke: C.line, r: 12 });
        label(svg, 360, 362, 'distance = time x 0.034 / 2', { size: 15, color: C.ink2, anchor: 'start', font: 'JetBrains Mono', weight: 500 });
        const calc = label(svg, 360, 390, '', { size: 16, color: C.flux, anchor: 'start', font: 'JetBrains Mono', weight: 600 });
        label(svg, 360, 418, 'Halved: there and back', { size: 13, color: C.ink3, anchor: 'start' });

        let d = 100;
        let us = 0;
        let objX = 0;
        let tg = 1;
        let elapsed = 0;
        const setD = (v) => {
          d = v;
          us = Math.round((d * 2) / 0.034);
          objX = 96 + d * 1.6;
          tg = 0.5 + (d / 400) * 1.2;
          elapsed = 0;
          obj.place(objX, 105, 225);
          calc.textContent = `= ${us} x 0.034 / 2 = ${Math.round((us * 0.034) / 2)} cm`;
          echoR.set(`${us} µs`);
          distR.set(`${Math.round((us * 0.034) / 2)} cm`);
        };
        const stop = loop((time, dt) => {
          elapsed += dt;
          const total = 2 * tg;
          const k = Math.min(1, elapsed / total);
          const hx = (xx) => 8 + Math.max(0, xx - AX) * 0.12;
          if (elapsed < tg) {
            const x = AX + (elapsed / tg) * (objX - AX);
            out.at(x, AY, hx(x), 1);
            back.hide();
            there.set(AX, x, 288);
            ret.set(0, 0, 312);
          } else if (elapsed < total) {
            const x = objX - ((elapsed - tg) / tg) * (objX - AX);
            out.hide();
            back.at(x, AY, hx(x), -1);
            there.set(AX, objX, 288);
            ret.set(objX, x, 312);
          } else {
            out.hide();
            back.hide();
            there.set(AX, objX, 288);
            ret.set(objX, AX, 312);
          }
          side.glows[0].setAttribute('opacity', elapsed < 0.25 ? 0.8 : 0);
          side.glows[1].setAttribute('opacity', elapsed > total && elapsed < total + 0.3 ? 0.8 : 0);
          usTxt.textContent = `${Math.round(us * k)} µs`;
          const a = k * Math.PI * 2;
          hand.setAttribute('x2', 90 + Math.sin(a) * 30);
          hand.setAttribute('y2', 388 - Math.cos(a) * 30);
          if (elapsed > total + 1.2) elapsed = 0;
          void time;
        });
        const s = slider(controls, { label: 'Object distance', min: 2, max: 400, step: 1, value: 100, unit: 'cm', onInput: setD });
        const echoR = readout(controls, 'Echo time');
        const distR = readout(controls, 'Distance');
        s.set(100);
        return stop;
      },
    },
    {
      title: 'Bad readings',
      caption: 'Pick a case. Some echoes never come back, so the number is nonsense.',
      build({ svg, controls, setCaption }) {
        paints(svg);
        const AX = 90;
        const AY = 165;
        const side = usSide(svg, 40, AY);
        cone(svg, AX, AY, 770);
        const limX = 96 + 400 * 1.4;
        el('line', { x1: limX, y1: 66, x2: limX, y2: 268, stroke: C.alert, 'stroke-width': 2, 'stroke-dasharray': '6 6', opacity: 0.8 }, svg);
        label(svg, limX, 52, '400 cm limit', { size: 13, color: C.alert });
        const obj = objectBox(svg);
        const out = pingArcs(svg, C.signal);
        const back = pingArcs(svg, C.flux);
        const clash = el('circle', { cx: 96, cy: AY, r: 22, fill: C.alert, opacity: 0, filter: 'url(#soft)' }, svg);
        const note = label(svg, 200, 262, '', { size: 13, color: C.ink3 });

        box(svg, 40, 320, 280, 112, { fill: C.panel, stroke: C.line, r: 12 });
        label(svg, 180, 342, 'READING', { size: 12, color: C.ink3 });
        const value = label(svg, 180, 380, '', { size: 32, color: C.flux });
        const sub = label(svg, 180, 414, '', { size: 13, color: C.ink3 });
        box(svg, 340, 320, 440, 112, { fill: C.panel, stroke: C.line, r: 12 });
        label(svg, 360, 348, 'if (distance <= 0 || distance > 300) {', { size: 14, color: C.ink2, anchor: 'start', font: 'JetBrains Mono', weight: 500 });
        label(svg, 360, 374, '  // invalid: ignore this reading', { size: 14, color: C.ink3, anchor: 'start', font: 'JetBrains Mono', weight: 400 });
        const cond = label(svg, 360, 410, '', { size: 14, color: C.ink2, anchor: 'start', font: 'JetBrains Mono', weight: 500 });
        const badge = el('rect', { x: 622, y: 395, width: 142, height: 30, rx: 15, fill: C.ok, opacity: 0.2, stroke: C.ok }, svg);
        const badgeTxt = label(svg, 693, 411, '', { size: 14, color: C.ok });

        const cases = {
          good: { d: 120, y0: 105, y1: 225, hit: true, val: '120 cm', sub: 'the echo came back', cond: 'condition: false', badge: 'VALID', ok: true, cap: 'Object inside the beam at 120 cm: the echo returns, the reading is valid.', note: '' },
          outside: { d: 180, y0: 36, y1: 104, hit: false, val: '332 cm', sub: 'no echo: Tinkercad max', cond: 'condition: true', badge: 'INVALID', ok: false, cap: 'Object outside the 15 degree cone: no echo, Tinkercad reports about 332 cm.', note: 'above the beam' },
          close: { d: 1, y0: 105, y1: 225, hit: true, close: true, val: 'wrong', sub: 'echo came back too early', cond: 'condition: maybe not', badge: 'DO NOT TRUST', ok: false, cap: 'Under 2 cm the echo is back before the sensor listens: the number is wrong.', note: 'under 2 cm' },
          far: { d: 431, y0: 105, y1: 225, hit: false, far: true, val: '332 cm', sub: 'echo too weak', cond: 'condition: true', badge: 'INVALID', ok: false, cap: 'Beyond 400 cm the sound fades out: nothing returns, so the reading is invalid.', note: '' },
        };
        let cs = cases.good;
        let objX = 0;
        let elapsed = 0;
        const btns = {};
        const pick = (key) => {
          cs = cases[key];
          Object.entries(btns).forEach(([k, b]) => b.classList.toggle('is-on', k === key));
          objX = 96 + cs.d * 1.4;
          obj.place(objX, cs.y0, cs.y1);
          value.textContent = cs.val;
          value.setAttribute('fill', cs.ok ? C.flux : C.alert);
          sub.textContent = cs.sub;
          cond.textContent = cs.cond;
          badgeTxt.textContent = cs.badge;
          badgeTxt.setAttribute('fill', cs.ok ? C.ok : C.alert);
          badge.setAttribute('fill', cs.ok ? C.ok : C.alert);
          badge.setAttribute('stroke', cs.ok ? C.ok : C.alert);
          note.textContent = cs.note;
          note.setAttribute('x', key === 'close' ? 150 : objX - 12);
          note.setAttribute('y', key === 'outside' ? 70 : 262);
          note.setAttribute('text-anchor', key === 'outside' ? 'end' : 'middle');
          setCaption(cs.cap);
          elapsed = 0;
        };
        const stop = loop((time, dt) => {
          elapsed += dt;
          const hx = (xx) => 8 + Math.max(0, xx - AX) * 0.12;
          const endX = cs.hit ? objX : cs.far ? limX : 770;
          const tg = cs.close ? 0.25 : 0.5 + ((endX - AX) / 560) * 1.2;
          const cyc = cs.hit ? 2 * tg + 1 : tg + 1;
          const e = elapsed % cyc;
          clash.setAttribute('opacity', 0);
          if (cs.close) {
            out.at(AX + 4, AY, 10, 1, e < 2 * tg ? 1 : 0);
            back.at(AX + 8, AY + 6, 10, -1, e < 2 * tg ? 1 : 0);
            clash.setAttribute('opacity', e < 2 * tg ? 0.6 + Math.sin(time * 30) * 0.3 : 0);
          } else if (e < tg) {
            const x = AX + (e / tg) * (endX - AX);
            const fade = cs.far ? 1 - e / tg : 1;
            out.at(x, AY, hx(x), 1, fade);
            back.hide();
          } else if (cs.hit && e < 2 * tg) {
            const x = endX - ((e - tg) / tg) * (endX - AX);
            out.hide();
            back.at(x, AY, hx(x), -1);
          } else {
            out.hide();
            back.hide();
          }
          side.glows[0].setAttribute('opacity', e < 0.2 ? 0.8 : 0);
        });
        [['good', 'Good'], ['outside', 'Outside cone'], ['close', 'Too close'], ['far', 'Too far']].forEach(([k, txt]) => {
          btns[k] = button(controls, txt, () => pick(k));
        });
        pick('good');
        return stop;
      },
    },
  ],
};
