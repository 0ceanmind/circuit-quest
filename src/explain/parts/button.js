// Push button: contacts inside, why a pull-down is needed, how it sits across the breadboard gap.
import { el, group, label, box, wire, flow, loop, toggle, hold, readout, C } from '../kit.js';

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

function capGrad(svg) {
  const id = `btn-cap-${++uid}`;
  const d = el('defs', {}, svg);
  const g = el('radialGradient', { id, cx: '38%', cy: '32%', r: '75%' }, d);
  el('stop', { offset: '0%', 'stop-color': '#6aa8ff' }, g);
  el('stop', { offset: '55%', 'stop-color': '#1f6fd6' }, g);
  el('stop', { offset: '100%', 'stop-color': '#0f3f86' }, g);
  return `url(#${id})`;
}

function resistorBody(parent, x, y, { scale = 0.6, rotate = 0, bands = ['#6b3f1d', '#1a1a1a', '#ff8a1f', '#c9a227'] } = {}) {
  const g = group(parent, { transform: `translate(${x} ${y}) rotate(${rotate}) scale(${scale})` });
  el('line', { x1: -120, y1: 0, x2: 120, y2: 0, stroke: '#cfd3d6', 'stroke-width': 5, 'stroke-linecap': 'round' }, g);
  el('path', { d: 'M-62 -20 Q-70 -20 -70 -10 L-70 10 Q-70 20 -62 20 L-46 20 Q-40 14 -34 14 L34 14 Q40 14 46 20 L62 20 Q70 20 70 10 L70 -10 Q70 -20 62 -20 L46 -20 Q40 -14 34 -14 L-34 -14 Q-40 -14 -46 -20 Z', fill: '#dcc59a', stroke: '#b79a68', 'stroke-width': 1.5 }, g);
  const xs = [-52, -30, -14, 50];
  bands.forEach((c, i) => el('rect', { x: xs[i] - 5, y: i === 0 || i === 3 ? -19 : -14, width: 10, height: i === 0 || i === 3 ? 38 : 28, fill: c }, g));
  el('ellipse', { cx: 0, cy: -9, rx: 54, ry: 3, fill: '#fff', opacity: 0.25 }, g);
  return g;
}

function callout(parent, { lx, ly, tx, ty, text, anchor = 'end' }) {
  const g = group(parent);
  const sx = anchor === 'end' ? lx + 10 : lx - 10;
  el('line', { x1: sx, y1: ly, x2: tx, y2: ty, stroke: C.ink3, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, g);
  el('circle', { cx: tx, cy: ty, r: 3.5, fill: C.flux }, g);
  label(g, lx, ly, text, { size: 15, color: C.ink2, anchor });
  return g;
}

// Smoothly follows a 0/1 target; returns current value each frame
function follower(rate = 22) {
  let v = 0;
  return (target, dt) => {
    v += (target - v) * Math.min(1, dt * rate);
    return v;
  };
}

export default {
  id: 'button',
  title: 'Push button',
  tagline: 'A bridge you press',
  chapters: [
    {
      title: 'Inside',
      caption: 'Hold the button. A metal bridge drops onto two contacts and closes the path.',
      build({ svg, controls, setCaption, cleanup }) {
        // housing and cavity
        box(svg, 270, 250, 260, 92, { fill: '#25292f', stroke: '#454b55', r: 12, sw: 2 });
        box(svg, 284, 262, 232, 68, { fill: '#121519', stroke: '#30353d', r: 6, sw: 1 });
        // fixed contacts and legs
        [315, 485].forEach((x) => {
          el('line', { x1: x, y1: 312, x2: x, y2: 412, stroke: '#aab2b6', 'stroke-width': 7, 'stroke-linecap': 'round' }, svg);
          el('line', { x1: x - 1.5, y1: 316, x2: x - 1.5, y2: 408, stroke: '#f2f5f6', 'stroke-width': 1.4, opacity: 0.6 }, svg);
        });
        const contacts = [290, 450].map((x) => el('rect', { x, y: 302, width: 60, height: 10, rx: 2, fill: '#d9a441', stroke: '#f5c86a', 'stroke-width': 1 }, svg));
        const spring = el('path', { d: '', fill: 'none', stroke: '#b9c2c7', 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, svg);
        // moving parts: plunger, bridge, cap
        const mover = group(svg);
        el('rect', { x: 374, y: 180, width: 52, height: 94, rx: 4, fill: '#33373e', stroke: '#4c525c' }, mover);
        const bridge = el('rect', { x: 300, y: 272, width: 200, height: 10, rx: 3, fill: '#e8925a', stroke: '#ffb37a', 'stroke-width': 1 }, mover);
        el('rect', { x: 336, y: 150, width: 128, height: 34, rx: 15, fill: capGrad(svg), stroke: '#8fc0ff', 'stroke-width': 1 }, mover);
        el('path', { d: 'M350 160 Q400 152 450 160', fill: 'none', stroke: '#ffffff', 'stroke-width': 3, 'stroke-linecap': 'round', opacity: 0.35 }, mover);
        // labels
        callout(svg, { lx: 225, ly: 167, tx: 336, ty: 167, text: 'Cap' });
        callout(svg, { lx: 225, ly: 307, tx: 290, ty: 307, text: 'Contacts' });
        callout(svg, { lx: 225, ly: 392, tx: 309, ty: 392, text: 'Legs' });
        callout(svg, { lx: 560, ly: 250, tx: 500, ty: 277, text: 'Metal bridge', anchor: 'start' });
        callout(svg, { lx: 560, ly: 334, tx: 410, ty: 318, text: 'Spring', anchor: 'start' });
        // state lamp
        const halo = el('circle', { cx: 700, cy: 86, r: 44, fill: C.ok, opacity: 0, filter: 'url(#soft)' }, svg);
        const lamp = el('circle', { cx: 700, cy: 86, r: 22, fill: '#1a2b27', stroke: C.line, 'stroke-width': 2 }, svg);
        const st = label(svg, 700, 136, 'OPEN', { size: 20, color: C.ink2 });
        const sub = label(svg, 700, 160, 'No path', { size: 13, color: C.ink3 });
        const path = el('path', { d: 'M315 412 L315 297 L485 297 L485 412', fill: 'none', stroke: 'none' }, svg);
        const f = flow(svg, path, { count: 12, color: C.flux, r: 4.5, speed: 0.3 });
        f.show(false);
        cleanup(() => f.stop());
        let pressed = false;
        const follow = follower();
        let wasClosed = null;
        const stop = loop((t, dt) => {
          const p = follow(pressed ? 1 : 0, dt);
          const off = p * 20;
          mover.setAttribute('transform', `translate(0 ${off})`);
          const top = 282 + off;
          const bot = 328;
          let d = `M400 ${top}`;
          for (let i = 1; i <= 8; i++) d += ` L${i % 2 ? 390 : 410} ${top + ((bot - top) * i) / 8}`;
          spring.setAttribute('d', d + ` L400 ${bot}`);
          const closed = p > 0.95;
          if (closed !== wasClosed) {
            wasClosed = closed;
            f.show(closed);
            halo.setAttribute('opacity', closed ? 0.8 : 0);
            lamp.setAttribute('fill', closed ? C.ok : '#1a2b27');
            st.textContent = closed ? 'CLOSED' : 'OPEN';
            st.setAttribute('fill', closed ? C.ok : C.ink2);
            sub.textContent = closed ? 'Path complete' : 'No path';
            bridge.setAttribute('fill', closed ? C.copperHi : '#e8925a');
            contacts.forEach((c) => c.setAttribute('fill', closed ? '#ffd36e' : '#d9a441'));
          }
        });
        cleanup(stop);
        hold(controls, 'Hold to press', (v) => {
          pressed = v;
          setCaption(v ? 'Pressed: the bridge touches both contacts. Current crosses from leg to leg.' : 'Released: the spring lifts the bridge and the path is open again.');
        });
      },
    },
    {
      title: 'Pull-down',
      caption: 'The 10 kΩ pull-down holds pin 2 at LOW until you press.',
      build({ svg, controls, setCaption: rawCaption, cleanup }) {
        const setCaption = captioner(rawCaption);
        box(svg, 30, 60, 110, 60, { fill: '#5a1d22', stroke: C.wire5v, r: 10 });
        label(svg, 85, 90, '5 V', { size: 20 });
        wire(svg, 'M140 90 L250 90', { color: C.wire5v, width: 5 });
        wire(svg, 'M330 90 L600 90', { color: C.copper, width: 5 });
        const down = wire(svg, 'M450 90 L450 290', { color: C.copper, width: 5 });
        // switch symbol
        label(svg, 290, 40, 'Button', { size: 15, color: C.ink2 });
        el('circle', { cx: 250, cy: 90, r: 7, fill: C.panel2, stroke: C.ink2, 'stroke-width': 2.5 }, svg);
        el('circle', { cx: 330, cy: 90, r: 7, fill: C.panel2, stroke: C.ink2, 'stroke-width': 2.5 }, svg);
        const lever = el('line', { x1: 250, y1: 90, x2: 322, y2: 58, stroke: C.ink, 'stroke-width': 5, 'stroke-linecap': 'round' }, svg);
        el('circle', { cx: 450, cy: 90, r: 7, fill: C.copperHi }, svg);
        // pull-down resistor and ground
        const res = resistorBody(svg, 450, 210, { scale: 0.5, rotate: 90 });
        const resLbl = group(svg);
        label(resLbl, 488, 200, '10 kΩ', { size: 16, color: C.copperHi, anchor: 'start' });
        label(resLbl, 488, 224, 'Pull-down', { size: 14, color: C.ink2, anchor: 'start' });
        box(svg, 390, 290, 120, 50, { fill: C.wireGnd, stroke: '#5b616b', r: 10 });
        label(svg, 450, 315, 'GND 0 V', { size: 16 });
        // pin block
        box(svg, 600, 50, 170, 80, { fill: C.pcb, stroke: '#14a3ae', r: 10 });
        label(svg, 685, 72, 'ARDUINO PIN 2', { size: 12, color: '#bff4ef' });
        const pinVal = label(svg, 685, 104, 'LOW', { size: 24, color: C.ink });
        // floating noise
        const noise = el('path', { d: '', fill: 'none', stroke: C.alert, 'stroke-width': 2, opacity: 0, filter: 'url(#glow)' }, svg);
        const floatTag = label(svg, 530, 140, 'Floating', { size: 16, color: C.alert, opacity: 0 });
        // trace of the reading over time
        box(svg, 30, 362, 740, 76, { fill: C.panel, stroke: C.line2, r: 12 });
        label(svg, 104, 380, 'HIGH', { size: 12, color: C.ink3, anchor: 'end' });
        label(svg, 104, 420, 'LOW', { size: 12, color: C.ink3, anchor: 'end' });
        const trace = el('path', { d: '', fill: 'none', stroke: C.signal, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, svg);
        const fl = flow(svg, el('path', { d: 'M140 90 L450 90 L450 290', fill: 'none', stroke: 'none' }, svg), { count: 12, color: C.flux, r: 4, speed: 0.22 });
        fl.show(false);
        cleanup(() => fl.stop());
        const meter = readout(controls, 'Pin 2 reads');
        const hist = Array(210).fill(0);
        let pressed = false;
        let pull = true;
        let val = 0;
        let nextFlip = 0;
        let acc = 0;
        let shown = null;
        const cap = () => {
          if (pressed) setCaption(pull ? 'Pressed: 5 V reaches pin 2, so it reads HIGH.' : 'Pressed still reads HIGH. Release it and the pin floats again.');
          else setCaption(pull ? 'Released: the pull-down connects pin 2 to GND, a steady LOW.' : 'No pull-down: the pin floats and reads random HIGH and LOW.');
        };
        const stop = loop((t, dt) => {
          if (pressed) val = 1;
          else if (pull) val = 0;
          else {
            nextFlip -= dt;
            if (nextFlip <= 0) {
              val = Math.random() < 0.5 ? 1 : 0;
              nextFlip = 0.04 + Math.random() * 0.22;
            }
          }
          const floating = !pressed && !pull;
          if (floating) {
            let d = 'M470 90';
            for (let x = 478; x <= 590; x += 8) d += ` L${x} ${90 + (Math.random() - 0.5) * 22}`;
            noise.setAttribute('d', d);
          }
          noise.setAttribute('opacity', floating ? 0.9 : 0);
          floatTag.setAttribute('opacity', floating ? 0.6 + Math.sin(t * 10) * 0.4 : 0);
          acc += dt;
          while (acc > 1 / 30) {
            acc -= 1 / 30;
            hist.shift();
            hist.push(val);
          }
          let d = '';
          hist.forEach((v, i) => {
            const x = 120 + i * 3;
            const y = v ? 380 : 420;
            d += i ? ` L${x} ${y}` : `M${x} ${y}`;
          });
          trace.setAttribute('d', d);
          if (val !== shown) {
            shown = val;
            pinVal.textContent = val ? 'HIGH' : 'LOW';
            pinVal.setAttribute('fill', val ? C.flux : C.ink);
            meter.set(val ? 'HIGH' : 'LOW');
          }
        });
        cleanup(stop);
        const apply = () => {
          lever.setAttribute('x2', pressed ? 330 : 322);
          lever.setAttribute('y2', pressed ? 90 : 58);
          res.setAttribute('opacity', pull ? 1 : 0.12);
          resLbl.setAttribute('opacity', pull ? 1 : 0.25);
          down.setAttribute('opacity', pull ? 1 : 0.15);
          fl.show(pressed && pull);
          cap();
        };
        toggle(controls, {
          label: 'Pull-down',
          on: true,
          labels: ['Removed', 'Connected'],
          onChange: (v) => {
            pull = v;
            apply();
          },
        });
        hold(controls, 'Hold to press', (v) => {
          pressed = v;
          apply();
        });
        apply();
        setCaption.live();
      },
    },
    {
      title: 'Across the gap',
      caption: 'On a breadboard, each column of 5 holes is joined inside.',
      build({ svg, controls, setCaption, tl, cleanup }) {
        const cols = Array.from({ length: 14 }, (_, i) => 160 + i * 36);
        const topRows = [100, 124, 148, 172, 196];
        const botRows = [258, 282, 306, 330, 354];
        const board = group(svg, { opacity: 0 });
        box(board, 110, 72, 580, 304, { fill: '#e4e0d4', stroke: '#b9b3a2', r: 12, sw: 2 });
        el('rect', { x: 110, y: 212, width: 580, height: 32, fill: '#cfc9b8' }, board);
        const strips = {};
        cols.forEach((x, i) => {
          strips[i] = [
            el('rect', { x: x - 11, y: 88, width: 22, height: 120, rx: 8, fill: C.flux, opacity: 0 }, board),
            el('rect', { x: x - 11, y: 246, width: 22, height: 120, rx: 8, fill: C.flux, opacity: 0 }, board),
          ];
          [...topRows, ...botRows].forEach((y) => el('rect', { x: x - 4, y: y - 4, width: 8, height: 8, rx: 1.5, fill: '#4a4740' }, board));
        });
        'abcde'.split('').forEach((r, i) => label(board, 132, topRows[i], r, { size: 12, color: '#8a8474', weight: 600 }));
        'fghij'.split('').forEach((r, i) => label(board, 132, botRows[i], r, { size: 12, color: '#8a8474', weight: 600 }));
        label(board, 616, 228, 'Middle gap', { size: 13, color: '#6f6a5c' });
        // button (drops in)
        const btn = group(svg, { opacity: 0 });
        const btnInner = group(btn);
        box(btnInner, 322, 180, 108, 94, { fill: '#2b2d31', stroke: '#5a5f68', r: 8, sw: 1.5 });
        box(btnInner, 330, 188, 92, 78, { fill: '#3a3d43', stroke: '#6b7079', r: 6, sw: 1 });
        const capC = el('circle', { cx: 376, cy: 227, r: 27, fill: capGrad(svg), stroke: '#8fc0ff', 'stroke-width': 1.2 }, btnInner);
        const joins = group(btnInner, { opacity: 0 });
        [340, 412].forEach((x) => el('line', { x1: x, y1: 196, x2: x, y2: 258, stroke: C.signal, 'stroke-width': 3, 'stroke-dasharray': '5 4' }, joins));
        [[340, 196], [412, 196], [340, 258], [412, 258]].forEach(([x, y]) => el('circle', { cx: x, cy: y, r: 5, fill: '#c9ced2', stroke: '#ffffff', 'stroke-width': 1 }, btnInner));
        const drop = { y: -160 };
        const placeBtn = () => btnInner.setAttribute('transform', `translate(0 ${drop.y})`);
        placeBtn();
        // wiring (appears last)
        const wiring = group(svg, { opacity: 0 });
        const tag = (x, text, fill, stroke) => {
          box(wiring, x - 30, 20, 60, 30, { fill, stroke, r: 8 });
          label(wiring, x, 35, text, { size: 13 });
        };
        wire(wiring, 'M340 50 L340 100', { color: C.wire5v, width: 5 });
        wire(wiring, 'M412 50 L412 100', { color: C.signal, width: 5 });
        wire(wiring, 'M556 50 L556 100', { color: '#9aa0a8', width: 5 });
        tag(340, '5 V', '#5a1d22', C.wire5v);
        tag(412, 'Pin 2', C.pcb, '#14a3ae');
        tag(556, 'GND', C.wireGnd, '#5b616b');
        resistorBody(wiring, 484, 148, { scale: 0.6 });
        el('circle', { cx: 412, cy: 148, r: 4, fill: '#cfd3d6' }, wiring);
        el('circle', { cx: 556, cy: 148, r: 4, fill: '#cfd3d6' }, wiring);
        const path = el('path', { d: 'M340 50 L340 196 L412 196 L412 148 L556 148 L556 50', fill: 'none', stroke: 'none' }, svg);
        const f = flow(svg, path, { count: 14, color: C.flux, r: 4, speed: 0.25 });
        f.show(false);
        cleanup(() => f.stop());
        const meter = readout(controls, 'Pin 2');
        meter.set('LOW');
        let ready = false;
        let pressed = false;
        const glow = (i, top, bot, o) => {
          strips[i][0].setAttribute('opacity', top ? o : 0);
          strips[i][1].setAttribute('opacity', bot ? o : 0);
        };
        const t = tl({ delay: 0.2 });
        t.to(board, { opacity: 1, duration: 0.7 })
          .call(() => glow(2, true, false, 0.55), null, '+=0.3')
          .call(() => glow(2, true, true, 0.55), null, '+=0.9')
          .call(() => {
            glow(2, false, false, 0);
            setCaption('The middle gap splits each column. Top and bottom halves stay apart.');
          }, null, '+=1.4')
          .to(btn, { opacity: 1, duration: 0.2 }, '+=0.6')
          .to(drop, { y: 0, duration: 0.8, ease: 'bounce.out', onUpdate: placeBtn }, '<')
          .call(() => setCaption('The button sits across the gap, legs in rows e and f.'))
          .to(joins, { opacity: 1, duration: 0.5 }, '+=1.4')
          .call(() => {
            glow(5, true, true, 0.45);
            glow(7, true, true, 0.45);
            setCaption('Legs facing each other across the gap are always joined inside.');
          }, null, '<')
          .to(wiring, { opacity: 1, duration: 0.7 }, '+=1.8')
          .call(() => {
            ready = true;
            setCaption('Hold the button: it joins the left column to the right, so pin 2 reads HIGH.');
          });
        const follow = follower(20);
        const stop = loop((tt, dt) => {
          const p = follow(pressed && ready ? 1 : 0, dt);
          capC.setAttribute('r', 27 - p * 4);
          capC.setAttribute('opacity', 1 - p * 0.25);
        });
        cleanup(stop);
        hold(controls, 'Hold to press', (v) => {
          pressed = v;
          if (!ready) return;
          f.show(v);
          meter.set(v ? 'HIGH' : 'LOW');
          glow(5, true, true, v ? 0.75 : 0.45);
          glow(7, true, true, v ? 0.75 : 0.45);
          setCaption(v ? 'Pressed: 5 V crosses to the right column and pin 2 reads HIGH.' : 'Released: the pull-down pulls pin 2 back to LOW.');
        });
      },
    },
  ],
};
