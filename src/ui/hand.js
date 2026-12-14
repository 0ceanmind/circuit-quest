// An animated hand that shows the player what to do: drag a part, draw a wire, click a block.
import gsap from 'gsap';

const POINT = 'M22 4c3 0 5 2 5 5v17c1-1 3-2 5-1 2 1 3 3 3 4 1-1 3-2 5-1 2 1 3 3 3 5 1-1 3-1 4 0 2 1 3 3 3 5v12c0 8-6 14-14 14h-6c-5 0-9-2-12-6l-9-12c-1-2-1-5 1-6 2-2 5-1 7 1l4 4V9c0-3 2-5 5-5z';
const GRAB = 'M14 24c0-3 2-5 5-5 2 0 4 1 5 3 1-2 3-3 5-3 2 0 4 1 5 3 1-1 3-2 5-2 3 0 5 2 5 5v16c0 8-6 14-14 14h-6c-6 0-10-3-12-8l-3-9c-1-3 0-6 3-7l2-1z';
const HOT = { x: 22, y: 5 };

export class Hand {
  constructor(host) {
    this.el = document.createElement('div');
    this.el.className = 'hand';
    this.el.setAttribute('aria-hidden', 'true');
    this.el.innerHTML = `
      <span class="hand__ripple"></span>
      <svg viewBox="0 0 64 64" width="58" height="58">
        <path class="hand__shape hand__point" d="${POINT}"/>
        <path class="hand__shape hand__grab" d="${GRAB}"/>
        <path class="hand__cuff" d="M17 58h20"/>
      </svg>
      <div class="hand__carry"></div>`;
    host.appendChild(this.el);
    this.pos = { x: -100, y: -100, s: 1, o: 0 };
    this.carry = this.el.querySelector('.hand__carry');
    this.token = 0;
    this.apply();
  }

  apply() {
    const { x, y, s, o } = this.pos;
    this.el.style.transform = `translate(${x - HOT.x}px, ${y - HOT.y}px) scale(${s})`;
    this.el.style.opacity = o;
  }

  tween(to, duration, ease = 'power2.inOut') {
    return new Promise((res) => gsap.to(this.pos, { ...to, duration, ease, onUpdate: () => this.apply(), onComplete: res, overwrite: 'auto' }));
  }

  grab(on) {
    this.el.classList.toggle('is-grab', on);
  }

  async click() {
    const r = this.el.querySelector('.hand__ripple');
    r.classList.remove('is-on');
    void r.offsetWidth;
    r.classList.add('is-on');
    await this.tween({ s: 0.86 }, 0.12, 'power1.out');
    await this.tween({ s: 1 }, 0.16, 'power1.out');
  }

  stop() {
    this.token++;
    gsap.killTweensOf(this.pos);
    this.grab(false);
    this.carry.innerHTML = '';
    this.carry.classList.remove('is-on');
    this.tween({ o: 0 }, 0.25);
  }

  // Repeat a demo until stop(): seq(alive) is an async function
  loop(seq, pause = 1.1) {
    this.stop();
    const me = ++this.token;
    const alive = () => me === this.token;
    (async () => {
      await new Promise((r) => setTimeout(r, 350));
      while (alive()) {
        try {
          await seq(alive);
        } catch (e) {
          console.error(e);
          return;
        }
        if (!alive()) return;
        await this.tween({ o: 0 }, 0.3);
        await new Promise((r) => setTimeout(r, pause * 1000));
      }
    })();
  }

  // Drag something from one screen point to another. from()/to() return {x,y} (recomputed live).
  demoDrag(from, to, { carryHTML = '' } = {}) {
    this.loop(async (alive) => {
      const a = from();
      if (!a) return;
      this.pos.x = a.x + 60;
      this.pos.y = a.y + 50;
      this.apply();
      await this.tween({ o: 1, x: a.x, y: a.y }, 0.6);
      if (!alive()) return;
      await this.click();
      this.grab(true);
      this.carry.innerHTML = carryHTML;
      this.carry.classList.toggle('is-on', !!carryHTML);
      const b = to();
      if (!b) return;
      await this.tween({ x: b.x, y: b.y }, 1.3, 'power2.inOut');
      if (!alive()) return;
      this.carry.classList.remove('is-on');
      this.grab(false);
      await this.click();
      await new Promise((r) => setTimeout(r, 500));
    });
  }

  // Click a terminal, travel along a path, click the other terminal.
  demoPath(points) {
    this.loop(async (alive) => {
      const pts = points();
      if (!pts || pts.length < 2) return;
      this.pos.x = pts[0].x + 50;
      this.pos.y = pts[0].y + 60;
      this.apply();
      await this.tween({ o: 1, x: pts[0].x, y: pts[0].y }, 0.55);
      if (!alive()) return;
      await this.click();
      for (let i = 1; i < pts.length; i++) {
        if (!alive()) return;
        await this.tween({ x: pts[i].x, y: pts[i].y }, 1.2 / (pts.length - 1), 'none');
      }
      if (!alive()) return;
      await this.click();
      await new Promise((r) => setTimeout(r, 500));
    });
  }

  // Point at and tap one spot (a button, a block, a sensor).
  demoTap(point) {
    this.loop(async (alive) => {
      const a = point();
      if (!a) return;
      this.pos.x = a.x + 40;
      this.pos.y = a.y + 50;
      this.apply();
      await this.tween({ o: 1, x: a.x, y: a.y }, 0.5);
      if (!alive()) return;
      await this.click();
      await new Promise((r) => setTimeout(r, 600));
      if (!alive()) return;
      await this.click();
    }, 1.4);
  }
}
