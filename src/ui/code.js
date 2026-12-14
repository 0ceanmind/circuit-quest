const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const RX = /(\/\/.*$)|("(?:[^"\\]|\\.)*")|(#include\s*<[^>]+>)|\b(\d+(?:\.\d+)?)\b|\b(void|int|long|float|const|if|else|for|while|return|char|HIGH|LOW|INPUT|OUTPUT)\b|\b(Servo|LiquidCrystal|Serial)\b|\b([a-zA-Z_]\w*)(?=\s*\()/g;

export function highlight(line) {
  let out = '';
  let last = 0;
  line.replace(RX, (m, com, str, pp, num, kw, ty, fn, idx) => {
    out += esc(line.slice(last, idx));
    const cls = com ? 'com' : str ? 'str' : pp ? 'pp' : num ? 'num' : kw ? 'kw' : ty ? 'ty' : 'fn';
    out += `<span class="tk-${cls}">${esc(m)}</span>`;
    last = idx + m.length;
    return m;
  });
  return out + esc(line.slice(last));
}

export class CodeView {
  constructor(code) {
    this.el = document.createElement('pre');
    this.el.className = 'code';
    this.el.setAttribute('aria-label', 'Arduino sketch');
    this.lines = code.split('\n').map((src, i) => {
      const d = document.createElement('div');
      d.className = 'code__line';
      d.innerHTML = `<span class="code__ln">${i + 1}</span><span>${highlight(src) || ' '}</span>`;
      this.el.appendChild(d);
      return d;
    });
    this.run = -1;
  }

  typeIn(ms = 22) {
    this.lines.forEach((l, i) => {
      l.classList.add('is-typing');
      setTimeout(() => l.classList.remove('is-typing'), 80 + i * ms);
    });
  }

  focus(nums) {
    this.lines.forEach((l, i) => l.classList.toggle('is-hl', nums.includes(i + 1)));
    this.el.classList.toggle('is-focus', nums.length > 0);
    if (nums.length) this.scrollTo(Math.min(...nums));
  }

  setRun(n) {
    if (n === this.run) return;
    if (this.run > 0) this.lines[this.run - 1]?.classList.remove('is-run');
    this.run = n;
    if (n > 0) {
      this.lines[n - 1]?.classList.add('is-run');
      this.scrollTo(n, true);
    }
  }

  scrollTo(n, soft) {
    const line = this.lines[n - 1];
    if (!line) return;
    const top = line.offsetTop - this.el.clientHeight * 0.35;
    if (soft && Math.abs(this.el.scrollTop - top) < this.el.clientHeight * 0.3) return;
    this.el.scrollTo({ top, behavior: soft ? 'auto' : 'smooth' });
  }
}
