// Jumper wire explainer: a wire is a path for current; colour is only a label; a loop must be closed; never short 5 V to GND.
import { el, group, label, box, flow, loop, toggle, button, readout, C } from '../kit.js';

function grad(node, id, stops, { x1 = 0, y1 = 0, x2 = 0, y2 = 1 } = {}) {
  const root = node.ownerSVGElement || node;
  if (!root.querySelector('#' + id)) {
    const d = root.querySelector('defs') || el('defs', {}, root);
    const g = el('linearGradient', { id, x1, y1, x2, y2 }, d);
    stops.forEach(([o, c, op = 1]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op }, g));
  }
  return `url(#${id})`;
}

// A jumper wire along path d: dark outline, coloured insulation and a soft sheen.
function jumper(parent, d, color, { width = 10 } = {}) {
  const g = group(parent);
  const edge = el('path', { d, fill: 'none', stroke: '#05090a', 'stroke-width': width + 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.6 }, g);
  const core = el('path', { d, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, g);
  const sheen = el('path', { d, fill: 'none', stroke: '#fff', 'stroke-width': 2.4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: 0.28, transform: 'translate(-1.2 -2.2)' }, g);
  return {
    g,
    core,
    paths: [edge, core, sheen],
    setColor(c) {
      core.setAttribute('stroke', c);
    },
    setD(nd) {
      [edge, core, sheen].forEach((p) => p.setAttribute('d', nd));
    },
  };
}

// Male pin end: plastic housing plus metal pin. dir: down | left | right
function pinEnd(parent, x, y, dir) {
  const g = group(parent);
  const H = { down: [x - 8, y, 16, 30], left: [x - 30, y - 8, 30, 16], right: [x, y - 8, 30, 16] }[dir];
  const P = { down: [x - 3, y + 30, 6, 16], left: [x - 46, y - 3, 16, 6], right: [x + 30, y - 3, 16, 6] }[dir];
  el('rect', { x: P[0], y: P[1], width: P[2], height: P[3], rx: 1.5, fill: grad(parent, 'pinMetal', [[0, '#f1f4f6'], [1, '#9aa2aa']]) }, g);
  el('rect', { x: H[0], y: H[1], width: H[2], height: H[3], rx: 3, fill: grad(parent, 'pinBody', [[0, '#3a3e45'], [1, '#14161a']]), stroke: '#555b64', 'stroke-width': 1 }, g);
  return g;
}

function block(parent, x, y, top, text, { fill = C.pcb, stroke = '#14a3ae' } = {}) {
  const g = group(parent);
  box(g, x, y, 130, 60, { fill, stroke, r: 10 });
  label(g, x + 65, y + 19, top, { size: 11, color: '#bff4ef' });
  label(g, x + 65, y + 40, text, { size: 17, color: C.ink });
  return g;
}

// LED with legs down, anode on the left
function led(parent, x, y) {
  const g = group(parent, { transform: `translate(${x} ${y})` });
  const halo = el('circle', { cx: 0, cy: -8, r: 50, fill: C.red, opacity: 0, filter: 'url(#soft)' }, g);
  el('line', { x1: -10, y1: 30, x2: -10, y2: 80, stroke: '#cfd3d6', 'stroke-width': 4 }, g);
  el('line', { x1: 10, y1: 30, x2: 10, y2: 80, stroke: '#cfd3d6', 'stroke-width': 4 }, g);
  const dome = el('path', { d: 'M-22 30 L-22 -10 A22 22 0 0 1 22 -10 L22 30 Z', fill: '#5c1616', stroke: '#ff8f8f', 'stroke-width': 1.5 }, g);
  el('rect', { x: -26, y: 26, width: 52, height: 8, rx: 2, fill: '#4a1212' }, g);
  el('path', { d: 'M-13 18 L-13 -8 A13 13 0 0 1 -2 -21', stroke: '#fff', 'stroke-width': 3, fill: 'none', opacity: 0.3, 'stroke-linecap': 'round' }, g);
  return {
    set(k) {
      dome.setAttribute('fill', `rgb(${92 + k * 163}, ${22 + k * 68}, ${22 + k * 68})`);
      halo.setAttribute('opacity', k * 0.8);
    },
  };
}

function resistorH(parent, x, y, s = 0.55) {
  const g = group(parent, { transform: `translate(${x} ${y}) scale(${s})` });
  el('path', { d: 'M-62 -20 Q-70 -20 -70 -10 L-70 10 Q-70 20 -62 20 L-46 20 Q-40 14 -34 14 L34 14 Q40 14 46 20 L62 20 Q70 20 70 10 L70 -10 Q70 -20 62 -20 L46 -20 Q40 -14 34 -14 L-34 -14 Q-40 -14 -46 -20 Z', fill: '#dcc59a', stroke: '#b79a68', 'stroke-width': 1.5 }, g);
  [['#d43c3c', -52, 38], ['#d43c3c', -30, 28], ['#6b3f1d', -14, 28], ['#c9a227', 50, 38]].forEach(([c, bx, h]) => el('rect', { x: bx - 5, y: -h / 2, width: 10, height: h, fill: c }, g));
  el('ellipse', { cx: 0, cy: -9, rx: 54, ry: 3, fill: '#fff', opacity: 0.25 }, g);
  return g;
}

// Shared circuit for chapters 3 and 4: 5 V, red wire, 220 Ω, LED, black wire back to GND (with a gap that can open).
function circuit(svg) {
  block(svg, 40, 90, 'ARDUINO', '5 V');
  block(svg, 40, 330, 'ARDUINO', 'GND', { fill: C.wireGnd, stroke: '#5b616b' });
  const red = jumper(svg, 'M170 120 L580 120 L580 300 L606 300', C.wire5v);
  // black return wire in two halves with pin ends that can pull apart
  const left = jumper(svg, '', C.wireGnd);
  const right = jumper(svg, '', C.wireGnd);
  const endL = group(svg);
  pinEnd(endL, 0, 360, 'right');
  const endR = group(svg);
  pinEnd(endR, 0, 360, 'left');
  resistorH(svg, 380, 120);
  label(svg, 380, 88, '220 Ω', { size: 15, color: C.ink2 });
  // current dots ride on top of the wires but pass behind the LED body
  const dots = group(svg);
  const path = el('path', { d: 'M170 120 L580 120 L580 300 L606 300 L606 236 L626 236 L626 300 L680 300 L680 360 L170 360', fill: 'none', stroke: 'none' }, dots);
  const f = flow(dots, path, { count: 26, r: 4.5, speed: 0.06 });
  const lamp = led(svg, 616, 220);
  label(svg, 654, 200, 'LED', { size: 15, color: C.ink2, anchor: 'start' });
  const gapTag = label(svg, 405, 404, 'Gap', { size: 15, color: C.alert, opacity: 0 });
  const setGap = (open) => {
    // open = 1: ends apart, open = 0: pins meet at x = 405
    const gl = 359 - open * 29;
    const gr = 451 + open * 29;
    left.setD(`M170 360 L${gl} 360`);
    right.setD(`M${gr} 360 L680 360 L680 300 L626 300`);
    endL.setAttribute('transform', `translate(${gl} 0)`);
    endR.setAttribute('transform', `translate(${gr} 0)`);
    gapTag.setAttribute('opacity', open);
  };
  setGap(0);
  return { red, lamp, setGap, f, dots };
}

export default {
  id: 'wire',
  title: 'Jumper Wires',
  tagline: 'Roads for current',
  chapters: [
    {
      title: 'A path',
      caption: 'A jumper wire is a road that lets current travel from one point to another.',
      build({ svg, tl, setCaption }) {
        const d = 'M120 300 C120 110 680 110 680 300';
        const w = jumper(svg, d, C.signal, { width: 12 });
        const len = w.core.getTotalLength();
        w.paths.forEach((p) => {
          p.setAttribute('stroke-dasharray', `${len} ${len}`);
          p.setAttribute('stroke-dashoffset', len);
        });
        const ends = group(svg, { opacity: 0 });
        pinEnd(ends, 120, 300, 'down');
        pinEnd(ends, 680, 300, 'down');
        el('circle', { cx: 120, cy: 340, r: 14, fill: C.flux, opacity: 0.35, filter: 'url(#glow)' }, ends);
        el('circle', { cx: 680, cy: 340, r: 14, fill: C.flux, opacity: 0.35, filter: 'url(#glow)' }, ends);
        label(ends, 120, 384, 'Point A', { size: 16, color: C.ink2 });
        label(ends, 680, 384, 'Point B', { size: 16, color: C.ink2 });
        const track = el('path', { d, fill: 'none', stroke: 'none' }, svg);
        const f = flow(svg, track, { count: 14, r: 4.5, speed: 0.18 });
        f.show(false);
        // cut-away view
        const lens = group(svg, { opacity: 0 });
        box(lens, 280, 260, 240, 160, { fill: C.panel, stroke: C.line, r: 14 });
        label(lens, 400, 284, 'Plastic coat', { size: 14, color: C.signal });
        el('rect', { x: 300, y: 326, width: 200, height: 14, rx: 7, fill: grad(svg, 'copper', [[0, '#ffc89a'], [0.5, C.copper], [1, '#8a4a22']]) }, lens);
        el('path', { d: 'M340 312 L460 312 Q472 312 472 333 Q472 354 460 354 L340 354 Q328 354 328 333 Q328 312 340 312 Z', fill: C.signal, opacity: 0.85 }, lens);
        el('ellipse', { cx: 472, cy: 333, rx: 7, ry: 21, fill: '#5fb8cf' }, lens);
        el('ellipse', { cx: 472, cy: 333, rx: 3.5, ry: 7, fill: C.copper }, lens);
        el('rect', { x: 340, y: 316, width: 120, height: 4, rx: 2, fill: '#fff', opacity: 0.3 }, lens);
        label(lens, 400, 392, 'Copper core', { size: 14, color: C.copperHi });
        const coreDots = [0, 1, 2, 3, 4].map(() => el('circle', { cx: 300, cy: 333, r: 3.5, fill: C.flux }, lens));
        const t = tl({ delay: 0.3 });
        t.to(w.paths, { attr: { 'stroke-dashoffset': 0 }, duration: 1.4, ease: 'power2.inOut' })
          .to(ends, { opacity: 1, duration: 0.5 })
          .call(() => {
            f.show(true);
            setCaption('Current flows along the wire, from point A to point B.');
          })
          .to(lens, { opacity: 1, duration: 0.6 }, '+=1.4')
          .call(() => setCaption('Inside: copper carries the current, plastic keeps it from touching anything else.'));
        const stop = loop((s) => {
          coreDots.forEach((c, i) => {
            const k = (s * 0.35 + i / 5) % 1;
            c.setAttribute('cx', 304 + k * 192);
            c.setAttribute('opacity', k > 0.11 && k < 0.89 ? 0 : 1);
          });
        });
        return () => {
          stop();
          f.stop();
        };
      },
    },
    {
      title: 'Colours',
      caption: 'By habit: red for 5 V, black for GND, other colours for signals.',
      build({ svg, controls, setCaption }) {
        const rows = [
          { y: 110, name: '5 V', carries: '5 V', color: C.wire5v },
          { y: 200, name: 'GND', carries: '0 V', color: C.wireGnd },
          { y: 290, name: 'Signal', carries: '0 or 5 V', color: C.green },
        ];
        const flows = [];
        const built = rows.map((r) => {
          const d = `M250 ${r.y} C350 ${r.y + 26} 460 ${r.y + 26} 560 ${r.y}`;
          const w = jumper(svg, d, r.color);
          pinEnd(svg, 250, r.y, 'left');
          pinEnd(svg, 560, r.y, 'right');
          label(svg, 186, r.y, r.name, { size: 18, color: C.ink, anchor: 'end' });
          const p = group(svg);
          box(p, 640, r.y - 17, 130, 34, { fill: C.panel, stroke: C.line, r: 17 });
          label(p, 705, r.y + 1, r.carries, { size: 16, color: r.name === 'Signal' ? C.signal : r.name === '5 V' ? '#ff8a90' : C.ink2 });
          const track = el('path', { d, fill: 'none', stroke: 'none' }, svg);
          const f = flow(svg, track, { count: 7, r: 3.5, speed: 0.2, color: r.name === 'GND' ? C.ink3 : C.flux });
          flows.push(f);
          return { ...r, w, f };
        });
        // the standard, as three chips
        [['Red', '5 V', C.wire5v, 175], ['Black', 'GND', '#6b717b', 400], ['Others', 'signals', C.green, 625]].forEach(([c, n, col, x]) => {
          const g = group(svg);
          box(g, x - 90, 372, 180, 40, { fill: C.panel2, stroke: col, r: 20 });
          el('circle', { cx: x - 68, cy: 392, r: 8, fill: col }, g);
          label(g, x + 12, 393, `${c} = ${n}`, { size: 15, color: C.ink });
        });
        const palette = [C.green, C.yellow, C.blue, '#ff9a3c', '#c46bff', '#e9f1ec'];
        let pi = 0;
        button(controls, 'Repaint signal wire', () => {
          pi = (pi + 1) % palette.length;
          built[2].w.setColor(palette[pi]);
          setCaption('New colour, same job. The signal still travels exactly the same.');
        });
        toggle(controls, {
          label: '5 V wire colour',
          on: false,
          labels: ['Red', 'Black'],
          onChange: (v) => {
            built[0].w.setColor(v ? C.wireGnd : C.wire5v);
            setCaption(v ? 'Still 5 V! Colour cannot change electricity, but now it is easy to mix up.' : 'Red for 5 V again: colour helps people, not electrons.');
          },
        });
        return () => flows.forEach((f) => f.stop());
      },
    },
    {
      title: 'Closed loop',
      caption: 'Current needs a full loop: out of 5 V, through the parts, back to GND.',
      build({ svg, controls, setCaption, gsap }) {
        const c = circuit(svg);
        const amps = readout(controls, 'Current');
        const st = { open: 0 };
        let closed = true;
        toggle(controls, {
          label: 'Loop',
          on: true,
          labels: ['Broken', 'Closed'],
          onChange: (v) => {
            closed = v;
            gsap.to(st, { open: v ? 0 : 1, duration: 0.5, ease: 'power2.inOut', onUpdate: () => c.setGap(st.open) });
            setCaption(v ? 'Loop closed: current flows all the way round and the LED lights.' : 'One gap anywhere and the current stops everywhere. The LED goes dark.');
          },
        });
        const stop = loop(() => {
          c.f.setSpeed(closed ? 0.06 : 0);
          c.lamp.set(closed ? 0.9 : 0);
          amps.set(closed ? '14 mA' : '0 mA');
        });
        return () => {
          stop();
          c.f.stop();
          gsap.killTweensOf(st);
        };
      },
    },
    {
      title: 'Short circuit',
      caption: 'Never wire 5 V straight to GND. Try it here, safely.',
      build({ svg, controls, setCaption }) {
        const c = circuit(svg);
        const sd = 'M105 150 C178 196 178 284 105 330';
        const shortG = group(svg, { opacity: 0 });
        const sw = jumper(shortG, sd, C.wire5v, { width: 9 });
        const hot = el('path', { d: sd, fill: 'none', stroke: C.copperHi, 'stroke-width': 22, opacity: 0, filter: 'url(#glow)' }, shortG);
        const sTrack = el('path', { d: sd, fill: 'none', stroke: 'none' }, shortG);
        const sf = flow(shortG, sTrack, { count: 10, r: 4, speed: 1.4, color: '#fff6c2' });
        const warn = group(svg, { opacity: 0 });
        el('circle', { cx: 340, cy: 225, r: 52, fill: C.alert, opacity: 0.18, filter: 'url(#soft)' }, warn);
        el('path', { d: 'M340 192 L374 252 L306 252 Z', fill: C.alert, stroke: '#ffb0b4', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, warn);
        label(warn, 340, 232, '!', { size: 26, color: C.bg, weight: 800 });
        label(warn, 340, 284, 'Short circuit', { size: 20, color: C.alert });
        const amps = readout(controls, 'Current');
        let shorted = false;
        let heat = 0;
        let stage = '';
        toggle(controls, {
          label: 'Wire 5 V to GND',
          on: false,
          labels: ['Off', 'Connected'],
          onChange: (v) => {
            shorted = v;
            stage = '';
          },
        });
        const stop = loop((t, dt) => {
          heat = shorted ? Math.min(1, heat + dt * 0.5) : Math.max(0, heat - dt * 1.5);
          shortG.setAttribute('opacity', shorted ? 1 : Math.min(1, heat * 2));
          sf.show(shorted);
          hot.setAttribute('opacity', heat * (0.55 + Math.sin(t * 9) * 0.2));
          sw.setColor(heat > 0.3 ? C.copperHi : C.wire5v);
          warn.setAttribute('opacity', shorted ? 0.7 + Math.sin(t * 7) * 0.3 : 0);
          c.f.setSpeed(shorted ? 0.004 : 0.06);
          c.lamp.set(shorted ? 0.05 : 0.9);
          amps.set(shorted ? 'over 500 mA' : '14 mA');
          const s = !shorted ? 'safe' : heat < 0.6 ? 'rush' : 'hot';
          if (s !== stage) {
            stage = s;
            setCaption(
              {
                safe: 'Normal: current goes through the resistor and LED. About 14 mA.',
                rush: 'Short circuit! Current takes the easy path and skips the LED.',
                hot: 'The wire gets hot and the board can be damaged. Unplug it fast.',
              }[s]
            );
          }
        });
        return () => {
          stop();
          sf.stop();
          c.f.stop();
        };
      },
    },
  ],
};
