// Toolkit for interactive animated explainers. Every explainer draws into one SVG stage
// (viewBox 0 0 800 450) and a controls row, chapter by chapter.
import gsap from 'gsap';

export { gsap };

export const C = {
  bg: '#071513',
  panel: '#0c201e',
  panel2: '#102927',
  line: '#2d5953',
  line2: '#1e3e3a',
  ink: '#e9f1ec',
  ink2: '#a9c6be',
  ink3: '#7a9a92',
  copper: '#e8925a',
  copperHi: '#ffb37a',
  flux: '#c8ff5a',
  ok: '#57e39a',
  alert: '#ff5a64',
  signal: '#7fe3ff',
  red: '#ff4d4d',
  green: '#3ddc84',
  blue: '#4d8dff',
  yellow: '#ffd23a',
  wire5v: '#e5343f',
  wireGnd: '#3a3d44',
  pcb: '#0b7f8a',
};

const NS = 'http://www.w3.org/2000/svg';

// el('circle', { cx: 10, cy: 10, r: 4, fill: C.flux }, parent)
export function el(tag, attrs = {}, parent) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== undefined && v !== null) e.setAttribute(k, v);
  if (parent) parent.appendChild(e);
  return e;
}

export function group(parent, attrs = {}) {
  return el('g', attrs, parent);
}

// Short label in the display face. size in px, anchor: start | middle | end
export function label(parent, x, y, str, { size = 16, color = C.ink, anchor = 'middle', weight = 700, font = 'Oxanium', opacity } = {}) {
  const t = el('text', { x, y, fill: color, 'font-size': size, 'font-family': `${font}, sans-serif`, 'font-weight': weight, 'text-anchor': anchor, 'dominant-baseline': 'middle', opacity }, parent);
  t.textContent = str;
  return t;
}

// Rounded rectangle helper
export function box(parent, x, y, w, h, { fill = C.panel2, stroke = C.line, r = 8, sw = 1.5, opacity } = {}) {
  return el('rect', { x, y, width: w, height: h, rx: r, fill, stroke, 'stroke-width': sw, opacity }, parent);
}

// A wire path with a soft outer glow; returns the path element (use with flow()).
export function wire(parent, d, { color = C.copper, width = 6, glow = false } = {}) {
  if (glow) el('path', { d, fill: 'none', stroke: color, 'stroke-width': width + 8, 'stroke-linecap': 'round', opacity: 0.18 }, parent);
  return el('path', { d, fill: 'none', stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, parent);
}

// Electrons (current) moving along a path. speed: path lengths per second. Returns a controller.
export function flow(parent, path, { count = 10, color = C.flux, r = 4, speed = 0.25 } = {}) {
  const len = path.getTotalLength();
  const dots = Array.from({ length: count }, () => el('circle', { r, fill: color }, parent));
  let s = speed;
  let t = 0;
  let last = performance.now();
  let alive = true;
  let visible = true;
  const tick = (now) => {
    if (!alive) return;
    const dt = (now - last) / 1000;
    last = now;
    t = (t + dt * s) % 1;
    dots.forEach((d, i) => {
      const k = (t + i / count) % 1;
      const p = path.getPointAtLength(k * len);
      d.setAttribute('cx', p.x);
      d.setAttribute('cy', p.y);
      d.setAttribute('opacity', visible && s > 0.001 ? 1 : 0);
    });
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return {
    setSpeed(v) { s = v; },
    show(v) { visible = v; },
    stop() { alive = false; dots.forEach((d) => d.remove()); },
  };
}

// requestAnimationFrame loop with seconds; returns stop()
export function loop(fn) {
  let alive = true;
  const t0 = performance.now();
  let last = t0;
  const tick = (now) => {
    if (!alive) return;
    fn((now - t0) / 1000, (now - last) / 1000);
    last = now;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  return () => { alive = false; };
}

// Glow filter (call once per svg); use filter="url(#glow)"
export function defs(svg) {
  const d = el('defs', {}, svg);
  const f = el('filter', { id: 'glow', x: '-50%', y: '-50%', width: '200%', height: '200%' }, d);
  el('feGaussianBlur', { stdDeviation: 6, result: 'b' }, f);
  const m = el('feMerge', {}, f);
  el('feMergeNode', { in: 'b' }, m);
  el('feMergeNode', { in: 'SourceGraphic' }, m);
  const s = el('filter', { id: 'soft', x: '-50%', y: '-50%', width: '200%', height: '200%' }, d);
  el('feGaussianBlur', { stdDeviation: 14 }, s);
  return d;
}

// ---------- controls (HTML, in the row under the stage) ----------
function hEl(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}

export function slider(host, { label: name, min = 0, max = 100, step = 1, value = 50, unit = '', format, onInput }) {
  const w = hEl('label', 'xc-slider');
  w.innerHTML = `<span class="xc-slider__head"><span>${name}</span><b></b></span><input type="range" min="${min}" max="${max}" step="${step}" value="${value}" aria-label="${name}">`;
  const input = w.querySelector('input');
  const out = w.querySelector('b');
  const show = (v) => {
    out.textContent = format ? format(Number(v)) : `${v}${unit ? ' ' + unit : ''}`;
    input.style.setProperty('--p', ((v - min) / (max - min)) * 100 + '%');
  };
  input.oninput = () => {
    show(input.value);
    onInput && onInput(Number(input.value));
  };
  show(value);
  host.appendChild(w);
  return { set(v) { input.value = v; show(v); onInput && onInput(Number(v)); }, get: () => Number(input.value), el: w };
}

export function toggle(host, { label: name, on = false, onChange, labels = ['Off', 'On'] }) {
  const b = hEl('button', 'xc-toggle' + (on ? ' is-on' : ''), `<span class="xc-toggle__knob"></span><span class="xc-toggle__txt">${name}: ${labels[on ? 1 : 0]}</span>`);
  b.type = 'button';
  b.setAttribute('aria-pressed', String(on));
  let state = on;
  b.onclick = () => {
    state = !state;
    b.classList.toggle('is-on', state);
    b.setAttribute('aria-pressed', String(state));
    b.querySelector('.xc-toggle__txt').textContent = `${name}: ${labels[state ? 1 : 0]}`;
    onChange && onChange(state);
  };
  host.appendChild(b);
  return { get: () => state, set(v) { if (v !== state) b.onclick(); } };
}

export function button(host, text, onClick) {
  const b = hEl('button', 'xc-btn', text);
  b.type = 'button';
  b.onclick = onClick;
  host.appendChild(b);
  return b;
}

// Hold-to-press button (pointer down = true)
export function hold(host, text, onChange) {
  const b = hEl('button', 'xc-btn xc-btn--hold', text);
  b.type = 'button';
  const set = (v) => {
    b.classList.toggle('is-on', v);
    onChange(v);
  };
  b.onpointerdown = (e) => {
    b.setPointerCapture?.(e.pointerId);
    set(true);
  };
  b.onpointerup = b.onpointercancel = () => set(false);
  host.appendChild(b);
  return b;
}

// Big number readout in the controls row
export function readout(host, name) {
  const w = hEl('div', 'xc-readout', `<span>${name}</span><b>-</b>`);
  host.appendChild(w);
  const b = w.querySelector('b');
  return { set(v) { b.textContent = v; }, el: w };
}
