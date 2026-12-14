// Reference explainer. Other explainers follow this shape and style.
import { el, group, label, box, wire, flow, loop, slider, toggle, readout, C } from '../kit.js';

// Draws a resistor body (beige dog-bone with colour bands) centred at x,y, horizontal.
function resistorBody(parent, x, y, { scale = 1, bands = ['#d43c3c', '#d43c3c', '#6b3f1d', '#c9a227'] } = {}) {
  const g = group(parent, { transform: `translate(${x} ${y}) scale(${scale})` });
  el('line', { x1: -120, y1: 0, x2: 120, y2: 0, stroke: '#cfd3d6', 'stroke-width': 5, 'stroke-linecap': 'round' }, g);
  el('path', { d: 'M-62 -20 Q-70 -20 -70 -10 L-70 10 Q-70 20 -62 20 L-46 20 Q-40 14 -34 14 L34 14 Q40 14 46 20 L62 20 Q70 20 70 10 L70 -10 Q70 -20 62 -20 L46 -20 Q40 -14 34 -14 L-34 -14 Q-40 -14 -46 -20 Z', fill: '#dcc59a', stroke: '#b79a68', 'stroke-width': 1.5 }, g);
  const xs = [-52, -30, -14, 50];
  bands.forEach((c, i) => el('rect', { x: xs[i] - 5, y: i === 0 || i === 3 ? -19 : -14, width: 10, height: i === 0 || i === 3 ? 38 : 28, fill: c }, g));
  el('ellipse', { cx: 0, cy: -9, rx: 54, ry: 3, fill: '#fff', opacity: 0.25 }, g);
  return g;
}

// A simple LED symbol drawing with a glow we can drive 0..1 (or > 1 for overdrive)
function ledDrawing(parent, x, y) {
  const g = group(parent, { transform: `translate(${x} ${y})` });
  const halo = el('circle', { cx: 0, cy: -10, r: 46, fill: C.red, opacity: 0, filter: 'url(#soft)' }, g);
  el('line', { x1: -10, y1: 30, x2: -10, y2: 70, stroke: '#cfd3d6', 'stroke-width': 4 }, g);
  el('line', { x1: 10, y1: 30, x2: 10, y2: 60, stroke: '#cfd3d6', 'stroke-width': 4 }, g);
  const dome = el('path', { d: 'M-22 30 L-22 -10 A22 22 0 0 1 22 -10 L22 30 Z', fill: '#7a1f1f', stroke: '#ff8f8f', 'stroke-width': 1.5 }, g);
  el('rect', { x: -26, y: 26, width: 52, height: 8, rx: 2, fill: '#5c1616' }, g);
  const crack = el('path', { d: 'M-8 -22 L2 -6 L-6 4 L6 20', fill: 'none', stroke: '#1a0a0a', 'stroke-width': 3, opacity: 0 }, g);
  const smoke = group(g, { opacity: 0 });
  for (let i = 0; i < 3; i++) el('circle', { cx: -8 + i * 8, cy: -40 - i * 12, r: 10 + i * 3, fill: '#8d9894', opacity: 0.6 }, smoke);
  return {
    g,
    set(level) {
      const k = Math.min(level, 1);
      dome.setAttribute('fill', `rgb(${122 + k * 133}, ${31 + k * 60}, ${31 + k * 60})`);
      halo.setAttribute('opacity', k * 0.75);
    },
    burn(on) {
      crack.setAttribute('opacity', on ? 1 : 0);
      smoke.setAttribute('opacity', on ? 1 : 0);
      if (on) {
        dome.setAttribute('fill', '#2a1010');
        halo.setAttribute('opacity', 0);
      }
    },
    smoke,
  };
}

// Arduino pin block on the left of the stage
function pinBlock(parent, x, y, text = 'PIN 13 = 5 V') {
  const g = group(parent);
  box(g, x, y, 130, 70, { fill: C.pcb, stroke: '#14a3ae', r: 10 });
  label(g, x + 65, y + 24, 'ARDUINO', { size: 13, color: '#bff4ef' });
  label(g, x + 65, y + 48, text, { size: 15, color: C.ink });
  return g;
}

export default {
  id: 'resistor',
  title: 'Resistor',
  tagline: 'The current limiter',
  chapters: [
    {
      title: 'What it is',
      caption: 'A resistor makes it harder for current to flow. Like a narrow pipe.',
      build({ svg, tl }) {
        // Water pipe analogy morphing into the resistor
        const pipe = group(svg, { opacity: 0 });
        el('path', { d: 'M60 225 L300 225', stroke: C.signal, 'stroke-width': 60, opacity: 0.25, 'stroke-linecap': 'round' }, pipe);
        el('path', { d: 'M300 225 L500 225', stroke: C.signal, 'stroke-width': 16, opacity: 0.35 }, pipe);
        el('path', { d: 'M500 225 L740 225', stroke: C.signal, 'stroke-width': 60, opacity: 0.25, 'stroke-linecap': 'round' }, pipe);
        label(pipe, 180, 150, 'Wide: easy flow', { size: 18, color: C.ink2 });
        label(pipe, 400, 150, 'Narrow: resistance', { size: 18, color: C.copperHi });
        const path = el('path', { d: 'M60 225 L740 225', fill: 'none', stroke: 'none' }, svg);
        const f = flow(svg, path, { count: 18, color: C.signal, r: 5, speed: 0.12 });
        const res = resistorBody(svg, 400, 340, { scale: 1.3 });
        res.setAttribute('opacity', 0);
        label(svg, 400, 410, 'Same job, real part', { size: 16, color: C.ink3 }).setAttribute('opacity', 0);
        const t = tl();
        t.to(pipe, { opacity: 1, duration: 0.8 })
          .to(res, { opacity: 1, duration: 0.8 }, '+=1.2')
          .to(svg.lastChild, { opacity: 1, duration: 0.6 }, '<');
        // dots slow down inside the narrow part
        const stop = loop(() => {});
        return () => {
          f.stop();
          stop();
        };
      },
    },
    {
      title: 'Without one',
      caption: 'Switch the resistor off and watch what too much current does to an LED.',
      build({ svg, controls, setCaption }) {
        pinBlock(svg, 40, 120);
        const path = wire(svg, 'M170 155 L300 155 L300 120 L500 120 L560 120 L560 330 L105 330 L105 190', { color: C.copper, width: 6 });
        el('rect', { x: 40, y: 300, width: 130, height: 60, rx: 10, fill: C.wireGnd, stroke: '#5b616b' }, svg);
        label(svg, 105, 330, 'GND = 0 V', { size: 15 });
        const res = resistorBody(svg, 380, 120, { scale: 0.75 });
        const led = ledDrawing(svg, 560, 210);
        const f = flow(svg, path, { count: 16, color: C.flux, r: 4.5, speed: 0.15 });
        const meter = readout(controls, 'Current');
        let withRes = true;
        let heat = 0;
        let burnt = false;
        toggle(controls, {
          label: 'Resistor',
          on: true,
          labels: ['Removed', 'In circuit'],
          onChange: (v) => {
            withRes = v;
            res.setAttribute('opacity', v ? 1 : 0.12);
            if (v) {
              burnt = false;
              heat = 0;
              led.burn(false);
              setCaption('With 220 Ω the current is about 14 mA: bright and safe.');
            } else setCaption('No resistor: the current rushes up, the LED overheats...');
          },
        });
        const stop = loop((t, dt) => {
          if (burnt) {
            f.setSpeed(0);
            meter.set('0 mA');
            led.smoke.setAttribute('transform', `translate(0 ${-((t * 20) % 20)})`);
            return;
          }
          if (withRes) {
            f.setSpeed(0.15);
            led.set(0.85);
            meter.set('14 mA');
          } else {
            heat += dt;
            f.setSpeed(0.15 + heat * 0.6);
            led.set(1 + heat);
            meter.set(`${Math.round(14 + heat * 180)} mA`);
            if (heat > 1.6) {
              burnt = true;
              led.burn(true);
              setCaption('Burnt out. The LED is dead and the pin can be damaged too. Always use a resistor.');
            }
          }
        });
        return () => {
          stop();
          f.stop();
        };
      },
    },
    {
      title: 'More ohms',
      caption: 'Drag the slider. More ohms means less current, so the LED gets dimmer.',
      build({ svg, controls }) {
        pinBlock(svg, 40, 120);
        const path = wire(svg, 'M170 155 L300 155 L300 120 L500 120 L560 120 L560 330 L105 330 L105 190', { color: C.copper, width: 6 });
        el('rect', { x: 40, y: 300, width: 130, height: 60, rx: 10, fill: C.wireGnd, stroke: '#5b616b' }, svg);
        label(svg, 105, 330, 'GND = 0 V', { size: 15 });
        resistorBody(svg, 380, 120, { scale: 0.75 });
        const ohmsTxt = label(svg, 380, 80, '220 Ω', { size: 20, color: C.copperHi });
        const led = ledDrawing(svg, 560, 210);
        const f = flow(svg, path, { count: 16, color: C.flux, r: 4.5, speed: 0.15 });
        // Ohm's law card
        const card = group(svg);
        box(card, 620, 60, 150, 110, { fill: C.panel, stroke: C.line });
        label(card, 695, 88, 'I = V / R', { size: 20, color: C.flux });
        const calc = label(card, 695, 128, '', { size: 14, color: C.ink2, font: 'JetBrains Mono', weight: 400 });
        const meter = readout(controls, 'Current');
        slider(controls, {
          label: 'Resistance',
          min: 100,
          max: 2000,
          step: 10,
          value: 220,
          unit: 'Ω',
          onInput: (r) => {
            const mA = (3 / r) * 1000; // 5 V minus about 2 V across the LED
            ohmsTxt.textContent = `${r} Ω`;
            calc.textContent = `3 V / ${r} Ω`;
            meter.set(`${mA.toFixed(1)} mA`);
            f.setSpeed(0.04 + (mA / 30) * 0.3);
            led.set(Math.min(1, mA / 14));
          },
        }).set(220);
        return () => f.stop();
      },
    },
    {
      title: 'Colour code',
      caption: 'Bands are a number code: first two are digits, the third is the multiplier.',
      build({ svg, tl }) {
        const res = resistorBody(svg, 400, 170, { scale: 2.2 });
        const steps = [
          { x: 400 - 52 * 2.2, text: 'Red = 2', color: '#ff6b6b' },
          { x: 400 - 30 * 2.2, text: 'Red = 2', color: '#ff6b6b' },
          { x: 400 - 14 * 2.2, text: 'Brown = x10', color: '#c58b5a' },
          { x: 400 + 50 * 2.2, text: 'Gold = 5%', color: '#e8c35a' },
        ];
        const t = tl({ delay: 0.4 });
        steps.forEach((s, i) => {
          const g = group(svg, { opacity: 0 });
          el('line', { x1: s.x, y1: 225, x2: s.x, y2: 265 + (i % 2) * 34, stroke: s.color, 'stroke-width': 2 }, g);
          label(g, s.x, 282 + (i % 2) * 34, s.text, { size: 17, color: s.color });
          t.to(g, { opacity: 1, duration: 0.5 }, '+=0.35');
        });
        const total = label(svg, 400, 395, '2  2  x10  =  220 Ω', { size: 30, color: C.flux });
        total.setAttribute('opacity', 0);
        t.to(total, { opacity: 1, duration: 0.6 }, '+=0.4');
        void res;
      },
    },
  ],
};
