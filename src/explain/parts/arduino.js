// The Arduino Uno board from zero: a clean top-view drawing with hotspots and live pins.
import { el, group, label, box, loop, slider, toggle, button, readout, gsap, C } from '../kit.js';

const silk = (p, x, y, s, o = {}) => label(p, x, y, s, { size: 9, color: '#e8fbff', font: 'Barlow', weight: 700, opacity: 0.9, ...o });
const vlabel = (p, x, y, s, anchor) => {
  const t = silk(p, x, y, s, { anchor });
  t.setAttribute('transform', `rotate(-90 ${x} ${y})`);
  return t;
};

const TOP_L = ['SCL', 'SDA', 'AREF', 'GND', '13', '12', '~11', '~10', '~9', '8'];
const TOP_R = ['7', '~6', '~5', '4', '~3', '2', '1', '0'];
const BOT_P = ['', 'IOREF', 'RESET', '3.3V', '5V', 'GND', 'GND', 'Vin'];
const BOT_A = ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'];
const PWM = ['3', '5', '6', '9', '10', '11'];

// Top view of the Uno. Returns handles for pins, LEDs and parts.
function uno(svg) {
  const d = el('defs', {}, svg);
  const lg = (id, stops, y2 = 1) => {
    const g = el('linearGradient', { id, x1: 0, y1: 0, x2: y2 ? 0 : 1, y2 }, d);
    stops.forEach(([o, c]) => el('stop', { offset: o, 'stop-color': c }, g));
  };
  lg('ar-pcb', [[0, '#0e94a0'], [1, '#075f69']]);
  lg('ar-steel', [[0, '#e2e7ea'], [0.5, '#9aa3aa'], [1, '#d2d8dc']]);
  lg('ar-chip', [[0, '#30363b'], [1, '#111417']]);
  const g = group(svg);
  el('path', { d: 'M186 80 H604 L640 116 V398 a12 12 0 0 1 -12 12 H186 a12 12 0 0 1 -12 -12 V92 a12 12 0 0 1 12 -12 Z', fill: '#000', opacity: 0.5, filter: 'url(#soft)' }, g);
  el('path', { d: 'M182 70 H600 L630 100 V388 a12 12 0 0 1 -12 12 H182 a12 12 0 0 1 -12 -12 V82 a12 12 0 0 1 12 -12 Z', fill: 'url(#ar-pcb)', stroke: '#14b6c2', 'stroke-width': 1.5 }, g);
  el('path', { d: 'M186 76 H597 L624 103 V384 a8 8 0 0 1 -8 8 H186 a8 8 0 0 1 -8 -8 V84 a8 8 0 0 1 8 -8 Z', fill: 'none', stroke: '#fff', opacity: 0.12 }, g);
  [[196, 384], [604, 384], [604, 126]].forEach(([x, y]) => {
    el('circle', { cx: x, cy: y, r: 7, fill: '#071513', stroke: '#c9d2d6', 'stroke-width': 2 }, g);
  });
  // USB-B port and DC jack
  const usb = group(g);
  el('rect', { x: 146, y: 100, width: 72, height: 60, rx: 4, fill: 'url(#ar-steel)', stroke: '#6f777d' }, usb);
  el('rect', { x: 150, y: 112, width: 26, height: 36, rx: 2, fill: '#2a2f33' }, usb);
  el('rect', { x: 156, y: 120, width: 14, height: 20, rx: 1, fill: '#d9dee1' }, usb);
  const jack = group(g);
  el('rect', { x: 154, y: 298, width: 74, height: 56, rx: 5, fill: '#16191c', stroke: '#3a4046' }, jack);
  el('circle', { cx: 174, cy: 326, r: 13, fill: '#0a0c0e', stroke: '#444b52', 'stroke-width': 2 }, jack);
  el('circle', { cx: 174, cy: 326, r: 4, fill: 'url(#ar-steel)' }, jack);
  // regulator, capacitors, crystal, USB chip
  el('rect', { x: 240, y: 330, width: 26, height: 20, rx: 2, fill: '#1b1f22' }, g);
  el('rect', { x: 244, y: 324, width: 18, height: 6, fill: 'url(#ar-steel)' }, g);
  [[256, 296], [282, 296]].forEach(([x, y]) => {
    el('circle', { cx: x, cy: y, r: 10, fill: '#cfd6da', stroke: '#8d969c' }, g);
    el('path', { d: `M${x - 6} ${y} H${x + 6} M${x} ${y - 6} V${y + 6}`, stroke: '#8d969c', 'stroke-width': 1.5 }, g);
  });
  el('rect', { x: 244, y: 182, width: 34, height: 34, rx: 3, fill: 'url(#ar-chip)' }, g);
  el('ellipse', { cx: 330, cy: 304, rx: 15, ry: 7, fill: 'url(#ar-steel)', stroke: '#8d969c' }, g);
  // reset button
  const reset = group(g);
  el('rect', { x: 238, y: 82, width: 26, height: 26, rx: 3, fill: '#c8ced2', stroke: '#8d969c' }, reset);
  const resetCap = el('circle', { cx: 251, cy: 95, r: 8, fill: '#d23b3b', stroke: '#8f1f1f' }, reset);
  // main chip (ATmega328P, DIP-28)
  const chip = group(g);
  for (let i = 0; i < 14; i++) {
    const x = 372 + i * 15.6;
    el('rect', { x: x - 3, y: 278, width: 6, height: 8, fill: 'url(#ar-steel)' }, chip);
    el('rect', { x: x - 3, y: 324, width: 6, height: 8, fill: 'url(#ar-steel)' }, chip);
  }
  el('rect', { x: 360, y: 284, width: 232, height: 42, rx: 3, fill: 'url(#ar-chip)', stroke: '#3c4349' }, chip);
  el('circle', { cx: 372, cy: 305, r: 4, fill: '#0b0d0f' }, chip);
  const chipTxt = label(chip, 476, 305, 'ATMEGA328P', { size: 11, color: '#9aa6ad', font: 'JetBrains Mono', weight: 600 });
  // ICSP header
  for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) el('rect', { x: 604 + c * 11, y: 206 + r * 13, width: 8, height: 8, rx: 1, fill: '#1b1f22', stroke: '#4a5258' }, g);
  // logo
  const logo = label(g, 470, 214, 'UNO', { size: 34, color: '#ffffff', weight: 800, opacity: 0.88 });
  // headers
  const pins = {};
  const header = (names, x0, y, bx0, bx1, side, tag) => {
    el('rect', { x: bx0, y: y - 9, width: bx1 - bx0, height: 18, rx: 2, fill: '#15181b', stroke: '#2d3338' }, g);
    names.forEach((n, i) => {
      const x = x0 + i * 17;
      const sq = el('rect', { x: x - 4.5, y: y - 4.5, width: 9, height: 9, rx: 1, fill: '#060708', stroke: '#3c444a' }, g);
      if (n) {
        if (side === 'top') vlabel(g, x, y + 15, n, 'end');
        else vlabel(g, x, y - 15, n, 'start');
      }
      const key = tag && n ? `${tag}${n.replace('~', '')}` : n;
      pins[key || `${tag}${i}`] = { x, y, sq, name: n };
    });
  };
  header(TOP_L, 301, 91, 292, 463, 'top', 'D');
  header(TOP_R, 481, 91, 472, 609, 'top', 'D');
  header(BOT_P, 300, 381, 291, 428, 'bot', 'P');
  header(BOT_A, 446, 381, 437, 540, 'bot', '');
  // on-board LEDs
  const ledEl = (x, y, name, color, tx, ty, anchor = 'start') => {
    const halo = el('circle', { cx: x, cy: y, r: 14, fill: color, opacity: 0, filter: 'url(#glow)' }, g);
    const body = el('rect', { x: x - 6, y: y - 3.5, width: 12, height: 7, rx: 1.5, fill: '#e9e4c9', stroke: '#9b9576', 'stroke-width': 0.8 }, g);
    silk(g, tx, ty, name, { anchor });
    return {
      halo,
      set(on) {
        halo.setAttribute('opacity', on ? 0.95 : 0);
        body.setAttribute('fill', on ? color : '#e9e4c9');
      },
    };
  };
  const leds = {
    L: ledEl(340, 152, 'L', C.yellow, 352, 152),
    TX: ledEl(340, 172, 'TX', C.yellow, 352, 172),
    RX: ledEl(340, 192, 'RX', C.yellow, 352, 192),
    ON: ledEl(588, 172, 'ON', C.green, 588, 186, 'middle'),
  };
  // per-pin glow layer
  const glowLayer = group(svg);
  Object.values(pins).forEach((p) => {
    p.glow = el('circle', { cx: p.x, cy: p.y, r: 9, fill: C.flux, opacity: 0, filter: 'url(#glow)' }, glowLayer);
  });
  return { g, pins, leds, usb, jack, reset, resetCap, chip, chipTxt, logo };
}

// Dark spotlight overlay with a rounded hole that can glide between parts
function spotlight(svg) {
  const shade = el('path', { d: '', fill: '#020908', opacity: 0, 'fill-rule': 'evenodd', 'pointer-events': 'none' }, svg);
  const ring = el('rect', { fill: 'none', stroke: C.flux, 'stroke-width': 2.5, rx: 8, opacity: 0, filter: 'url(#glow)', 'pointer-events': 'none' }, svg);
  const st = { x: 300, y: 200, w: 200, h: 50 };
  const apply = () => {
    shade.setAttribute('d', `M0 0 H800 V450 H0 Z M${st.x} ${st.y} h${st.w} v${st.h} h${-st.w} Z`);
    ring.setAttribute('x', st.x);
    ring.setAttribute('y', st.y);
    ring.setAttribute('width', st.w);
    ring.setAttribute('height', st.h);
  };
  apply();
  return {
    shade,
    ring,
    to(t, [x, y, w, h], pos, dur = 0.7) {
      t.to(st, { x, y, w, h, duration: dur, ease: 'power3.inOut', onUpdate: apply }, pos);
      t.to([shade], { opacity: 0.62, duration: 0.3 }, pos);
      t.to([ring], { opacity: 1, duration: 0.3 }, pos);
    },
    hide(t, pos) { t.to([shade, ring], { opacity: 0, duration: 0.3 }, pos); },
  };
}

// Name tag with a leader line to a point on the board
function callout(svg) {
  const g = group(svg, { opacity: 0, 'pointer-events': 'none' });
  const lead = el('path', { d: '', fill: 'none', stroke: C.flux, 'stroke-width': 1.5, 'stroke-dasharray': '4 4' }, g);
  const dot = el('circle', { r: 4, fill: C.flux }, g);
  const bx = box(g, 0, 0, 10, 34, { fill: C.panel, stroke: C.flux, r: 17, sw: 1.5 });
  const tx = label(g, 0, 0, '', { size: 15, color: C.flux });
  return {
    g,
    set(text, [cx, cy], [px, py]) {
      const w = text.length * 8.8 + 30;
      tx.textContent = text;
      tx.setAttribute('x', cx);
      tx.setAttribute('y', cy);
      bx.setAttribute('x', cx - w / 2);
      bx.setAttribute('y', cy - 17);
      bx.setAttribute('width', w);
      const ex = px < cx - w / 2 ? cx - w / 2 : px > cx + w / 2 ? cx + w / 2 : cx;
      const ey = ex === cx ? (py < cy ? cy - 17 : cy + 17) : cy;
      lead.setAttribute('d', `M${ex} ${ey} L${px} ${py}`);
      dot.setAttribute('cx', px);
      dot.setAttribute('cy', py);
    },
  };
}

const HOTSPOTS = [
  { name: 'ATmega328P', r: [354, 272, 244, 66], at: [718, 305], pt: [598, 305], cap: 'The ATmega328P chip is the brain. It runs your program.' },
  { name: 'USB port', r: [140, 94, 84, 72], at: [80, 50], pt: [182, 94], cap: 'The USB port powers the board and uploads your code.' },
  { name: 'Power jack', r: [148, 292, 86, 68], at: [80, 420], pt: [190, 360], cap: 'The power jack runs the board from a battery or adapter.' },
  { name: 'Reset', r: [232, 76, 38, 38], at: [270, 34], pt: [251, 76], cap: 'Reset restarts your program from the beginning.' },
  { name: 'Digital pins', r: [288, 78, 326, 58], at: [718, 50], pt: [614, 91], cap: 'Digital pins 0 to 13 switch between HIGH and LOW.' },
  { name: 'Power pins', r: [287, 330, 145, 62], at: [360, 428], pt: [360, 392], cap: 'Power pins give out 5 V, 3.3 V and GND for your parts.' },
  { name: 'Analog in', r: [433, 330, 112, 62], at: [490, 428], pt: [490, 392], cap: 'Analog pins A0 to A5 read voltages between 0 and 5 V.' },
  { name: 'Status LEDs', r: [328, 140, 46, 64], at: [80, 200], pt: [328, 160], cap: 'Tiny LEDs: L follows pin 13, TX and RX blink with data.' },
  { name: 'ON LED', r: [574, 160, 30, 34], at: [718, 172], pt: [604, 172], cap: 'The ON LED lights whenever the board has power.' },
];

export default {
  id: 'arduino',
  title: 'Arduino Uno',
  tagline: 'Meet the board',
  chapters: [
    {
      title: 'Explore',
      caption: 'This is the Arduino Uno. Watch the tour, or point at any part.',
      build({ svg, controls, setCaption, tl }) {
        const B = uno(svg);
        B.leds.ON.set(true);
        const sp = spotlight(svg);
        const co = callout(svg);
        const hits = group(svg);
        const showSpot = (t, i, pos) => {
          const h = HOTSPOTS[i];
          sp.to(t, h.r, pos);
          t.to(co.g, { opacity: 0, duration: 0.15 }, pos)
            .call(() => { co.set(h.name, h.at, h.pt); setCaption(h.cap); })
            .to(co.g, { opacity: 1, duration: 0.3 });
        };
        const t0 = tl({ delay: 0.3 });
        t0.from(B.g, { opacity: 0, y: 14, duration: 0.8, ease: 'power3.out' });
        let auto = tl({ repeat: -1, delay: 1.4 });
        HOTSPOTS.forEach((h, i) => {
          showSpot(auto, i);
          auto.to({}, { duration: 2.4 });
        });
        const pick = (i) => {
          auto.kill();
          auto = tl();
          showSpot(auto, i);
        };
        HOTSPOTS.forEach((h, i) => {
          const r = el('rect', { x: h.r[0], y: h.r[1], width: h.r[2], height: h.r[3], rx: 8, fill: 'transparent', style: 'cursor:pointer' }, hits);
          r.addEventListener('pointerenter', () => pick(i));
          r.addEventListener('click', () => pick(i));
        });
        button(controls, 'Replay tour', () => {
          auto.kill();
          auto = tl({ repeat: -1 });
          HOTSPOTS.forEach((h, i) => {
            showSpot(auto, i);
            auto.to({}, { duration: 2.4 });
          });
        });
      },
    },
    {
      title: 'The brain',
      caption: 'A microcontroller is a tiny computer on one chip.',
      build({ svg, setCaption, tl }) {
        const B = uno(svg);
        B.leds.ON.set(true);
        B.logo.setAttribute('opacity', 0);
        const sp = spotlight(svg);
        const traces = group(svg);
        const map = [[388, 'D13'], [419, 'D11'], [450, 'D9'], [497, 'D7'], [528, 'D5'], [575, 'D2']];
        const paths = map.map(([lx, key], i) => {
          const p = B.pins[key];
          const my = 262 - i * 18;
          const dd = `M${lx} 278 V${my} H${p.x} V136`;
          el('path', { d: dd, fill: 'none', stroke: C.copperHi, 'stroke-width': 8, opacity: 0.12, 'stroke-linejoin': 'round' }, traces);
          const path = el('path', { d: dd, fill: 'none', stroke: C.copperHi, 'stroke-width': 3, 'stroke-linejoin': 'round', 'stroke-dasharray': 400, 'stroke-dashoffset': 400 }, traces);
          el('circle', { cx: p.x, cy: 136, r: 4, fill: C.copperHi }, traces);
          return path;
        });
        const dots = group(svg);
        const pulses = paths.map((p, i) => ({ p, k: i / paths.length, el: el('circle', { r: 4, fill: C.flux, opacity: 0, filter: 'url(#glow)' }, dots) }));
        const chipGlow = el('rect', { x: 356, y: 280, width: 240, height: 50, rx: 6, fill: 'none', stroke: C.flux, 'stroke-width': 3, opacity: 0, filter: 'url(#glow)' }, svg);
        const specs = group(svg, { opacity: 0 });
        ['Runs your code', '16 MHz clock', '32 KB for code'].forEach((s, i) => {
          box(specs, 648, 150 + i * 52, 140, 38, { fill: C.panel, stroke: C.line, r: 10 });
          label(specs, 718, 169 + i * 52, s, { size: 14, color: i ? C.ink2 : C.flux });
        });
        const co = callout(svg);
        co.set('ATmega328P', [718, 380], [598, 318]);
        const t = tl({ delay: 0.5 });
        sp.to(t, [354, 272, 244, 66], 0);
        t.to(chipGlow, { opacity: 1, duration: 0.4, repeat: 3, yoyo: true }, 0.4)
          .to(co.g, { opacity: 1, duration: 0.4 }, 0.6)
          .call(() => setCaption('On the Uno, the ATmega328P chip is the brain.'), null, 0.8)
          .to(specs, { opacity: 1, duration: 0.5 }, 2.2)
          .call(() => setCaption('It runs your code and controls every pin through copper traces.'), null, 3.6)
          .to(sp.shade, { opacity: 0.25, duration: 0.6 }, 3.6)
          .to(paths, { attr: { 'stroke-dashoffset': 0 }, duration: 1.2, stagger: 0.12, ease: 'power2.inOut' }, 3.8);
        let on = false;
        t.call(() => { on = true; }, null, 5.4);
        const stop = loop((time) => {
          pulses.forEach((q) => {
            if (!on) return;
            const L = q.p.getTotalLength();
            const k = (time * 0.45 + q.k) % 1;
            const pt = q.p.getPointAtLength(k * L);
            q.el.setAttribute('cx', pt.x);
            q.el.setAttribute('cy', pt.y);
            q.el.setAttribute('opacity', 1);
          });
        });
        return () => stop();
      },
    },
    {
      title: 'Power in',
      caption: 'The board needs power and your code. Both can come through USB.',
      build({ svg, controls, setCaption, tl }) {
        const B = uno(svg);
        const sp = spotlight(svg);
        // USB cable
        const cable = group(svg);
        el('path', { d: 'M-40 130 C40 130 40 130 96 130', fill: 'none', stroke: '#2b3136', 'stroke-width': 16, 'stroke-linecap': 'round' }, cable);
        el('rect', { x: 92, y: 112, width: 62, height: 36, rx: 5, fill: '#3a4046', stroke: '#596169' }, cable);
        el('rect', { x: 150, y: 117, width: 22, height: 26, rx: 2, fill: 'url(#ar-steel)' }, cable);
        gsap.set(cable, { x: -220 });
        // battery plug for the jack
        const plug = group(svg);
        el('path', { d: 'M-40 326 C40 326 40 326 104 326', fill: 'none', stroke: '#2b3136', 'stroke-width': 12, 'stroke-linecap': 'round' }, plug);
        el('rect', { x: 100, y: 312, width: 52, height: 28, rx: 6, fill: '#22272b', stroke: '#4b535a' }, plug);
        el('rect', { x: 150, y: 318, width: 16, height: 16, rx: 2, fill: 'url(#ar-steel)' }, plug);
        gsap.set(plug, { x: -220 });
        const tag = callout(svg);
        const packets = group(svg);
        const sendCode = (t, pos) => {
          for (let i = 0; i < 5; i++) {
            const pk = group(packets, { opacity: 0 });
            box(pk, -16, -9, 32, 18, { fill: '#0b2a1d', stroke: C.flux, r: 4, sw: 1.2 });
            label(pk, 0, 0, i % 2 ? '01' : '10', { size: 11, color: C.flux, font: 'JetBrains Mono', weight: 600 });
            gsap.set(pk, { x: 60, y: 130 });
            t.to(pk, { opacity: 1, duration: 0.1 }, `${pos}+=${i * 0.3}`)
              .to(pk, { x: 261, y: 199, duration: 0.6, ease: 'power1.inOut' }, '<')
              .to(pk, { x: 476, y: 305, duration: 0.7, ease: 'power1.inOut' })
              .to(pk, { opacity: 0, duration: 0.15 });
          }
        };
        const blinkData = (t, pos, n = 8) => {
          for (let i = 0; i < n; i++) {
            t.call(() => { B.leds.RX.set(i % 2 === 0); B.leds.TX.set(i % 3 === 0); }, null, `${pos}+=${i * 0.2}`);
          }
          t.call(() => { B.leds.RX.set(false); B.leds.TX.set(false); }, null, `${pos}+=${n * 0.2}`);
        };
        const doUsb = (t) => {
          t.set(cable, { x: -220 }).set(plug, { x: -220 });
          sp.to(t, [140, 94, 84, 72], 0);
          t.to(cable, { x: 0, duration: 0.9, ease: 'power3.out' }, 0.2)
            .call(() => { B.leds.ON.set(true); tag.set('Power on', [718, 172], [604, 172]); setCaption('Plugged in: USB gives 5 V and the ON LED lights up.'); }, null, 1.1)
            .to(tag.g, { opacity: 1, duration: 0.3 }, 1.1);
          sp.to(t, [130, 94, 480, 250], 2.6);
          t.call(() => setCaption('Upload: your code travels down the cable into the chip.'), null, 2.6)
            .to(tag.g, { opacity: 0, duration: 0.2 }, 2.6);
          sendCode(t, 3);
          blinkData(t, 3, 12);
        };
        const doJack = (t) => {
          t.set(plug, { x: -220 }).to(cable, { x: -220, duration: 0.6, ease: 'power2.in' }, 0)
            .call(() => B.leds.ON.set(false), null, 0.5);
          sp.to(t, [148, 292, 86, 68], 0.3);
          t.to(plug, { x: 0, duration: 0.9, ease: 'power3.out' }, 0.7)
            .call(() => { B.leds.ON.set(true); tag.set('7 to 12 V', [80, 250], [190, 298]); setCaption('No computer? A battery or adapter in the power jack runs it.'); }, null, 1.6)
            .to(tag.g, { opacity: 1, duration: 0.3 }, 1.6);
        };
        const doReset = (t) => {
          t.call(() => B.leds.ON.set(true), null, 0).to(tag.g, { opacity: 0, duration: 0.2 }, 0);
          sp.to(t, [232, 76, 38, 38], 0);
          t.call(() => setCaption('Reset restarts your program from the top. It does not erase it.'), null, 0.5)
            .to(B.resetCap, { attr: { r: 6 }, duration: 0.12 }, 1)
            .to(B.resetCap, { attr: { r: 8 }, duration: 0.2 }, 1.3);
          for (let i = 0; i < 6; i++) t.call(() => B.leds.L.set(i % 2 === 0), null, 1.3 + i * 0.15);
          t.call(() => B.leds.L.set(false), null, 2.3);
        };
        let cur = tl({ delay: 0.5 });
        doUsb(cur);
        cur.call(() => { const n = tl(); cur = n; doJack(n); n.call(() => { const r = tl(); cur = r; doReset(r); }, null, 4); }, null, '+=1.2');
        const run = (fn) => {
          cur.kill();
          while (packets.firstChild) packets.firstChild.remove();
          B.leds.RX.set(false);
          B.leds.TX.set(false);
          B.leds.L.set(false);
          cur = tl();
          fn(cur);
        };
        button(controls, 'USB', () => run(doUsb));
        button(controls, 'Power jack', () => run(doJack));
        button(controls, 'Reset', () => run(doReset));
      },
    },
    {
      title: 'Digital pins',
      caption: 'Pins 0 to 13 are digital. Each one is HIGH (5 V) or LOW (0 V).',
      build({ svg, controls, setCaption, tl }) {
        const B = uno(svg);
        B.leds.ON.set(true);
        const keys = ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13'];
        const sweep = tl({ delay: 0.5 });
        keys.forEach((k, i) => {
          sweep.to(B.pins[k].glow, { opacity: 1, duration: 0.15 }, i * 0.08).to(B.pins[k].glow, { opacity: 0, duration: 0.4 }, i * 0.08 + 0.3);
        });
        const p13 = B.pins.D13;
        const pinGlow = p13.glow;
        // tag + direction arrow above pin 13
        const tagG = group(svg);
        const tb = box(tagG, p13.x - 34, 14, 68, 30, { fill: C.panel, stroke: C.line, r: 15 });
        const tt = label(tagG, p13.x, 29, '0 V', { size: 16, color: C.ink3 });
        const arrow = el('path', { d: '', fill: 'none', stroke: C.ink3, 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, svg);
        const setArrow = (out, c) => {
          arrow.setAttribute('d', out ? `M${p13.x} 76 V52 M${p13.x - 7} 59 L${p13.x} 52 L${p13.x + 7} 59` : `M${p13.x} 50 V74 M${p13.x - 7} 67 L${p13.x} 74 L${p13.x + 7} 67`);
          arrow.setAttribute('stroke', c);
        };
        const modeTxt = label(svg, p13.x + 50, 29, 'OUTPUT', { size: 13, color: C.signal, anchor: 'start' });
        const lTag = callout(svg);
        lTag.set('L LED', [414, 152], [362, 152]);
        let high = false;
        let out = true;
        const render = () => {
          tt.textContent = high ? '5 V' : '0 V';
          tt.setAttribute('fill', high ? C.flux : C.ink3);
          tb.setAttribute('stroke', high ? C.flux : C.line);
          setArrow(out, high ? C.flux : C.ink3);
          modeTxt.textContent = out ? 'OUTPUT' : 'INPUT';
          gsap.to(pinGlow, { opacity: high ? 1 : 0, duration: 0.2 });
          B.leds.L.set(high);
          gsap.to(lTag.g, { opacity: high ? 1 : 0, duration: 0.3 });
        };
        render();
        const rd = readout(controls, 'Pin 13');
        rd.set('LOW');
        let auto = false;
        let acc = 0;
        const pinT = toggle(controls, {
          label: 'Pin 13',
          labels: ['LOW', 'HIGH'],
          onChange: (v) => {
            high = v;
            rd.set(v ? 'HIGH' : 'LOW');
            render();
            if (!auto) setCaption(out ? (v ? 'HIGH: pin 13 outputs 5 V, and the L LED lights with it.' : 'LOW: pin 13 outputs 0 V. The L LED goes dark.') : (v ? 'As an input, pin 13 reads 5 V from outside: HIGH.' : 'As an input, pin 13 reads 0 V from outside: LOW.'));
          },
        });
        toggle(controls, {
          label: 'Mode',
          on: true,
          labels: ['Input', 'Output'],
          onChange: (v) => {
            out = v;
            render();
            setCaption(v ? 'Output: the pin sends voltage out to light or drive things.' : 'Input: the pin listens and reads the voltage coming in.');
          },
        });
        toggle(controls, {
          label: 'Auto blink',
          labels: ['Off', 'On'],
          onChange: (v) => {
            auto = v;
            acc = 0;
            setCaption(v ? 'Blinking pin 13. The L LED copies it, so you see it on the board.' : 'Flip pin 13 yourself with the switch.');
          },
        });
        const stop = loop((t, dt) => {
          if (!auto) return;
          acc += dt;
          if (acc > 0.6) {
            acc = 0;
            pinT.set(!high);
          }
        });
        return () => stop();
      },
    },
    {
      title: 'PWM pins',
      caption: 'Pins marked ~ can fake in-between levels using PWM: 3, 5, 6, 9, 10, 11.',
      build({ svg, controls, setCaption, tl }) {
        const B = uno(svg);
        B.leds.ON.set(true);
        const t = tl({ delay: 0.4 });
        PWM.forEach((n, i) => {
          const p = B.pins[`D${n}`];
          const ring = el('circle', { cx: p.x, cy: p.y, r: 8, fill: 'none', stroke: C.flux, 'stroke-width': 2, opacity: 0 }, svg);
          t.fromTo(ring, { opacity: 0, attr: { r: 16 } }, { opacity: 1, attr: { r: 8 }, duration: 0.45, ease: 'back.out(2)' }, i * 0.18);
        });
        // LED wired to pin 9 above the board
        const p9 = B.pins.D9;
        el('path', { d: `M${p9.x} 82 V56`, stroke: C.copper, 'stroke-width': 4, 'stroke-linecap': 'round' }, svg);
        const halo = el('circle', { cx: p9.x, cy: 34, r: 34, fill: C.yellow, opacity: 0, filter: 'url(#soft)' }, svg);
        const dome = el('path', { d: `M${p9.x - 14} 56 L${p9.x - 14} 32 A14 14 0 0 1 ${p9.x + 14} 32 L${p9.x + 14} 56 Z`, fill: '#4d4010', stroke: '#ffe58f', 'stroke-width': 1.2 }, svg);
        label(svg, p9.x + 26, 40, 'LED on ~9', { size: 13, color: C.ink2, anchor: 'start' });
        // mini scope on the left
        const cdefs = el('defs', {}, svg);
        el('rect', { x: 14, y: 164, width: 122, height: 112 }, el('clipPath', { id: 'ar-scope' }, cdefs));
        box(svg, 10, 160, 130, 120, { fill: '#04100f', stroke: C.line, r: 10 });
        label(svg, 75, 146, 'Pin 9 signal', { size: 13, color: C.ink2 });
        const wave = el('path', { d: '', fill: 'none', stroke: C.flux, 'stroke-width': 2.5, 'stroke-linejoin': 'round', 'clip-path': 'url(#ar-scope)' }, svg);
        const code = label(svg, 75, 300, 'analogWrite(9, 128)', { size: 11, color: C.flux, font: 'JetBrains Mono', weight: 600 });
        const duty = readout(controls, 'ON time');
        let d = 0.5;
        let bucket = 'mid';
        slider(controls, {
          label: 'Value on pin 9',
          min: 0,
          max: 255,
          step: 1,
          value: 128,
          onInput: (v) => {
            d = v / 255;
            duty.set(`${Math.round(d * 100)} %`);
            code.textContent = `analogWrite(9, ${v})`;
            const k = d;
            halo.setAttribute('opacity', k * 0.8);
            const c = [77 + (255 - 77) * k, 64 + (228 - 64) * k, 16 + (106 - 16) * k].map(Math.round);
            dome.setAttribute('fill', `rgb(${c.join(',')})`);
            B.pins.D9.glow.setAttribute('opacity', 0.3 + k * 0.7);
            const b = v === 0 ? 'off' : v === 255 ? 'on' : 'mid';
            if (b !== bucket) {
              bucket = b;
              setCaption(b === 'off' ? '0 keeps the pin always off.' : b === 'on' ? '255 keeps the pin always on, full brightness.' : 'In between, the pin flicks on and off very fast. Your eye sees dimmer.');
            }
          },
        }).set(128);
        const stop = loop((time) => {
          const P = 32;
          const ph = (time * 24) % P;
          let s = '';
          for (let k = -1; k < 5; k++) {
            const x0 = 18 + k * P - ph;
            [[x0, 262], [x0, 178], [x0 + P * d, 178], [x0 + P * d, 262]].forEach(([x, y]) => {
              s += `${s ? 'L' : 'M'}${x.toFixed(1)} ${y} `;
            });
          }
          if (d === 0) s = 'M14 262 L136 262';
          if (d === 1) s = 'M14 178 L136 178';
          wave.setAttribute('d', s);
        });
        return () => stop();
      },
    },
    {
      title: 'Analog in',
      caption: 'Pins A0 to A5 turn any voltage, 0 to 5 V, into 0 to 1023.',
      build({ svg, controls, setCaption, tl }) {
        const B = uno(svg);
        B.leds.ON.set(true);
        const t = tl({ delay: 0.4 });
        BOT_A.forEach((n, i) => {
          const p = B.pins[n];
          t.to(p.glow, { opacity: 1, duration: 0.2 }, i * 0.12).to(p.glow, { opacity: 0, duration: 0.4 }, i * 0.12 + 0.35);
        });
        const a0 = B.pins.A0;
        // potentiometer on the right, wired to A0
        el('path', { d: `M720 296 V430 H${a0.x} V390`, fill: 'none', stroke: C.signal, 'stroke-width': 4, 'stroke-linejoin': 'round', 'stroke-linecap': 'round' }, svg);
        el('circle', { cx: 720, cy: 250, r: 50, fill: '#1d6e8f', stroke: '#47b4d8', 'stroke-width': 2 }, svg);
        const arc = el('path', { d: '', fill: 'none', stroke: C.signal, 'stroke-width': 4, 'stroke-linecap': 'round', filter: 'url(#glow)' }, svg);
        const knob = group(svg);
        el('circle', { cx: 720, cy: 250, r: 30, fill: '#26323a', stroke: '#8fa3ad', 'stroke-width': 2 }, knob);
        el('rect', { x: 716, y: 224, width: 8, height: 20, rx: 4, fill: C.ink }, knob);
        label(svg, 720, 186, 'Knob', { size: 14, color: C.ink2 });
        box(svg, 650, 62, 140, 96, { fill: C.panel, stroke: C.line, r: 12 });
        label(svg, 720, 84, 'A0 reads', { size: 13, color: C.ink3 });
        const big = label(svg, 720, 116, '512', { size: 34, color: C.flux, weight: 800 });
        const volts = label(svg, 720, 144, '2.50 V', { size: 13, color: C.copperHi, font: 'JetBrains Mono', weight: 500 });
        let bucket = 'mid';
        slider(controls, {
          label: 'Turn the knob',
          min: 0,
          max: 1023,
          step: 1,
          value: 512,
          format: (v) => `${(v * 5 / 1023).toFixed(2)} V`,
          onInput: (v) => {
            const k = v / 1023;
            big.textContent = String(v);
            volts.textContent = `${(k * 5).toFixed(2)} V`;
            knob.setAttribute('transform', `rotate(${-135 + 270 * k} 720 250)`);
            const a0r = (-225 * Math.PI) / 180;
            const a1r = ((-225 + 270 * k) * Math.PI) / 180;
            arc.setAttribute('d', k > 0.003 ? `M${720 + 41 * Math.cos(a0r)} ${250 + 41 * Math.sin(a0r)} A41 41 0 ${270 * k > 180 ? 1 : 0} 1 ${720 + 41 * Math.cos(a1r)} ${250 + 41 * Math.sin(a1r)}` : '');
            a0.glow.setAttribute('opacity', 0.15 + k * 0.85);
            const b = v <= 5 ? 'low' : v >= 1018 ? 'high' : 'mid';
            if (b !== bucket) {
              bucket = b;
              setCaption(b === 'low' ? '0 V on A0 reads as 0.' : b === 'high' ? '5 V on A0 reads as 1023, the top.' : 'Half way, about 2.5 V, reads about 512.');
            }
          },
        }).set(512);
      },
    },
    {
      title: 'Power pins',
      caption: 'The power pins share the board power with your parts.',
      build({ svg, controls, setCaption, tl }) {
        const B = uno(svg);
        B.leds.ON.set(true);
        const sp = spotlight(svg);
        const card = group(svg, { opacity: 0 });
        box(card, 16, 150, 140, 104, { fill: C.panel, stroke: C.flux, r: 12, sw: 1.5 });
        const cName = label(card, 86, 180, '', { size: 18, color: C.ink });
        const cVal = label(card, 86, 218, '', { size: 26, color: C.flux, weight: 800 });
        const lead = el('path', { d: '', fill: 'none', stroke: C.flux, 'stroke-width': 1.5, 'stroke-dasharray': '4 4', opacity: 0 }, svg);
        const STEPS = [
          { key: 'P5V', name: '5V', val: '5 V', cap: '5V gives a steady 5 volts to power sensors and modules.' },
          { key: 'P3.3V', name: '3.3V', val: '3.3 V', cap: '3.3V gives 3.3 volts for parts that need less.' },
          { key: 'PGND', name: 'GND', val: '0 V', cap: 'GND is 0 V, the shared return path. Every circuit needs it.' },
          { key: 'PVin', name: 'Vin', val: 'Raw in', cap: 'Vin carries the raw voltage from the power jack, before regulation.' },
        ];
        const show = (t, i, pos) => {
          const s = STEPS[i];
          const p = B.pins[s.key];
          sp.to(t, [p.x - 14, 334, 28, 60], pos, 0.6);
          t.to([card, lead], { opacity: 0, duration: 0.15 }, pos)
            .call(() => {
              cName.textContent = s.name;
              cVal.textContent = s.val;
              lead.setAttribute('d', `M86 254 V424 H${p.x} V394`);
              setCaption(s.cap);
            })
            .to([card, lead], { opacity: 1, duration: 0.3 });
          t.fromTo(p.glow, { opacity: 0 }, { opacity: 1, duration: 0.3, repeat: 1, yoyo: true });
        };
        let auto = tl({ repeat: -1, delay: 0.6 });
        STEPS.forEach((s, i) => {
          show(auto, i);
          auto.to({}, { duration: 2.6 });
        });
        STEPS.forEach((s, i) => button(controls, s.name, () => {
          auto.kill();
          auto = tl();
          show(auto, i);
        }));
      },
    },
  ],
};
