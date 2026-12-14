import * as THREE from 'three';
import { icon, PART_ICON } from './icons.js';
import { CodeView } from './code.js';
import { CATALOG, partName } from '../missions/catalog.js';
import { createBoard, realSleep } from '../runtime.js';
import { runBlocks } from '../blocks/interp.js';
import { checkProgram } from '../blocks/check.js';
import { flatten, prune } from '../blocks/dsl.js';
import { BlockEditor, Blockly } from '../blocks/editor.js';
import { CATEGORY_OF } from '../blocks/defs.js';
import { sfx, setBuzzer } from '../audio.js';
import { progress } from '../progress.js';
import { partHoles, BB, P as BB_P, parseHole, unoPin } from '../engine/layout.js';
import { WIRE_HEX, sameNode, terminalName } from '../engine/bench.js';
import { renderPanel, itemFor, renderThumbs } from './parts-panel.js';
import { ExplainerView, hasExplainer } from '../explain/modal.js';
import { buildReport } from './report.js';
import { compareCircuits, referenceCircuit, describe as describeLabel } from '../practice/netlist.js';
import { blockHints } from '../practice/hints.js';
import { sourceButton } from '../cite/view.js';
import { trackStep } from '../track.js';

const STAGES = [
  { key: 'brief', label: 'Briefing', icon: 'flag' },
  { key: 'build', label: 'Build', icon: 'cube' },
  { key: 'blocks', label: 'Code Blocks', icon: 'code' },
  { key: 'sim', label: 'Simulate', icon: 'bolt' },
  { key: 'practice', label: 'Practice Test', icon: 'check' },
  { key: 'report', label: 'Report', icon: 'report' },
];

const ENV0 = { button: false, motion: false, distance: 60, gas: 0.08, temp: 25, light: 0.75, force: 0, flex: 0 };
const LITERALS = new Set(['tc_number', 'tc_text']);
const BLOCK_NAME = {
  tc_set_pin: '"set pin"', tc_set_rgb: '"set RGB LED"', tc_servo: '"rotate servo"', tc_speaker: '"play speaker"', tc_speaker_off: '"turn off speaker"',
  tc_print_serial: '"print to serial monitor"', tc_lcd_print: '"print to LCD"', tc_lcd_pos: '"set position on LCD"', tc_lcd_clear: '"clear LCD"',
  tc_read_digital: '"read digital pin"', tc_read_analog: '"read analog pin"', tc_read_ultrasonic: '"read ultrasonic distance sensor"',
  tc_wait: '"wait"', tc_repeat: '"repeat times"', tc_repeat_while: '"repeat while"', tc_if: '"if then"', tc_if_else: '"if then else"',
  tc_compare: 'the compare block (=, <, >)', tc_logic: 'the "and / or" block', tc_arith: 'the maths block (+, -, x, /)', tc_highlow: 'the "HIGH / LOW" block',
  tc_set_var: '"set variable"', tc_get_var: 'the variable',
};
const holeName = (ref) => ref[0].toUpperCase() + ref.slice(1);

const cap = (t) => (t ? t[0].toUpperCase() + t.slice(1) : t);

function h(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}

export class MissionView {
  constructor({ stage, bench, labels, hud, hand, onExit, onNext }) {
    Object.assign(this, { stage, bench, labels, hud, hand, onExit, onNext });
    this.onKey = this.onKey.bind(this);
    this.onKeyUp = this.onKeyUp.bind(this);
    this.onDown = (e) => (this.down = { x: e.clientX, y: e.clientY, b: e.button });
    this.onUp = (e) => {
      if (this.down && Math.hypot(e.clientX - this.down.x, e.clientY - this.down.y) < 6) this.onClick(e);
      this.down = null;
    };
    this.onMove = (e) => this.onPointerMove(e);
    this.speed = 1;
    this.xray = true;
  }

  // ---------- lifecycle ----------
  open(m, at = 0) {
    this.m = m;
    this.bench.load(m);
    this.stage.setScene(this.bench.scene);
    this.root = h('div', 'mission');
    this.hud.appendChild(this.root);
    this.renderTop();
    this.stageIdx = -1;
    this.env = { ...ENV0 };
    this.stepsDone = new Set();
    this.codeStep = 0;
    window.addEventListener('keydown', this.onKey);
    window.addEventListener('keyup', this.onKeyUp);
    this.onResize = () => this.lastLayout && this.root && this.layout(this.lastLayout);
    window.addEventListener('resize', this.onResize);
    const cv = this.stage.renderer.domElement;
    cv.addEventListener('pointerdown', this.onDown);
    cv.addEventListener('pointerup', this.onUp);
    cv.addEventListener('pointermove', this.onMove);
    cv.addEventListener('contextmenu', (e) => {
      if (this.drawing) {
        e.preventDefault();
        this.cancelDraw();
      }
    });
    this.go(at);
  }

  close() {
    this.leave();
    window.removeEventListener('keydown', this.onKey);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('resize', this.onResize);
    this.lastLayout = null;
    const cv = this.stage.renderer.domElement;
    cv.removeEventListener('pointerdown', this.onDown);
    cv.removeEventListener('pointerup', this.onUp);
    cv.removeEventListener('pointermove', this.onMove);
    this.root?.remove();
    this.bench.clear();
    this.stage.setInsets({ left: 0, right: 0, top: 0, bottom: 0 });
  }

  go(i) {
    if (i === this.stageIdx || i < 0 || i >= STAGES.length) return;
    this.leave();
    this.stageIdx = i;
    this.updateTracker();
    sfx.click();
    trackStep(`${this.m.id} ${STAGES[i].label}`);
    this['enter_' + STAGES[i].key]();
  }

  get stageKey() {
    return STAGES[this.stageIdx]?.key;
  }

  leave() {
    if (this.pr) {
      clearInterval(this.pr.timer);
      for (const w of this.pr.wires) this.bench.removeWire(w.id);
      for (const id of this.bench.parts.keys()) this.bench.hidePart(id);
      this.pr = null;
    }
    this.bubble?.remove();
    this.bubble = null;
    this.stopRun();
    this.hand.stop();
    this.cancelDraw();
    this.endDrag();
    this.labels.clear();
    this.bench.clearTargets();
    this.bench.showHover(null);
    this.bench.setZones(false);
    this.bench.pulseWires([], false);
    this.stage.controls.autoRotate = false;
    this.expect = null;
    this.primary = this.secondary = null;
    this.readouts = [];
    this.holdKeys = [];
    clearTimeout(this.advanceTimer);
    this.editor?.dispose();
    this.editor = null;
    this.popover?.remove();
    this.popover = null;
    this.tip?.remove();
    this.tip = null;
    for (const k of ['side', 'caption', 'dock', 'sheet', 'palette']) {
      this[k]?.remove();
      this[k] = null;
    }
    this.root?.classList.remove('is-wide', 'has-dock');
  }

  layout({ wide = false, bottom = 170 } = {}) {
    this.lastLayout = { wide, bottom };
    this.root.classList.toggle('is-wide', wide);
    // iPad portrait: the side panel becomes a bottom sheet and the caption sits above it
    if (document.documentElement.classList.contains('portrait')) {
      const sheet = Math.round(window.innerHeight * (wide ? 0.54 : 0.4));
      this.root.style.setProperty('--sheet', sheet + 'px');
      this.stage.setInsets({ right: 0, left: 0, top: 68, bottom: sheet + 32 + (this.root.classList.contains('has-dock') ? 300 : 190) });
      return;
    }
    const side = wide ? Math.round(Math.min(window.innerWidth * 0.6, 1000)) + 32 : parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--side')) + 32;
    this.root.style.setProperty('--wide', side - 32 + 'px');
    this.stage.setInsets({ right: side, top: 68, bottom, left: 0 });
  }

  // ---------- top bar ----------
  renderTop() {
    const m = this.m;
    const bar = h('header', 'topbar');
    bar.innerHTML = `
      <div class="topbar__left">
        <button class="btn btn--icon btn--ghost" data-act="exit" aria-label="Back to the lab path">${icon('back')}</button>
        <div class="mission-tag"><span class="mission-tag__code">LAB ${m.lab} · TASK ${m.task}</span><span class="mission-tag__title">${m.title}</span></div>
      </div>
      <nav class="stages" aria-label="Mission stages">
        ${STAGES.map((s, i) => `<button class="stage" data-stage="${i}"><span class="stage__n">${i + 1}</span>${icon(s.icon)}<span class="stage__label">${s.label}</span></button>`).join('')}
      </nav>
      <div class="topbar__right"></div>`;
    bar.querySelector('[data-act=exit]').onclick = () => this.onExit();
    bar.querySelectorAll('[data-stage]').forEach((b) => (b.onclick = () => this.go(Number(b.dataset.stage))));
    this.root.appendChild(bar);
    this.bar = bar;
  }

  updateTracker() {
    this.bar.querySelectorAll('[data-stage]').forEach((b, i) => {
      b.classList.toggle('is-active', i === this.stageIdx);
      b.classList.toggle('is-done', i < this.stageIdx);
      b.setAttribute('aria-current', i === this.stageIdx ? 'step' : 'false');
    });
  }

  // ---------- shared HUD builders ----------
  makeSide(title, ic, cls = '') {
    const s = h('aside', 'side panel ' + cls);
    s.innerHTML = `<div class="side__head">${icon(ic)}<span class="side__title">${title}</span><span class="side__tools"></span></div><div class="side__body"></div>`;
    this.root.appendChild(s);
    this.side = s;
    return s.querySelector('.side__body');
  }

  setCaption({ meta, say, tip, why, progress: prog, actions = [], hint }) {
    if (!this.caption) {
      this.caption = h('div', 'caption');
      this.caption.innerHTML = `<div class="caption__card panel" role="status" aria-live="polite"></div>`;
      this.root.appendChild(this.caption);
    }
    const card = this.caption.firstChild;
    card.innerHTML = `
      <div>
        <div class="caption__meta">${meta || ''}${prog != null ? `<span class="caption__bar"><i style="width:${Math.round(prog * 100)}%"></i></span>` : ''}</div>
        <div class="caption__say">${say}</div>
        ${tip ? `<div class="caption__tip">${icon('bolt')}<span>${tip}</span></div>` : ''}
        ${why ? `<details class="caption__why"><summary>${icon('question')}Why here?</summary><p>${why}</p></details>` : ''}
        ${hint ? `<div style="margin-top:10px"><span class="hint-chip">${icon('hand')}<span>${hint}</span></span></div>` : ''}
      </div>
      <div class="caption__actions"></div>`;
    const act = card.querySelector('.caption__actions');
    this.primary = this.secondary = null;
    for (const a of actions) {
      const b = h('button', 'btn' + (a.primary ? ' btn--primary' : '') + (a.icon && !a.label ? ' btn--icon' : ''), `${a.icon && !a.after ? icon(a.icon) : ''}${a.label || ''}${a.after ? icon(a.icon) : ''}`);
      if (!a.label) b.setAttribute('aria-label', a.aria || a.icon);
      if (a.disabled) b.disabled = true;
      b.onclick = () => a.run();
      act.appendChild(b);
      if (a.primary) this.primary = a.disabled ? null : a.run;
      if (a.back) this.secondary = a.run;
    }
    card.classList.remove('is-swap');
    void card.offsetWidth;
    card.classList.add('is-swap');
  }

  flashHint(text) {
    const chip = this.caption?.querySelector('.hint-chip');
    if (chip) {
      chip.classList.remove('is-bad');
      void chip.offsetWidth;
      chip.classList.add('is-bad');
      chip.lastChild.textContent = text;
    }
  }

  toast(text, tone = 'ok') {
    const t = h('div', 'toast panel toast--' + tone, `${icon(tone === 'ok' ? 'check' : 'warn')}${text}`);
    this.root.appendChild(t);
    setTimeout(() => t.remove(), 2700);
  }

  learn(id) {
    if (!hasExplainer(id)) return;
    this.hand.stop();
    new ExplainerView(id, { onClose: () => this.resumeGuide?.() });
  }

  // ---------- build state ----------
  buildAll() {
    for (const [id, p] of this.bench.parts) if (!p.placed) this.bench.showPart(id, { animate: false });
    for (const [id, w] of this.bench.wires) if (!w.placed) this.bench.showWire(id, { animate: false });
  }

  resetBuildTo(stepIdx) {
    const keep = new Set(this.m.prebuilt);
    this.m.steps.slice(0, stepIdx).forEach((s) => {
      if (s.part) keep.add(s.part);
      (s.wires || []).forEach((w) => keep.add(w));
    });
    for (const id of this.bench.parts.keys()) {
      if (keep.has(id)) this.bench.showPart(id, { animate: false });
      else this.bench.hidePart(id);
    }
    for (const [id, w] of this.bench.wires) {
      if (keep.has(id)) {
        if (!w.placed) this.bench.showWire(id, { animate: false });
      } else this.bench.hideWire(id);
    }
  }

  usedHoles() {
    const used = new Set();
    for (const p of this.bench.parts.values()) {
      if (!p.placed) continue;
      for (const hh of partHoles(p.def)) {
        const x = parseHole(hh);
        used.add('bb:' + x.key + (x.col + (p.shift || 0)));
      }
    }
    for (const w of this.bench.wires.values()) if (w.placed) for (const r of [w.from, w.to]) if (r.startsWith('bb:')) used.add(r);
    return used;
  }

  // ---------- 1. Briefing ----------
  enter_brief() {
    const m = this.m;
    this.layout();
    this.buildAll();
    this.env = { ...ENV0 };
    this.startRun({ demo: true });
    this.bench.xray = true;
    this.bench.setZones(true);
    this.bench.overview(1.6, { withScene: true }).then(() => {
      if (this.stageKey === 'brief') {
        this.stage.controls.autoRotate = true;
        this.stage.controls.autoRotateSpeed = 0.45;
      }
    });
    const body = this.makeSide('Mission brief', 'flag');
    const thumbs = renderThumbs();
    const seen = new Set();
    const items = m.parts.map(itemFor).filter((it) => it && !seen.has(it.key) && seen.add(it.key));
    body.innerHTML = `
      <p class="objective">${m.objective}</p>
      <h3 class="section-label">How it behaves</h3>
      <div class="rules">${m.brief.rules
        .map((r) => `<div class="rule"><span class="rule__ic">${icon(r.icon)}</span><span class="rule__txt">${r.when}</span><span class="rule__flow"></span><span class="rule__ic rule__ic--out">${icon(r.out)}</span><span class="rule__txt">${r.then}</span></div>`)
        .join('')}</div>
      ${m.brief.waves.length ? `<h3 class="section-label">Timing</h3>${this.waveSvg(m.brief.waves)}` : ''}
      <h3 class="section-label" style="margin-top:22px">Parts you will need</h3>
      <div class="need">${items
        .map((it) => `<button class="need__item" data-x="${it.explain}"><img src="${thumbs[it.key]}" alt=""><span><b>${it.name}</b><small>${it.sub}</small></span>${hasExplainer(it.explain) ? `<em>${icon('eye')}Learn</em>` : ''}</button>`)
        .join('')}</div>`;
    const srcBtn = sourceButton(m.id);
    if (srcBtn) {
      const wrap = h('div', 'objective-src');
      wrap.appendChild(srcBtn);
      body.querySelector('.objective').after(wrap);
    }
    body.querySelectorAll('.rule').forEach((r, i) => setTimeout(() => r.classList.add('is-in'), 250 + i * 220));
    body.querySelectorAll('.need__item').forEach((b) => (b.onclick = () => this.learn(b.dataset.x)));
    this.setCaption({
      meta: `LAB ${m.lab} · TASK ${m.task}`,
      say: 'This is the finished circuit, already running, with its sensing zones shown. Now you will build it yourself, like in Tinkercad.',
      tip: 'Tap "Learn" on any part to see how it works inside.',
      actions: [{ label: 'Start building', icon: 'next', after: true, primary: true, run: () => this.go(1) }],
    });
  }

  waveSvg(waves) {
    const total = Math.max(...waves.map((w) => w.seq.reduce((s, [, d]) => s + d, 0)));
    const W = 320, lane = 38, left = 70;
    const lanes = waves
      .map((w, i) => {
        const y0 = 10 + i * lane;
        let x = left, d = '', first = true;
        for (const [lvl, dur] of w.seq) {
          const y = y0 + 22 - lvl * 22;
          d += first ? `M${x},${y}` : `L${x},${y}`;
          first = false;
          x += (dur / total) * (W - left);
          d += ` L${x},${y} `;
        }
        return `<text x="0" y="${y0 + 16}" fill="#a9c6be" font-family="JetBrains Mono" font-size="11">${w.label}</text>
          <line x1="${left}" y1="${y0 + 22}" x2="${W}" y2="${y0 + 22}" stroke="#1e3e3a"/>
          <path d="${d}" fill="none" stroke="#e8925a" stroke-width="2" pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"><animate attributeName="stroke-dashoffset" from="1" to="0" dur="1.4s" begin="${0.3 + i * 0.25}s" fill="freeze"/></path>`;
      })
      .join('');
    const hgt = 14 + waves.length * lane;
    return `<div class="wave-box"><div class="wave-box__head"><span>0 ms</span><span>${total} ms, then repeat</span></div>
      <svg viewBox="0 0 ${W} ${hgt}" role="img" aria-label="Timing diagram">${lanes}
      <line x1="${left}" y1="4" x2="${left}" y2="${hgt}" stroke="#c8ff5a" stroke-width="1.5"><animate attributeName="x1" from="${left}" to="${W}" dur="${total / 1000}s" repeatCount="indefinite"/><animate attributeName="x2" from="${left}" to="${W}" dur="${total / 1000}s" repeatCount="indefinite"/></line>
      </svg></div>`;
  }

  // ---------- 2. Build (Tinkercad style) ----------
  enter_build() {
    this.layout();
    const body = this.makeSide('Components', 'cube', 'side--parts');
    this.panel = renderPanel(body, { onPick: (it, e, card) => this.beginDrag(it, e, card), onLearn: (it) => this.learn(it.explain) });
    this.gotoStep(0);
  }

  gotoStep(i) {
    this.resetBuildTo(i);
    for (let k = i; k < this.m.steps.length; k++) this.stepsDone.delete(k);
    this.doStep(i);
  }

  cleanStep() {
    this.hand.stop();
    this.labels.clear();
    this.bench.clearTargets();
    this.bench.pulseWires([], false);
    this.cancelDraw();
    clearTimeout(this.advanceTimer);
    this.root.querySelectorAll('.pp__card.is-target').forEach((c) => c.classList.remove('is-target'));
    this.palette?.remove();
    this.palette = null;
    this.wrongTries = 0;
  }

  stepCaption(extra = {}) {
    const n = this.m.steps.length;
    const s = this.m.steps[this.stepIdx];
    this.setCaption({
      meta: `STEP ${this.stepIdx + 1} OF ${n}`,
      progress: this.stepsDone.size / n,
      say: extra.say || s.say,
      tip: s.tip,
      why: s.why,
      actions: [
        { icon: 'prev', aria: 'Previous step', back: true, disabled: this.stepIdx === 0, run: () => this.gotoStep(this.stepIdx - 1) },
        { icon: 'replay', aria: 'Show the hand again', run: () => this.resumeGuide?.() },
        extra.done
          ? { label: this.stepIdx === n - 1 ? 'Finish' : 'Next step', icon: 'next', after: true, primary: true, run: () => this.afterStep() }
          : { label: 'Show me', icon: 'hand', primary: true, run: () => this.autoStep() },
      ],
      hint: extra.hint,
    });
  }

  doStep(i) {
    this.cleanStep();
    this.stepIdx = i;
    const s = this.m.steps[i];
    if (s.kind === 'recap') {
      this.bench.pulseWires(s.show || [], true);
      this.bench.overview(1.3);
      this.stepsDone.add(i);
      this.resumeGuide = null;
      this.stepCaption({ done: true });
      return;
    }
    if (s.kind === 'place') return this.stepPlace(s);
    this.wireQueue = [...s.wires];
    this.nextWire();
  }

  // ----- placing a part: find it in the panel and drag it onto its spot -----
  stepPlace(s) {
    const p = this.bench.parts.get(s.part);
    const def = p.def;
    const holes = partHoles(def);
    const targets = holes.length ? holes.map((ref) => ({ point: this.bench.hole(ref) })) : [{ point: p.obj.focus.clone().setY(0.05), radius: 1.6 }];
    this.bench.setTargets(targets);
    const names = CATALOG[def.type]?.pins || {};
    const calls = holes.length
      ? Object.entries(def.at)
          .filter(([, v]) => typeof v === 'string')
          .slice(0, 4)
          .map(([k, ref], i) => ({ text: `${names[k] && names[k] !== 'Lead' ? names[k] + ' ' : ''}${holeName(ref)}`, point: this.bench.hole(ref), tone: 'target', side: i % 2 ? 'left' : 'right' }))
      : [];
    this.labels.set(calls);
    this.stage.frame([...targets.map((t) => t.point), p.obj.focus], { pad: 2.1, min: 5 });
    this.expect = { type: 'place', id: s.part, item: itemFor(def) };
    this.stepCaption({ hint: 'Drag the right component from the Components panel' });
    this.resumeGuide = () => {
      const card = this.panel.card(this.expect?.item?.key);
      if (!card || this.expect?.type !== 'place') return;
      card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      const anchor = holes.length ? this.bench.hole(holes[0]) : p.obj.focus;
      this.hand.demoDrag(
        () => {
          const r = card.getBoundingClientRect();
          return { x: r.left + r.width / 2, y: r.top + r.height / 2 - 8 };
        },
        () => this.stage.project(anchor),
        { carryHTML: `<img src="${this.panel.thumb(this.expect.item.key)}" alt="">` }
      );
    };
    this.resumeGuide();
  }

  beginDrag(item, e, card) {
    if (this.stageKey !== 'build') return;
    this.hand.stop();
    sfx.pickup();
    const exp = this.expect;
    const right = exp?.type === 'place' && exp.item?.key === item.key;
    const chip = h('div', 'drag-chip' + (right ? '' : ' is-bad'), `${item.name} ${item.sub}`);
    document.body.appendChild(chip);
    const ghost = right ? this.bench.startGhost(exp.id) : null;
    let snapped = false;
    const move = (ev) => {
      chip.style.left = ev.clientX + 'px';
      chip.style.top = ev.clientY + 'px';
      if (!ghost) return;
      const over = !this.side?.contains(document.elementFromPoint(ev.clientX, ev.clientY));
      ghost.obj.group.visible = over;
      if (!over) return;
      const pt = this.bench.surfacePoint(ev, BB.top);
      const r = this.bench.moveGhost(pt, holesOf(exp.id, this) ? 0.34 : 1.6);
      snapped = !!r?.snapped;
      chip.textContent = r?.hole ? `${item.name}: first leg at ${r.hole}${snapped ? ', fits' : ''}` : `${item.name} ${item.sub}`;
      chip.classList.toggle('is-bad', !snapped);
    };
    const up = (ev) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      chip.remove();
      this.dragging = null;
      const overBench = !this.side?.contains(document.elementFromPoint(ev.clientX, ev.clientY));
      if (!right) {
        this.bench.dropGhost();
        if (!overBench) return;
        sfx.wrong();
        card.classList.remove('is-wrong');
        void card.offsetWidth;
        card.classList.add('is-wrong');
        this.wrongTries = (this.wrongTries || 0) + 1;
        const need = exp?.item ? `${exp.item.name} (${exp.item.sub})` : 'another part';
        this.flashHint(`That is the ${item.name} (${item.sub}). This step needs the ${need}.`);
        if (this.wrongTries >= 2 && exp?.item) this.panel.card(exp.item.key)?.classList.add('is-target');
        return;
      }
      this.bench.dropGhost();
      if (snapped) return this.placeNow(exp.id);
      if (overBench) {
        sfx.wrong();
        this.flashHint(`Not quite. ${this.m.steps[this.stepIdx].say.replace(/^Find [^.]*? and (place|plug|put|stand) it/, 'It goes')}`);
      }
      this.resumeGuide?.();
    };
    const cancel = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      chip.remove();
      this.dragging = null;
      this.bench.dropGhost();
    };
    this.dragging = { up };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel, { once: true });
    move(e);
  }

  endDrag() {
    this.bench.dropGhost();
    document.querySelectorAll('.drag-chip').forEach((c) => c.remove());
  }

  async placeNow(id) {
    this.expect = null;
    this.hand.stop();
    this.bench.clearTargets();
    this.labels.clear();
    sfx.drop();
    await this.bench.showPart(id, { duration: 0.6 });
    this.completeStep();
  }

  // ----- drawing wires: click a terminal, (click to bend), click the other terminal -----
  nextWire() {
    const id = this.wireQueue[0];
    if (!id) return this.completeStep();
    const w = this.bench.wires.get(id);
    this.bench.setTargets([{ point: w.a }, { point: w.b }]);
    this.labels.set([
      { text: terminalName(w.def.from, this.m), point: w.a, tone: 'target' },
      { text: terminalName(w.def.to, this.m), point: w.b, tone: 'target', side: 'left' },
    ]);
    this.stage.frame([w.a, w.b, w.curve.getPoint(0.5)], { pad: 1.5, min: 4.5 });
    this.expect = { type: 'wire', id };
    const s = this.m.steps[this.stepIdx];
    const k = s.wires.length - this.wireQueue.length + 1;
    this.stepCaption({ hint: `${s.wires.length > 1 ? `Wire ${k} of ${s.wires.length}: ` : ''}click one glowing end, then the other. Click empty space to bend the wire.` });
    this.resumeGuide = () => {
      if (this.expect?.type !== 'wire') return;
      const curve = this.bench.wires.get(this.expect.id).curve;
      this.hand.demoPath(() => [0, 0.25, 0.5, 0.75, 1].map((t) => this.stage.project(curve.getPoint(t))));
    };
    this.resumeGuide();
  }

  onPointerMove(e) {
    if (!(this.stageKey === 'build' || this.isFreeBuild()) || this.dragging) return;
    const t = this.bench.terminalAt(e, { mission: this.m });
    this.bench.showHover(t);
    if (!this.tip) {
      this.tip = h('div', 'tip3d');
      document.body.appendChild(this.tip);
    }
    this.tip.style.display = t ? 'block' : 'none';
    if (t) {
      this.tip.textContent = t.name;
      this.tip.style.left = e.clientX + 'px';
      this.tip.style.top = e.clientY + 'px';
    }
    this.stage.renderer.domElement.style.cursor = t ? 'crosshair' : '';
    if (this.drawing) {
      const pt = t ? t.p.clone() : this.bench.surfacePoint(e, BB.top);
      if (pt) this.bench.drawPreview(this.drawing.from, this.drawing.bends, pt);
    }
  }

  onClick(e) {
    if (this.stageKey === 'sim') return this.simClick(e);
    if (this.isFreeBuild()) return this.freeClick(e);
    if (this.stageKey !== 'build' || this.expect?.type !== 'wire' || this.down?.b === 2) return;
    const w = this.bench.wires.get(this.expect.id);
    const t = this.bench.terminalAt(e, { mission: this.m });
    if (!this.drawing) {
      if (!t) return;
      const used = this.usedHoles();
      const okA = sameNode(t.ref, w.def.from), okB = sameNode(t.ref, w.def.to);
      if (!okA && !okB) {
        sfx.wrong();
        return this.flashHint(`This wire connects ${terminalName(w.def.from, this.m)} and ${terminalName(w.def.to, this.m)}. Start at one of them.`);
      }
      if (t.ref.startsWith('bb:') && used.has(t.ref)) {
        sfx.wrong();
        return this.flashHint('That hole is already taken. Use another hole in the same column.');
      }
      this.hand.stop();
      sfx.tick();
      this.drawing = { from: t.ref, target: okA ? w.def.to : w.def.from, bends: [] };
      this.bench.setTargets([{ point: this.bench.endpoint(this.drawing.target).p }]);
      this.labels.set([{ text: 'To ' + terminalName(this.drawing.target, this.m), point: this.bench.endpoint(this.drawing.target).p, tone: 'target' }]);
      return;
    }
    if (!t) {
      const pt = this.bench.surfacePoint(e, BB.top + 0.75);
      if (pt) {
        this.drawing.bends.push(pt);
        sfx.tick();
      }
      return;
    }
    if (!sameNode(t.ref, this.drawing.target)) {
      sfx.wrong();
      return this.flashHint(`Finish this wire at ${terminalName(this.drawing.target, this.m)}.`);
    }
    if (t.ref.startsWith('bb:') && this.usedHoles().has(t.ref)) {
      sfx.wrong();
      return this.flashHint('That hole is already taken. Use another hole in the same column.');
    }
    const d = this.drawing;
    this.cancelDraw();
    const wire = this.bench.wires.get(this.expect.id);
    wire.setRoute(d.from, t.ref, d.bends, w.def.color);
    this.bench.showWire(this.expect.id, { duration: 0.35 });
    sfx.snap();
    this.offerColors(this.expect.id, e);
    this.wireQueue.shift();
    this.expect = null;
    setTimeout(() => this.nextWire(), 350);
  }

  cancelDraw() {
    this.drawing = null;
    this.bench.endDraw();
  }

  // Tinkercad lets you recolour a wire right after drawing it.
  // Tinkercad lets you recolour a wire right after drawing it (and remove it in the practice test).
  offerColors(id, e, removable = false) {
    this.palette?.remove();
    const pal = h('div', 'palette');
    pal.innerHTML = '<span>Wire colour</span>';
    const w = this.bench.wires.get(id);
    for (const c of ['red', 'black', 'orange', 'yellow', 'green', 'blue', 'purple', 'white']) {
      const b = h('button', c === w.color ? 'is-on' : '');
      b.style.background = '#' + WIRE_HEX[c].toString(16).padStart(6, '0');
      b.setAttribute('aria-label', c);
      b.onclick = () => {
        this.bench.setWireColor(id, c);
        pal.querySelectorAll('button[aria-label]').forEach((x) => x.classList.toggle('is-on', x === b));
        sfx.click();
      };
      pal.appendChild(b);
    }
    if (removable) {
      const rm = h('button', 'palette__remove', `${icon('back')}Remove wire`);
      rm.onclick = () => {
        this.bench.removeWire(id);
        this.pr.wires = this.pr.wires.filter((x) => x.id !== id);
        pal.remove();
        this.palette = null;
        sfx.back();
        this.touch();
      };
      pal.appendChild(rm);
    }
    this.placePalette(pal, e);
  }

  placePalette(pal, e) {
    const sideLeft = this.side ? this.side.getBoundingClientRect().left : window.innerWidth;
    document.body.appendChild(pal);
    const w = pal.offsetWidth || 330;
    pal.style.left = Math.max(12, Math.min(sideLeft - w - 12, e.clientX + 16)) + 'px';
    pal.style.top = Math.min(window.innerHeight - 70, e.clientY + 18) + 'px';
    this.palette = pal;
    clearTimeout(this.palTimer);
    this.palTimer = setTimeout(() => {
      if (this.palette === pal) {
        pal.remove();
        this.palette = null;
      }
    }, pal.querySelector('.palette__remove') ? 9000 : 5000);
  }

  // Short message in the caption without replacing it
  flashCaption(text) {
    let chip = this.caption?.querySelector('.hint-chip');
    if (!chip && this.caption) {
      const holder = this.caption.querySelector('.caption__say')?.parentElement;
      const d = h('div', '', `<span class="hint-chip">${icon('hand')}<span></span></span>`);
      d.style.marginTop = '10px';
      holder?.appendChild(d);
      chip = d.firstChild;
    }
    if (chip) {
      chip.classList.remove('is-bad');
      void chip.offsetWidth;
      chip.classList.add('is-bad');
      chip.lastChild.textContent = text;
    }
  }

  async autoStep() {
    const s = this.m.steps[this.stepIdx];
    this.hand.stop();
    this.cancelDraw();
    if (s.kind === 'place' && this.expect?.type === 'place') return this.placeNow(s.part);
    if (s.kind !== 'wire') return;
    const token = Symbol('auto');
    this.autoToken = token;
    this.expect = null;
    this.bench.clearTargets();
    this.labels.clear();
    while (this.wireQueue.length && this.autoToken === token && this.stageKey === 'build') {
      const id = this.wireQueue.shift();
      sfx.snap();
      await this.bench.showWire(id, { duration: 0.8 });
    }
    if (this.autoToken === token && this.stageKey === 'build') this.completeStep();
  }

  completeStep() {
    this.stepsDone.add(this.stepIdx);
    this.labels.clear();
    this.bench.clearTargets();
    this.hand.stop();
    sfx.step();
    this.resumeGuide = null;
    this.stepCaption({ done: true });
    this.advanceTimer = setTimeout(() => this.afterStep(), 1100);
  }

  afterStep() {
    clearTimeout(this.advanceTimer);
    if (this.stepIdx < this.m.steps.length - 1) return this.doStep(this.stepIdx + 1);
    this.finishBuild();
  }

  finishBuild() {
    this.cleanStep();
    progress.mark(this.m.id, 'build');
    sfx.win();
    this.toast('Circuit complete');
    this.bench.overview(1.4);
    this.setCaption({
      meta: 'BUILD COMPLETE',
      progress: 1,
      say: 'Every part and wire is in place. Next, tell the Arduino what to do with code blocks.',
      actions: [
        { icon: 'replay', aria: 'Rebuild from step 1', run: () => this.gotoStep(0) },
        { label: 'Code Blocks', icon: 'next', after: true, primary: true, run: () => this.go(2) },
      ],
    });
  }

  // ---------- 3. Code blocks, guided ----------
  codeSteps() {
    if (!this._codeSteps) this._codeSteps = flatten(this.m.blocks).filter((f) => !LITERALS.has(f.type));
    return this._codeSteps;
  }

  keepIds(count) {
    const steps = this.codeSteps();
    const keep = new Set(steps.slice(0, count).map((s) => s.id));
    for (const f of flatten(this.m.blocks)) if (LITERALS.has(f.type) && keep.has(f.parentId)) keep.add(f.id);
    return keep;
  }

  mountEditor(host, opts) {
    const ed = new BlockEditor(host, opts);
    this.editor = ed;
    requestAnimationFrame(() => ed.resize());
    return ed;
  }

  codePanel(title, ic, { toolbox = true, readOnly = false, scale } = {}) {
    const body = this.makeSide(title, ic, 'side--code');
    body.innerHTML = `<div class="codetabs" role="tablist"><button class="codetab is-on" data-tab="blocks">Blocks</button><button class="codetab" data-tab="text">Text</button></div><div class="blockhost"></div><div class="texthost" hidden></div>`;
    const ed = this.mountEditor(body.querySelector('.blockhost'), { toolbox, readOnly, scale });
    const text = body.querySelector('.texthost');
    const cv = new CodeView(this.m.code);
    text.appendChild(cv.el);
    body.querySelectorAll('.codetab').forEach((t) => {
      t.onclick = () => {
        body.querySelectorAll('.codetab').forEach((x) => x.classList.toggle('is-on', x === t));
        const blocks = t.dataset.tab === 'blocks';
        body.querySelector('.blockhost').hidden = !blocks;
        text.hidden = blocks;
        if (blocks) ed.resize();
        sfx.click();
      };
    });
    return { body, ed };
  }

  enter_blocks() {
    this.layout({ wide: true });
    this.buildAll();
    this.bench.overview(1.2);
    const { ed } = this.codePanel('Code: Blocks', 'code', { scale: 0.66 });
    this.loadingBlocks = false;
    ed.onChange((ev) => this.onBlockEvent(ev));
    this.showCodeStep(this.codeStep);
  }

  showCodeStep(i) {
    const steps = this.codeSteps();
    this.codeStep = i;
    const ed = this.editor;
    this.loadingBlocks = true;
    ed.load(clearOfDrawer(prune(this.m.blocks, this.keepIds(i))));
    this.loadingBlocks = false;
    ed.closeFlyout();
    const prev = steps[i - 1];
    if (prev) {
      ed.highlight(prev.id);
      setTimeout(() => this.editor === ed && ed.highlight(null), 1400);
    }
    if (i >= steps.length) return this.finishCode();
    const s = steps[i];
    const cat = CATEGORY_OF[s.type];
    this.expect = { type: 'block', step: s, cat };
    const why = prev?.block.why;
    this.setCaption({
      meta: `BLOCK ${i + 1} OF ${steps.length}`,
      progress: i / steps.length,
      say: `Open <b>${cat}</b> and drag ${BLOCK_NAME[s.type] || 'the block'} into the program.`,
      tip: why ? `Last block: ${why}` : 'Tinkercad code blocks run from top to bottom, then repeat forever.',
      actions: [
        { icon: 'prev', aria: 'Previous block', back: true, disabled: i === 0, run: () => this.showCodeStep(i - 1) },
        { icon: 'replay', aria: 'Show the hand again', run: () => this.resumeGuide?.() },
        { label: 'Show me', icon: 'hand', primary: true, run: () => this.acceptBlock() },
      ],
      hint: 'Drop it anywhere in the code area: it snaps into the right place.',
    });
    this.resumeGuide = () => {
      if (this.expect?.type !== 'block') return;
      const st = this.expect.step;
      this.hand.loop(async (alive) => {
        const c = ed.categoryPoint(cat);
        if (!c) return;
        this.hand.pos.x = c.x + 60;
        this.hand.pos.y = c.y + 60;
        this.hand.apply();
        await this.hand.tween({ o: 1, x: c.x, y: c.y }, 0.5);
        if (!alive()) return;
        await this.hand.click();
        ed.openCategory(cat);
        await new Promise((r) => setTimeout(r, 450));
        const f = ed.flyoutBlockPoint(st.type);
        if (!f || !alive()) return;
        await this.hand.tween({ x: f.x, y: f.y }, 0.5);
        await this.hand.click();
        this.hand.grab(true);
        const to = ed.connectionPoint(st.parentId, st.rel);
        if (!to) return;
        ed.closeFlyout();
        await this.hand.tween({ x: to.x, y: to.y }, 1.0);
        this.hand.grab(false);
        await this.hand.click();
      }, 1.2);
    };
    setTimeout(() => this.resumeGuide?.(), 500);
  }

  onBlockEvent(ev) {
    if (this.loadingBlocks || this.stageKey !== 'blocks') return;
    if (ev.type === Blockly.Events.TOOLBOX_ITEM_SELECT || ev.type === Blockly.Events.BLOCK_DRAG) this.hand.stop();
    if (this.expect?.type !== 'block') return;
    // Blockly creates the block when the drag starts; judge it once the player lets go.
    if (ev.type === Blockly.Events.BLOCK_CREATE) {
      this.pendingBlock = { id: ev.blockId, type: ev.json?.type };
      return;
    }
    const done = ev.type === Blockly.Events.BLOCK_DRAG && ev.isStart === false;
    if (!done || !this.pendingBlock || ev.blockId !== this.pendingBlock.id) return;
    const { id, type } = this.pendingBlock;
    this.pendingBlock = null;
    const want = this.expect.step.type;
    if (type === want) {
      setTimeout(() => this.acceptBlock(), 30);
    } else {
      setTimeout(() => this.editor?.ws.getBlockById(id)?.dispose(false), 30);
      sfx.wrong();
      this.flashHint(`That is ${BLOCK_NAME[type] || 'another block'}. This step needs ${BLOCK_NAME[want]} from ${this.expect.cat}.`);
    }
  }

  acceptBlock() {
    if (this.expect?.type !== 'block') return;
    this.hand.stop();
    sfx.snap();
    this.showCodeStep(this.codeStep + 1);
  }

  finishCode() {
    this.expect = null;
    progress.mark(this.m.id, 'code');
    sfx.win();
    this.toast('Program complete');
    const last = this.codeSteps().at(-1);
    this.setCaption({
      meta: 'CODE COMPLETE',
      progress: 1,
      say: 'Your block program is ready. Open the Text tab to see the Arduino code Tinkercad makes from it, then start the simulation.',
      tip: last?.block.why,
      actions: [
        { icon: 'replay', aria: 'Rebuild the blocks', run: () => this.showCodeStep(0) },
        { label: 'Start simulation', icon: 'bolt', primary: true, run: () => this.go(3) },
      ],
    });
  }

  // ---------- 4. Simulate ----------
  enter_sim() {
    this.layout({ bottom: 300 });
    this.root.classList.add('has-dock');
    if (this.lastLayout && document.documentElement.classList.contains('portrait')) this.layout(this.lastLayout);
    this.buildAll();
    this.env = { ...ENV0 };
    const m = this.m;
    const { body, ed } = this.codePanel('Code', 'code', { toolbox: false, readOnly: true, scale: 0.68 });
    ed.load(prune(m.blocks, new Set(flatten(m.blocks).map((f) => f.id))));
    const tools = this.side.querySelector('.side__tools');
    const go = h('button', 'btn btn--sim', `${icon('play')}Start Simulation`);
    go.onclick = () => (this.run ? this.stopSim() : this.startSim());
    tools.appendChild(go);
    this.simBtn = go;
    const usesSerial = flatten(m.blocks).some((f) => f.type === 'tc_print_serial');
    const usesLcd = m.parts.some((p) => p.type === 'lcd');
    const out = h('div', 'simout');
    if (usesLcd) {
      out.innerHTML = `<div class="section-label" style="margin:10px 0 6px">LCD 16 x 2</div><div class="lcd-mirror is-off" aria-live="polite"><span></span><span></span></div>`;
      this.lcdMirror = out.querySelector('.lcd-mirror');
    } else this.lcdMirror = null;
    if (usesSerial) {
      const mon = h('div', 'monitor');
      mon.innerHTML = `<div class="monitor__head"><span>Serial Monitor</span><span>9600 baud</span></div><div class="monitor__body" aria-live="off"></div>`;
      out.appendChild(mon);
      this.monitor = mon.querySelector('.monitor__body');
    } else this.monitor = null;
    body.appendChild(out);
    this.renderDock();
    this.bench.xray = this.xray;
    this.bench.setZones(true);
    this.bench.overview(1.3, { withScene: true, pad: 0.9 });
    this.setCaption({
      meta: 'SIMULATE',
      say: 'Press <b>Start Simulation</b>, like in Tinkercad. Then click a sensor in the scene to control it.',
      tip: 'The glowing shapes are the sensing zones: where each sensor can feel the world.',
      actions: [{ label: 'Start Simulation', icon: 'play', primary: true, run: () => this.startSim() }],
    });
    this.resumeGuide = () => this.hand.demoTap(() => {
      const r = go.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    });
    this.resumeGuide();
  }

  startSim() {
    this.hand.stop();
    this.startRun({ demo: false });
    sfx.power();
    this.simBtn.innerHTML = `${icon('stop')}Stop Simulation`;
    this.simBtn.classList.add('is-on');
    this.runStart = performance.now();
    const sensor = this.m.controls[0];
    this.setCaption({
      meta: 'SIMULATING',
      say: sensor ? `Now change the input: ${sensor.label.toLowerCase()}. Click the sensor in the scene or use the controls below.` : 'Watch the outputs follow the blocks. The highlighted block is the one running right now.',
      tip: 'X-ray shows the signals flowing through the wires.',
      actions: [
        { icon: 'stop', aria: 'Stop', run: () => this.stopSim() },
        { label: 'Practice test', icon: 'next', after: true, primary: true, run: () => this.go(4) },
      ],
    });
  }

  stopSim() {
    this.stopRun();
    if (this.simBtn) {
      this.simBtn.innerHTML = `${icon('play')}Start Simulation`;
      this.simBtn.classList.remove('is-on');
    }
    this.editor?.highlight(null);
  }

  renderDock() {
    const m = this.m;
    this.dock = h('div', 'dock');
    const card = h('div', 'dock__card panel');
    const ctl = h('div', 'controls');
    this.readouts = [];
    if (!m.controls.length) ctl.innerHTML = `<div class="ctl"><span class="ctl__label">No inputs in this task</span><span class="ctl__read">Watch the outputs follow the blocks. Turn on X-ray to see the signals.</span></div>`;
    for (const c of m.controls) ctl.appendChild(this.control(c));
    const tools = h('div', 'run-tools');
    const xr = h('button', 'btn btn--sm' + (this.xray ? ' is-on' : ''), `${icon('xray')}X-ray`);
    xr.onclick = () => this.toggleXray(xr);
    this.xrBtn = xr;
    const zb = h('button', 'btn btn--sm is-on', `${icon('eye')}Zones`);
    zb.onclick = () => {
      const on = !this.bench.zonesOn;
      this.bench.setZones(on);
      zb.classList.toggle('is-on', on);
    };
    const seg = h('div', 'seg');
    seg.setAttribute('role', 'group');
    seg.setAttribute('aria-label', 'Simulation speed');
    for (const sp of [0.5, 1, 2]) {
      const b = h('button', sp === this.speed ? 'is-on' : '', sp + 'x');
      b.onclick = () => {
        this.speed = sp;
        seg.querySelectorAll('button').forEach((x) => x.classList.toggle('is-on', x === b));
      };
      seg.appendChild(b);
    }
    tools.append(xr, zb, seg);
    card.append(ctl, tools);
    this.dock.appendChild(card);
    this.root.appendChild(this.dock);
  }

  control(c) {
    const wrap = h('div', 'ctl');
    if (c.type === 'range') {
      const fmt = (v) => (c.scale ? Math.round(v * c.scale) : v) + (c.unit === '%' ? '%' : ' ' + c.unit);
      wrap.innerHTML = `<div class="ctl__head"><span class="ctl__label">${c.label}</span><span class="ctl__val"></span></div>
        <input class="range" type="range" min="${c.min}" max="${c.max}" step="${c.step}" aria-label="${c.label}" />
        <div class="ctl__head"><span class="ctl__read"></span><span class="ctl__presets"></span></div>`;
      const input = wrap.querySelector('input');
      const val = wrap.querySelector('.ctl__val');
      const set = (v) => {
        this.env[c.key] = Number(v);
        input.value = v;
        val.textContent = fmt(Number(v));
        input.style.setProperty('--p', ((v - c.min) / (c.max - c.min)) * 100 + '%');
        this.root.querySelectorAll(`input[data-key="${c.key}"]`).forEach((o) => o !== input && (o.value = v));
      };
      input.dataset.key = c.key;
      set(this.env[c.key]);
      input.oninput = () => set(input.value);
      for (const p of c.presets || []) {
        const b = h('button', 'btn btn--sm btn--ghost', p.label);
        b.onclick = () => set(p.value);
        wrap.querySelector('.ctl__presets').appendChild(b);
      }
      const read = wrap.querySelector('.ctl__read');
      this.readouts.push(() => {
        const B = this.bench.board;
        if (!B) return;
        if (c.read === 'echo') read.textContent = `Echo ${Math.ceil((this.env.distance * 2) / 0.034)} us`;
        else if (c.read) read.textContent = `read analog pin ${c.read} = ${B.reads[c.read] ?? '...'}`;
      });
    } else if (c.type === 'toggle') {
      const b = h('button', 'btn hold-btn' + (this.env[c.key] ? ' is-pressed' : ''), `${icon('pir')}<span>${this.env[c.key] ? c.on : c.off}</span>`);
      b.onclick = () => {
        this.env[c.key] = !this.env[c.key];
        this.root.querySelectorAll(`[data-tkey="${c.key}"]`).forEach((x) => {
          x.classList.toggle('is-pressed', this.env[c.key]);
          x.querySelector('span').textContent = this.env[c.key] ? c.on : c.off;
        });
        sfx.toggle();
      };
      b.dataset.tkey = c.key;
      wrap.innerHTML = `<span class="ctl__label">${c.label}</span>`;
      wrap.appendChild(b);
    } else if (c.type === 'hold') {
      const b = h('button', 'btn hold-btn', `${icon('button')}${c.label}`);
      const press = (v) => {
        this.env[c.key] = v;
        b.classList.toggle('is-pressed', v);
        if (v) sfx.tick();
      };
      b.onpointerdown = (e) => {
        b.setPointerCapture(e.pointerId);
        press(true);
      };
      b.onpointerup = b.onpointercancel = () => press(false);
      this.holdKeys.push(press);
      wrap.innerHTML = `<span class="ctl__label">Hold to press <kbd>B</kbd></span>`;
      wrap.appendChild(b);
    }
    return wrap;
  }

  // Tinkercad shows a sensor's control when you click the sensor during simulation.
  simClick(e) {
    const ids = this.m.controls.map((c) => c.part).filter(Boolean);
    const id = this.bench.pickPart(e, ids);
    this.popover?.remove();
    this.popover = null;
    if (!id) return;
    const c = this.m.controls.find((x) => x.part === id);
    const pop = h('div', 'popover panel');
    pop.innerHTML = `<div class="popover__head">${icon(PART_ICON[this.bench.parts.get(id).def.type])}${partName(this.bench.parts.get(id).def)}<button class="btn btn--icon btn--ghost btn--sm" aria-label="Close">${icon('back')}</button></div>`;
    pop.appendChild(this.control(c));
    pop.querySelector('.popover__head button').onclick = () => {
      pop.remove();
      this.popover = null;
    };
    pop.style.left = Math.min(window.innerWidth - 340, e.clientX + 18) + 'px';
    pop.style.top = Math.max(80, e.clientY - 120) + 'px';
    this.root.appendChild(pop);
    this.popover = pop;
    sfx.open();
  }

  toggleXray(btn) {
    this.xray = !this.xray;
    this.bench.xray = this.xray;
    (btn || this.xrBtn)?.classList.toggle('is-on', this.xray);
  }

  // ---------- 5. Practice test: the whole circuit, then the code, from memory ----------
  enter_practice() {
    this.pr = { phase: 'circuit', wires: [], n: 0, failed: 0, lastAct: Date.now(), hintShown: false, circuitOk: !!progress.get(this.m.id).testCircuit };
    for (const id of this.bench.parts.keys()) this.bench.hidePart(id);
    for (const id of this.bench.wires.keys()) this.bench.hideWire(id);
    this.pr.timer = setInterval(() => this.watchStruggle(), 4000);
    if (this.pr.circuitOk) {
      this.buildAll();
      this.startPracticeCode();
    } else this.startPracticeCircuit();
  }

  isFreeBuild() {
    return this.stageKey === 'practice' && this.pr?.phase === 'circuit';
  }

  touch() {
    if (!this.pr) return;
    this.pr.lastAct = Date.now();
  }

  clearSubphase() {
    this.hand.stop();
    this.cancelDraw();
    this.labels.clear();
    this.bench.clearTargets();
    this.editor?.dispose();
    this.editor = null;
    this.side?.remove();
    this.side = null;
    this.bubble?.remove();
    this.bubble = null;
    this.root.classList.remove('is-wide');
  }

  startPracticeCircuit() {
    this.clearSubphase();
    this.pr.phase = 'circuit';
    this.layout();
    this.bench.overview(1.2);
    const body = this.makeSide('Components', 'cube', 'side--parts');
    this.panel = renderPanel(body, { onPick: (it, e, card) => this.beginFreeDrag(it, e, card), onLearn: (it) => this.learn(it.explain) });
    this.setCaption({
      meta: 'PRACTICE TEST · 1 OF 2 · CIRCUIT',
      say: 'Build the whole circuit from memory. Drag each part onto the breadboard, then click two terminals to draw every wire.',
      tip: 'Click a wire or part you placed to remove it. Right-click cancels a wire you are drawing.',
      actions: [
        { label: 'Hint', icon: 'question', run: () => this.offerHint(true) },
        { label: 'Start again', icon: 'replay', run: () => this.clearPractice() },
        { label: 'Check circuit', icon: 'check', primary: true, run: () => this.checkCircuit() },
      ],
    });
  }

  clearPractice() {
    for (const w of this.pr.wires) this.bench.removeWire(w.id);
    this.pr.wires = [];
    for (const id of this.bench.parts.keys()) this.bench.hidePart(id);
    this.labels.clear();
    this.bench.clearTargets();
    sfx.back();
    this.touch();
  }

  studentCircuit() {
    return {
      parts: [...this.bench.parts].filter(([, p]) => p.placed).map(([id, p]) => ({ id, def: p.def, shift: p.shift || 0 })),
      wires: this.pr.wires.map((w) => ({ from: w.from, to: w.to })),
    };
  }

  beginFreeDrag(item, e, card) {
    if (!this.isFreeBuild()) return;
    this.hand.stop();
    this.touch();
    this.side?.querySelectorAll('.is-target').forEach((c) => c.classList.remove('is-target'));
    const candidates = this.m.parts.filter((d) => itemFor(d)?.key === item.key);
    const def = candidates.find((d) => !this.bench.parts.get(d.id).placed);
    if (!def) {
      sfx.wrong();
      card.classList.remove('is-wrong');
      void card.offsetWidth;
      card.classList.add('is-wrong');
      this.pr.failed++;
      this.flashCaption(candidates.length ? `Every ${item.name} (${item.sub}) this circuit needs is already on the board.` : `This task does not use the ${item.name} (${item.sub}).`);
      return;
    }
    sfx.pickup();
    const chip = h('div', 'drag-chip is-bad', `${item.name} ${item.sub}`);
    document.body.appendChild(chip);
    const ghost = this.bench.startGhost(def.id);
    const used = this.usedHoles();
    let last = null;
    const move = (ev) => {
      chip.style.left = ev.clientX + 'px';
      chip.style.top = ev.clientY + 'px';
      const over = !this.side?.contains(document.elementFromPoint(ev.clientX, ev.clientY));
      ghost.obj.group.visible = over;
      if (!over) return;
      last = this.bench.moveGhostFree(this.bench.surfacePoint(ev, BB.top), (ref) => !used.has(ref));
      chip.textContent = last?.hole ? `${item.name}: first leg at ${last.hole}${last.ok ? '' : ', blocked'}` : `${item.name}${last?.ok ? ': drop here' : ''}`;
      chip.classList.toggle('is-bad', !last?.ok);
    };
    const up = (ev) => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      chip.remove();
      this.dragging = null;
      this.bench.dropGhost();
      const overBench = !this.side?.contains(document.elementFromPoint(ev.clientX, ev.clientY));
      if (!overBench) return;
      if (last?.ok) {
        sfx.drop();
        this.bench.showPart(def.id, { duration: 0.5, shift: last.shift });
        this.touch();
      } else {
        sfx.wrong();
        this.flashCaption('Those holes are taken or off the board. Try another spot.');
      }
    };
    const cancel = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
      chip.remove();
      this.dragging = null;
      this.bench.dropGhost();
    };
    this.dragging = { up };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel, { once: true });
    move(e);
  }

  autoColor(a, b) {
    const t = (r) => (r === 'uno:5V' || /^bb:\+/.test(r) || /:(vcc|pwr)$/.test(r) ? 'red' : r.startsWith('uno:GND') || /^bb:-/.test(r) || /:gnd$/.test(r) ? 'black' : null);
    return t(a) || t(b) || 'orange';
  }

  freeClick(e) {
    const t = this.bench.terminalAt(e, { mission: this.m });
    const used = this.usedHoles();
    if (!this.drawing) {
      if (!t) {
        const wid = this.bench.pickWire(e, this.pr.wires.map((w) => w.id));
        if (wid) return this.offerColors(wid, e, true);
        const placed = [...this.bench.parts].filter(([, p]) => p.placed).map(([id]) => id);
        const pid = this.bench.pickPart(e, placed);
        if (pid) return this.offerRemovePart(pid, e);
        return;
      }
      if (t.ref.startsWith('bb:') && used.has(t.ref)) {
        sfx.wrong();
        return this.flashCaption('That hole is already taken. Use another hole in the same column.');
      }
      sfx.tick();
      this.drawing = { from: t.ref, bends: [] };
      this.touch();
      return;
    }
    if (!t) {
      const pt = this.bench.surfacePoint(e, BB.top + 0.75);
      if (pt) this.drawing.bends.push(pt);
      sfx.tick();
      return;
    }
    if (t.ref === this.drawing.from) return this.cancelDraw();
    if (t.ref.startsWith('bb:') && used.has(t.ref)) {
      sfx.wrong();
      return this.flashCaption('That hole is already taken. Use another hole in the same column.');
    }
    const id = 'sw' + ++this.pr.n;
    const def = { id, from: this.drawing.from, to: t.ref, color: this.autoColor(this.drawing.from, t.ref) };
    const w = this.bench.addWire(def, this.drawing.bends);
    w.placed = true;
    this.bench.showWire(id, { duration: 0.35 });
    this.pr.wires.push({ id, from: def.from, to: def.to });
    this.cancelDraw();
    sfx.snap();
    this.offerColors(id, e);
    this.touch();
  }

  offerRemovePart(id, e) {
    this.palette?.remove();
    const pal = h('div', 'palette');
    const name = partName(this.bench.parts.get(id).def);
    const b = h('button', 'palette__remove', `${icon('back')}Remove ${name}`);
    b.onclick = () => {
      this.bench.hidePart(id);
      pal.remove();
      this.palette = null;
      sfx.back();
      this.touch();
    };
    pal.appendChild(b);
    this.placePalette(pal, e);
  }

  checkCircuit() {
    this.touch();
    const res = compareCircuits(referenceCircuit(this.m), this.studentCircuit());
    this.labels.clear();
    this.bench.clearTargets();
    if (res.ok) {
      this.pr.circuitOk = true;
      progress.mark(this.m.id, 'testCircuit');
      sfx.win();
      this.toast('Circuit correct');
      this.setCaption({
        meta: 'PRACTICE TEST · CIRCUIT CORRECT',
        say: 'Every connection matches the lab. Now write the code blocks from memory.',
        actions: [{ label: 'Write the code', icon: 'next', after: true, primary: true, run: () => this.startPracticeCode() }],
      });
      return;
    }
    this.pr.failed++;
    sfx.wrong();
    const first = res.issues[0];
    this.setCaption({
      meta: `PRACTICE TEST · ${res.issues.length} THING${res.issues.length > 1 ? 'S' : ''} TO FIX`,
      say: cap(first.text),
      tip: res.issues[1] ? `Next: ${res.issues[1].text}` : 'Fix this one, then check again.',
      actions: [
        { label: 'Show me where', icon: 'eye', run: () => this.showIssue(first) },
        { label: 'Start again', icon: 'replay', run: () => this.clearPractice() },
        { label: 'Check circuit', icon: 'check', primary: true, run: () => this.checkCircuit() },
      ],
    });
  }

  // Where a pin of the reference circuit is (or would be) on the bench
  labelPoint(label) {
    if (label.startsWith('U:')) {
      const p = unoPin(label === 'U:GND' ? 'GND1' : label.slice(2));
      return new THREE.Vector3(p.x, p.y, p.z);
    }
    const [id, pin] = label.split(':');
    const part = this.bench.parts.get(id);
    if (!part) return null;
    const at = part.def.at;
    if (!at) return part.obj.pins?.[pin]?.clone() || part.obj.focus.clone();
    let ref = at[pin];
    if (part.def.type === 'button') ref = pin === 'in' ? at.legs[0] : at.legs[1];
    if (typeof ref !== 'string') return part.obj.focus.clone();
    const p = this.bench.hole(ref);
    p.x += (part.shift || 0) * BB_P;
    return p;
  }

  showIssue(issue) {
    const pts = (issue.labels || []).map((l) => this.labelPoint(l)).filter(Boolean);
    if (issue.part && !pts.length) {
      const it = itemFor(this.bench.parts.get(issue.part)?.def || {});
      const card = it && this.panel?.card(it.key);
      if (card) {
        card.classList.add('is-target');
        card.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      }
      return;
    }
    if (!pts.length) return;
    this.bench.setTargets(pts.map((p) => ({ point: p, color: 0xffb37a })));
    this.labels.set(issue.labels.map((l, i) => ({ text: describeLabel(l, referenceCircuit(this.m)), point: pts[i], tone: 'target', side: i % 2 ? 'left' : 'right' })));
    this.stage.frame(pts, { pad: 1.8, min: 4.5 });
    if (pts.length > 1) setTimeout(() => this.hand.demoPath(() => pts.map((p) => this.stage.project(p))), 900);
  }

  // Notice when the student is stuck, and say where: on the circuit or in the blocks.
  watchStruggle() {
    if (!this.pr || this.stageKey !== 'practice' || this.bubble) return;
    const idle = Date.now() - this.pr.lastAct;
    if (idle > 45000 || this.pr.failed >= 2) {
      this.pr.failed = 0;
      this.offerHint(false);
    }
  }

  offerHint(asked) {
    this.touch();
    this.bubble?.remove();
    let where, text, issue = null;
    if (this.pr.phase === 'circuit') {
      const res = compareCircuits(referenceCircuit(this.m), this.studentCircuit());
      where = 'On your circuit';
      issue = res.issues[0];
      text = issue ? cap(issue.text) : 'Your circuit already matches. Press Check circuit.';
    } else {
      where = 'In your code blocks';
      const hints = blockHints(this.m, this.editor?.save());
      text = hints[0] || 'Your blocks look complete. Press Check my program, or run them on the board to watch.';
    }
    const b = h('div', 'struggle panel');
    b.setAttribute('role', 'status');
    b.innerHTML = `<div class="struggle__head">${icon('question')}${asked ? 'Hint' : 'Looks like you are stuck'}</div><div class="struggle__where">${where}</div><p>${text}</p><div class="struggle__actions"></div>`;
    const act = b.querySelector('.struggle__actions');
    if (issue) {
      const show = h('button', 'btn btn--sm btn--primary', `${icon('eye')}Show me where`);
      show.onclick = () => this.showIssue(issue);
      act.appendChild(show);
    } else if (this.pr.phase === 'code' && this.pr.hintsUsed >= 2) {
      const ans = h('button', 'btn btn--sm', `${icon('eye')}Show the answer`);
      ans.onclick = () => this.showAnswer();
      act.appendChild(ans);
    }
    const close = h('button', 'btn btn--sm btn--ghost', 'Got it');
    close.onclick = () => {
      b.remove();
      this.bubble = null;
      this.touch();
    };
    act.appendChild(close);
    this.root.appendChild(b);
    this.bubble = b;
    this.pr.hintsUsed = (this.pr.hintsUsed || 0) + 1;
    sfx.question();
  }

  startPracticeCode() {
    this.clearSubphase();
    this.pr.phase = 'code';
    this.touch();
    this.layout({ wide: true });
    this.bench.overview(1.2, { withScene: true });
    const { body, ed } = this.codePanel('Practice: code blocks', 'check', { scale: 0.66 });
    const saved = progress.attempt(this.m.id);
    const vars = this.m.blocks.variables || [];
    ed.load(saved || { blocks: { languageVersion: 0, blocks: [] }, variables: vars });
    ed.onChange((ev) => {
      if (ev.isUiEvent) return;
      this.touch();
      clearTimeout(this.saveT);
      this.saveT = setTimeout(() => this.editor && progress.saveAttempt(this.m.id, this.editor.save()), 400);
      if (this.editor && this.editor.ws.getAllBlocks(false).length === 0) this.answerShown = false;
    });
    const res = h('div', 'checks');
    body.appendChild(res);
    this.results = res;
    this.practiceCaption();
  }

  practiceCaption(extra) {
    this.setCaption({
      meta: 'PRACTICE TEST · 2 OF 2 · CODE',
      say: extra || 'Now build the whole program from memory, with every pin and value. Then press <b>Check my program</b>.',
      tip: 'The checker runs your blocks and the correct ones side by side and tells you the first difference.',
      actions: [
        { label: 'Circuit', icon: 'prev', back: true, run: () => this.startPracticeCircuit() },
        { label: 'Hint', icon: 'question', run: () => this.offerHint(true) },
        { label: 'Run on board', icon: 'play', run: () => this.tryOnBoard() },
        { label: 'Check my program', icon: 'check', primary: true, run: () => this.checkPractice() },
      ],
    });
  }

  async checkPractice() {
    this.touch();
    const prog = this.editor.save();
    this.results.innerHTML = `<div class="checks__run">${icon('clock')}Testing your program...</div>`;
    const res = await checkProgram(this.m, prog);
    this.results.innerHTML = `<div class="checks__head ${res.ok ? 'is-ok' : 'is-bad'}">${icon(res.ok ? 'check' : 'warn')}${res.ok ? 'All tests passed' : 'Not yet. Fix the first problem and check again.'}</div>` +
      res.results.map((r) => `<div class="check ${r.ok ? 'is-ok' : 'is-bad'}">${icon(r.ok ? 'check' : 'warn')}<div><b>${r.label || 'Test'}</b><span>${r.msg}</span></div></div>`).join('');
    if (res.ok && this.answerShown) {
      sfx.step();
      this.practiceCaption('That is the correct program, but it came from the answer. Clear the workspace and rebuild it yourself to earn the star.');
    } else if (res.ok) {
      if (this.pr.circuitOk) progress.mark(this.m.id, 'test');
      sfx.win();
      this.toast('Practice test passed');
      this.practiceCaption('Perfect. Your circuit and your program both match the lab. Open the report to finish this task.');
      this.primary = () => this.go(5);
    } else {
      this.pr.failed++;
      sfx.wrong();
    }
  }

  tryOnBoard() {
    const prog = this.editor.save();
    this.stopRun();
    this.startRun({ demo: false, program: prog });
    this.bench.setZones(true);
    this.root.classList.add('has-dock');
    if (this.lastLayout && document.documentElement.classList.contains('portrait')) this.layout(this.lastLayout);
    this.toast('Running your program on the board', 'ok');
    if (!this.dock) this.renderDock();
  }

  showAnswer() {
    this.answerShown = true;
    this.editor.load(clearOfDrawer(prune(this.m.blocks, new Set(flatten(this.m.blocks).map((f) => f.id)))));
    this.toast('Answer loaded. Study it, then clear the workspace and try again', 'ok');
  }

  // ---------- simulation core ----------
  startRun({ demo, program }) {
    this.stopRun();
    const board = createBoard();
    board.io = { digital: {}, analog: {}, echo: {}, ...this.m.io };
    board.env = this.env;
    this.bench.board = board;
    this.bench.env = this.env;
    const ctrl = new AbortController();
    this.run = { board, ctrl, demo, t0: this.stage.time };
    let pending = null;
    runBlocks(program || this.m.blocks, board, { sleep: realSleep(() => this.speed), signal: ctrl.signal, onBlock: (id) => (pending = id) }).catch((e) => console.error(e));
    this.unsubRun = this.stage.onFrame((dt, t) => {
      this.tickRun(dt, t);
      if (pending && this.editor && !demo && this.stageKey === 'sim') this.editor.highlight(pending);
    });
    this.serialSeen = 0;
    this.lcdSeen = -1;
  }

  stopRun() {
    if (this.run) this.run.ctrl.abort();
    this.run = null;
    this.unsubRun?.();
    this.unsubRun = null;
    this.bench.board = null;
    setBuzzer(0);
  }

  tickRun(dt, t) {
    const r = this.run;
    if (!r) return;
    const B = r.board;
    if (r.demo) {
      const ph = ((t - r.t0) % 8) / 8;
      for (const c of this.m.controls) {
        if (c.type === 'range') this.env[c.key] = c.min + (c.max - c.min) * (0.5 - 0.5 * Math.cos(ph * Math.PI * 2));
        else this.env[c.key] = ph > 0.15 && ph < 0.55;
      }
      return;
    }
    setBuzzer(B.tone.freq);
    if (this.monitor && B.serialVersion !== this.serialSeen) {
      this.serialSeen = B.serialVersion;
      this.monitor.textContent = B.serial.slice(-60).join('\n') + (B.serialPartial ? '\n' + B.serialPartial : '');
      this.monitor.scrollTop = this.monitor.scrollHeight;
    }
    if (this.lcdMirror && B.lcd.version !== this.lcdSeen) {
      this.lcdSeen = B.lcd.version;
      this.lcdMirror.classList.toggle('is-off', !B.lcd.on);
      const [a, b] = this.lcdMirror.children;
      a.textContent = B.lcd.rows[0];
      b.textContent = B.lcd.rows[1];
    }
    for (const f of this.readouts || []) f();
    if (this.runStart && performance.now() - this.runStart > 4000) progress.mark(this.m.id, 'run');
  }

  // ---------- 6. Report ----------
  async enter_report() {
    this.layout();
    this.stage.setInsets({ right: 0, bottom: 0, top: 0 });
    this.buildAll();
    this.bench.xray = false;
    this.bench.setZones(false);
    const shot = await this.bench.snapshot();
    if (this.stageKey !== 'report') return;
    // render the blocks once, offscreen, to embed them in the report
    const tmp = h('div', 'blockshot');
    document.body.appendChild(tmp);
    const ed = new BlockEditor(tmp, { toolbox: false, readOnly: true, scale: 0.9 });
    ed.load(prune(this.m.blocks, new Set(flatten(this.m.blocks).map((f) => f.id))));
    // Blockly lays blocks out on the next frame; measure only after that
    await Blockly.renderManagement?.finishQueuedRenders?.();
    await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    const blocksSvg = ed.exportSvg();
    ed.dispose();
    tmp.remove();
    const m = this.m;
    this.sheet = h('div', 'sheet-wrap');
    const sheet = h('div', 'sheet');
    sheet.innerHTML = buildReport(m, shot, blocksSvg);
    const col = h('div', 'side-col');
    col.innerHTML = `
      <section class="score panel">
        <h2 class="h-display" style="font-size:18px">Task score</h2>
        <div class="stars"></div>
        <div class="star-legend">
          <div>${icon('cube')}<span>Build the circuit</span></div>
          <div>${icon('code')}<span>Build the code blocks</span></div>
          <div>${icon('check')}<span>Pass the practice test</span></div>
        </div>
      </section>
      <section class="quiz panel"><h2 class="h-display" style="font-size:18px;margin-bottom:14px">Quick check</h2>${m.quiz
        .map((q, qi) => `<div class="q" data-q="${qi}"><div class="q__text">${q.q}</div><div class="q__opts">${this.shuffle(q.options.map((o, oi) => [o, oi]), qi)
          .map(([o, oi]) => `<button class="q__opt" data-o="${oi}">${o}</button>`)
          .join('')}</div></div>`)
        .join('')}</section>
      <section class="panel" style="padding:16px;display:grid;gap:10px">
        <button class="btn" data-act="print">${icon('print')}Print or save as PDF</button>
        <button class="btn btn--primary" data-act="next">${icon('next')}Next task</button>
        <button class="btn btn--ghost" data-act="home">${icon('back')}Back to the lab path</button>
      </section>`;
    sheet.appendChild(col);
    this.sheet.appendChild(sheet);
    this.root.appendChild(this.sheet);
    this.renderStars(col.querySelector('.stars'));
    col.querySelectorAll('.q').forEach((qel) => {
      const qi = Number(qel.dataset.q);
      qel.querySelectorAll('.q__opt').forEach((b) => {
        b.onclick = () => {
          const ok = Number(b.dataset.o) === m.quiz[qi].answer;
          qel.querySelectorAll('.q__opt').forEach((x) => {
            x.disabled = true;
            if (Number(x.dataset.o) === m.quiz[qi].answer) x.classList.add('is-right');
          });
          if (!ok) b.classList.add('is-wrong');
          ok ? sfx.step() : sfx.wrong();
        };
      });
    });
    col.querySelector('[data-act=print]').onclick = () => window.print();
    col.querySelector('[data-act=next]').onclick = () => this.onNext();
    col.querySelector('[data-act=home]').onclick = () => this.onExit();
    this.primary = () => this.onNext();
  }

  shuffle(arr, seed) {
    const a = [...arr];
    const k = (seed * 7 + this.m.lab * 3 + this.m.task) % a.length;
    return [...a.slice(k), ...a.slice(0, k)];
  }

  renderStars(el) {
    const s = progress.stars(this.m.id);
    el.innerHTML = s.map((won) => `<span class="${won ? 'is-won' : ''}">${icon('star')}</span>`).join('');
    el.setAttribute('aria-label', `${s.filter(Boolean).length} of 3 stars`);
  }

  // ---------- keyboard ----------
  onKey(e) {
    const tag = e.target.tagName;
    if (document.querySelector('.xm')) return;
    if (e.key === 'Escape') {
      if (this.drawing) return this.cancelDraw();
      return this.onExit();
    }
    if (tag === 'INPUT' || tag === 'TEXTAREA' || e.target.closest?.('.blocklyWidgetDiv, .blocklyDropDownDiv')) return;
    const onButton = tag === 'BUTTON';
    if ((e.key === ' ' || e.key === 'Enter') && !onButton && !e.target.closest?.('.injectionDiv')) {
      e.preventDefault();
      this.primary?.();
    } else if (e.key === 'ArrowLeft' && !onButton && !e.target.closest?.('.injectionDiv')) this.secondary?.();
    else if (e.key.toLowerCase() === 'r' && !e.target.closest?.('.injectionDiv')) this.resumeGuide?.();
    else if (e.key.toLowerCase() === 'x' && this.stageKey === 'sim') this.toggleXray();
    else if (e.key.toLowerCase() === 'b' && !e.repeat) (this.holdKeys || []).forEach((f) => f(true));
  }

  onKeyUp(e) {
    if (e.key.toLowerCase() === 'b') (this.holdKeys || []).forEach((f) => f(false));
  }
}

// The category drawer opens over the left of the workspace, so programs start to the right of it.
function clearOfDrawer(json) {
  for (const b of json.blocks.blocks) {
    b.x = 470;
    b.y = 40;
  }
  return json;
}

function holesOf(id, view) {
  return partHoles(view.bench.parts.get(id).def).length > 0;
}

export { THREE };
