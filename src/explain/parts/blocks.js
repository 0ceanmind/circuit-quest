// How Tinkercad code blocks work: order, categories, snapping, blink, if/else and serial print.
import { el, group, label, box, loop, slider, button, hold, readout, gsap, C } from '../kit.js';

// ---------- helpers (local to this file) ----------
const CAT = { output: '#3d7be0', input: '#9b59d0', control: '#f0932b', math: '#3fae5a', vars: '#e0474c' };
const CW = 7.3; // px per character at 13px

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
function mix(a, b, t) {
  const A = hex(a);
  const B = hex(b);
  return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`;
}
const dark = (c) => mix(c, '#000000', 0.35);
const txt = (p, x, y, s, o = {}) => label(p, x, y, s, { size: 13, color: '#fff', anchor: 'start', font: 'Barlow', weight: 700, ...o });

// parts: 'text' | { v: 'slot value' } | { r: [...parts], c: colour } (a round reporter)
function measure(parts) {
  return parts.reduce((w, p, i) => w + (i ? 6 : 0) + (typeof p === 'string' ? p.length * CW : p.v !== undefined ? String(p.v).length * CW + 16 : measure(p.r) + 20), 0);
}
function depth(parts) {
  return parts.reduce((d, p) => Math.max(d, p && p.r ? 1 + depth(p.r) : 0), 0);
}
function drawParts(g, x, cy, parts) {
  const slots = [];
  parts.forEach((p, i) => {
    if (i) x += 6;
    if (typeof p === 'string') {
      txt(g, x, cy, p);
      x += p.length * CW;
    } else if (p.v !== undefined) {
      const w = String(p.v).length * CW + 16;
      el('rect', { x, y: cy - 10, width: w, height: 20, rx: 10, fill: '#fff', opacity: 0.95 }, g);
      slots.push(txt(g, x + w / 2, cy, String(p.v), { color: '#1f2d36', anchor: 'middle' }));
      x += w;
    } else {
      const w = measure(p.r) + 20;
      const hh = 22 + depth(p.r) * 8;
      el('rect', { x, y: cy - hh / 2, width: w, height: hh, rx: hh / 2, fill: p.c, stroke: dark(p.c), 'stroke-width': 1 }, g);
      slots.push(...drawParts(g, x + 10, cy, p.r));
      x += w;
    }
  });
  return slots;
}

// Puzzle outline: notch on top, tab below
function stackPath(x, y, w, h) {
  return `M${x + 5} ${y} h10 l5 5 h14 l5 -5 H${x + w - 5} a5 5 0 0 1 5 5 V${y + h - 5} a5 5 0 0 1 -5 5 H${x + 39} l-5 5 h-14 l-5 -5 H${x + 5} a5 5 0 0 1 -5 -5 V${y + 5} a5 5 0 0 1 5 -5 Z`;
}
// C-shaped block with one or more mouths
function cPath(x, y, w, bars, mouths, arm = 18) {
  let d = `M${x + 5} ${y} h10 l5 5 h14 l5 -5 H${x + w - 5} a5 5 0 0 1 5 5`;
  let cy = y;
  bars.forEach((bh, i) => {
    cy += bh;
    if (i === bars.length - 1) {
      d += ` V${cy - 5} a5 5 0 0 1 -5 5 H${x + 39} l-5 5 h-14 l-5 -5 H${x + 5} a5 5 0 0 1 -5 -5 V${y + 5} a5 5 0 0 1 5 -5 Z`;
      return;
    }
    d += ` V${cy - 5} a5 5 0 0 1 -5 5 H${x + arm + 39} l-5 5 h-14 l-5 -5 H${x + arm + 5} a5 5 0 0 0 -5 5`;
    cy += mouths[i];
    d += ` V${cy - 5} a5 5 0 0 0 5 5 H${x + arm + 15} l5 5 h14 l5 -5 H${x + w - 5} a5 5 0 0 1 5 5`;
  });
  return d;
}

// One stack block. Positioned with translate + scale; returns geometry for the runner.
function block(parent, x, y, color, parts, s = 1) {
  const h = 36 + Math.max(0, depth(parts) - 1) * 8;
  const w = Math.max(80, measure(parts) + 24);
  const g = group(parent, { transform: `translate(${x} ${y}) scale(${s})` });
  const d = stackPath(0, 0, w, h);
  el('path', { d, fill: '#000', opacity: 0.3, transform: 'translate(2 3)' }, g);
  el('path', { d, fill: color, stroke: dark(color), 'stroke-width': 1.2 }, g);
  el('path', { d: `M6 2.6 H14 M40 2.6 H${w - 6}`, stroke: '#fff', opacity: 0.3, 'stroke-width': 1.4, 'stroke-linecap': 'round' }, g);
  const glow = el('path', { d, fill: 'none', stroke: C.flux, 'stroke-width': 3, opacity: 0, filter: 'url(#glow)' }, g);
  const slots = drawParts(g, 12, h / 2, parts);
  return { g, w, h, s, x, y, glow, slots, color, cy: y + (s * h) / 2, right: x + s * w };
}

// Round reporter block on its own (Input and Math values)
function reporter(parent, x, y, color, parts, s = 1) {
  const g = group(parent, { transform: `translate(${x} ${y}) scale(${s})` });
  const w = measure(parts) + 24;
  const hh = 30 + Math.max(0, depth(parts) - 0) * 6;
  el('rect', { x: 2, y: 3, width: w, height: hh, rx: hh / 2, fill: '#000', opacity: 0.3 }, g);
  el('rect', { x: 0, y: 0, width: w, height: hh, rx: hh / 2, fill: color, stroke: dark(color), 'stroke-width': 1.2 }, g);
  drawParts(g, 12, hh / 2, parts);
  return { g, w, h: hh };
}

// LED drawn over a vertical wire, brightness 0..1
const LEDC = { red: ['#5c1a1a', '#ff6060', C.red], green: ['#14402a', '#63ffa4', C.green], yellow: ['#4d4010', '#ffe46a', C.yellow] };
function led(parent, x, y, color = 'red') {
  const [dk, lit, glowC] = LEDC[color];
  const g = group(parent, { transform: `translate(${x} ${y})` });
  const halo = el('circle', { cx: 0, cy: -6, r: 50, fill: glowC, opacity: 0, filter: 'url(#soft)' }, g);
  const dome = el('path', { d: 'M-22 30 L-22 -10 A22 22 0 0 1 22 -10 L22 30 Z', fill: dk, stroke: mix(lit, '#ffffff', 0.3), 'stroke-width': 1.5 }, g);
  el('rect', { x: -26, y: 26, width: 52, height: 8, rx: 2, fill: mix(dk, '#000000', 0.35) }, g);
  el('path', { d: 'M-13 18 L-13 -10 A13 13 0 0 1 -4 -22', fill: 'none', stroke: '#fff', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.28 }, g);
  const core = el('circle', { cx: 0, cy: -4, r: 8, fill: '#fff', opacity: 0, filter: 'url(#glow)' }, g);
  let cur = 0;
  let target = 0;
  return {
    set(k) { target = k; },
    tick(dt) {
      cur += (target - cur) * Math.min(1, dt * 14);
      dome.setAttribute('fill', mix(dk, lit, cur));
      halo.setAttribute('opacity', cur * 0.8);
      core.setAttribute('opacity', cur * 0.75);
    },
  };
}

// Arduino strip that parts plug into from above
function boardStrip(parent, x, y, w) {
  const g = group(parent);
  el('rect', { x: x + 4, y: y + 8, width: w, height: 60, rx: 10, fill: '#000', opacity: 0.4, filter: 'url(#soft)' }, g);
  box(g, x, y, w, 60, { fill: C.pcb, stroke: '#19b3bf', r: 10 });
  el('rect', { x: x + 8, y: y + 6, width: w - 16, height: 3, rx: 1.5, fill: '#fff', opacity: 0.14 }, g);
  label(g, x + w / 2, y + 36, 'ARDUINO', { size: 14, color: '#bff4ef' });
  return g;
}
const vwire = (p, x, y1, y2, color = C.copper) => el('path', { d: `M${x} ${y1} L${x} ${y2}`, stroke: color, 'stroke-width': 5, 'stroke-linecap': 'round', fill: 'none' }, p);

// Glowing play-head marker
function marker(parent) {
  const g = group(parent);
  el('path', { d: 'M-9 -8 L5 0 L-9 8 Z', fill: C.flux, filter: 'url(#glow)' }, g);
  return g;
}

// Progress ring for wait blocks
function waitRing(parent) {
  const g = group(parent, { opacity: 0 });
  el('circle', { cx: 0, cy: 0, r: 11, fill: 'none', stroke: C.line, 'stroke-width': 3 }, g);
  const arc = el('circle', { cx: 0, cy: 0, r: 11, fill: 'none', stroke: CAT.control, 'stroke-width': 3, 'stroke-dasharray': 69.1, 'stroke-dashoffset': 69.1, transform: 'rotate(-90)', 'stroke-linecap': 'round' }, g);
  return {
    show(x, y, p) {
      g.setAttribute('opacity', 1);
      g.setAttribute('transform', `translate(${x} ${y})`);
      arc.setAttribute('stroke-dashoffset', 69.1 * (1 - p));
    },
    hide() { g.setAttribute('opacity', 0); },
  };
}

// Walks a play-head down a list of blocks, then back to the top along loopPath, forever.
function runner(items, { mk, loopPath, speed = () => 1, onEnter, onProgress, onLoop }) {
  let i = 0;
  let t = 0;
  let phase = 'run';
  const L = loopPath ? loopPath.getTotalLength() : 0;
  const lv = items.map(() => 0);
  const enter = (k) => {
    i = k;
    t = 0;
    phase = 'run';
    if (onEnter) onEnter(k);
  };
  let started = false;
  return (dt) => {
    if (!started) {
      started = true;
      enter(0);
    }
    t += dt * speed();
    if (phase === 'run') {
      const it = items[i];
      if (onProgress) onProgress(i, Math.min(1, t / it.dur));
      mk.setAttribute('transform', `translate(${it.mx} ${it.cy})`);
      if (t >= it.dur) {
        if (i + 1 < items.length) enter(i + 1);
        else {
          phase = 'back';
          t = 0;
        }
      }
    } else {
      const k = Math.min(1, t / 0.9);
      if (loopPath) {
        const p = loopPath.getPointAtLength(k * L);
        mk.setAttribute('transform', `translate(${p.x} ${p.y})`);
      }
      if (k >= 1) {
        if (onLoop) onLoop();
        enter(0);
      }
    }
    items.forEach((it, k) => {
      lv[k] += ((phase === 'run' && k === i ? 1 : 0) - lv[k]) * Math.min(1, dt * 12);
      it.glow.setAttribute('opacity', lv[k]);
    });
  };
}

// Loop-back arrow from the bottom of a stack to its top, on the left
function loopArrow(parent, x, top, bottom) {
  const d = `M${x + 22} ${bottom} C${x - 22} ${bottom} ${x - 26} ${bottom - 8} ${x - 26} ${bottom - 36} L${x - 26} ${top + 26} C${x - 26} ${top + 6} ${x - 20} ${top} ${x - 2} ${top}`;
  el('path', { d, fill: 'none', stroke: C.flux, 'stroke-width': 10, opacity: 0.08, 'stroke-linecap': 'round' }, parent);
  const p = el('path', { d, fill: 'none', stroke: C.flux, 'stroke-width': 2.5, 'stroke-dasharray': '7 7', opacity: 0.75, 'stroke-linecap': 'round' }, parent);
  el('path', { d: `M${x - 10} ${top - 6} L${x - 2} ${top} L${x - 10} ${top + 6}`, fill: 'none', stroke: C.flux, 'stroke-width': 2.5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, parent);
  return p;
}

const SET = (pin, v) => ['set pin', { v: pin }, 'to', { v }];
const WAIT = (n) => ['wait', { v: n }, 'secs'];

export default {
  id: 'blocks',
  title: 'Code Blocks',
  tagline: 'Programs you can snap together',
  chapters: [
    {
      title: 'Top to bottom',
      caption: 'Blocks run one at a time, from the top block down to the bottom.',
      build({ svg, controls, setCaption }) {
        const s = 1.15;
        const X = 150;
        let y = 60;
        const prog = [
          [CAT.output, SET('11', 'HIGH'), 0.5],
          [CAT.control, WAIT('1'), 1],
          [CAT.output, SET('11', 'LOW'), 0.5],
          [CAT.output, SET('12', 'HIGH'), 0.5],
          [CAT.control, WAIT('1'), 1],
          [CAT.output, SET('12', 'LOW'), 0.5],
        ];
        const loopP = loopArrow(svg, X - 6, y + 21, y + 36 * s * prog.length + 8);
        const fl = label(svg, X - 50, 200, 'Forever', { size: 14, color: C.flux, opacity: 0.85 });
        fl.setAttribute('transform', `rotate(-90 ${X - 50} 200)`);
        const items = prog.map(([c, parts, dur]) => {
          const b = block(svg, X, y, c, parts, s);
          y += b.h * s;
          return { ...b, dur, mx: X - 14, wait: dur === 1 };
        });
        const badges = items.map((it, i) => {
          const g = group(svg, { opacity: 0 });
          el('circle', { cx: it.right + 26, cy: it.cy, r: 13, fill: C.panel, stroke: C.flux, 'stroke-width': 2 }, g);
          label(g, it.right + 26, it.cy + 1, String(i + 1), { size: 14, color: C.flux });
          return g;
        });
        // two LEDs on pins 11 and 12
        boardStrip(svg, 500, 330, 260);
        vwire(svg, 570, 150, 330);
        vwire(svg, 690, 150, 330);
        const l11 = led(svg, 570, 170, 'green');
        const l12 = led(svg, 690, 170, 'yellow');
        label(svg, 582, 262, 'Pin 11', { size: 13, color: C.ink2, anchor: 'start' });
        label(svg, 702, 262, 'Pin 12', { size: 13, color: C.ink2, anchor: 'start' });
        const mk = marker(svg);
        const ring = waitRing(svg);
        const round = readout(controls, 'Round');
        let rounds = 1;
        round.set('1');
        let sp = 1;
        slider(controls, { label: 'Speed', min: 0.5, max: 3, step: 0.5, value: 1, format: (v) => `${v} x`, onInput: (v) => { sp = v; } });
        const tick = runner(items, {
          mk,
          loopPath: loopP,
          speed: () => sp,
          onEnter: (k) => {
            gsap.fromTo(badges[k], { opacity: 0 }, { opacity: 1, duration: 0.25 });
            const v = [1, null, 0, 1, null, 0][k];
            if (k === 0 || k === 2) l11.set(v);
            if (k === 3 || k === 5) l12.set(v);
          },
          onProgress: (k, p) => {
            if (items[k].wait) ring.show(items[k].right + 60, items[k].cy, p);
            else ring.hide();
          },
          onLoop: () => {
            rounds++;
            round.set(String(rounds));
            badges.forEach((b) => gsap.to(b, { opacity: 0, duration: 0.2 }));
            if (rounds === 2) setCaption('At the bottom it jumps back to the top and repeats forever.');
          },
        });
        const stop = loop((t, dt) => {
          tick(dt);
          l11.tick(dt);
          l12.tick(dt);
        });
        return () => stop();
      },
    },
    {
      title: 'Colours',
      caption: 'Every block has a colour that tells you its job.',
      build({ svg, controls, setCaption, tl }) {
        const CATS = [
          { name: 'Output', c: CAT.output, sub: 'Makes things happen', cap: 'Output blocks are blue. They make things happen, like lighting an LED.', ex: [['b', SET('13', 'HIGH')], ['b', ['set built-in LED to', { v: 'HIGH' }]], ['b', ['print to serial monitor', { v: 'hello' }]]] },
          { name: 'Input', c: CAT.input, sub: 'Reads the world', cap: 'Input blocks are purple. They read pins, buttons and sensors.', ex: [['r', ['read digital pin', { v: '2' }]], ['r', ['read analog pin', { v: 'A0' }]]] },
          { name: 'Control', c: CAT.control, sub: 'Waits and decides', cap: 'Control blocks are orange. They wait, repeat and make decisions.', ex: [['b', WAIT('1')], ['b', ['repeat', { v: '10' }, 'times']], ['b', ['if', { v: 'true' }, 'then']]] },
          { name: 'Math', c: CAT.math, sub: 'Numbers and compare', cap: 'Math blocks are green. They calculate and compare numbers.', ex: [['r', [{ v: '5' }, '+', { v: '3' }]], ['r', [{ v: '10' }, '>', { v: '5' }]], ['r', ['map', { v: '512' }, 'to range', { v: '0' }, 'to', { v: '255' }]]] },
          { name: 'Variables', c: CAT.vars, sub: 'Remembers values', cap: 'Variable blocks are red. They remember a value for later.', ex: [['b', ['set', { v: 'count' }, 'to', { v: '0' }]], ['b', ['change', { v: 'count' }, 'by', { v: '1' }]]] },
        ];
        const pills = CATS.map((k, i) => {
          const g = group(svg, { transform: `translate(50 ${70 + i * 66})` });
          const bg = box(g, 0, 0, 190, 48, { fill: C.panel, stroke: C.line, r: 24 });
          const ring = el('rect', { x: -2, y: -2, width: 194, height: 52, rx: 26, fill: 'none', stroke: k.c, 'stroke-width': 3, opacity: 0, filter: 'url(#glow)' }, g);
          el('circle', { cx: 26, cy: 24, r: 11, fill: k.c }, g);
          el('circle', { cx: 23, cy: 21, r: 4, fill: '#fff', opacity: 0.35 }, g);
          label(g, 50, 25, k.name, { size: 17, color: C.ink, anchor: 'start' });
          return { g, bg, ring };
        });
        box(svg, 280, 54, 486, 344, { fill: '#0a1a18', stroke: C.line2, r: 14 });
        let drawer = null;
        let stale = [];
        let cur = -1;
        const show = (i, t) => {
          if (i === cur) return;
          cur = i;
          const k = CATS[i];
          pills.forEach((p, j) => {
            t.to(p.ring, { opacity: j === i ? 1 : 0, duration: 0.3 }, 0);
            t.to(p.g, { x: j === i ? 66 : 50, duration: 0.35, ease: 'power2.out' }, 0);
          });
          const old = drawer;
          stale.forEach((g) => g.remove());
          stale = [];
          if (old) {
            stale.push(old);
            gsap.to(old, { opacity: 0, duration: 0.2, onComplete: () => old.remove() });
          }
          const g = group(svg, { opacity: 0 });
          drawer = g;
          label(g, 306, 88, k.name, { size: 24, color: k.c, anchor: 'start', weight: 800 });
          label(g, 306, 116, k.sub, { size: 15, color: C.ink2, anchor: 'start', weight: 500 });
          const rows = k.ex.map(([kind, parts], j) => {
            const y = 150 + j * 76;
            return kind === 'b' ? block(g, 306, y, k.c, parts, 1.2).g : reporter(g, 306, y + 4, k.c, parts, 1.2).g;
          });
          t.to(g, { opacity: 1, duration: 0.25 }, 0.2);
          rows.forEach((r, j) => t.fromTo(r, { opacity: 0, x: 260 }, { opacity: 1, x: 306, duration: 0.45, ease: 'power3.out' }, 0.25 + j * 0.12));
          t.call(() => setCaption(k.cap), null, 0.2);
        };
        let auto = tl({ repeat: -1 });
        CATS.forEach((k, i) => {
          auto.call(() => {
            const t = tl();
            show(i, t);
          }, null, i * 3.2);
        });
        auto.to({}, { duration: 0.01 }, CATS.length * 3.2);
        CATS.forEach((k, i) => button(controls, k.name, () => {
          auto.kill();
          auto = tl();
          show(i, auto);
        }));
      },
    },
    {
      title: 'Snap',
      caption: 'Blocks join like puzzle pieces: the bump clicks into the notch.',
      build({ svg, controls, setCaption, tl, cleanup }) {
        const s = 1.25;
        const X = 70;
        const Y = 80;
        label(svg, X + 110, 50, 'Your program', { size: 15, color: C.ink3 });
        const first = block(svg, X, Y, CAT.output, SET('13', 'HIGH'), s);
        const H = first.h * s;
        const preview = el('path', { d: stackPath(0, 0, 120, 36), fill: '#fff', opacity: 0, transform: `translate(${X} ${Y + H}) scale(${s})` }, svg);
        const LOOSE = [
          { parts: WAIT('1'), c: CAT.control, home: [450, 110], role: 'wait' },
          { parts: SET('13', 'LOW'), c: CAT.output, home: [500, 220], role: 'low' },
          { parts: WAIT('1'), c: CAT.control, home: [430, 330], role: 'wait' },
        ];
        const loose = LOOSE.map((b) => {
          const outer = group(svg);
          const bk = block(outer, 0, 0, b.c, b.parts, s);
          gsap.set(outer, { x: b.home[0], y: b.home[1] });
          outer.style.cursor = 'grab';
          return { ...b, outer, bk, snapped: false };
        });
        const stack = [{ role: 'high' }];
        const targetY = () => Y + H * stack.length;
        const flash = (b) => gsap.fromTo(b.bk.glow, { opacity: 1 }, { opacity: 0, duration: 0.7 });
        const snap = (b, t) => {
          b.snapped = true;
          b.outer.style.cursor = 'default';
          const ty = targetY();
          stack.push(b);
          (t || gsap).to(b.outer, { x: X, y: ty, duration: 0.28, ease: 'back.out(3)', onComplete: () => flash(b) });
          if (stack.length === 4) {
            const ok = stack.map((k) => k.role).join(' ') === 'high wait low wait';
            setCaption(ok ? 'Program complete: on, wait, off, wait. That is a blink.' : 'All snapped. For a blink, try HIGH, wait, LOW, wait.');
          }
        };
        const near = (x, y) => Math.abs(x - X) < 70 && Math.abs(y - targetY()) < 55;
        // demo: the first loose block glides over and snaps
        const demo = tl({ delay: 1 });
        const d0 = loose[0];
        demo.to(d0.outer, { x: X + 40, y: targetY() + 30, duration: 1.1, ease: 'power2.inOut' })
          .to(preview, { opacity: 0.25, duration: 0.2 }, '-=0.3')
          .call(() => {
            preview.setAttribute('opacity', 0);
            gsap.set(preview, { opacity: 0 });
            snap(d0);
            setCaption('Click! It snapped under the first block. Your turn: drag the others.');
          }, null, '+=0.3');
        // learner drag
        const toSvg = (e) => {
          const m = svg.getScreenCTM && svg.getScreenCTM();
          if (!m || !m.inverse || !svg.createSVGPoint) return null;
          const p = svg.createSVGPoint();
          p.x = e.clientX;
          p.y = e.clientY;
          return p.matrixTransform(m.inverse());
        };
        let drag = null;
        loose.forEach((b) => {
          b.outer.addEventListener('pointerdown', (e) => {
            if (b.snapped) return;
            const p = toSvg(e);
            if (!p) return;
            e.preventDefault();
            demo.progress(1);
            const bx = gsap.getProperty(b.outer, 'x');
            const by = gsap.getProperty(b.outer, 'y');
            drag = { b, dx: p.x - bx, dy: p.y - by };
            svg.appendChild(b.outer);
          });
        });
        const onMove = (e) => {
          if (!drag) return;
          const p = toSvg(e);
          if (!p) return;
          const x = p.x - drag.dx;
          const y = p.y - drag.dy;
          gsap.set(drag.b.outer, { x, y });
          const on = near(x, y);
          gsap.set(preview, { opacity: on ? 0.25 : 0 });
          if (on) preview.setAttribute('transform', `translate(${X} ${targetY()}) scale(${s})`);
        };
        const onUp = () => {
          if (!drag) return;
          const { b } = drag;
          drag = null;
          gsap.set(preview, { opacity: 0 });
          if (near(gsap.getProperty(b.outer, 'x'), gsap.getProperty(b.outer, 'y'))) snap(b);
          else setCaption('Drop it just under the last block so the bump meets the notch.');
        };
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        cleanup(() => {
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
        });
        button(controls, 'Shuffle', () => {
          demo.progress(1);
          stack.splice(1);
          loose.forEach((b) => {
            b.snapped = false;
            b.outer.style.cursor = 'grab';
            gsap.to(b.outer, { x: b.home[0], y: b.home[1], duration: 0.5, ease: 'power2.inOut' });
          });
          setCaption('Drag each block under the stack until it clicks into place.');
        });
      },
    },
    {
      title: 'Blink',
      caption: 'Four blocks make a blink: on, wait, off, wait. Watch them snap in.',
      build({ svg, controls, setCaption, tl }) {
        const s = 1.3;
        const X = 130;
        const Y = 70;
        const prog = [
          [CAT.output, SET('13', 'HIGH'), 'on'],
          [CAT.control, WAIT('1.0'), 'wait'],
          [CAT.output, SET('13', 'LOW'), 'off'],
          [CAT.control, WAIT('1.0'), 'wait'],
        ];
        let y = Y;
        const items = prog.map(([c, parts, kind]) => {
          const b = block(svg, X, y, c, parts, s);
          b.g.setAttribute('opacity', 0);
          y += b.h * s;
          return { ...b, kind, dur: kind === 'wait' ? 1 : 0.45, mx: X - 14 };
        });
        const loopP = loopArrow(svg, X - 6, Y + 23, y + 8);
        boardStrip(svg, 520, 330, 220);
        vwire(svg, 630, 160, 330);
        const lamp = led(svg, 630, 180, 'red');
        label(svg, 644, 290, 'Pin 13', { size: 14, color: C.ink2, anchor: 'start' });
        const state = label(svg, 630, 100, 'LOW', { size: 22, color: C.ink3, weight: 800 });
        const mk = marker(svg);
        mk.setAttribute('opacity', 0);
        const ring = waitRing(svg);
        let running = false;
        const intro = tl({ delay: 0.4 });
        items.forEach((it, i) => {
          intro.fromTo(it.g, { opacity: 0, x: it.x + 280 + i * 20, y: it.y - 40 }, { opacity: 1, x: it.x, y: it.y, duration: 0.55, ease: 'back.out(1.6)' }, i * 0.45)
            .fromTo(it.glow, { opacity: 1 }, { opacity: 0, duration: 0.5 }, '>');
        });
        intro.call(() => {
          running = true;
          mk.setAttribute('opacity', 1);
          setCaption('Now it runs. Drag the wait time to blink faster or slower.');
        });
        const pin = readout(controls, 'Pin 13');
        pin.set('LOW');
        slider(controls, {
          label: 'Wait time',
          min: 0.2,
          max: 2,
          step: 0.1,
          value: 1,
          format: (v) => `${v.toFixed(1)} secs`,
          onInput: (v) => {
            items.filter((it) => it.kind === 'wait').forEach((it) => {
              it.dur = v;
              it.slots[0].textContent = v.toFixed(1);
              gsap.fromTo(it.glow, { opacity: 1 }, { opacity: 0, duration: 0.5 });
            });
          },
        });
        const tick = runner(items, {
          mk,
          loopPath: loopP,
          onEnter: (k) => {
            const kind = items[k].kind;
            if (kind === 'on' || kind === 'off') {
              const on = kind === 'on';
              lamp.set(on ? 1 : 0);
              state.textContent = on ? 'HIGH' : 'LOW';
              state.setAttribute('fill', on ? C.flux : C.ink3);
              pin.set(on ? 'HIGH' : 'LOW');
            }
          },
          onProgress: (k, p) => {
            if (items[k].kind === 'wait') ring.show(items[k].right + 28, items[k].cy, p);
            else ring.hide();
          },
        });
        const stop = loop((t, dt) => {
          if (running) tick(dt);
          lamp.tick(dt);
        });
        return () => stop();
      },
    },
    {
      title: 'If then else',
      caption: 'If then else picks one path. Hold the button and watch it choose.',
      build({ svg, controls, setCaption }) {
        const s = 1.15;
        const X = 70;
        const Y = 90;
        const cond = { r: [{ r: ['read digital pin', { v: '2' }], c: CAT.input }, '=', { v: 'HIGH' }], c: CAT.math };
        const topParts = ['if', cond, 'then'];
        const w = measure(topParts) + 24;
        const bars = [44, 30, 22];
        const mouths = [36, 36];
        const cg = group(svg, { transform: `translate(${X} ${Y}) scale(${s})` });
        const d = cPath(0, 0, w, bars, mouths);
        el('path', { d, fill: '#000', opacity: 0.3, transform: 'translate(2 3)' }, cg);
        el('path', { d, fill: CAT.control, stroke: dark(CAT.control), 'stroke-width': 1.2 }, cg);
        const cGlow = el('path', { d, fill: 'none', stroke: C.flux, 'stroke-width': 3, opacity: 0, filter: 'url(#glow)' }, cg);
        drawParts(cg, 12, 22, topParts);
        txt(cg, 12, 44 + 36 + 15, 'else');
        const thenB = block(cg, 18, 44, CAT.output, SET('13', 'HIGH'));
        const elseB = block(cg, 18, 44 + 36 + 30, CAT.output, SET('13', 'LOW'));
        const ay = (ly) => Y + ly * s;
        // hardware on the right
        boardStrip(svg, 540, 330, 220);
        vwire(svg, 600, 196, 330);
        vwire(svg, 700, 170, 330);
        label(svg, 612, 270, 'Pin 2', { size: 13, color: C.ink2, anchor: 'start' });
        label(svg, 712, 270, 'Pin 13', { size: 13, color: C.ink2, anchor: 'start' });
        box(svg, 568, 140, 64, 56, { fill: '#2b3035', stroke: '#15181b', r: 8 });
        const capG = group(svg);
        const capHalo = el('circle', { cx: 600, cy: 168, r: 34, fill: C.flux, opacity: 0, filter: 'url(#soft)' }, capG);
        const cap = el('circle', { cx: 600, cy: 166, r: 17, fill: '#5a6470', stroke: '#8592a0', 'stroke-width': 2 }, capG);
        label(svg, 600, 114, 'Button', { size: 14, color: C.ink2 });
        const lamp = led(svg, 700, 180, 'red');
        const pinTxt = readout(controls, 'Pin 2 reads');
        pinTxt.set('LOW');
        const mk = marker(svg);
        let pressed = false;
        hold(controls, 'Hold the button', (v) => {
          pressed = v;
          cap.setAttribute('cy', v ? 169 : 166);
          cap.setAttribute('fill', v ? '#7d8a96' : '#5a6470');
          capHalo.setAttribute('opacity', v ? 0.35 : 0);
          pinTxt.set(v ? 'HIGH' : 'LOW');
          setCaption(v ? 'Pressed: pin 2 reads HIGH, so the then part runs. LED on.' : 'Released: pin 2 reads LOW, so the else part runs. LED off.');
        });
        let phase = 0;
        let t = 0;
        let choice = false;
        const lv = { c: 0, a: 0, b: 0 };
        const stop = loop((time, dt) => {
          t += dt;
          if (phase === 0 && t > 0.6) {
            choice = pressed;
            phase = 1;
            t = 0;
            lamp.set(choice ? 1 : 0);
          } else if (phase === 1 && t > 0.7) {
            phase = 0;
            t = 0;
          }
          const target = { c: phase === 0 ? 1 : 0, a: phase === 1 && choice ? 1 : 0, b: phase === 1 && !choice ? 1 : 0 };
          Object.keys(lv).forEach((k) => { lv[k] += (target[k] - lv[k]) * Math.min(1, dt * 12); });
          cGlow.setAttribute('opacity', lv.c);
          thenB.glow.setAttribute('opacity', lv.a);
          elseB.glow.setAttribute('opacity', lv.b);
          thenB.g.setAttribute('opacity', phase === 1 && !choice ? 0.4 : 1);
          elseB.g.setAttribute('opacity', phase === 1 && choice ? 0.4 : 1);
          const my = phase === 0 ? ay(22) : ay(choice ? 44 + 18 : 44 + 36 + 30 + 18);
          const mx = phase === 0 ? X - 14 : X + 18 * s - 14;
          mk.setAttribute('transform', `translate(${mx} ${my})`);
          lamp.tick(dt);
        });
        return () => stop();
      },
    },
    {
      title: 'Serial print',
      caption: 'Print to serial monitor sends text from the board to your screen.',
      build({ svg, controls }) {
        const s = 1.1;
        const X = 60;
        const Y = 96;
        const prog = [
          [CAT.output, ['print to serial monitor', { v: 'Hello' }], 'hello'],
          [CAT.output, ['print to serial monitor', { r: ['read analog pin', { v: 'A0' }], c: CAT.input }], 'value'],
          [CAT.control, WAIT('1'), 'wait'],
        ];
        let y = Y;
        const items = prog.map(([c, parts, kind]) => {
          const b = block(svg, X, y, c, parts, s);
          y += b.h * s;
          return { ...b, kind, dur: kind === 'wait' ? 1 : 0.7, mx: X - 14 };
        });
        const loopP = loopArrow(svg, X - 6, Y + 21, y + 8);
        // serial monitor window
        el('rect', { x: 494, y: 70, width: 280, height: 320, rx: 12, fill: '#000', opacity: 0.45, filter: 'url(#soft)' }, svg);
        box(svg, 490, 64, 280, 320, { fill: '#061210', stroke: C.line, r: 12 });
        el('path', { d: 'M490 98 V76 a12 12 0 0 1 12 -12 H758 a12 12 0 0 1 12 12 V98 Z', fill: C.panel2 }, svg);
        label(svg, 508, 81, 'Serial Monitor', { size: 14, color: C.ink, anchor: 'start' });
        [0, 1, 2].forEach((i) => el('circle', { cx: 720 + i * 16, cy: 81, r: 4.5, fill: C.line }, svg));
        box(svg, 506, 342, 170, 28, { fill: '#0b1d1b', stroke: C.line2, r: 6 });
        box(svg, 686, 342, 68, 28, { fill: C.panel2, stroke: C.line, r: 6 });
        label(svg, 720, 356, 'Send', { size: 13, color: C.ink2 });
        const lines = Array.from({ length: 8 }, (_, i) => label(svg, 510, 120 + i * 27, '', { size: 15, color: C.flux, anchor: 'start', font: 'JetBrains Mono', weight: 500 }));
        const log = [];
        const push = (str) => {
          log.push(str);
          if (log.length > 8) log.shift();
          lines.forEach((l, i) => { l.textContent = log[i] || ''; });
          const l = lines[log.length - 1];
          gsap.fromTo(l, { opacity: 0 }, { opacity: 1, duration: 0.3 });
        };
        const packets = group(svg);
        let a0 = 512;
        const send = (it, str) => {
          const pk = group(packets);
          const w = str.length * 9 + 22;
          box(pk, -w / 2, -13, w, 26, { fill: '#0b2a1d', stroke: C.flux, r: 13, sw: 1.5 });
          label(pk, 0, 0, str, { size: 13, color: C.flux, font: 'JetBrains Mono', weight: 600 });
          const sx = Math.min(it.right + 10, 470);
          const ty = 120 + Math.min(log.length, 7) * 27;
          gsap.set(pk, { x: sx, y: it.cy });
          gsap.to(pk, { x: 560, duration: 0.65, ease: 'power1.in' });
          gsap.to(pk, { y: ty, duration: 0.65, ease: 'power2.inOut', onComplete: () => { pk.remove(); push(str); } });
        };
        slider(controls, { label: 'Knob on A0', min: 0, max: 1023, step: 1, value: 512, onInput: (v) => { a0 = v; } });
        const mk = marker(svg);
        const ring = waitRing(svg);
        const tick = runner(items, {
          mk,
          loopPath: loopP,
          onEnter: (k) => {
            const it = items[k];
            if (it.kind === 'hello') send(it, 'Hello');
            if (it.kind === 'value') send(it, String(a0));
          },
          onProgress: (k, p) => {
            if (items[k].kind === 'wait') ring.show(items[k].right + 28, items[k].cy, p);
            else ring.hide();
          },
        });
        const stop = loop((t, dt) => tick(dt));
        return () => stop();
      },
    },
  ],
};
