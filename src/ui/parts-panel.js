// Tinkercad-style Components window: every part, rendered from its 3D model, searchable and draggable.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildPart } from '../parts/components.js';
import { parseHole } from '../engine/layout.js';
import { fmtOhms } from '../missions/catalog.js';
import { hasExplainer } from '../explain/modal.js';
import { icon } from './icons.js';

const S = (type, extra) => ({ type, ...extra });
export const PANEL_ITEMS = [
  { key: 'led-red', name: 'LED', sub: 'Red', explain: 'led', def: S('led', { color: 'red', at: { a: 'e10', k: 'e11' } }), match: (d) => d.type === 'led' && d.color === 'red' },
  { key: 'led-yellow', name: 'LED', sub: 'Yellow', explain: 'led', def: S('led', { color: 'yellow', at: { a: 'e10', k: 'e11' } }), match: (d) => d.type === 'led' && d.color === 'yellow' },
  { key: 'led-green', name: 'LED', sub: 'Green', explain: 'led', def: S('led', { color: 'green', at: { a: 'e10', k: 'e11' } }), match: (d) => d.type === 'led' && d.color === 'green' },
  { key: 'res-220', name: 'Resistor', sub: fmtOhms(220), explain: 'resistor', def: S('resistor', { ohms: 220, at: { a: 'b10', b: 'b14' } }), match: (d) => d.type === 'resistor' && d.ohms === 220 },
  { key: 'res-4700', name: 'Resistor', sub: fmtOhms(4700), explain: 'resistor', def: S('resistor', { ohms: 4700, at: { a: 'b10', b: 'b14' } }), match: (d) => d.type === 'resistor' && d.ohms === 4700 },
  { key: 'res-10000', name: 'Resistor', sub: fmtOhms(10000), explain: 'resistor', def: S('resistor', { ohms: 10000, at: { a: 'b10', b: 'b14' } }), match: (d) => d.type === 'resistor' && d.ohms === 10000 },
  { key: 'res-47000', name: 'Resistor', sub: fmtOhms(47000), explain: 'resistor', def: S('resistor', { ohms: 47000, at: { a: 'b10', b: 'b14' } }), match: (d) => d.type === 'resistor' && d.ohms === 47000 },
  { key: 'button', name: 'Pushbutton', sub: '4 legs', explain: 'button', def: S('button', { at: { legs: ['e10', 'e12', 'f10', 'f12'] } }), match: (d) => d.type === 'button' },
  { key: 'rgb', name: 'LED RGB', sub: 'Common cathode', explain: 'rgbLed', def: S('rgbLed', { drive: {}, at: { r: 'e10', k: 'e11', b: 'e12', g: 'e13' } }), match: (d) => d.type === 'rgbLed' },
  { key: 'buzzer', name: 'Piezo', sub: 'Buzzer', explain: 'buzzer', def: S('buzzer', { at: { p: 'e10', n: 'e13' } }), match: (d) => d.type === 'buzzer' },
  { key: 'pot', name: 'Potentiometer', sub: '10 kΩ', explain: 'pot', def: S('pot', { at: { t1: 'e10', w: 'e11', t2: 'e12' } }), match: (d) => d.type === 'pot' },
  { key: 'pir', name: 'PIR Sensor', sub: 'Motion', explain: 'pir', def: S('pir', { at: { sig: 'j10', pwr: 'j11', gnd: 'j12' } }), match: (d) => d.type === 'pir' },
  { key: 'ultrasonic', name: 'Ultrasonic Distance Sensor', sub: '4 pin', explain: 'ultrasonic', def: S('ultrasonic', { at: { vcc: 'j10', trig: 'j11', echo: 'j12', gnd: 'j13' } }), match: (d) => d.type === 'ultrasonic' },
  { key: 'servo', name: 'Micro Servo', sub: '0 to 180°', explain: 'servo', def: S('servo', { pos: [-0.8, 0], lead: [2.6, 0] }), match: (d) => d.type === 'servo' },
  { key: 'gas', name: 'Gas Sensor', sub: '6 pin', explain: 'gas', def: S('gas', { at: { a1: 'f10', h1: 'f12', a2: 'f14', b1: 'e11', h2: 'e13', b2: 'e15' } }), match: (d) => d.type === 'gas' },
  { key: 'lcd', name: 'LCD 16 x 2 (I2C)', sub: '4 pin', explain: 'lcd', def: S('lcd', { pos: [0, 0] }), match: (d) => d.type === 'lcd' },
  { key: 'tmp36', name: 'Temperature Sensor', sub: 'TMP36', explain: 'tmp36', def: S('tmp36', { at: { vs: 'e10', out: 'e11', gnd: 'e12' } }), match: (d) => d.type === 'tmp36' },
  { key: 'ldr', name: 'Photoresistor', sub: 'LDR', explain: 'ldr', def: S('ldr', { at: { a: 'e10', b: 'e12' } }), match: (d) => d.type === 'ldr' },
  { key: 'fsr', name: 'Force Sensor', sub: 'FSR', explain: 'fsr', def: S('fsr', { at: { a: 'j10', b: 'j11' } }), match: (d) => d.type === 'fsr' },
  { key: 'flex', name: 'Flex Sensor', sub: 'Bend', explain: 'flex', def: S('flex', { at: { a: 'j10', b: 'j11' } }), match: (d) => d.type === 'flex' },
];

export const itemFor = (def) => PANEL_ITEMS.find((it) => it.match(def));

// ---------- thumbnails ----------
let thumbs = null;
export function renderThumbs() {
  if (thumbs) return thumbs;
  thumbs = {};
  const size = 192;
  const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
  r.setSize(size, size);
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.outputColorSpace = THREE.SRGBColorSpace;
  const pm = new THREE.PMREMGenerator(r);
  const scene = new THREE.Scene();
  scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x223333, 0.6));
  const key = new THREE.DirectionalLight(0xffffff, 1.4);
  key.position.set(-3, 6, 4);
  scene.add(key);
  const cam = new THREE.PerspectiveCamera(30, 1, 0.01, 200);
  for (const it of PANEL_ITEMS) {
    const holes = Object.values(it.def.at || {}).flat().filter((v) => typeof v === 'string').map(parseHole);
    const cx = holes.length ? holes.reduce((s, h) => s + h.x, 0) / holes.length : 0;
    const cz = holes.length ? holes.reduce((s, h) => s + h.z, 0) / holes.length : 0;
    const obj = buildPart({ id: it.key, ...it.def }, { hole: (ref) => { const h = parseHole(ref); return new THREE.Vector3(h.x - cx, 0, h.z - cz); }, zones: false });
    obj.group.traverse((o) => {
      if (o.userData.scenery || o.isSprite || o.isLight) o.visible = false;
    });
    obj.update(null, { light: 0, gas: 0, force: 0, flex: 0.25 }, 0, 0.016);
    scene.add(obj.group);
    const box = new THREE.Box3().setFromObject(obj.group);
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const dir = new THREE.Vector3(0.55, 0.75, 1).normalize();
    cam.position.copy(sphere.center).addScaledVector(dir, sphere.radius / Math.sin((cam.fov * Math.PI) / 360) * 1.05);
    cam.lookAt(sphere.center);
    r.render(scene, cam);
    thumbs[it.key] = r.domElement.toDataURL('image/png');
    scene.remove(obj.group);
  }
  r.dispose();
  return thumbs;
}

// ---------- panel ----------
// While a card is being dragged by touch, the grid's touchmove listener stops the list from scrolling.
// iOS only honours preventDefault from a listener that existed when the touch began, so it is added at render time.
let touchDragging = false;

// Touch: a sideways swipe or a short hold picks the card up; a vertical swipe scrolls the list.
function armTouch(e, card, begin) {
  const x0 = e.clientX;
  const y0 = e.clientY;
  let last = e;
  let done = false;
  const off = () => {
    clearTimeout(timer);
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', cancel);
    window.removeEventListener('pointercancel', cancel);
    card.classList.remove('is-pressed');
  };
  const start = (ev) => {
    if (done) return;
    done = true;
    off();
    touchDragging = true;
    const release = () => {
      touchDragging = false;
      window.removeEventListener('pointerup', release);
      window.removeEventListener('pointercancel', release);
    };
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    begin(ev);
  };
  const cancel = () => {
    done = true;
    off();
  };
  const move = (ev) => {
    last = ev;
    const dx = ev.clientX - x0;
    const dy = ev.clientY - y0;
    if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy)) start(ev);
    else if (Math.abs(dy) > 10) cancel();
  };
  const timer = setTimeout(() => start(last), 260);
  card.classList.add('is-pressed');
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', cancel);
  window.addEventListener('pointercancel', cancel);
}

// onPick(item, event) starts a drag; onLearn(item) opens the explainer.
export function renderPanel(host, { onPick, onLearn }) {
  const t = renderThumbs();
  host.innerHTML = `
    <div class="pp__search"><input type="search" placeholder="Search components" aria-label="Search components"></div>
    <div class="pp__grid" role="list"></div>
    <p class="pp__hint">Drag a component onto the breadboard. The <b>i</b> button explains it.</p>`;
  const grid = host.querySelector('.pp__grid');
  grid.addEventListener('touchmove', (ev) => touchDragging && ev.preventDefault(), { passive: false });
  if (matchMedia('(pointer: coarse)').matches) host.querySelector('.pp__hint').innerHTML = 'Press and hold a component, then drag it onto the breadboard. The <b>i</b> button explains it.';
  const cards = PANEL_ITEMS.map((it) => {
    const c = document.createElement('div');
    c.className = 'pp__card';
    c.setAttribute('role', 'listitem');
    c.dataset.key = it.key;
    c.innerHTML = `<img src="${t[it.key]}" alt="" draggable="false"><span class="pp__name">${it.name}</span><span class="pp__sub">${it.sub}</span>${hasExplainer(it.explain) ? `<button class="pp__info" aria-label="Learn about the ${it.name}">i</button>` : ''}`;
    c.onpointerdown = (e) => {
      if (e.target.closest('.pp__info')) return;
      if (e.pointerType === 'touch') return armTouch(e, c, (ev) => onPick(it, ev, c));
      e.preventDefault();
      onPick(it, e, c);
    };
    c.querySelector('.pp__info')?.addEventListener('click', (e) => {
      e.stopPropagation();
      onLearn(it);
    });
    grid.appendChild(c);
    return c;
  });
  const input = host.querySelector('input');
  input.oninput = () => {
    const q = input.value.trim().toLowerCase();
    cards.forEach((c, i) => {
      const it = PANEL_ITEMS[i];
      c.hidden = q && !`${it.name} ${it.sub}`.toLowerCase().includes(q);
    });
  };
  return {
    card: (key) => cards.find((c) => c.dataset.key === key),
    thumb: (key) => t[key],
  };
}

export { icon };
