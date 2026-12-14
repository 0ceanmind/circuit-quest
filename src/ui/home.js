// Home: the lab path. Lessons and lab tasks in order, each unlocking the next.
import { icon } from './icons.js';
import { COURSE, LABS } from '../missions/index.js';
import { progress, user } from '../progress.js';
import { sfx, isMuted, setMuted } from '../audio.js';
import { examBadge } from '../exam.js';

function h(tag, cls, html) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
}

export const MARK = `<svg class="brand__mark" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="7" width="22" height="18" rx="3"/><path d="M10 7V3M16 7V3M22 7V3M10 29v-4M16 29v-4M22 29v-4"/><circle cx="16" cy="16" r="3.2" fill="#c8ff5a" stroke="none"/></svg>`;

export function unlocked(i) {
  if (localStorage.getItem('cc-unlock-all') === '1') return true;
  return i === 0 || progress.done(COURSE[i - 1].id);
}

export function nextUp() {
  return COURSE.find((m) => !progress.done(m.id)) || COURSE[0];
}

export class HomeView {
  constructor({ stage, bench, hud, onOpen }) {
    Object.assign(this, { stage, bench, hud, onOpen });
  }

  open() {
    this.bench.load(null);
    this.stage.setScene(this.bench.scene);
    this.insets();
    this.onResize = () => this.insets();
    window.addEventListener('resize', this.onResize);
    this.bench.overview(1.6, { pad: 0.62 });
    this.stage.controls.autoRotate = true;
    this.stage.controls.autoRotateSpeed = 0.35;
    this.root = h('div', 'home');
    this.hud.appendChild(this.root);
    this.render();
    this.unsub = progress.onChange(() => this.render());
  }

  insets() {
    const H = window.innerHeight;
    if (document.documentElement.classList.contains('portrait')) this.stage.setInsets({ left: 0, right: 0, top: 68, bottom: Math.round(H * 0.46) + 300 });
    else this.stage.setInsets({ left: 0, right: Math.min(600, window.innerWidth * 0.5) + 32, top: 68, bottom: Math.round(H * 0.42) });
  }

  close() {
    window.removeEventListener('resize', this.onResize);
    this.unsub?.();
    this.stage.controls.autoRotate = false;
    this.root?.remove();
  }

  render() {
    const done = COURSE.filter((m) => progress.done(m.id)).length;
    const next = nextUp();
    const all = localStorage.getItem('cc-unlock-all') === '1';
    this.root.innerHTML = `
      <header class="topbar">
        <div class="topbar__left brand">${MARK}<div><div class="brand__name">CIRCUIT QUEST</div><div class="brand__sub">ATI00101 Introduction to IoT · Tinkercad lab revision</div></div></div>
        <div></div>
        <div class="topbar__right">
          <label class="unlock"><input type="checkbox" ${all ? 'checked' : ''}><span>Unlock all</span></label>
          <button class="btn btn--icon btn--ghost" data-act="sound" aria-label="${isMuted() ? 'Turn sound on' : 'Turn sound off'}">${icon(isMuted() ? 'mute' : 'sound')}</button>
        </div>
      </header>
      <section class="hero">
        ${examBadge('exam--hero')}
        <div class="hero__hi">Welcome back${user.name ? ', ' + escapeHtml(user.name) : ''}</div>
        <h1 class="hero__title">${progress.done(COURSE[0].id) ? 'Keep going.' : 'Start from zero.'}</h1>
        <p class="hero__sub">${done} of ${COURSE.length} steps complete. Next up: <b>${next.lab === 0 ? 'Start Here' : 'Lab ' + next.lab}, ${next.title}</b>.</p>
        <div class="hero__meter"><i style="width:${(done / COURSE.length) * 100}%"></i></div>
        <button class="btn btn--primary hero__go">${icon('play')}${done ? 'Continue' : 'Begin'}</button>
        <div class="hero__credit">Developed by Faisal Albusaidi</div>
      </section>
      <nav class="path panel" aria-label="Lab path">
        <div class="side__head">${icon('flag')}<span class="side__title">Lab path</span></div>
        <div class="path__body">${LABS.map((lab) => {
          const items = COURSE.map((m, i) => ({ m, i })).filter(({ m }) => m.lab === lab.n);
          const labDone = items.every(({ m }) => progress.done(m.id));
          return `<section class="plab ${labDone ? 'is-done' : ''}" style="--dc:${lab.tone}">
            <div class="plab__head"><span class="plab__n">${lab.n === 0 ? 'START' : 'LAB ' + lab.n}</span><span class="plab__title">${lab.n === 0 ? lab.title : lab.sub}</span></div>
            <ol class="plab__list">${items
              .map(({ m, i }) => {
                const open = unlocked(i);
                const isDone = progress.done(m.id);
                const cur = m.id === next.id;
                const stars = m.kind === 'mission' ? progress.stars(m.id) : null;
                return `<li><button class="pnode ${isDone ? 'is-done' : ''} ${cur ? 'is-current' : ''} ${open ? '' : 'is-locked'}" data-id="${m.id}" ${open ? '' : 'aria-disabled="true"'}>
                  <span class="pnode__dot">${isDone ? icon('check') : open ? m.task : icon('lock')}</span>
                  <span class="pnode__t"><b>${m.lab === 0 ? '' : m.lab + '.' + m.task + ' '}${m.title}</b><small>${m.kind === 'mission' ? 'Build, code, simulate, test' : m.kind === 'tour' ? '3D tour' : 'Animated lesson'}</small></span>
                  ${stars ? `<span class="pnode__s" aria-label="${stars.filter(Boolean).length} of 3 stars">${stars.map((w) => `<span class="${w ? 'is-won' : ''}">${icon('star')}</span>`).join('')}</span>` : ''}
                </button></li>`;
              })
              .join('')}</ol></section>`;
        }).join('')}</div>
      </nav>`;
    this.root.querySelector('.hero__go').onclick = () => this.onOpen(next.id);
    this.root.querySelector('[data-act=sound]').onclick = () => {
      setMuted(!isMuted());
      this.render();
    };
    this.root.querySelector('.unlock input').onchange = (e) => {
      localStorage.setItem('cc-unlock-all', e.target.checked ? '1' : '0');
      this.render();
    };
    this.root.querySelectorAll('.pnode').forEach((b) => {
      b.onclick = () => {
        if (b.classList.contains('is-locked')) {
          sfx.wrong();
          b.classList.remove('is-shake');
          void b.offsetWidth;
          b.classList.add('is-shake');
          return;
        }
        this.onOpen(b.dataset.id);
      };
    });
    this.root.querySelector('.pnode.is-current')?.scrollIntoView({ block: 'center' });
  }
}

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
