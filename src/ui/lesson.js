// Lab 0 lessons: guided 3D tours (Arduino, breadboard) and full-page animated explainers.
import * as THREE from 'three';
import { icon } from './icons.js';
import { ExplainerView } from '../explain/modal.js';
import { unoPin, UNO, BB, ROWS, RAILS, COLS, colX, parseHole } from '../engine/layout.js';
import { sfx } from '../audio.js';
import { progress } from '../progress.js';
import { createBoard } from '../runtime.js';

const v3 = (x, y, z) => new THREE.Vector3(x, y, z);
const pin = (n) => {
  const p = unoPin(n);
  return v3(p.x, p.y, p.z);
};
const U = (x, y, z) => v3(UNO.cx + x, y, UNO.cz + z);

function h(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}

const ARDUINO_STOPS = [
  { title: 'The Arduino Uno', say: 'A tiny computer on a board. It runs your program and switches its pins on and off.', pts: () => [U(-3.4, 0, -2.7), U(3.4, 0, 2.7)], labels: [] },
  { title: 'USB port', say: 'The USB cable powers the board and uploads your program. In Tinkercad it is plugged in for you.', pts: () => [U(-2.9, 0.6, -1.3)], labels: [{ text: 'USB', at: () => U(-3.4, 0.9, -1.3) }] },
  { title: 'Power jack', say: 'Plug a battery or adapter here (7 to 12 V) when there is no USB.', pts: () => [U(-3, 0.5, 1.8)], labels: [{ text: 'Power jack', at: () => U(-3.3, 0.9, 1.8) }] },
  { title: 'The brain', say: 'The long black chip is the ATmega328P microcontroller. Your blocks become instructions it runs, millions per second.', pts: () => [U(0.95, 0.5, 1.1)], labels: [{ text: 'ATmega328P', at: () => U(0.95, 0.6, 1.1) }] },
  { title: 'Digital pins 0 to 13', say: 'Each digital pin is either HIGH (5 V) or LOW (0 V). Use them for LEDs, buttons and buzzers. Watch pin 13 blink.', pts: () => [pin('0'), pin('13'), pin('7')], labels: [{ text: 'Pin 13', at: () => pin('13') }, { text: 'Pin 0', at: () => pin('0'), side: 'left' }], blink: true },
  { title: 'PWM pins ~', say: 'Pins marked ~ (3, 5, 6, 9, 10, 11) can also fake in-between levels by switching very fast. Great for dimming and colour mixing.', pts: () => ['3', '5', '6', '9', '10', '11'].map(pin), labels: [{ text: '~9', at: () => pin('9') }, { text: '~3', at: () => pin('3'), side: 'left' }], rings: () => ['3', '5', '6', '9', '10', '11'].map(pin) },
  { title: 'Analog pins A0 to A5', say: 'These read a voltage between 0 and 5 V as a number from 0 to 1023. Perfect for sensors that measure amounts.', pts: () => ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'].map(pin), labels: [{ text: 'A0', at: () => pin('A0') }, { text: 'A5', at: () => pin('A5'), side: 'left' }], rings: () => ['A0', 'A1', 'A2', 'A3', 'A4', 'A5'].map(pin) },
  { title: 'Power pins', say: '5V and 3.3V give power to your parts. GND is the shared 0 V return path. Every circuit needs a way back to GND.', pts: () => ['3V3', '5V', 'GND1', 'GND2', 'VIN'].map(pin), labels: [{ text: '5V', at: () => pin('5V') }, { text: 'GND', at: () => pin('GND1'), side: 'left' }], rings: () => ['5V', 'GND1', 'GND2', '3V3'].map(pin) },
  { title: 'Built-in LEDs', say: 'ON glows when the board has power. L is wired to pin 13. TX and RX flash when it talks to the Serial Monitor.', pts: () => [U(-0.95, 0.4, -1.4), U(2.55, 0.4, -0.25)], labels: [{ text: 'L', at: () => U(-0.95, 0.5, -1.25) }, { text: 'ON', at: () => U(2.55, 0.5, -0.25) }], blink: true },
  { title: 'Reset button', say: 'Press it to restart your program from the beginning. Your program is not erased.', pts: () => [U(-2.7, 0.6, -2.1)], labels: [{ text: 'Reset', at: () => U(-2.7, 0.8, -2.1) }] },
];

const node = (ref) => {
  const h0 = parseHole(ref);
  if (h0.rail) {
    const out = [];
    for (let c = 1; c <= COLS; c++) if (c % 6 !== 0) out.push(`${h0.key}${c}`);
    return out;
  }
  const keys = 'abcde'.includes(h0.key) ? 'abcde' : 'fghij';
  return [...keys].map((k) => k + h0.col);
};
const hp = (ref) => {
  const x = parseHole(ref);
  return v3(x.x, BB.top, x.z);
};

const BREADBOARD_STOPS = [
  { title: 'The breadboard', say: 'A board full of holes with metal clips inside. Push a leg in and it connects, no soldering needed.', pts: () => [v3(BB.x0 - 0.6, 0, -2.8), v3(colX(COLS) + 0.6, 0, 2.8)], rings: () => [] },
  { title: 'Columns of five', say: 'Holes A to E in one column are joined inside, like one wire. So are F to J. Here is column 10.', pts: () => node('a10').concat(node('f10')).map(hp), rings: () => node('a10').map(hp), labels: [{ text: 'A10 to E10: joined', at: () => hp('c10') }] },
  { title: 'The middle gap', say: 'The gap splits each column in two. E10 and F10 are NOT connected. Chips and buttons straddle it.', pts: () => [hp('e10'), hp('f10'), hp('a10'), hp('j10')], rings: () => [hp('e10'), hp('f10')], labels: [{ text: 'E10', at: () => hp('e10') }, { text: 'F10', at: () => hp('f10'), side: 'left' }] },
  { title: 'The rails', say: 'The long rows at the edges are rails. All holes along a red + rail are joined, and all along a blue - rail. We feed them 5 V and GND.', pts: () => [hp('+b2'), hp('+b59'), hp('-b2')], rings: () => node('+b2').filter((_, i) => i % 4 === 0).map(hp), labels: [{ text: '+ rail', at: () => hp('+b8') }, { text: '- rail', at: () => hp('-b14'), side: 'left' }] },
  { title: 'Try it yourself', say: 'Click any hole. Every hole that lights up is connected to it.', pts: () => [v3(BB.x0, 0, -2.8), v3(colX(COLS), 0, 2.8)], rings: () => [], free: true },
];

export class LessonView {
  constructor({ stage, bench, labels, hud, hand, onExit, onNext }) {
    Object.assign(this, { stage, bench, labels, hud, hand, onExit, onNext });
    this.onKey = (e) => {
      if (document.querySelector('.xm:not(.xm--page)')) return;
      if (e.key === 'Escape') this.onExit();
      if (this.lesson?.kind !== 'tour') return;
      if (e.key === 'ArrowRight' || e.key === ' ') {
        e.preventDefault();
        this.show(Math.min(this.idx + 1, this.stops.length - 1));
      }
      if (e.key === 'ArrowLeft') this.show(Math.max(this.idx - 1, 0));
    };
    this.onClick = (e) => this.tourClick(e);
  }

  open(lesson) {
    this.lesson = lesson;
    this.bench.load(null);
    this.stage.setScene(this.bench.scene);
    this.root = h('div', 'mission lesson');
    this.hud.appendChild(this.root);
    const bar = h('header', 'topbar');
    bar.innerHTML = `<div class="topbar__left"><button class="btn btn--icon btn--ghost" aria-label="Back to the lab path">${icon('back')}</button><div class="mission-tag"><span class="mission-tag__code">START HERE · LESSON ${lesson.task}</span><span class="mission-tag__title">${lesson.title}</span></div></div><div></div><div class="topbar__right"></div>`;
    bar.querySelector('button').onclick = () => this.onExit();
    this.root.appendChild(bar);
    window.addEventListener('keydown', this.onKey);
    if (lesson.kind === 'explainer') {
      this.stage.setInsets({ left: 0, right: 0, top: 0, bottom: 0 });
      this.bench.overview(0.01);
      this.stage.controls.autoRotate = true;
      this.stage.controls.autoRotateSpeed = 0.3;
      this.ex = new ExplainerView(lesson.explainer, { host: this.root, mode: 'page', onFinish: () => this.finish() });
    } else {
      this.stops = lesson.tour === 'arduino' ? ARDUINO_STOPS : BREADBOARD_STOPS;
      this.stage.renderer.domElement.addEventListener('pointerup', this.onClick);
      this.stage.setInsets({ left: 0, right: 0, top: 68, bottom: 170 });
      this.cap = h('div', 'caption');
      this.cap.innerHTML = `<div class="caption__card panel" role="status" aria-live="polite"></div>`;
      this.root.appendChild(this.cap);
      this.dots = h('div', 'tourdots');
      this.root.appendChild(this.dots);
      this.show(0);
    }
  }

  close() {
    window.removeEventListener('keydown', this.onKey);
    this.stage.renderer.domElement.removeEventListener('pointerup', this.onClick);
    this.ex?.teardown();
    this.ex = null;
    clearInterval(this.blinkT);
    this.labels.clear();
    this.bench.clearTargets();
    this.bench.board = null;
    this.stage.controls.autoRotate = false;
    this.hand.stop();
    this.root?.remove();
  }

  finish() {
    progress.mark(this.lesson.id, 'done');
    sfx.win();
    this.onNext();
  }

  show(i) {
    this.idx = i;
    const s = this.stops[i];
    clearInterval(this.blinkT);
    this.bench.board = null;
    this.hand.stop();
    const pts = s.pts();
    this.stage.frame(pts, { pad: i === 0 ? 0.85 : 1.6, min: i === 0 ? 4 : 2.6, dir: v3(0, 1.3, 1) });
    this.bench.setTargets((s.rings ? s.rings() : pts.length < 4 ? pts : []).map((p) => ({ point: p })));
    this.labels.set((s.labels || []).map((l) => ({ text: l.text, point: l.at(), tone: 'target', side: l.side })));
    if (s.blink) {
      const b = createBoard();
      b.out[13] = 1;
      this.bench.board = b;
      this.blinkT = setInterval(() => (b.out[13] = b.out[13] ? 0 : 1), 500);
    }
    const last = i === this.stops.length - 1;
    const card = this.cap.firstChild;
    card.innerHTML = `<div><div class="caption__meta">${i + 1} OF ${this.stops.length} · ${s.title.toUpperCase()}</div><div class="caption__say">${s.say}</div></div><div class="caption__actions"></div>`;
    card.classList.remove('is-swap');
    void card.offsetWidth;
    card.classList.add('is-swap');
    const act = card.querySelector('.caption__actions');
    const prev = h('button', 'btn btn--icon', icon('prev'));
    prev.setAttribute('aria-label', 'Previous');
    prev.disabled = i === 0;
    prev.onclick = () => this.show(i - 1);
    const deep = h('button', 'btn', `${icon('eye')}Animated deep dive`);
    deep.onclick = () => new ExplainerView(this.lesson.explainer, {});
    const next = h('button', 'btn btn--primary', last ? `${icon('check')}Finish lesson` : `Next${icon('next')}`);
    next.onclick = () => (last ? this.finish() : this.show(i + 1));
    act.append(prev, deep, next);
    this.dots.innerHTML = this.stops.map((_, k) => `<button class="${k === i ? 'is-on' : k < i ? 'is-done' : ''}" aria-label="Stop ${k + 1}"></button>`).join('');
    this.dots.querySelectorAll('button').forEach((b, k) => (b.onclick = () => this.show(k)));
    sfx.select();
    if (s.free) {
      this.hand.demoTap(() => this.stage.project(hp('c22')));
    }
  }

  tourClick(e) {
    if (this.lesson?.tour !== 'breadboard') return;
    const t = this.bench.terminalAt(e);
    if (!t || !t.ref.startsWith('bb:')) return;
    this.hand.stop();
    const ref = t.ref.slice(3);
    const holes = node(ref);
    this.bench.setTargets(holes.map((r) => ({ point: hp(r) })));
    this.labels.set([{ text: `${ref.toUpperCase()}: ${holes.length} holes joined`, point: hp(ref), tone: 'target' }]);
    sfx.tick();
  }
}

export { RAILS, ROWS };
