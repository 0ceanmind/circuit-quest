// Explainer viewer: a modal (or a full page for Lab 0 lessons) that plays one explainer chapter by chapter.
import * as kit from './kit.js';
import { REGISTRY } from './index.js';
import { icon } from '../ui/icons.js';
import { sfx } from '../audio.js';
import { chapterSource } from '../cite/sources.js';
import { sourceButton } from '../cite/view.js';

function h(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}

export function hasExplainer(id) {
  return !!REGISTRY[id];
}

export class ExplainerView {
  // mode: 'modal' (over the game) or 'page' (fills a host element)
  constructor(id, { host = document.body, mode = 'modal', onClose, onFinish } = {}) {
    this.ex = REGISTRY[id];
    if (!this.ex) throw new Error('No explainer for ' + id);
    this.mode = mode;
    this.onClose = onClose;
    this.onFinish = onFinish;
    this.root = h('div', mode === 'modal' ? 'xm' : 'xm xm--page');
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', mode === 'modal' ? 'true' : 'false');
    this.root.setAttribute('aria-label', this.ex.title);
    this.root.innerHTML = `
      <div class="xm__card panel">
        <header class="xm__head">
          <div class="xm__titles"><div class="xm__kicker">${this.ex.tagline || ''}</div><h2 class="xm__title">${this.ex.title}</h2></div>
          <nav class="xm__tabs" aria-label="Chapters"></nav>
          ${mode === 'modal' ? `<button class="btn btn--icon btn--ghost xm__close" aria-label="Close">${icon('back')}</button>` : ''}
        </header>
        <div class="xm__stage"><svg class="xm__svg" viewBox="0 0 800 450" role="img"></svg></div>
        <div class="xm__caption" aria-live="polite"></div>
        <div class="xm__bar"><div class="xm__controls"></div><div class="xm__src"></div><div class="xm__nav"></div></div>
      </div>`;
    host.appendChild(this.root);
    this.svg = this.root.querySelector('.xm__svg');
    this.controls = this.root.querySelector('.xm__controls');
    this.cap = this.root.querySelector('.xm__caption');
    const tabs = this.root.querySelector('.xm__tabs');
    this.ex.chapters.forEach((c, i) => {
      const b = h('button', 'xm__tab', `<span>${i + 1}</span>${c.title}`);
      b.type = 'button';
      b.onclick = () => this.show(i);
      tabs.appendChild(b);
    });
    this.root.querySelector('.xm__close')?.addEventListener('click', () => this.close());
    this.onKey = (e) => {
      if (e.key === 'Escape' && this.mode === 'modal') this.close();
      if (e.key === 'ArrowRight' && e.target.tagName !== 'INPUT') this.show(Math.min(this.idx + 1, this.ex.chapters.length - 1));
      if (e.key === 'ArrowLeft' && e.target.tagName !== 'INPUT') this.show(Math.max(this.idx - 1, 0));
    };
    window.addEventListener('keydown', this.onKey);
    if (mode === 'modal') sfx.open();
    requestAnimationFrame(() => this.root.classList.add('is-in'));
    this.show(0);
  }

  setCaption(text) {
    if (this.cap.textContent === text) return;
    this.cap.textContent = text;
    this.cap.classList.remove('is-swap');
    void this.cap.offsetWidth;
    this.cap.classList.add('is-swap');
  }

  show(i) {
    this.teardown();
    this.idx = i;
    const ch = this.ex.chapters[i];
    this.root.querySelectorAll('.xm__tab').forEach((t, k) => {
      t.classList.toggle('is-active', k === i);
      t.classList.toggle('is-done', k < i);
    });
    this.svg.innerHTML = '';
    kit.defs(this.svg);
    this.controls.innerHTML = '';
    this.setCaption(ch.caption || '');
    const cleanups = [];
    const ctx = {
      svg: this.svg,
      controls: this.controls,
      kit,
      gsap: kit.gsap,
      C: kit.C,
      setCaption: (t) => this.setCaption(t),
      cleanup: (fn) => cleanups.push(fn),
      tl: (opts) => {
        const tl = kit.gsap.timeline(opts);
        cleanups.push(() => tl.kill());
        return tl;
      },
    };
    let ret;
    try {
      ret = ch.build(ctx);
    } catch (e) {
      console.error(e);
    }
    if (typeof ret === 'function') cleanups.push(ret);
    this.cleanups = cleanups;
    const srcSlot = this.root.querySelector('.xm__src');
    srcSlot.innerHTML = '';
    const src = chapterSource(this.ex.id, ch.title);
    if (src) srcSlot.appendChild(sourceButton(src));
    const nav = this.root.querySelector('.xm__nav');
    nav.innerHTML = '';
    const prev = h('button', 'btn btn--sm btn--icon', icon('prev'));
    prev.setAttribute('aria-label', 'Previous chapter');
    prev.disabled = i === 0;
    prev.onclick = () => this.show(i - 1);
    const last = i === this.ex.chapters.length - 1;
    const next = h('button', 'btn btn--sm btn--primary', last ? `${icon('check')}${this.mode === 'modal' ? 'Got it' : 'Finish'}` : `Next${icon('next')}`);
    next.onclick = () => {
      if (!last) return this.show(i + 1);
      if (this.onFinish) this.onFinish();
      if (this.mode === 'modal') this.close();
    };
    nav.append(prev, next);
    sfx.select();
  }

  teardown() {
    for (const fn of this.cleanups || []) {
      try {
        fn();
      } catch (e) {
        console.error(e);
      }
    }
    this.cleanups = [];
    kit.gsap.killTweensOf(this.svg.querySelectorAll('*'));
  }

  close() {
    this.teardown();
    window.removeEventListener('keydown', this.onKey);
    if (this.mode === 'modal') sfx.close();
    this.root.classList.remove('is-in');
    setTimeout(() => this.root.remove(), 250);
    this.onClose && this.onClose();
  }
}
