// Source viewer: a "paper" excerpt of the original document slides in and a highlighter
// sweeps across the exact words the platform relies on.
import { cite } from './sources.js';
import { icon } from '../ui/icons.js';
import { sfx } from '../audio.js';

const esc = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function markLine(line, marks) {
  if (!marks?.length) return esc(line);
  const re = new RegExp(marks.slice().sort((a, b) => b.length - a.length).map(reEsc).join('|'), 'g');
  let out = '';
  let last = 0;
  for (const m of line.matchAll(re)) {
    out += esc(line.slice(last, m.index)) + `<mark class="src-mark">${esc(m[0])}</mark>`;
    last = m.index + m[0].length;
  }
  return out + esc(line.slice(last));
}

let open = null;

export function openSource(refOrCite) {
  const c = typeof refOrCite === 'string' ? cite(refOrCite) : refOrCite;
  if (!c) return;
  open?.close();
  const root = document.createElement('div');
  root.className = 'src';
  root.setAttribute('role', 'dialog');
  root.setAttribute('aria-modal', 'true');
  root.setAttribute('aria-label', `Source: ${c.title}`);
  const lines = c.lines
    .map((l) => {
      const bullet = l.startsWith('• ');
      return `<p class="src-line${bullet ? ' src-line--li' : ''}">${markLine(bullet ? l.slice(2) : l, c.marks)}</p>`;
    })
    .join('');
  const link = c.url
    ? `<a class="btn btn--sm btn--primary" href="${c.url}" target="_blank" rel="noopener noreferrer">${icon('next')}Open the original</a>`
    : `<span class="src__local">${icon('report')}From your course lab sheet</span>`;
  root.innerHTML = `
    <div class="src__card panel">
      <header class="src__head">
        <span class="src__kind">${esc(c.kind)}</span>
        <div class="src__titles"><b>${esc(c.title)}</b><small>${esc(c.publisher)}</small></div>
        <button class="btn btn--icon btn--ghost src__close" aria-label="Close">${icon('back')}</button>
      </header>
      <div class="src__desk">
        <article class="src__paper">
          <div class="src__where">${esc(c.where || '')}</div>
          ${c.heading ? `<h4 class="src__heading">${esc(c.heading)}</h4>` : ''}
          ${lines}
        </article>
      </div>
      <footer class="src__foot"><span class="src__legend"><i></i>Highlighted: what this lesson uses</span>${link}</footer>
    </div>`;
  document.body.appendChild(root);
  const marks = [...root.querySelectorAll('.src-mark')];
  requestAnimationFrame(() => {
    root.classList.add('is-in');
    marks.forEach((m, i) => setTimeout(() => m.classList.add('is-on'), 520 + i * 380));
  });
  sfx.open();
  const close = () => {
    if (open !== api) return;
    open = null;
    window.removeEventListener('keydown', onKey, true);
    root.classList.remove('is-in');
    sfx.close();
    setTimeout(() => root.remove(), 260);
  };
  const onKey = (e) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close();
    }
  };
  window.addEventListener('keydown', onKey, true);
  root.querySelector('.src__close').onclick = close;
  root.addEventListener('pointerdown', (e) => e.target === root && close());
  const api = { close };
  open = api;
  return api;
}

// A small "Source" chip that opens the viewer
export function sourceButton(refOrCite, label) {
  const c = typeof refOrCite === 'string' ? cite(refOrCite) : refOrCite;
  if (!c) return null;
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'src-pill';
  b.innerHTML = `${icon('report')}<span>Source</span><b>${esc(label || c.short || c.title)}</b>`;
  b.onclick = (e) => {
    e.stopPropagation();
    openSource(c);
  };
  return b;
}
