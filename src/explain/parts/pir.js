// PIR motion sensor: body heat, the sensing zone, moving to trigger it and the Fresnel dome.
import { el, group, label, box, loop, button, toggle, readout, C } from '../kit.js';

const RAD = Math.PI / 180;

// Per-chapter gradients (the modal clears the svg each chapter, so ids never clash).
function paints(svg) {
  const d = el('defs', {}, svg);
  const rg = (id, stops, attrs = {}) => {
    const g = el('radialGradient', { id, ...attrs }, d);
    stops.forEach(([o, c, op = 1]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op }, g));
  };
  const lg = (id, stops, attrs = {}) => {
    const g = el('linearGradient', { id, ...attrs }, d);
    stops.forEach(([o, c, op = 1]) => el('stop', { offset: o, 'stop-color': c, 'stop-opacity': op }, g));
  };
  rg('pirDome', [['0%', '#ffffff'], ['55%', '#e6ece9'], ['100%', '#93a5a0']], { cx: '36%', cy: '30%', r: '78%' });
  lg('pirBoard', [['0%', '#1f8a5c'], ['100%', '#0f4f36']], { x1: 0, y1: 0, x2: 0, y2: 1 });
  rg('pirHeat', [['0%', '#fff6b0'], ['35%', '#ffc34d'], ['70%', '#ff5a3c'], ['100%', '#8a2a8f']], { gradientUnits: 'userSpaceOnUse', cx: 0, cy: -100, r: 120 });
  rg('pirHeatTop', [['0%', '#fff6b0'], ['45%', '#ffb347'], ['80%', '#ff4d4d'], ['100%', '#7a2a8a']], { gradientUnits: 'userSpaceOnUse', cx: 0, cy: 0, r: 26 });
  return d;
}

// Front view of the module: green board, white faceted dome, three pins.
function pirFront(parent, cx, cy) {
  const g = group(parent, { transform: `translate(${cx} ${cy})` });
  const halo = el('circle', { cx: 0, cy: 0, r: 110, fill: C.copper, opacity: 0, filter: 'url(#soft)' }, g);
  el('rect', { x: -85, y: -85, width: 170, height: 170, rx: 12, fill: 'url(#pirBoard)', stroke: '#35b07a', 'stroke-width': 1.5 }, g);
  for (const [hx, hy] of [[-68, -68], [68, -68], [-68, 68], [68, 68]]) {
    el('circle', { cx: hx, cy: hy, r: 7, fill: '#06261a', stroke: '#d6b13a', 'stroke-width': 2.5 }, g);
  }
  el('rect', { x: -64, y: -64, width: 128, height: 128, rx: 10, fill: '#d9e1de', stroke: '#aebdb8', 'stroke-width': 1.5 }, g);
  el('circle', { cx: 0, cy: 4, r: 58, fill: '#000', opacity: 0.25 }, g);
  el('circle', { cx: 0, cy: 0, r: 56, fill: 'url(#pirDome)', stroke: '#bfcac6', 'stroke-width': 1.5 }, g);
  // facets of the Fresnel lens
  const cp = el('clipPath', { id: 'pirDomeClip' }, g);
  el('circle', { cx: 0, cy: 0, r: 55 }, cp);
  const facets = group(g, { 'clip-path': 'url(#pirDomeClip)', opacity: 0.55 });
  for (let k = -60; k <= 60; k += 15) {
    el('line', { x1: k, y1: -60, x2: k, y2: 60, stroke: '#8fa29c', 'stroke-width': 1.2 }, facets);
    el('line', { x1: -60, y1: k, x2: 60, y2: k, stroke: '#8fa29c', 'stroke-width': 1.2 }, facets);
  }
  const heat = el('circle', { cx: 0, cy: 0, r: 56, fill: C.copper, opacity: 0 }, g);
  el('ellipse', { cx: -18, cy: -24, rx: 20, ry: 9, fill: '#fff', opacity: 0.75, transform: 'rotate(-32 -18 -24)' }, g);
  [-25, 0, 25].forEach((x) => {
    el('rect', { x: x - 4, y: 85, width: 8, height: 28, rx: 2, fill: '#d6b13a' }, g);
    el('rect', { x: x - 2, y: 87, width: 2, height: 24, fill: '#fff4b8', opacity: 0.6 }, g);
  });
  return { g, halo, heat };
}

// Side view person filled like a thermal camera picture. Feet at (0,0).
function personSide(parent, x, y) {
  const g = group(parent, { transform: `translate(${x} ${y})` });
  el('ellipse', { cx: 0, cy: 2, rx: 38, ry: 7, fill: '#000', opacity: 0.4 }, g);
  const body = group(g);
  el('circle', { cx: 0, cy: -176, r: 22, fill: 'url(#pirHeat)' }, body);
  el('rect', { x: -24, y: -148, width: 48, height: 74, rx: 18, fill: 'url(#pirHeat)' }, body);
  el('rect', { x: -35, y: -142, width: 12, height: 62, rx: 6, fill: 'url(#pirHeat)' }, body);
  el('rect', { x: 23, y: -142, width: 12, height: 62, rx: 6, fill: 'url(#pirHeat)' }, body);
  el('rect', { x: -20, y: -86, width: 17, height: 86, rx: 8, fill: 'url(#pirHeat)' }, body);
  el('rect', { x: 3, y: -86, width: 17, height: 86, rx: 8, fill: 'url(#pirHeat)' }, body);
  return g;
}

// Top view person (seen from the ceiling). Returns the group; place with transform.
function personTop(parent) {
  const g = group(parent);
  const ring = el('circle', { r: 32, fill: 'none', stroke: C.flux, 'stroke-width': 2, 'stroke-dasharray': '5 6', opacity: 0 }, g);
  const body = group(g);
  el('ellipse', { cx: 0, cy: 3, rx: 26, ry: 14, fill: '#000', opacity: 0.35 }, body);
  el('ellipse', { cx: 0, cy: 0, rx: 23, ry: 12, fill: 'url(#pirHeatTop)' }, body);
  el('circle', { cx: 0, cy: -1, r: 9.5, fill: '#ffe7a0', stroke: '#ff9a4d', 'stroke-width': 1.5 }, body);
  el('path', { d: 'M-4 -10 L0 -16 L4 -10 Z', fill: '#ffe7a0' }, body);
  const hit = el('circle', { r: 34, fill: '#fff', opacity: 0, cursor: 'grab' }, g);
  return { g, body, ring, hit };
}

// Scrolling logic trace: push(0 or 1) at a fixed rate.
function scope(parent, x, y, w, h, { color = C.flux, n = 140 } = {}) {
  const g = group(parent);
  const hi = y + 8;
  const lo = y + h - 8;
  el('line', { x1: x, y1: hi, x2: x + w, y2: hi, stroke: C.line2, 'stroke-dasharray': '3 6' }, g);
  el('line', { x1: x, y1: lo, x2: x + w, y2: lo, stroke: C.line2, 'stroke-dasharray': '3 6' }, g);
  const glow = el('polyline', { fill: 'none', stroke: color, 'stroke-width': 7, opacity: 0.18, 'stroke-linejoin': 'round' }, g);
  const line = el('polyline', { fill: 'none', stroke: color, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, g);
  const data = new Array(n).fill(0);
  let acc = 0;
  const draw = () => {
    const pts = data.map((v, i) => `${(x + (i / (n - 1)) * w).toFixed(1)},${(lo - v * (lo - hi)).toFixed(1)}`).join(' ');
    line.setAttribute('points', pts);
    glow.setAttribute('points', pts);
  };
  draw();
  return {
    tick(dt, v) {
      acc += dt;
      while (acc > 1 / 30) {
        acc -= 1 / 30;
        data.shift();
        data.push(v);
      }
      draw();
    },
  };
}

// Top view sensing fan. Returns helpers to test a point.
function fan(parent, ax, ay, R, { rings = true, ringLabels = true, mPerRing = 1 } = {}) {
  const g = group(parent);
  const p = (a, r = R) => [ax + r * Math.sin(a * RAD), ay - r * Math.cos(a * RAD)];
  const [lx, ly] = p(-55);
  const [rx, ry] = p(55);
  const zg = el('radialGradient', { id: 'pirFan', gradientUnits: 'userSpaceOnUse', cx: ax, cy: ay, r: R }, g);
  el('stop', { offset: '0%', 'stop-color': C.signal, 'stop-opacity': 0.32 }, zg);
  el('stop', { offset: '100%', 'stop-color': C.signal, 'stop-opacity': 0.05 }, zg);
  const shape = el('path', { d: `M${ax} ${ay} L${lx} ${ly} A${R} ${R} 0 0 1 ${rx} ${ry} Z`, fill: 'url(#pirFan)', stroke: C.signal, 'stroke-width': 1.5, 'stroke-opacity': 0.6 }, g);
  const ringEls = [];
  if (rings) {
    for (let k = 1; k <= 7; k++) {
      const r = (R / 7) * k;
      const [a1, b1] = p(-55, r);
      const [a2, b2] = p(55, r);
      const ring = el('path', { d: `M${a1} ${b1} A${r} ${r} 0 0 1 ${a2} ${b2}`, fill: 'none', stroke: C.signal, 'stroke-width': 1, opacity: k === 7 ? 0.7 : 0.3, 'stroke-dasharray': k === 7 ? '' : '3 6' }, g);
      ringEls.push(ring);
      if (ringLabels) {
        const t = label(g, a2 + 9, b2 + 9, `${k * mPerRing} m`, { size: k === 7 ? 14 : 12, color: k === 7 ? C.flux : C.ink3, anchor: 'start' });
        ringEls.push(t);
      }
    }
  }
  // sensor seen from above
  el('rect', { x: ax - 24, y: ay + 2, width: 48, height: 14, rx: 3, fill: C.pcb, stroke: '#35b07a' }, g);
  el('path', { d: `M${ax - 13} ${ay + 2} A13 13 0 0 1 ${ax + 13} ${ay + 2} Z`, fill: '#e6ece9' }, g);
  const inside = (x, y) => {
    const dx = x - ax;
    const dy = ay - y;
    const dist = Math.hypot(dx, dy);
    const ang = Math.atan2(dx, dy) / RAD;
    return dy > 0 && dist <= R && Math.abs(ang) <= 55;
  };
  const angleOf = (x, y) => Math.atan2(x - ax, ay - y) / RAD;
  return { g, shape, ringEls, inside, angleOf, p };
}

export default {
  id: 'pir',
  title: 'PIR motion sensor',
  tagline: 'It feels moving body heat',
  chapters: [
    {
      title: 'Body heat',
      caption: 'Your body glows with invisible heat light. The PIR feels it.',
      build({ svg, tl, setCaption }) {
        paints(svg);
        const person = personSide(svg, 110, 330);
        const waves = group(svg);
        const arcs = Array.from({ length: 5 }, () => el('path', { fill: 'none', stroke: C.copper, 'stroke-width': 4, 'stroke-linecap': 'round', filter: 'url(#glow)' }, waves));
        label(svg, 110, 380, 'Warm body', { size: 15, color: C.copperHi });

        const wrap = group(svg);
        const pir = pirFront(wrap, 420, 205);
        const wires = group(wrap);
        const pins = [
          { d: 'M395 318 L395 338 L300 338 L300 362', c: C.signal, x: 300, name: 'Signal', sub: 'to an Arduino pin' },
          { d: 'M420 318 L420 362', c: C.wire5v, x: 420, name: 'Power', sub: '5 V' },
          { d: 'M445 318 L445 338 L540 338 L540 362', c: '#8d939c', x: 540, name: 'Ground', sub: 'GND' },
        ];
        const pinGroups = pins.map((p) => {
          const pg = group(wires, { opacity: 0 });
          el('path', { d: p.d, fill: 'none', stroke: p.c, 'stroke-width': 4, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, pg);
          label(pg, p.x, 384, p.name, { size: 17, color: p.c === '#8d939c' ? C.ink : p.c });
          label(pg, p.x, 408, p.sub, { size: 13, color: C.ink3, weight: 600 });
          return pg;
        });

        // output card
        const card = group(svg, { opacity: 0 });
        box(card, 600, 120, 176, 176, { fill: C.panel, stroke: C.line, r: 12 });
        label(card, 688, 146, 'SIGNAL PIN', { size: 13, color: C.ink3 });
        const led = el('circle', { cx: 628, cy: 192, r: 10, fill: '#2a3a36' }, card);
        const ledGlow = el('circle', { cx: 628, cy: 192, r: 20, fill: C.flux, opacity: 0, filter: 'url(#soft)' }, card);
        const state = label(card, 700, 193, 'LOW', { size: 32, color: C.ink3 });
        const sc = scope(card, 614, 228, 148, 54);

        const t = tl();
        t.from(wrap, { opacity: 0, y: 24, duration: 0.8, ease: 'power2.out' })
          .to(pinGroups, { opacity: 1, duration: 0.45, stagger: 0.35 }, '+=0.2')
          .to(card, { opacity: 1, duration: 0.6 }, '+=0.2');

        let mode = '';
        const stop = loop((time, dt) => {
          const cyc = time % 6;
          const walking = cyc < 3.6;
          const sway = walking ? Math.sin(time * 3.2) * 18 : 0;
          person.setAttribute('transform', `translate(${110 + sway} 330)`);
          // heat waves always travel (heat is always there)
          arcs.forEach((a, i) => {
            const k = (time * 0.45 + i / arcs.length) % 1;
            const x = 170 + k * 170;
            const h = 26 + k * 24;
            a.setAttribute('d', `M${x} ${215 - h} A${h * 1.5} ${h * 1.5} 0 0 1 ${x} ${215 + h}`);
            a.setAttribute('opacity', (1 - k) * 0.85 * Math.min(1, k * 6));
          });
          const high = walking && time > 2.2;
          pir.heat.setAttribute('opacity', high ? 0.28 + Math.sin(time * 8) * 0.08 : 0.06);
          pir.halo.setAttribute('opacity', high ? 0.35 : 0);
          led.setAttribute('fill', high ? C.flux : '#2a3a36');
          ledGlow.setAttribute('opacity', high ? 0.8 : 0);
          state.textContent = high ? 'HIGH' : 'LOW';
          state.setAttribute('fill', high ? C.flux : C.ink3);
          sc.tick(dt, high ? 1 : 0);
          if (time > 2.2) {
            const m = walking ? 'walk' : 'still';
            if (m !== mode) {
              mode = m;
              setCaption(walking ? 'Warm body moving: the heat it sees changes, so the signal goes HIGH.' : 'Standing still: the heat stays the same, so the signal drops LOW.');
            }
          }
        });
        return stop;
      },
    },
    {
      title: 'Sensing zone',
      caption: 'Seen from above, the PIR watches a wide fan: about 110 degrees, up to 6 m.',
      build({ svg, controls, tl, gsap }) {
        paints(svg);
        const AX = 300;
        const AY = 410;
        const R = 280;
        const f = fan(svg, AX, AY, R);
        const angleArc = el('path', { d: '', fill: 'none', stroke: C.flux, 'stroke-width': 2.5 }, svg);
        const angleTxt = label(svg, AX, 350, '110°', { size: 16, color: C.flux, opacity: 0 });
        const cards = group(svg);
        const c1 = group(cards, { opacity: 0 });
        box(c1, 580, 80, 190, 110, { fill: C.panel, stroke: C.line, r: 12 });
        label(c1, 675, 126, '110°', { size: 40, color: C.flux });
        label(c1, 675, 166, 'Wide view', { size: 15, color: C.ink2 });
        const c2 = group(cards, { opacity: 0 });
        box(c2, 580, 215, 190, 110, { fill: C.panel, stroke: C.line, r: 12 });
        label(c2, 675, 261, '6 m', { size: 40, color: C.signal });
        label(c2, 675, 301, 'Max distance', { size: 15, color: C.ink2 });
        const note = label(svg, 675, 365, 'Top view', { size: 14, color: C.ink3, opacity: 0 });

        const sweep = { a: 0 };
        const drawFan = () => {
          const a = sweep.a;
          const [lx, ly] = f.p(-a);
          const [rx, ry] = f.p(a);
          f.shape.setAttribute('d', `M${AX} ${AY} L${lx} ${ly} A${R} ${R} 0 0 1 ${rx} ${ry} Z`);
          const r = 100;
          const [p1, q1] = f.p(-a, r);
          const [p2, q2] = f.p(a, r);
          angleArc.setAttribute('d', a > 0.5 ? `M${p1} ${q1} A${r} ${r} 0 0 1 ${p2} ${q2}` : '');
        };
        let cur = null;
        const play = () => {
          if (cur) cur.kill();
          const t = tl();
          cur = t;
          sweep.a = 0;
          drawFan();
          gsap.set([...f.ringEls, c1, c2, angleTxt, note], { opacity: 0 });
          t.to(sweep, { a: 55, duration: 1.6, ease: 'power2.inOut', onUpdate: drawFan })
            .to(angleTxt, { opacity: 1, duration: 0.4 })
            .to(c1, { opacity: 1, duration: 0.5 }, '<')
            .to(f.ringEls, { opacity: (i) => (i % 2 ? 1 : i === 12 ? 0.7 : 0.3), duration: 0.3, stagger: 0.12 }, '+=0.2')
            .to(c2, { opacity: 1, duration: 0.5 }, '-=0.4')
            .to(note, { opacity: 1, duration: 0.4 });
        };
        // gentle shimmer on the fan
        const stop = loop((time) => f.shape.setAttribute('fill-opacity', 0.85 + Math.sin(time * 2) * 0.15));
        button(controls, 'Replay', () => {
          gsap.killTweensOf(sweep);
          play();
        });
        play();
        return () => {
          stop();
          gsap.killTweensOf(sweep);
        };
      },
    },
    {
      title: 'Move to trigger',
      caption: 'Drag the person, or press Walk through. Watch the signal pin.',
      build({ svg, controls, setCaption, tl, gsap }) {
        paints(svg);
        const AX = 270;
        const AY = 398;
        const R = 245;
        const f = fan(svg, AX, AY, R, { ringLabels: false });
        label(svg, AX + R * Math.sin(55 * RAD) + 12, AY - R * Math.cos(55 * RAD) + 10, '6 m', { size: 14, color: C.flux, anchor: 'start' });
        label(svg, AX, 346, '110°', { size: 15, color: C.flux });
        const trail = group(svg);
        const who = personTop(svg);

        // output panel
        box(svg, 555, 50, 225, 170, { fill: C.panel, stroke: C.line, r: 12 });
        label(svg, 667, 74, 'SIGNAL PIN', { size: 13, color: C.ink3 });
        label(svg, 572, 106, 'HIGH', { size: 12, color: C.ink3, anchor: 'start' });
        label(svg, 572, 186, 'LOW', { size: 12, color: C.ink3, anchor: 'start' });
        const sc = scope(svg, 615, 98, 150, 96);
        box(svg, 555, 240, 225, 160, { fill: C.panel, stroke: C.line, r: 12 });
        const rows = ['In the zone', 'Moving', 'Signal'].map((name, i) => {
          const y = 276 + i * 44;
          label(svg, 575, y, name, { size: 15, color: C.ink2, anchor: 'start' });
          const dot = el('circle', { cx: 752, cy: y, r: 8, fill: '#2a3a36' }, svg);
          const v = label(svg, 734, y, 'NO', { size: 15, color: C.ink3, anchor: 'end' });
          if (i < 2) el('line', { x1: 575, y1: y + 22, x2: 762, y2: y + 22, stroke: C.line2 }, svg);
          return { dot, v };
        });

        const pos = { x: 110, y: 100 };
        let last = { x: pos.x, y: pos.y };
        let speed = 0;
        let hold = 0;
        let facing = 90;
        let dragging = false;
        let walkTl = null;
        let mode = '';
        let stepAcc = 0;

        const toSvg = (e) => {
          const m = svg.getScreenCTM();
          if (!m) return null;
          const pt = svg.createSVGPoint();
          pt.x = e.clientX;
          pt.y = e.clientY;
          return pt.matrixTransform(m.inverse());
        };
        const onDown = (e) => {
          dragging = true;
          if (walkTl) walkTl.kill();
          who.hit.setAttribute('cursor', 'grabbing');
          e.preventDefault();
        };
        const onMove = (e) => {
          if (!dragging) return;
          const p = toSvg(e);
          if (!p) return;
          pos.x = Math.max(30, Math.min(530, p.x));
          pos.y = Math.max(40, Math.min(420, p.y));
        };
        const onUp = () => {
          dragging = false;
          who.hit.setAttribute('cursor', 'grab');
        };
        who.hit.style.touchAction = 'none';
        who.hit.addEventListener('pointerdown', onDown);
        window.addEventListener('pointermove', onMove);
        window.addEventListener('pointerup', onUp);
        window.addEventListener('pointercancel', onUp);

        const stop = loop((time, dt) => {
          if (dt <= 0) return;
          const vx = pos.x - last.x;
          const vy = pos.y - last.y;
          const d = Math.hypot(vx, vy);
          speed = speed * 0.8 + (d / dt) * 0.2;
          if (d > 0.4) facing = Math.atan2(vy, vx) / RAD + 90;
          last = { x: pos.x, y: pos.y };
          const inZone = f.inside(pos.x, pos.y);
          const moving = speed > 30;
          hold = inZone && moving ? 0.45 : Math.max(0, hold - dt);
          const high = hold > 0;
          who.g.setAttribute('transform', `translate(${pos.x} ${pos.y})`);
          who.body.setAttribute('transform', `rotate(${facing})`);
          who.ring.setAttribute('opacity', high ? 0.9 : 0);
          who.ring.setAttribute('transform', `rotate(${time * 60})`);
          // fading footprints while moving
          stepAcc += d;
          if (stepAcc > 22) {
            stepAcc = 0;
            const s = el('circle', { cx: pos.x, cy: pos.y, r: 4, fill: inZone ? C.signal : C.ink3, opacity: 0.6 }, trail);
            gsap.to(s, { opacity: 0, duration: 1.4, onComplete: () => s.remove() });
          }
          f.shape.setAttribute('stroke-opacity', high ? 1 : 0.6);
          f.shape.setAttribute('stroke-width', high ? 3 : 1.5);
          const vals = [inZone, moving, high];
          rows.forEach((r, i) => {
            const on = vals[i];
            r.v.textContent = i === 2 ? (on ? 'HIGH' : 'LOW') : on ? 'YES' : 'NO';
            r.v.setAttribute('fill', on ? C.flux : C.ink3);
            r.dot.setAttribute('fill', on ? C.flux : '#2a3a36');
          });
          sig.set(high ? 'HIGH' : 'LOW');
          sc.tick(dt, high ? 1 : 0);
          const m = !inZone ? 'out' : moving ? 'move' : 'still';
          if (m !== mode && time > 0.6) {
            mode = m;
            setCaption(
              m === 'out' ? 'Outside the fan the PIR cannot see you: signal LOW.' : m === 'still' ? 'Inside but standing still: nothing changes, so LOW.' : 'Moving inside the zone: the signal goes HIGH.',
            );
          }
        });

        button(controls, 'Walk through', () => {
          if (walkTl) walkTl.kill();
          walkTl = tl();
          walkTl
            .to(pos, { x: 40, y: 300, duration: 1.2, ease: 'sine.inOut' })
            .to(pos, { x: 270, y: 250, duration: 2.2, ease: 'none' })
            .to(pos, { x: 270, y: 250, duration: 2.0 })
            .to(pos, { x: 470, y: 200, duration: 1.8, ease: 'none' })
            .to(pos, { x: 520, y: 70, duration: 1.6, ease: 'sine.inOut' });
        });
        button(controls, 'Reset', () => {
          if (walkTl) walkTl.kill();
          pos.x = 110;
          pos.y = 100;
        });
        const sig = readout(controls, 'Signal');
        return () => {
          stop();
          who.hit.removeEventListener('pointerdown', onDown);
          window.removeEventListener('pointermove', onMove);
          window.removeEventListener('pointerup', onUp);
          window.removeEventListener('pointercancel', onUp);
        };
      },
    },
    {
      title: 'The white dome',
      caption: 'The white dome is many tiny lenses. Each one watches its own slice of the room.',
      build({ svg, controls, setCaption }) {
        paints(svg);
        const AX = 290;
        const AY = 418;
        const R = 300;
        const N = 11;
        const pnt = (a, r = R) => [AX + r * Math.sin(a * RAD), AY - r * Math.cos(a * RAD)];
        const wedges = [];
        const slices = group(svg);
        for (let i = 0; i < N; i++) {
          const a0 = -55 + i * 10;
          const a1 = a0 + 10;
          const [x0, y0] = pnt(a0);
          const [x1, y1] = pnt(a1);
          const lit = i % 2 === 0;
          const w = el('path', { d: `M${AX} ${AY} L${x0} ${y0} A${R} ${R} 0 0 1 ${x1} ${y1} Z`, fill: lit ? C.signal : '#000', opacity: lit ? 0.16 : 0.12, stroke: lit ? C.signal : 'none', 'stroke-opacity': 0.5 }, slices);
          wedges.push({ w, lit });
        }
        el('rect', { x: AX - 24, y: AY - 2, width: 48, height: 14, rx: 3, fill: C.pcb, stroke: '#35b07a' }, svg);
        el('path', { d: `M${AX - 13} ${AY - 2} A13 13 0 0 1 ${AX + 13} ${AY - 2} Z`, fill: '#e6ece9' }, svg);
        const walkY = 250;
        el('line', { x1: 24, y1: walkY, x2: 540, y2: walkY, stroke: C.ink3, 'stroke-width': 1.5, 'stroke-dasharray': '2 8', opacity: 0.6 }, svg);
        const who = personTop(svg);
        who.hit.remove();

        // dome close-up
        box(svg, 570, 40, 210, 220, { fill: C.panel, stroke: C.line, r: 12 });
        label(svg, 675, 62, 'DOME CLOSE-UP', { size: 12, color: C.ink3 });
        const DX = 675;
        const DY = 205;
        const DR = 72;
        el('path', { d: `M${DX - DR} ${DY} A${DR} ${DR} 0 0 1 ${DX + DR} ${DY}`, fill: '#e6ece9', opacity: 0.12 }, svg);
        const facets = [];
        for (let k = 0; k < 6; k++) {
          const a0 = (-75 + k * 25) * RAD;
          const a1 = (-50 + k * 25) * RAD;
          const am = (a0 + a1) / 2;
          const P = (a, r) => [DX + r * Math.sin(a), DY - r * Math.cos(a)];
          const [x0, y0] = P(a0, DR);
          const [x1, y1] = P(a1, DR);
          const [cx, cy] = P(am, DR + 14);
          const fe = el('path', { d: `M${x0} ${y0} Q${cx} ${cy} ${x1} ${y1}`, fill: 'none', stroke: '#e6ece9', 'stroke-width': 5, 'stroke-linecap': 'round' }, svg);
          facets.push({ fe, mid: P(am, DR + 6) });
        }
        const rays = group(svg, { opacity: 0 });
        const rayLines = [0, 1, 2].map(() => el('line', { stroke: C.copper, 'stroke-width': 2.5, filter: 'url(#glow)' }, rays));
        el('rect', { x: DX - 26, y: DY - 2, width: 52, height: 14, rx: 3, fill: '#2b3533', stroke: C.ink3 }, svg);
        const chipGlow = el('rect', { x: DX - 20, y: DY + 1, width: 40, height: 8, rx: 2, fill: C.copper, opacity: 0 }, svg);
        label(svg, DX, DY + 34, 'Heat sensor', { size: 12, color: C.ink3 });

        // signal graph
        box(svg, 570, 280, 210, 140, { fill: C.panel, stroke: C.line, r: 12 });
        label(svg, 675, 302, 'SIGNAL PIN', { size: 12, color: C.ink3 });
        const sc = scope(svg, 588, 318, 174, 86);

        let x = 30;
        let dir = 1;
        let walking = true;
        let prevKey = 'dark';
        let hold = 0;
        let count = 0;
        const stop = loop((time, dt) => {
          if (walking) {
            x += dir * 95 * dt;
            if (x > 540) dir = -1;
            if (x < 24) dir = 1;
          }
          who.g.setAttribute('transform', `translate(${x} ${walkY})`);
          who.body.setAttribute('transform', `rotate(${dir > 0 ? 90 : -90})`);
          const ang = Math.atan2(x - AX, AY - walkY) / RAD;
          const dist = Math.hypot(x - AX, AY - walkY);
          const idx = dist <= R && Math.abs(ang) < 55 ? Math.min(N - 1, Math.floor((ang + 55) / 10)) : -1;
          const key = idx >= 0 && wedges[idx].lit ? 'lit' + idx : 'dark';
          if (key !== prevKey) {
            if (walking) {
              hold = 0.35;
              count++;
              crossed.set(String(count));
            }
            prevKey = key;
          }
          hold = Math.max(0, hold - dt);
          wedges.forEach((wd, i) => {
            if (!wd.lit) return;
            wd.w.setAttribute('opacity', i === idx ? 0.45 : 0.16);
          });
          const fk = idx >= 0 && wedges[idx].lit ? idx / 2 : -1;
          facets.forEach((fc, k) => fc.fe.setAttribute('stroke', k === fk ? C.copperHi : '#e6ece9'));
          if (fk >= 0) {
            const [mx, my] = facets[fk].mid;
            rayLines.forEach((l, j) => {
              l.setAttribute('x1', mx + (j - 1) * 8);
              l.setAttribute('y1', my);
              l.setAttribute('x2', DX + (j - 1) * 4);
              l.setAttribute('y2', DY);
            });
          }
          rays.setAttribute('opacity', fk >= 0 ? 0.9 : 0);
          chipGlow.setAttribute('opacity', hold > 0 ? 0.9 : fk >= 0 ? 0.3 : 0);
          who.ring.setAttribute('opacity', hold > 0 ? 0.9 : 0);
          sc.tick(dt, hold > 0 ? 1 : 0);
        });
        toggle(controls, {
          label: 'Person',
          on: true,
          labels: ['Standing still', 'Walking'],
          onChange: (v) => {
            walking = v;
            setCaption(v ? 'Every time the person crosses a slice edge, the heat changes: a pulse.' : 'Standing still: no slice edge is crossed, so no signal.');
          },
        });
        const crossed = readout(controls, 'Edges crossed');
        crossed.set('0');
        return stop;
      },
    },
  ],
};
