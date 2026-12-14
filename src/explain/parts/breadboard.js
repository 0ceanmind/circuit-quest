// The breadboard from zero: hidden metal strips, columns of 5, rails, a hole explorer, LED placement and the gap.
import { el, group, label, box, flow, toggle, button, readout, gsap, C } from '../kit.js';

// ---------- geometry ----------
const COLS = 24;
const hx = (c) => 120 + (c - 1) * 24;
const ROWS = { a: 106, b: 127, c: 148, d: 169, e: 190, f: 253, g: 274, h: 295, i: 316, j: 337 };
const RAILS = { p: 46, n: 68, N: 380, P: 402 }; // top +, top -, bottom -, bottom +
const TOP = ['a', 'b', 'c', 'd', 'e'];
const BOT = ['f', 'g', 'h', 'i', 'j'];
const pt = (name) => {
  const r = name[0];
  const c = Number(name.slice(1));
  return { x: hx(c), y: ROWS[r] ?? RAILS[r] };
};
const groupOf = (name) => {
  const r = name[0];
  const c = name.slice(1);
  if (TOP.includes(r)) return `T${c}`;
  if (BOT.includes(r)) return `B${c}`;
  return { p: 'R+', n: 'R-', N: 'S-', P: 'S+' }[r];
};
const describe = (key) => {
  if (key[0] === 'T') return `Column ${key.slice(1)}, a to e`;
  if (key[0] === 'B') return `Column ${key.slice(1)}, f to j`;
  return { 'R+': 'Top + rail', 'R-': 'Top - rail', 'S-': 'Bottom - rail', 'S+': 'Bottom + rail' }[key];
};

// Full breadboard drawing. Returns holes, groups and layers.
function breadboard(svg) {
  const d = el('defs', {}, svg);
  const lg = (id, stops) => {
    const g = el('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, d);
    stops.forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, g));
  };
  lg('bb-base', [[0, '#e3e1d8'], [1, '#c9c6b9']]);
  lg('bb-metal', [[0, '#f1f4f6'], [0.5, '#a9b2b8'], [1, '#dfe4e7']]);
  const root = group(svg);
  el('rect', { x: 76, y: 32, width: 660, height: 400, rx: 14, fill: '#000', opacity: 0.5, filter: 'url(#soft)' }, root);
  const metal = group(root, { opacity: 0 });
  const base = group(root);
  el('rect', { x: 70, y: 24, width: 660, height: 400, rx: 12, fill: 'url(#bb-base)', stroke: '#a7a393', 'stroke-width': 1.5 }, base);
  el('rect', { x: 80, y: 210, width: 640, height: 23, rx: 4, fill: '#b5b1a2' }, base);
  el('rect', { x: 80, y: 212, width: 640, height: 4, rx: 2, fill: '#000', opacity: 0.12 }, base);
  [[35, '#e5343f'], [80, '#2f6fe0'], [369, '#2f6fe0'], [413, '#e5343f']].forEach(([y, c]) => el('line', { x1: 110, y1: y, x2: 682, y2: y, stroke: c, 'stroke-width': 2, opacity: 0.85 }, base));
  const ink = '#6d6a5d';
  [['+', 46, '#c22a33'], ['-', 68, '#2457b8'], ['-', 380, '#2457b8'], ['+', 402, '#c22a33']].forEach(([s, y, c]) => label(base, 700, y, s, { size: 16, color: c, weight: 800 }));
  [...TOP, ...BOT].forEach((r) => {
    label(base, 98, ROWS[r], r, { size: 11, color: ink, weight: 700, font: 'Barlow' });
    label(base, 700, ROWS[r], r, { size: 11, color: ink, weight: 700, font: 'Barlow' });
  });
  [1, 5, 10, 15, 20].forEach((c) => {
    label(base, hx(c), 89, String(c), { size: 10, color: ink, weight: 700, font: 'Barlow' });
    label(base, hx(c), 357, String(c), { size: 10, color: ink, weight: 700, font: 'Barlow' });
  });
  // groups: metal clips (x-ray) and highlight strips
  const strips = group(root, { 'pointer-events': 'none' });
  const groups = {};
  const addGroup = (key, x, y, w, h) => {
    el('rect', { x, y, width: w, height: h, rx: 6, fill: 'url(#bb-metal)', stroke: '#8a939a', 'stroke-width': 1 }, metal);
    const hl = el('rect', { x, y, width: w, height: h, rx: 7, fill: C.flux, opacity: 0 }, strips);
    groups[key] = { key, hl, names: [] };
  };
  for (let c = 1; c <= COLS; c++) {
    addGroup(`T${c}`, hx(c) - 8, ROWS.a - 9, 16, ROWS.e - ROWS.a + 18);
    addGroup(`B${c}`, hx(c) - 8, ROWS.f - 9, 16, ROWS.j - ROWS.f + 18);
  }
  [['R+', 'p'], ['R-', 'n'], ['S-', 'N'], ['S+', 'P']].forEach(([k, r]) => addGroup(k, hx(1) - 9, RAILS[r] - 8, hx(COLS) - hx(1) + 18, 16));
  // holes
  const holesG = group(root);
  el('rect', { x: 106, y: 34, width: 580, height: 380, fill: 'transparent' }, holesG);
  const glowG = group(root, { 'pointer-events': 'none' });
  const holes = {};
  const addHole = (name) => {
    const p = pt(name);
    const k = groupOf(name);
    const h = el('rect', { x: p.x - 4.5, y: p.y - 4.5, width: 9, height: 9, rx: 1.5, fill: '#3b3a34', stroke: '#8c887a', 'stroke-width': 0.8 }, holesG);
    h.dataset.hole = name;
    h.dataset.g = k;
    const glow = el('circle', { cx: p.x, cy: p.y, r: 6, fill: C.flux, opacity: 0 }, glowG);
    holes[name] = { ...p, el: h, glow, g: k };
    groups[k].names.push(name);
  };
  for (let c = 1; c <= COLS; c++) {
    Object.keys(ROWS).forEach((r) => addHole(`${r}${c}`));
    Object.keys(RAILS).forEach((r) => addHole(`${r}${c}`));
  }
  const parts = group(root);
  return {
    root,
    base,
    metal,
    holesG,
    holes,
    groups,
    parts,
    light(key, on, color = C.flux) {
      const g = groups[key];
      g.hl.setAttribute('fill', color);
      g.hl.setAttribute('opacity', on ? 0.28 : 0);
      g.names.forEach((n) => {
        holes[n].glow.setAttribute('fill', color);
        holes[n].glow.setAttribute('opacity', on ? 1 : 0);
      });
    },
  };
}

// ---------- parts seen from above ----------
function legLine(p, a, b) {
  el('line', { x1: a.x, y1: a.y, x2: b.x, y2: b.y, stroke: '#b8c0c5', 'stroke-width': 3, 'stroke-linecap': 'round' }, p);
  [a, b].forEach((q) => el('circle', { cx: q.x, cy: q.y, r: 3.2, fill: '#d9dee1' }, p));
}
function ledTop(parent, a, b) {
  const g = group(parent);
  legLine(g, a, b);
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const halo = el('circle', { cx: mx, cy: my, r: 40, fill: C.red, opacity: 0, filter: 'url(#soft)' }, g);
  el('circle', { cx: mx + 1.5, cy: my + 2.5, r: 13, fill: '#000', opacity: 0.3 }, g);
  const dome = el('circle', { cx: mx, cy: my, r: 13, fill: '#7a1f1f', stroke: '#ff8f8f', 'stroke-width': 1.2 }, g);
  el('circle', { cx: mx - 4, cy: my - 4, r: 4, fill: '#fff', opacity: 0.35 }, g);
  return {
    g,
    set(k) {
      dome.setAttribute('fill', k > 0.5 ? '#ff5f5f' : '#7a1f1f');
      halo.setAttribute('opacity', k * 0.85);
    },
  };
}
function resistorTop(parent, a, b) {
  const g = group(parent);
  legLine(g, a, b);
  const mx = (a.x + b.x) / 2;
  const my = (a.y + b.y) / 2;
  const ang = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  const body = group(g, { transform: `translate(${mx} ${my}) rotate(${ang})` });
  el('rect', { x: -20, y: -7, width: 40, height: 14, rx: 6, fill: '#dcc59a', stroke: '#b79a68' }, body);
  ['#d43c3c', '#d43c3c', '#6b3f1d'].forEach((c, i) => el('rect', { x: -14 + i * 6, y: -7, width: 3.5, height: 14, fill: c }, body));
  el('rect', { x: 10, y: -7, width: 3.5, height: 14, fill: '#c9a227' }, body);
  return g;
}
function jumper(parent, a, b, color, lift = 26) {
  const g = group(parent);
  const mx = (a.x + b.x) / 2;
  const my = Math.min(a.y, b.y) - lift;
  const d = `M${a.x} ${a.y} Q${mx} ${my} ${b.x} ${b.y}`;
  el('path', { d, fill: 'none', stroke: '#000', 'stroke-width': 7, opacity: 0.25, transform: 'translate(1.5 2.5)', 'stroke-linecap': 'round' }, g);
  el('path', { d, fill: 'none', stroke: color, 'stroke-width': 5, 'stroke-linecap': 'round' }, g);
  [a, b].forEach((q) => el('circle', { cx: q.x, cy: q.y, r: 4, fill: '#22262a' }, g));
  return { g, d };
}

export default {
  id: 'breadboard',
  title: 'Breadboard',
  tagline: 'Build without solder',
  chapters: [
    {
      title: 'Inside',
      caption: 'A breadboard holds parts without solder. Just push the legs in.',
      build({ svg, setCaption, tl, controls }) {
        const B = breadboard(svg);
        const led = group(B.parts, { opacity: 0 });
        ledTop(led, pt('c10'), pt('c11'));
        const res = group(B.parts, { opacity: 0 });
        resistorTop(res, pt('h11'), pt('h14'));
        const tag = group(svg, { opacity: 0 });
        box(tag, 310, 427, 180, 20, { fill: C.panel, stroke: C.flux, r: 10 });
        label(tag, 400, 437, 'Hidden metal clips', { size: 12, color: C.flux });
        let xray = false;
        const play = (t) => {
          t.set(led, { opacity: 0, y: -40 }).set(res, { opacity: 0, y: -40 })
            .to(B.base, { opacity: 1, duration: 0.3 }).to(B.metal, { opacity: 0, duration: 0.3 }, '<').to(tag, { opacity: 0, duration: 0.2 }, '<')
            .call(() => setCaption('A breadboard holds parts without solder. Just push the legs in.'))
            .to(led, { opacity: 1, y: 0, duration: 0.6, ease: 'bounce.out' }, '+=0.3')
            .to(res, { opacity: 1, y: 0, duration: 0.6, ease: 'bounce.out' }, '+=0.2')
            .call(() => setCaption('Under the holes, metal clips join some holes together.'), null, '+=0.6')
            .to(B.base, { opacity: 0.25, duration: 0.9 })
            .to(B.metal, { opacity: 1, duration: 0.9 }, '<')
            .to(tag, { opacity: 1, duration: 0.4 }, '-=0.3')
            .call(() => { xray = true; });
        };
        let t = tl({ delay: 0.4 });
        play(t);
        button(controls, 'X-ray on / off', () => {
          t.progress(1);
          xray = !xray;
          t = tl();
          t.to(B.base, { opacity: xray ? 0.25 : 1, duration: 0.6 }).to(B.metal, { opacity: xray ? 1 : 0, duration: 0.6 }, '<').to(tag, { opacity: xray ? 1 : 0, duration: 0.3 }, '<');
          setCaption(xray ? 'X-ray: each metal clip joins the holes sitting on it.' : 'Normal view: the clips hide under the plastic.');
        });
        button(controls, 'Replay', () => {
          t.kill();
          t = tl();
          play(t);
        });
      },
    },
    {
      title: 'Columns of 5',
      caption: 'Each numbered column joins 5 holes: a to e, and separately f to j.',
      build({ svg, setCaption, tl }) {
        const B = breadboard(svg);
        const cut = group(svg, { opacity: 0 });
        const cx = hx(8);
        el('line', { x1: cx - 9, y1: 212, x2: cx + 9, y2: 231, stroke: C.alert, 'stroke-width': 4, 'stroke-linecap': 'round' }, cut);
        el('line', { x1: cx + 9, y1: 212, x2: cx - 9, y2: 231, stroke: C.alert, 'stroke-width': 4, 'stroke-linecap': 'round' }, cut);
        const gapTag = group(svg, { opacity: 0 });
        box(gapTag, cx + 22, 207, 110, 28, { fill: C.panel, stroke: C.alert, r: 14 });
        label(gapTag, cx + 77, 221, 'Gap: no link', { size: 13, color: C.alert });
        const st = { c: 0 };
        let last = '';
        const t = tl({ repeat: -1, repeatDelay: 0.6, delay: 0.4 });
        const lightOnly = (key, color) => {
          if (last) B.light(last, false);
          last = key;
          if (key) B.light(key, true, color);
        };
        t.call(() => setCaption('Each numbered column joins 5 holes: a to e, and separately f to j.'));
        t.to(st, {
          c: COLS,
          duration: 3,
          ease: 'none',
          onUpdate: () => {
            const c = Math.max(1, Math.ceil(st.c));
            lightOnly(`T${c}`);
          },
        });
        t.set(st, { c: 0 });
        t.to(st, {
          c: COLS,
          duration: 3,
          ease: 'none',
          onUpdate: () => {
            const c = Math.max(1, Math.ceil(st.c));
            lightOnly(`B${c}`, C.signal);
          },
        });
        t.call(() => {
          lightOnly('');
          B.light('T8', true);
          setCaption('Column 8 top: a, b, c, d and e are one connection.');
        }, null, '+=0.3');
        t.call(() => {
          B.light('B8', true, C.signal);
          setCaption('Column 8 bottom is a different connection. The gap keeps them apart.');
        }, null, '+=1.8');
        t.to([cut, gapTag], { opacity: 1, duration: 0.3 }, '<');
        t.to({}, { duration: 2.6 });
        t.call(() => { B.light('B8', false); B.light('T8', false); });
        t.to([cut, gapTag], { opacity: 0, duration: 0.3 }, '<');
      },
    },
    {
      title: 'Rails',
      caption: 'The long + and - rails carry power along the whole board.',
      build({ svg, controls, setCaption, tl }) {
        const B = breadboard(svg);
        // board power tags on the left
        const tagP = group(svg);
        box(tagP, 6, 34, 56, 24, { fill: '#3a1114', stroke: C.wire5v, r: 12 });
        label(tagP, 34, 46, '5V', { size: 13, color: '#ff8b90' });
        box(tagP, 6, 74, 56, 24, { fill: '#1a1d22', stroke: '#6b7280', r: 12 });
        label(tagP, 34, 86, 'GND', { size: 13, color: C.ink });
        el('path', { d: `M62 46 C90 46 96 46 ${hx(1)} ${RAILS.p}`, fill: 'none', stroke: C.wire5v, 'stroke-width': 5, 'stroke-linecap': 'round' }, svg);
        el('path', { d: `M62 86 C92 86 96 68 ${hx(1)} ${RAILS.n}`, fill: 'none', stroke: '#2a2d33', 'stroke-width': 5, 'stroke-linecap': 'round' }, svg);
        const dots = group(svg, { 'pointer-events': 'none' });
        const mk = (y, dir) => el('path', { d: dir > 0 ? `M${hx(1)} ${y} L${hx(COLS)} ${y}` : `M${hx(COLS)} ${y} L${hx(1)} ${y}`, fill: 'none', stroke: 'none' }, svg);
        const fTop = [flow(dots, mk(RAILS.p, 1), { count: 12, color: C.flux, r: 3.5, speed: 0.12 }), flow(dots, mk(RAILS.n, -1), { count: 12, color: C.signal, r: 3.5, speed: 0.12 })];
        const fBot = [flow(dots, mk(RAILS.P, 1), { count: 12, color: C.flux, r: 3.5, speed: 0.12 }), flow(dots, mk(RAILS.N, -1), { count: 12, color: C.signal, r: 3.5, speed: 0.12 })];
        fBot.forEach((f) => f.show(false));
        const links = group(svg, { opacity: 0 });
        const link = (d, color, a, b) => {
          el('path', { d, fill: 'none', stroke: '#000', 'stroke-width': 7, opacity: 0.25, transform: 'translate(1.5 2.5)', 'stroke-linejoin': 'round' }, links);
          el('path', { d, fill: 'none', stroke: color, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, links);
          [a, b].forEach((q) => el('circle', { cx: q.x, cy: q.y, r: 4, fill: '#22262a' }, links));
        };
        link(`M${hx(12)} ${RAILS.p} L${hx(12) + 12} ${RAILS.p + 12} V${RAILS.P - 12} L${hx(12)} ${RAILS.P}`, C.wire5v, pt('p12'), pt('P12'));
        link(`M${hx(13)} ${RAILS.n} L${hx(13) + 12} ${RAILS.n + 12} V${RAILS.N - 12} L${hx(13)} ${RAILS.N}`, '#2a2d33', pt('n13'), pt('N13'));
        const t = tl({ delay: 0.4 });
        t.call(() => B.light('R+', true, C.flux))
          .call(() => { B.light('R-', true, C.signal); setCaption('Plug 5V into + and GND into -. Every hole on the rail gets it.'); }, null, '+=1.2');
        toggle(controls, {
          label: 'Bottom rails',
          labels: ['Not linked', 'Linked'],
          onChange: (v) => {
            gsap.to(links, { opacity: v ? 1 : 0, duration: 0.4 });
            B.light('S+', v, C.flux);
            B.light('S-', v, C.signal);
            fBot.forEach((f) => f.show(v));
            setCaption(v ? 'Linked with two wires, the bottom rails carry power too.' : 'The bottom rails are separate. They stay empty until you link them.');
          },
        });
        return () => [...fTop, ...fBot].forEach((f) => f.stop());
      },
    },
    {
      title: 'Try it',
      caption: 'Point at any hole. Every hole joined to it lights up.',
      build({ svg, controls, setCaption, cleanup, tl }) {
        const B = breadboard(svg);
        B.holesG.style.cursor = 'pointer';
        const info = readout(controls, 'Joined');
        info.set('-');
        let cur = '';
        let pinned = '';
        const show = (key) => {
          if (key === cur) return;
          if (cur) B.light(cur, false);
          cur = key;
          if (!key) {
            info.set('-');
            return;
          }
          const isRail = key[0] === 'R' || key[0] === 'S';
          B.light(key, true, isRail ? C.signal : C.flux);
          info.set(`${B.groups[key].names.length} holes`);
          setCaption(`${describe(key)}: ${isRail ? 'the whole row is one connection.' : 'these 5 holes are one connection.'}`);
        };
        // a short demo hand-off: pulse a few groups, then hand over
        const demo = tl({ delay: 0.5 });
        ['T3', 'B12', 'R+', 'T20'].forEach((k, i) => demo.call(() => show(k), null, i * 1.1));
        demo.call(() => { show(''); setCaption('Your turn: point at any hole. Click to keep it lit.'); }, null, 4.6);
        const over = (e) => {
          const k = e.target && e.target.dataset ? e.target.dataset.g : '';
          if (!k) return;
          demo.progress(1);
          if (!pinned) show(k);
        };
        const out = () => { if (!pinned) show(''); };
        const click = (e) => {
          const k = e.target && e.target.dataset ? e.target.dataset.g : '';
          if (!k) return;
          demo.progress(1);
          pinned = pinned === k ? '' : k;
          show(pinned || k);
        };
        B.holesG.addEventListener('pointerover', over);
        B.holesG.addEventListener('pointerleave', out);
        B.holesG.addEventListener('click', click);
        cleanup(() => {
          B.holesG.removeEventListener('pointerover', over);
          B.holesG.removeEventListener('pointerleave', out);
          B.holesG.removeEventListener('click', click);
        });
        button(controls, 'Clear', () => {
          pinned = '';
          show('');
        });
      },
    },
    {
      title: 'LED right and wrong',
      caption: 'LED legs must sit in different columns. Compare right and wrong.',
      build({ svg, controls, setCaption, tl }) {
        const B = breadboard(svg);
        const w1 = jumper(B.parts, pt('p5'), pt('a6'), C.wire5v, 18);
        const w2 = jumper(B.parts, pt('a11'), pt('n12'), '#2a2d33', 18);
        resistorTop(B.parts, pt('d7'), pt('d11'));
        const right = ledTop(B.parts, pt('c6'), pt('c7'));
        const wrongG = group(B.parts, { opacity: 0 });
        const wrong = ledTop(wrongG, pt('c6'), pt('e6'));
        const dots = group(svg, { 'pointer-events': 'none' });
        const P = (n) => pt(n);
        const path = el('path', {
          d: `${w1.d} L${P('c6').x} ${P('c6').y} L${P('c7').x} ${P('c7').y} L${P('d7').x} ${P('d7').y} L${P('d11').x} ${P('d11').y} L${P('a11').x} ${P('a11').y} Q${(P('a11').x + P('n12').x) / 2} ${P('n12').y - 18} ${P('n12').x} ${P('n12').y}`,
          fill: 'none',
          stroke: 'none',
        }, svg);
        const f = flow(dots, path, { count: 18, color: C.flux, r: 3.5, speed: 0.18 });
        const badge = group(svg, { opacity: 0 });
        box(badge, hx(15), 134, 124, 28, { fill: C.panel, stroke: C.alert, r: 14 });
        label(badge, hx(15) + 62, 148, 'Same column', { size: 13, color: C.alert });
        const status = readout(controls, 'LED');
        const apply = (ok) => {
          gsap.to(wrongG, { opacity: ok ? 0 : 1, duration: 0.35 });
          gsap.to(right.g, { opacity: ok ? 1 : 0, duration: 0.35 });
          gsap.to(badge, { opacity: ok ? 0 : 1, duration: 0.35 });
          right.set(ok ? 1 : 0);
          wrong.set(0);
          f.show(ok);
          B.light('T6', !ok, C.alert);
          B.light('T7', false);
          status.set(ok ? 'Lit' : 'Dark');
          setCaption(ok ? 'Right: legs in columns 6 and 7. Current must pass through the LED.' : 'Wrong: both legs in column 6 are joined, so no current goes through. Dark.');
        };
        const t = tl({ delay: 0.3 });
        t.call(() => apply(true));
        toggle(controls, {
          label: 'Placement',
          on: true,
          labels: ['Wrong', 'Right'],
          onChange: (v) => apply(v),
        });
        return () => f.stop();
      },
    },
    {
      title: 'Across the gap',
      caption: 'Chips and buttons sit across the middle gap so each leg stays separate.',
      build({ svg, controls, setCaption }) {
        const B = breadboard(svg);
        // DIP-8 chip in columns 5 to 8
        const chip = group(B.parts);
        const c0 = 5;
        const pins = [];
        for (let k = 0; k < 4; k++) {
          const x = hx(c0 + k);
          pins.push(el('rect', { x: x - 3, y: ROWS.e - 4, width: 6, height: 14, rx: 1, fill: '#c9d0d4' }, chip));
          pins.push(el('rect', { x: x - 3, y: ROWS.f - 10, width: 6, height: 14, rx: 1, fill: '#c9d0d4' }, chip));
        }
        el('rect', { x: hx(c0) - 14, y: ROWS.e + 8, width: hx(c0 + 3) - hx(c0) + 28, height: ROWS.f - ROWS.e - 16, rx: 4, fill: '#1c2024', stroke: '#3f474e' }, chip);
        el('circle', { cx: hx(c0) - 4, cy: (ROWS.e + ROWS.f) / 2, r: 5, fill: '#0b0d0f' }, chip);
        label(chip, (hx(c0) + hx(c0 + 3)) / 2 + 6, (ROWS.e + ROWS.f) / 2, 'CHIP', { size: 12, color: '#9aa6ad', font: 'JetBrains Mono', weight: 600 });
        // pushbutton in columns 14 to 16
        const btn = group(B.parts);
        [14, 16].forEach((c) => ['e', 'f'].forEach((r) => {
          const p = pt(`${r}${c}`);
          el('rect', { x: p.x - 3, y: r === 'e' ? p.y - 4 : p.y - 10, width: 6, height: 14, rx: 1, fill: '#c9d0d4' }, btn);
        }));
        el('rect', { x: hx(14) - 12, y: ROWS.e + 4, width: hx(16) - hx(14) + 24, height: ROWS.f - ROWS.e - 8, rx: 5, fill: '#2b3035', stroke: '#15181b' }, btn);
        el('circle', { cx: hx(15), cy: (ROWS.e + ROWS.f) / 2, r: 15, fill: '#5a6470', stroke: '#8592a0', 'stroke-width': 1.5 }, btn);
        const tagG = group(svg, { opacity: 0 });
        box(tagG, hx(c0) + 90, 207, 120, 28, { fill: C.panel, stroke: C.alert, r: 14 });
        label(tagG, hx(c0) + 150, 221, 'Pins shorted', { size: 13, color: C.alert });
        const topC = [C.flux, C.copperHi, C.flux, C.copperHi];
        const botC = [C.signal, C.ok, C.signal, C.ok];
        const lightAll = (across) => {
          for (let k = 0; k < 4; k++) {
            B.light(`T${c0 + k}`, true, across ? topC[k] : C.alert);
            B.light(`B${c0 + k}`, across, botC[k]);
          }
          [14, 16].forEach((c) => {
            B.light(`T${c}`, across, C.flux);
            B.light(`B${c}`, across, C.signal);
          });
        };
        const place = (across) => {
          const dy = across ? 0 : ROWS.b - ROWS.e;
          gsap.to(chip, { y: dy, duration: 0.6, ease: 'power3.inOut' });
          gsap.to(btn, { opacity: across ? 1 : 0.25, duration: 0.4 });
          gsap.to(tagG, { opacity: across ? 0 : 1, duration: 0.4 });
          lightAll(across);
          setCaption(across ? 'Across the gap, each chip pin gets its own column of 5. All separate.' : 'On one side, top and bottom pins share a column. They are shorted.');
        };
        place(true);
        toggle(controls, {
          label: 'Chip',
          on: true,
          labels: ['One side', 'Across gap'],
          onChange: (v) => place(v),
        });
      },
    },
  ],
};

