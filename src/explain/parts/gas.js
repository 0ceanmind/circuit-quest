// MQ gas sensor: heated film, gas lowers resistance, voltage divider to A0, alarm threshold and the six pins.
import { el, group, label, box, wire, flow, loop, slider, toggle, hold, button, readout, C } from '../kit.js';

const RL = 4.7; // load resistor in kΩ, as used in the course circuit
const THRESHOLD = 410;
const rawFromGas = (g) => 85 + 850 * g; // same model as the simulator

function paints(svg) {
  const d = el('defs', {}, svg);
  const add = (tag, id, stops, attrs = {}) => {
    const g = el(tag, { id, ...attrs }, d);
    stops.forEach(([o, c, op = 1]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op }, g));
  };
  add('linearGradient', 'gsBase', [['0%', '#3a3f44'], ['100%', '#14171a']], { x1: 0, y1: 0, x2: 0, y2: 1 });
  add('linearGradient', 'gsTube', [['0%', '#b39a7c'], ['50%', '#7d6650'], ['100%', '#4a3b2e']], { x1: 0, y1: 0, x2: 0, y2: 1 });
  add('radialGradient', 'gsCap', [['0%', '#c9d1d5', 0.22], ['100%', '#6b757a', 0.1]], { cx: '50%', cy: '80%', r: '80%' });
  const mesh = el('pattern', { id: 'gsMesh', width: 9, height: 9, patternUnits: 'userSpaceOnUse' }, d);
  el('path', { d: 'M0 0 L9 9 M9 0 L0 9', stroke: '#b9c3c8', 'stroke-width': 0.9, opacity: 0.55 }, mesh);
  return d;
}

function mix(a, b, k) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const x = p(a);
  const y = p(b);
  return `rgb(${x.map((v, i) => Math.round(v + (y[i] - v) * k)).join(',')})`;
}

// Zigzag between x0 and x1 at y (heater coil)
function coilPath(x0, x1, y, amp = 8, n = 14) {
  let d = `M${x0} ${y}`;
  for (let i = 1; i <= n; i++) d += ` L${x0 + ((x1 - x0) * i) / n} ${y + (i % 2 ? -amp : amp)}`;
  return d;
}

// Cross-section of the sensor: mesh cap, base, ceramic tube with film and heater coil
function crossSection(parent, cx, by, r, tubeW = 180) {
  const g = group(parent);
  el('path', { d: `M${cx - r} ${by} A${r} ${r} 0 0 1 ${cx + r} ${by} Z`, fill: 'url(#gsCap)' }, g);
  el('path', { d: `M${cx - r} ${by} A${r} ${r} 0 0 1 ${cx + r} ${by} Z`, fill: 'url(#gsMesh)' }, g);
  el('path', { d: `M${cx - r} ${by} A${r} ${r} 0 0 1 ${cx + r} ${by}`, fill: 'none', stroke: '#c9d1d5', 'stroke-width': 4 }, g);
  el('path', { d: `M${cx - r + 14} ${by - 22} A${r - 14} ${r - 14} 0 0 1 ${cx - 20} ${by - r + 16}`, fill: 'none', stroke: '#fff', 'stroke-width': 3, opacity: 0.25, 'stroke-linecap': 'round' }, g);
  el('rect', { x: cx - r - 14, y: by, width: 2 * r + 28, height: 44, rx: 8, fill: 'url(#gsBase)', stroke: '#566064' }, g);
  const ty = by - r * 0.42;
  const tx = cx - tubeW / 2;
  // leads from the tube down into the base
  [tx + 12, tx + 30, tx + tubeW - 30, tx + tubeW - 12].forEach((x) => el('line', { x1: x, y1: ty + 20, x2: x, y2: by, stroke: '#c9a227', 'stroke-width': 2 }, g));
  const tube = el('rect', { x: tx, y: ty - 20, width: tubeW, height: 40, rx: 20, fill: 'url(#gsTube)', stroke: '#c8b08e', 'stroke-width': 1.5 }, g);
  el('rect', { x: tx + 14, y: ty - 14, width: tubeW - 28, height: 5, rx: 2.5, fill: '#fff', opacity: 0.2 }, g);
  [tx + 10, tx + tubeW - 16].forEach((x) => el('rect', { x, y: ty - 21, width: 6, height: 42, rx: 2, fill: '#d6b13a' }, g));
  const coilGlow = el('path', { d: coilPath(tx + 22, tx + tubeW - 22, ty, 7), fill: 'none', stroke: '#ff9a3d', 'stroke-width': 9, opacity: 0, filter: 'url(#glow)' }, g);
  const coil = el('path', { d: coilPath(tx + 22, tx + tubeW - 22, ty, 7), fill: 'none', stroke: '#5a2a1a', 'stroke-width': 3, 'stroke-linejoin': 'round' }, g);
  return {
    g,
    tube,
    ty,
    tx,
    tubeW,
    heat(k) {
      coil.setAttribute('stroke', mix('#5a2a1a', '#ffd27a', k));
      coilGlow.setAttribute('opacity', k * 0.9);
    },
  };
}

// Siren icon (alarm)
function siren(parent, cx, cy) {
  const g = group(parent);
  const halo = el('circle', { cx, cy: cy - 10, r: 60, fill: C.alert, opacity: 0, filter: 'url(#soft)' }, g);
  const rays = group(g, { opacity: 0 });
  [-150, -120, -90, -60, -30].forEach((a) => {
    const r = (a * Math.PI) / 180;
    el('line', { x1: cx + Math.cos(r) * 46, y1: cy - 8 + Math.sin(r) * 46, x2: cx + Math.cos(r) * 62, y2: cy - 8 + Math.sin(r) * 62, stroke: C.alert, 'stroke-width': 4, 'stroke-linecap': 'round' }, rays);
  });
  const dome = el('path', { d: `M${cx - 32} ${cy + 10} L${cx - 32} ${cy - 8} A32 32 0 0 1 ${cx + 32} ${cy - 8} L${cx + 32} ${cy + 10} Z`, fill: '#4a2a2e', stroke: '#ff8f8f', 'stroke-width': 1.5 }, g);
  el('rect', { x: cx - 12, y: cy - 30, width: 8, height: 26, rx: 4, fill: '#fff', opacity: 0.35 }, g);
  el('rect', { x: cx - 44, y: cy + 10, width: 88, height: 16, rx: 4, fill: '#2b3533', stroke: C.ink3 }, g);
  return {
    set(on, t) {
      const blink = on ? 0.6 + Math.sin(t * 14) * 0.4 : 0;
      dome.setAttribute('fill', on ? mix('#4a2a2e', '#ff4d4d', 0.5 + blink * 0.5) : '#4a2a2e');
      halo.setAttribute('opacity', blink * 0.7);
      rays.setAttribute('opacity', blink);
    },
  };
}

export default {
  id: 'gas',
  title: 'Gas sensor (MQ)',
  tagline: 'A hot film that smells gas',
  chapters: [
    {
      title: 'Heated film',
      caption: 'Switch the heater on. The film only senses gas when it is hot.',
      build({ svg, controls, setCaption }) {
        paints(svg);
        const s = crossSection(svg, 330, 270, 140);
        [220, 264, 308, 352, 396, 440].forEach((x) => el('rect', { x: x - 3, y: 314, width: 6, height: 50, rx: 2, fill: '#cfd3d6' }, svg));
        const shimmer = group(svg, { opacity: 0 });
        const waves = [0, 1, 2, 3].map(() => el('path', { fill: 'none', stroke: '#ffb347', 'stroke-width': 2.5, 'stroke-linecap': 'round', opacity: 0.6 }, shimmer));
        const leaders = [
          { from: [440, 185], y: 140, name: 'Steel mesh', sub: 'lets gas in' },
          { from: [412, 205], y: 210, name: 'Sensing film', sub: 'tin dioxide coating' },
          { from: [380, 214], y: 280, name: 'Heater coil', sub: 'keeps the film hot' },
        ];
        leaders.forEach((l) => {
          el('path', { d: `M${l.from[0]} ${l.from[1]} L520 ${l.y} L536 ${l.y}`, fill: 'none', stroke: C.ink3, 'stroke-width': 1.5 }, svg);
          el('circle', { cx: l.from[0], cy: l.from[1], r: 3.5, fill: C.ink2 }, svg);
          label(svg, 545, l.y - 9, l.name, { size: 16, color: C.ink, anchor: 'start' });
          label(svg, 545, l.y + 12, l.sub, { size: 12, color: C.ink3, anchor: 'start', weight: 600 });
        });
        // thermometer
        label(svg, 738, 96, 'HEAT', { size: 12, color: C.ink3 });
        el('rect', { x: 726, y: 110, width: 24, height: 220, rx: 12, fill: C.panel2, stroke: C.line }, svg);
        el('circle', { cx: 738, cy: 340, r: 18, fill: C.panel2, stroke: C.line }, svg);
        const mercury = el('rect', { x: 732, y: 320, width: 12, height: 10, rx: 6, fill: C.copper }, svg);
        const bulb = el('circle', { cx: 738, cy: 340, r: 12, fill: C.copper }, svg);
        const hotTxt = label(svg, 738, 382, 'Cold', { size: 14, color: C.ink3 });

        let on = false;
        let h = 0;
        let ready = false;
        const stop = loop((time, dt) => {
          h = Math.max(0, Math.min(1, h + (on ? 0.4 : -0.6) * dt));
          s.heat(h);
          const top = 320 - h * 200;
          mercury.setAttribute('y', top);
          mercury.setAttribute('height', 330 - top);
          const col = mix('#5b6a70', '#ff7a3d', h);
          mercury.setAttribute('fill', col);
          bulb.setAttribute('fill', col);
          hotTxt.textContent = h > 0.95 ? 'Hot' : h > 0.05 ? 'Warming' : 'Cold';
          hotTxt.setAttribute('fill', h > 0.95 ? C.copperHi : C.ink3);
          shimmer.setAttribute('opacity', h);
          waves.forEach((w, i) => {
            const k = (time * 0.6 + i / 4) % 1;
            const x = 270 + i * 40;
            const y = s.ty - 28 - k * 50;
            w.setAttribute('d', `M${x} ${y} q6 -7 0 -14 q-6 -7 0 -14`);
            w.setAttribute('opacity', (1 - k) * 0.7);
          });
          if (h > 0.95 && !ready) {
            ready = true;
            setCaption('Hot film, ready to sense. Real sensors need a warm up before they read well.');
          }
          if (h < 0.05 && ready) ready = false;
        });
        toggle(controls, {
          label: 'Heater',
          on: false,
          onChange: (v) => {
            on = v;
            if (!v) setCaption('Heater off: the film cools down and stops reacting to gas.');
          },
        });
        return stop;
      },
    },
    {
      title: 'Gas arrives',
      caption: 'Hold Release gas. Watch the particles land on the hot film.',
      build({ svg, controls, setCaption }) {
        paints(svg);
        const s = crossSection(svg, 430, 300, 120, 150);
        s.heat(1);
        // gas can
        el('rect', { x: 40, y: 200, width: 60, height: 110, rx: 14, fill: '#6b3f8f', stroke: '#b98be0', 'stroke-width': 1.5 }, svg);
        el('rect', { x: 52, y: 186, width: 36, height: 16, rx: 4, fill: '#8d939c' }, svg);
        el('rect', { x: 88, y: 190, width: 30, height: 8, rx: 3, fill: '#8d939c' }, svg);
        el('rect', { x: 48, y: 212, width: 8, height: 86, rx: 4, fill: '#fff', opacity: 0.18 }, svg);
        label(svg, 70, 256, 'GAS', { size: 15, color: '#f0dcff' });
        // current through the film
        const fy = s.ty;
        const filmPath = el('path', { d: `M${s.tx + 16} ${fy + 12} L${s.tx + s.tubeW - 16} ${fy + 12}`, fill: 'none', stroke: 'none' }, svg);
        const cur = flow(svg, filmPath, { count: 9, color: C.flux, r: 3.5, speed: 0.05 });
        const parts = group(svg);

        box(svg, 600, 50, 180, 360, { fill: C.panel, stroke: C.line, r: 12 });
        label(svg, 690, 76, 'FILM RESISTANCE', { size: 12, color: C.ink3 });
        el('rect', { x: 668, y: 100, width: 44, height: 230, rx: 10, fill: C.panel2, stroke: C.line }, svg);
        const bar = el('rect', { x: 672, y: 104, width: 36, height: 222, rx: 8, fill: C.copper }, svg);
        const word = label(svg, 690, 356, 'High', { size: 22, color: C.copperHi });
        const sub = label(svg, 690, 386, 'little current', { size: 13, color: C.ink3 });

        const P = [];
        let releasing = false;
        let emit = 0;
        let level = 0;
        let mode = 'none';
        const tubeBox = { x0: s.tx, x1: s.tx + s.tubeW, y0: fy - 20, y1: fy + 20 };
        hold(controls, 'Release gas', (v) => { releasing = v; });
        const resR = readout(controls, 'Resistance');
        const stop = loop((time, dt) => {
          if (releasing) {
            emit += dt * 28;
            while (emit > 1 && P.length < 90) {
              emit -= 1;
              const c = el('circle', { r: 4 + Math.random() * 2, fill: '#c08bff', opacity: 0.9 }, parts);
              P.push({ c, x: 118, y: 194 + (Math.random() - 0.5) * 8, vx: 90 + Math.random() * 60, vy: (Math.random() - 0.5) * 50, stuck: 0, life: 0 });
            }
          }
          let attached = 0;
          for (let i = P.length - 1; i >= 0; i--) {
            const p = P[i];
            p.life += dt;
            if (p.stuck > 0) {
              p.stuck -= dt;
              attached++;
              if (p.stuck <= 0) {
                p.vx = (Math.random() - 0.5) * 30;
                p.vy = -40 - Math.random() * 30;
                p.free = true;
              }
            } else {
              const tx = s.tx + s.tubeW / 2;
              if (!p.free) {
                p.vx += (tx - p.x) * 0.25 * dt + (Math.random() - 0.5) * 60 * dt;
                p.vy += (fy - p.y) * 0.9 * dt + (Math.random() - 0.5) * 60 * dt;
              }
              p.x += p.vx * dt;
              p.y += p.vy * dt;
              if (!p.free && p.x > tubeBox.x0 + 6 && p.x < tubeBox.x1 - 6 && p.y > tubeBox.y0 - 4 && p.y < tubeBox.y1 + 4) {
                p.stuck = 2.5 + Math.random() * 2.5;
                p.y = Math.random() < 0.5 ? tubeBox.y0 + 1 : tubeBox.y1 - 1;
                p.c.setAttribute('fill', '#e3c4ff');
              }
            }
            if (p.free) p.fade = (p.fade || 0) + dt;
            const op = p.free ? Math.max(0, 0.9 - p.fade * 0.6) : 0.9;
            p.c.setAttribute('cx', p.x);
            p.c.setAttribute('cy', p.y);
            p.c.setAttribute('opacity', op);
            if (op <= 0.02 || p.life > 14 || p.x > 590) {
              p.c.remove();
              P.splice(i, 1);
            }
          }
          const want = Math.min(1, attached / 26);
          level += (want - level) * Math.min(1, dt * 3);
          const res = 1 - 0.85 * level;
          bar.setAttribute('height', 222 * res);
          bar.setAttribute('y', 104 + 222 * (1 - res));
          bar.setAttribute('fill', mix('#e8925a', '#57e39a', level));
          word.textContent = res > 0.7 ? 'High' : res > 0.4 ? 'Medium' : 'Low';
          word.setAttribute('fill', res > 0.7 ? C.copperHi : res > 0.4 ? C.yellow : C.ok);
          sub.textContent = res > 0.7 ? 'little current' : 'current flows easier';
          cur.setSpeed(0.05 + level * 0.45);
          resR.set(word.textContent);
          const m = level > 0.3 ? 'gas' : level < 0.08 && mode === 'gas' ? 'clear' : mode;
          if (m !== mode) {
            mode = m;
            setCaption(m === 'gas' ? 'Gas on the hot film lowers its resistance: current flows more easily.' : 'Gas gone: the resistance climbs back up.');
          }
        });
        return () => {
          stop();
          cur.stop();
        };
      },
    },
    {
      title: 'Voltage divider',
      caption: 'The Arduino reads voltage, not resistance. A load resistor turns one into the other.',
      build({ svg, controls }) {
        paints(svg);
        const X = 200;
        label(svg, X, 44, '5 V', { size: 18, color: C.wire5v });
        const path = wire(svg, `M${X} 58 L${X} 392`, { color: C.copper, width: 5 });
        // sensor (variable resistor)
        const sensBody = el('rect', { x: X - 22, y: 86, width: 44, height: 112, rx: 8, fill: C.panel2, stroke: C.copper, 'stroke-width': 2 }, svg);
        const sensZig = el('path', { d: `M${X} 92 L${X} 100 ${[...Array(8)].map((_, i) => `L${X + (i % 2 ? -12 : 12)} ${106 + i * 10}`).join(' ')} L${X} 186 L${X} 192`, fill: 'none', stroke: C.copperHi, 'stroke-width': 3, 'stroke-linejoin': 'round' }, svg);
        el('path', { d: `M${X - 30} 180 L${X + 28} 104`, stroke: C.ink, 'stroke-width': 2 }, svg);
        el('path', { d: `M${X + 28} 104 L${X + 16} 108 L${X + 24} 116 Z`, fill: C.ink }, svg);
        label(svg, 156, 124, 'Gas sensor', { size: 15, color: C.ink, anchor: 'end' });
        const rsTxt = label(svg, 156, 148, '', { size: 14, color: C.copperHi, anchor: 'end', font: 'JetBrains Mono', weight: 600 });
        // node to A0
        el('circle', { cx: X, cy: 225, r: 7, fill: C.flux }, svg);
        el('path', { d: `M${X} 225 L292 225`, stroke: C.flux, 'stroke-width': 4 }, svg);
        box(svg, 292, 208, 64, 34, { fill: C.pcb, stroke: '#14a3ae', r: 8 });
        label(svg, 324, 225, 'A0', { size: 17, color: '#fff' });
        // load resistor
        el('rect', { x: X - 22, y: 252, width: 44, height: 100, rx: 8, fill: C.panel2, stroke: C.ink3, 'stroke-width': 2 }, svg);
        el('path', { d: `M${X} 258 L${X} 264 ${[...Array(8)].map((_, i) => `L${X + (i % 2 ? -12 : 12)} ${270 + i * 9}`).join(' ')} L${X} 340 L${X} 346`, fill: 'none', stroke: C.ink2, 'stroke-width': 3, 'stroke-linejoin': 'round' }, svg);
        label(svg, 156, 290, 'Load resistor', { size: 15, color: C.ink, anchor: 'end' });
        label(svg, 156, 314, '4.7 kΩ', { size: 14, color: C.ink2, anchor: 'end', font: 'JetBrains Mono', weight: 600 });
        // ground
        el('path', { d: `M${X - 22} 394 L${X + 22} 394 M${X - 14} 402 L${X + 14} 402 M${X - 6} 410 L${X + 6} 410`, stroke: C.ink2, 'stroke-width': 3, 'stroke-linecap': 'round' }, svg);
        label(svg, X + 36, 402, 'GND', { size: 13, color: C.ink3, anchor: 'start' });
        const dots = flow(svg, path, { count: 14, color: C.flux, r: 3.5, speed: 0.1 });

        // stacked bar: how the 5 V is shared
        label(svg, 435, 50, '5 V SHARED', { size: 12, color: C.ink3 });
        el('rect', { x: 408, y: 68, width: 54, height: 304, rx: 8, fill: C.panel2, stroke: C.line }, svg);
        const topSeg = el('rect', { x: 412, y: 72, width: 46, rx: 5, fill: C.copper }, svg);
        const botSeg = el('rect', { x: 412, width: 46, rx: 5, fill: C.flux }, svg);
        const vTop = label(svg, 476, 86, '', { size: 15, color: C.copperHi, anchor: 'start' });
        label(svg, 476, 108, 'across the sensor', { size: 12, color: C.ink3, anchor: 'start', weight: 600 });
        const vBot = label(svg, 476, 334, '', { size: 15, color: C.flux, anchor: 'start' });
        label(svg, 476, 356, 'on A0', { size: 12, color: C.ink3, anchor: 'start', weight: 600 });

        // reading card
        box(svg, 610, 68, 170, 304, { fill: C.panel, stroke: C.line, r: 12 });
        label(svg, 695, 96, 'analogRead(A0)', { size: 13, color: C.ink2, font: 'JetBrains Mono', weight: 500 });
        const big = label(svg, 695, 156, '', { size: 46, color: C.flux });
        el('rect', { x: 626, y: 208, width: 138, height: 10, rx: 5, fill: C.panel2, stroke: C.line }, svg);
        const fill = el('rect', { x: 626, y: 208, height: 10, rx: 5, fill: C.flux }, svg);
        label(svg, 626, 236, '0', { size: 12, color: C.ink3, anchor: 'start' });
        label(svg, 764, 236, '1023', { size: 12, color: C.ink3, anchor: 'end' });
        label(svg, 695, 290, 'More gas,', { size: 15, color: C.ink2 });
        label(svg, 695, 314, 'bigger number', { size: 15, color: C.ink2 });

        const reading = readout(controls, 'analogRead');
        slider(controls, {
          label: 'Gas amount',
          min: 0,
          max: 100,
          step: 1,
          value: 0,
          unit: '%',
          onInput: (pct) => {
            const raw = Math.round(rawFromGas(pct / 100));
            const v = (raw * 5) / 1023;
            const rs = RL * (5 / v - 1);
            rsTxt.textContent = `Rs ${rs >= 10 ? rs.toFixed(0) : rs.toFixed(1)} kΩ`;
            const hA0 = (v / 5) * 296;
            topSeg.setAttribute('height', 296 - hA0);
            botSeg.setAttribute('y', 72 + 296 - hA0);
            botSeg.setAttribute('height', hA0);
            vTop.textContent = `${(5 - v).toFixed(2)} V`;
            vBot.textContent = `${v.toFixed(2)} V`;
            big.textContent = String(raw);
            fill.setAttribute('width', 138 * (raw / 1023));
            reading.set(String(raw));
            sensBody.setAttribute('stroke', mix('#e8925a', '#57e39a', pct / 100));
            sensZig.setAttribute('stroke-width', 3 + (pct / 100) * 3);
            dots.setSpeed(0.03 + (5 / (rs + RL)) * 0.25);
          },
        }).set(0);
        return () => dots.stop();
      },
    },
    {
      title: 'Alarm line',
      caption: 'Hold Release gas. Above 410 the alarm fires.',
      build({ svg, controls, setCaption }) {
        paints(svg);
        box(svg, 40, 50, 520, 320, { fill: C.panel, stroke: C.line, r: 12 });
        label(svg, 60, 72, 'GAS READING OVER TIME', { size: 12, color: C.ink3, anchor: 'start' });
        const Y = (v) => 345 - (v / 1023) * 250;
        label(svg, 84, Y(1023), '1023', { size: 12, color: C.ink3, anchor: 'end' });
        label(svg, 84, Y(0), '0', { size: 12, color: C.ink3, anchor: 'end' });
        label(svg, 84, Y(THRESHOLD), '410', { size: 13, color: C.alert, anchor: 'end' });
        el('line', { x1: 94, y1: Y(1023), x2: 540, y2: Y(1023), stroke: C.line2, 'stroke-dasharray': '3 6' }, svg);
        el('line', { x1: 94, y1: Y(0), x2: 540, y2: Y(0), stroke: C.line2 }, svg);
        const danger = el('rect', { x: 94, y: Y(1023), width: 446, height: Y(THRESHOLD) - Y(1023), fill: C.alert, opacity: 0.05 }, svg);
        el('line', { x1: 94, y1: Y(THRESHOLD), x2: 540, y2: Y(THRESHOLD), stroke: C.alert, 'stroke-width': 2, 'stroke-dasharray': '8 6' }, svg);
        label(svg, 536, Y(THRESHOLD) - 14, 'alarm line', { size: 12, color: C.alert, anchor: 'end' });
        const area = el('polygon', { fill: C.flux, opacity: 0.1 }, svg);
        const glow = el('polyline', { fill: 'none', stroke: C.flux, 'stroke-width': 7, opacity: 0.18 }, svg);
        const line = el('polyline', { fill: 'none', stroke: C.flux, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, svg);
        const head = el('circle', { r: 5, fill: C.flux, filter: 'url(#glow)' }, svg);

        box(svg, 580, 50, 200, 190, { fill: C.panel, stroke: C.line, r: 12 });
        const al = siren(svg, 680, 136);
        const status = label(svg, 680, 205, 'SAFE', { size: 24, color: C.ok });
        box(svg, 580, 256, 200, 114, { fill: C.panel, stroke: C.line, r: 12 });
        label(svg, 680, 282, 'gas > 410', { size: 15, color: C.ink2, font: 'JetBrains Mono', weight: 500 });
        const res = label(svg, 680, 314, 'false', { size: 22, color: C.ink3, font: 'JetBrains Mono', weight: 700 });
        const outs = label(svg, 680, 346, 'LED and buzzer OFF', { size: 12, color: C.ink3 });

        const N = 150;
        const data = new Array(N).fill(85);
        let g = 0;
        let acc = 0;
        let releasing = false;
        let alarmOn = false;
        hold(controls, 'Release gas', (v) => { releasing = v; });
        const reading = readout(controls, 'analogRead');
        const stop = loop((time, dt) => {
          g = Math.max(0, Math.min(1, g + (releasing ? 0.42 : -0.1) * dt));
          acc += dt;
          while (acc > 1 / 20) {
            acc -= 1 / 20;
            data.shift();
            data.push(Math.max(0, Math.min(1023, rawFromGas(g) + (Math.random() - 0.5) * 8)));
          }
          const pts = data.map((v, i) => `${(94 + (i / (N - 1)) * 446).toFixed(1)},${Y(v).toFixed(1)}`);
          line.setAttribute('points', pts.join(' '));
          glow.setAttribute('points', pts.join(' '));
          area.setAttribute('points', `94,${Y(0)} ${pts.join(' ')} 540,${Y(0)}`);
          const v = Math.round(data[N - 1]);
          head.setAttribute('cx', 540);
          head.setAttribute('cy', Y(v));
          const on = v > THRESHOLD;
          al.set(on, time);
          danger.setAttribute('opacity', on ? 0.12 : 0.05);
          reading.set(String(v));
          if (on !== alarmOn) {
            alarmOn = on;
            status.textContent = on ? 'ALARM' : 'SAFE';
            status.setAttribute('fill', on ? C.alert : C.ok);
            res.textContent = on ? 'true' : 'false';
            res.setAttribute('fill', on ? C.alert : C.ink3);
            outs.textContent = on ? 'LED and buzzer ON' : 'LED and buzzer OFF';
            setCaption(on ? 'Reading above 410: the if is true, LED and buzzer switch on.' : 'Back to 410 or below: the alarm switches off.');
          }
          head.setAttribute('fill', on ? C.alert : C.flux);
        });
        return stop;
      },
    },
    {
      title: 'Six pins',
      caption: 'Six pins, three jobs: H heats, A and B are the two sides of the film.',
      build({ svg, controls, tl, setCaption }) {
        paints(svg);
        const CX = 250;
        const CY = 225;
        el('circle', { cx: CX, cy: CY, r: 128, fill: 'url(#gsBase)', stroke: '#566064', 'stroke-width': 2 }, svg);
        el('circle', { cx: CX, cy: CY, r: 116, fill: 'url(#gsCap)' }, svg);
        el('circle', { cx: CX, cy: CY, r: 116, fill: 'url(#gsMesh)', opacity: 0.5 }, svg);
        label(svg, CX, 84, 'SEEN FROM BELOW, X-RAY', { size: 12, color: C.ink3 });
        // film block
        const film = el('rect', { x: CX - 92, y: CY - 18, width: 184, height: 36, rx: 18, fill: 'url(#gsTube)', stroke: '#c8b08e', 'stroke-width': 1.5 }, svg);
        const xs = [CX - 70, CX, CX + 70];
        const topY = CY - 72;
        const botY = CY + 72;
        // A and B leads to the film
        const leadA = [xs[0], xs[2]].map((x) => el('line', { x1: x, y1: topY, x2: x, y2: CY - 18, stroke: '#c9a227', 'stroke-width': 3 }, svg));
        const leadB = [xs[0], xs[2]].map((x) => el('line', { x1: x, y1: CY + 18, x2: x, y2: botY, stroke: '#c9a227', 'stroke-width': 3 }, svg));
        // heater from H1 to H2
        const hz = `M${CX} ${topY} L${CX} ${CY - 34} ${[...Array(10)].map((_, i) => `L${CX + (i % 2 ? -9 : 9)} ${CY - 28 + i * 6.4}`).join(' ')} L${CX} ${CY + 34} L${CX} ${botY}`;
        const heatGlow = el('path', { d: hz, fill: 'none', stroke: '#ff9a3d', 'stroke-width': 9, opacity: 0, filter: 'url(#glow)' }, svg);
        const heater = el('path', { d: hz, fill: 'none', stroke: '#c56a2c', 'stroke-width': 3, 'stroke-linejoin': 'round' }, svg);
        const pins = {};
        [['A1', 0, topY], ['H1', 1, topY], ['A2', 2, topY], ['B1', 0, botY], ['H2', 1, botY], ['B2', 2, botY]].forEach(([n, i, y]) => {
          const ring = el('circle', { cx: xs[i], cy: y, r: 17, fill: 'none', stroke: C.flux, 'stroke-width': 3, opacity: 0 }, svg);
          el('circle', { cx: xs[i], cy: y, r: 11, fill: '#d6b13a', stroke: '#fff4b8', 'stroke-width': 1.5 }, svg);
          const t = label(svg, xs[i], y < CY ? y - 30 : y + 30, n, { size: 16, color: C.ink });
          pins[n] = { ring, t };
        });

        const rows = [
          { key: 'H', pins: ['H1', 'H2'], y: 120, c: C.copperHi, name: 'H1 and H2: heater', sub: 'H1 to 5 V, H2 to GND' },
          { key: 'A', pins: ['A1', 'A2'], y: 225, c: C.wire5v, name: 'A1 and A2: film side A', sub: 'A1 to 5 V' },
          { key: 'B', pins: ['B1', 'B2'], y: 330, c: C.flux, name: 'B1 and B2: film side B', sub: 'B1 to A0, 4.7 kΩ to GND' },
        ];
        const rowEls = rows.map((r) => {
          const g = group(svg, { opacity: 0.25 });
          box(g, 430, r.y - 42, 350, 84, { fill: C.panel, stroke: r.c, r: 12 });
          el('rect', { x: 430, y: r.y - 42, width: 8, height: 84, rx: 4, fill: r.c }, g);
          label(g, 456, r.y - 13, r.name, { size: 17, color: r.c, anchor: 'start' });
          label(g, 456, r.y + 15, r.sub, { size: 14, color: C.ink2, anchor: 'start', font: 'JetBrains Mono', weight: 500 });
          return g;
        });
        const hPath = el('path', { d: hz, fill: 'none', stroke: 'none' }, svg);
        const fPath = el('path', { d: `M${xs[0]} ${topY} L${xs[0]} ${botY}`, fill: 'none', stroke: 'none' }, svg);
        const fPath2 = el('path', { d: `M${xs[2]} ${topY} L${xs[2]} ${botY}`, fill: 'none', stroke: 'none' }, svg);
        const hFlow = flow(svg, hPath, { count: 7, color: '#ffd27a', r: 3.5, speed: 0.3 });
        const fFlow = flow(svg, fPath, { count: 6, color: C.flux, r: 3.5, speed: 0.25 });
        const fFlow2 = flow(svg, fPath2, { count: 6, color: C.flux, r: 3.5, speed: 0.25 });
        hFlow.show(false);
        fFlow.show(false);
        fFlow2.show(false);

        let cur = null;
        const focus = (key) => {
          rows.forEach((r, i) => {
            const on = r.key === key || key === 'all';
            rowEls[i].setAttribute('opacity', on ? 1 : 0.25);
            r.pins.forEach((p) => pins[p].ring.setAttribute('opacity', r.key === key ? 1 : 0));
          });
          const heat = key === 'H' || key === 'all';
          heatGlow.setAttribute('opacity', heat ? 0.8 : 0);
          heater.setAttribute('stroke', heat ? '#ffd27a' : '#c56a2c');
          hFlow.show(key === 'H');
          const filmOn = key === 'A' || key === 'B';
          fFlow.show(filmOn);
          fFlow2.show(filmOn);
          film.setAttribute('stroke', filmOn ? C.flux : '#c8b08e');
          [...leadA, ...leadB].forEach((l) => l.setAttribute('stroke', filmOn ? C.flux : '#c9a227'));
          if (key === 'H') setCaption('H1 to H2 is the heater coil. Current through it keeps the film hot.');
          if (key === 'A') setCaption('A1 and A2 are joined inside: one side of the sensing film, fed 5 V.');
          if (key === 'B') setCaption('B1 and B2 are the other side. B1 goes to A0 with the load resistor.');
          if (key === 'all') setCaption('Six pins, three jobs: H heats, A and B are the two sides of the film.');
        };
        const play = () => {
          if (cur) cur.kill();
          const t = tl();
          cur = t;
          t.call(focus, ['H'], 0.4).call(focus, ['A'], 3.4).call(focus, ['B'], 6.4).call(focus, ['all'], 9.6);
        };
        button(controls, 'Heater', () => { if (cur) cur.kill(); focus('H'); });
        button(controls, 'Side A', () => { if (cur) cur.kill(); focus('A'); });
        button(controls, 'Side B', () => { if (cur) cur.kill(); focus('B'); });
        button(controls, 'Play all', play);
        play();
        return () => {
          hFlow.stop();
          fFlow.stop();
          fFlow2.stop();
        };
      },
    },
  ],
};
