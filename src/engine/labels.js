// HTML callouts pinned to 3D points. Only a few at a time; they are pushed apart so they never overlap.
export class Labels {
  constructor(stage, host) {
    this.stage = stage;
    this.layer = document.createElement('div');
    this.layer.className = 'callouts';
    host.appendChild(this.layer);
    this.items = [];
    stage.onFrame(() => this.place());
  }

  set(list) {
    this.clear();
    for (const it of list) {
      const el = document.createElement('div');
      el.className = 'callout' + (it.tone ? ' callout--' + it.tone : '');
      el.innerHTML = `<span class="callout__dot"></span><span class="callout__text">${it.text}</span>`;
      this.layer.appendChild(el);
      requestAnimationFrame(() => el.classList.add('is-in'));
      this.items.push({ el, point: it.point, side: it.side || 'right', w: 0, h: 0 });
    }
  }

  clear() {
    for (const it of this.items) it.el.remove();
    this.items = [];
  }

  place() {
    if (!this.items.length) return;
    const boxes = [];
    for (const it of this.items) {
      const p = this.stage.project(typeof it.point === 'function' ? it.point() : it.point);
      if (!it.w) {
        it.w = it.el.offsetWidth;
        it.h = it.el.offsetHeight;
      }
      const dir = it.side === 'left' ? -1 : 1;
      let x = p.x + dir * 22 + (dir < 0 ? -it.w : 0);
      let y = p.y - it.h / 2 - 26;
      boxes.push({ it, x, y, ax: p.x, ay: p.y, hidden: p.behind });
    }
    boxes.sort((a, b) => a.y - b.y);
    for (let pass = 0; pass < 4; pass++) {
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          const A = boxes[i], B = boxes[j];
          const overlapX = A.x < B.x + B.it.w + 6 && B.x < A.x + A.it.w + 6;
          const overlapY = A.y < B.y + B.it.h + 6 && B.y < A.y + A.it.h + 6;
          if (overlapX && overlapY) B.y = A.y + A.it.h + 8;
        }
      }
    }
    for (const b of boxes) {
      b.it.el.style.transform = `translate(${b.x}px, ${b.y}px)`;
      b.it.el.style.setProperty('--ax', `${b.ax - b.x}px`);
      b.it.el.style.setProperty('--ay', `${b.ay - b.y}px`);
      b.it.el.style.visibility = b.hidden ? 'hidden' : 'visible';
    }
  }
}
