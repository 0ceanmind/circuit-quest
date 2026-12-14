// Admin dashboard (#/admin): who visited, how often, and how far each student got.
// The password never lives in the code: the database checks it against a salted hash.
import { rpc } from '../track.js';
import { COURSE, MISSIONS, LABS } from '../missions/index.js';
import { icon } from './icons.js';
import { escapeHtml, MARK } from './home.js';

const DAY = 86400000;
const sameDay = (a, b) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
const dayKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function ago(iso) {
  const s = (Date.now() - new Date(iso)) / 1000;
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < DAY / 1000) return `${Math.floor(s / 3600)} h ago`;
  const d = Math.floor(s / 86400);
  return d === 1 ? 'yesterday' : `${d} days ago`;
}
const fmtDate = (iso) => new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

// Same rules as the student's own lab path
function summarize(v) {
  const p = v.progress || {};
  const done = COURSE.filter((c) => p[c.id]?.done || (p[c.id]?.build && p[c.id]?.code)).length;
  let stars = 0;
  let tests = 0;
  for (const m of MISSIONS) {
    const s = p[m.id] || {};
    stars += !!s.build + !!s.code + !!s.test;
    tests += !!s.test;
  }
  return { ...v, done, pct: Math.round((done / COURSE.length) * 100), stars, tests };
}

export class AdminView {
  constructor({ stage }) {
    this.stage = stage;
    this.sort = { key: 'last_seen', dir: -1 };
    this.query = '';
  }

  open() {
    this.root = document.createElement('div');
    this.root.className = 'adm';
    document.body.appendChild(this.root);
    this.stage.paused = true;
    if (this.pass) this.load();
    else this.login();
  }

  close() {
    this.stage.paused = false;
    this.root?.remove();
  }

  login(msg = '') {
    this.root.innerHTML = `
      <form class="adm__login panel">
        <div class="ob__brand">${MARK}<span>CIRCUIT QUEST</span></div>
        <h1>Admin dashboard</h1>
        <p>Restricted. Enter the admin password.</p>
        <input type="password" autocomplete="current-password" aria-label="Admin password" placeholder="Password" required>
        <div class="adm__err" role="alert">${msg}</div>
        <div class="adm__row"><a class="btn btn--ghost" href="#/home">${icon('back')}Back to the platform</a><button class="btn btn--primary" type="submit">${icon('lock')}Unlock</button></div>
      </form>`;
    const f = this.root.querySelector('form');
    const input = f.querySelector('input');
    setTimeout(() => input.focus(), 50);
    f.onsubmit = async (e) => {
      e.preventDefault();
      f.querySelector('button[type=submit]').disabled = true;
      this.pass = input.value;
      await this.load();
    };
  }

  async load() {
    let res;
    try {
      res = await rpc('admin_dashboard', { p_password: this.pass });
    } catch {
      this.pass = null;
      return this.login('Could not reach the server. Check the connection and try again.');
    }
    if (!this.root?.isConnected) return;
    if (res?.error) {
      this.pass = null;
      return this.login(res.error === 'locked' ? 'Too many wrong attempts. Wait 15 minutes, then try again.' : 'Wrong password.');
    }
    this.data = { visitors: res.visitors.map(summarize), visits: res.visits };
    this.render();
  }

  render() {
    const { visitors, visits } = this.data;
    const now = new Date();
    const totalVisits = visitors.reduce((a, v) => a + (v.visits || 0), 0);
    const today = visitors.filter((v) => sameDay(new Date(v.last_seen), now)).length;
    const avg = visitors.length ? Math.round(visitors.reduce((a, v) => a + v.pct, 0) / visitors.length) : 0;
    const tests = visitors.reduce((a, v) => a + v.tests, 0);
    this.root.innerHTML = `
      <header class="adm__top">
        <div class="adm__brand">${MARK}<div><b>Admin dashboard</b><small>Circuit Quest · ATI00101 IoT endterm revision</small></div></div>
        <div class="adm__actions">
          <span class="adm__stamp">Updated ${now.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })}</span>
          <button class="btn btn--sm" data-act="refresh">${icon('replay')}Refresh</button>
          <button class="btn btn--sm btn--ghost" data-act="lock">${icon('lock')}Lock</button>
        </div>
      </header>
      <main class="adm__main">
        <section class="adm__tiles">
          ${tile('Students', visitors.length, 'people who entered a name')}
          ${tile('Visits', totalVisits, 'sessions in total')}
          ${tile('Active today', today, 'seen since midnight')}
          ${tile('Average progress', avg + '%', `of ${COURSE.length} lab path steps`)}
          ${tile('Practice tests passed', tests, `across ${MISSIONS.length} lab tasks`)}
        </section>
        <section class="adm__card panel">
          <div class="adm__card-head"><h2>Visits per day</h2><span>Last 30 days</span></div>
          <div class="adm__chart"></div>
        </section>
        <section class="adm__card panel">
          <div class="adm__card-head"><h2>Students</h2><input class="adm__search" type="search" placeholder="Search names" aria-label="Search names" value="${escapeHtml(this.query)}"></div>
          <div class="adm__table-wrap"><table class="adm__table">
            <thead><tr>${[
              ['name', 'Name'],
              ['last_seen', 'Last seen'],
              ['visits', 'Visits'],
              ['pct', 'Progress'],
              ['stars', 'Stars'],
              ['current_step', 'Now on'],
              ['device', 'Device'],
              ['first_seen', 'First seen'],
            ]
              .map(([k, t]) => `<th><button data-sort="${k}" class="${this.sort.key === k ? 'is-on' : ''}">${t}${this.sort.key === k ? (this.sort.dir > 0 ? ' ↑' : ' ↓') : ''}</button></th>`)
              .join('')}</tr></thead>
            <tbody></tbody>
          </table></div>
        </section>
      </main>
      <aside class="adm__drawer panel" hidden></aside>`;
    this.root.querySelector('[data-act=refresh]').onclick = () => this.load();
    this.root.querySelector('[data-act=lock]').onclick = () => {
      this.pass = null;
      this.data = null;
      this.login();
    };
    this.root.querySelectorAll('[data-sort]').forEach(
      (b) =>
        (b.onclick = () => {
          const k = b.dataset.sort;
          this.sort = { key: k, dir: this.sort.key === k ? -this.sort.dir : k === 'name' || k === 'device' || k === 'current_step' ? 1 : -1 };
          this.render();
        }),
    );
    const search = this.root.querySelector('.adm__search');
    search.oninput = () => {
      this.query = search.value;
      this.rows();
    };
    this.chart(this.root.querySelector('.adm__chart'), visits);
    this.rows();
  }

  rows() {
    const q = this.query.trim().toLowerCase();
    const { key, dir } = this.sort;
    const list = this.data.visitors
      .filter((v) => !q || (v.name || '').toLowerCase().includes(q))
      .sort((a, b) => {
        const x = a[key] ?? '';
        const y = b[key] ?? '';
        return (typeof x === 'number' ? x - y : String(x).localeCompare(String(y))) * dir;
      });
    const body = this.root.querySelector('tbody');
    body.innerHTML = list.length
      ? list
          .map(
            (v) => `<tr data-id="${v.id}" tabindex="0">
          <td><b>${escapeHtml(v.name || 'No name')}</b></td>
          <td title="${fmtDate(v.last_seen)}">${ago(v.last_seen)}</td>
          <td class="num">${v.visits}</td>
          <td><div class="adm__meter"><i style="width:${v.pct}%"></i></div><span class="num">${v.pct}%</span></td>
          <td class="num">${v.stars} / ${MISSIONS.length * 3}</td>
          <td>${escapeHtml(v.current_step || '')}</td>
          <td class="adm__dim">${escapeHtml(v.device || '')}</td>
          <td class="adm__dim">${fmtDate(v.first_seen)}</td>
        </tr>`,
          )
          .join('')
      : `<tr><td colspan="8" class="adm__empty">${q ? 'No student matches that search.' : 'Nobody has visited yet. Share the link with the class.'}</td></tr>`;
    body.querySelectorAll('tr[data-id]').forEach((tr) => {
      const openIt = () => this.detail(this.data.visitors.find((v) => v.id === tr.dataset.id));
      tr.onclick = openIt;
      tr.onkeydown = (e) => e.key === 'Enter' && openIt();
    });
  }

  detail(v) {
    const d = this.root.querySelector('.adm__drawer');
    const p = v.progress || {};
    const own = this.data.visits.filter((x) => x.visitor_id === v.id);
    const labs = LABS.map((lab) => {
      const items = COURSE.filter((c) => (c.lab ?? 0) === lab.n);
      return `<div class="adm__lab"><h4 style="--tone:${lab.tone}">${lab.n ? 'Lab ' + lab.n : 'Start Here'}<small>${escapeHtml(lab.sub)}</small></h4>${items
        .map((c) => {
          const s = p[c.id] || {};
          const marks =
            c.kind === 'mission'
              ? [['Build', s.build], ['Code', s.code], ['Test', s.test]].map(([t, on]) => `<span class="adm__star ${on ? 'is-on' : ''}" title="${t}">${icon('star')}</span>`).join('')
              : `<span class="adm__tick ${s.done ? 'is-on' : ''}">${s.done ? 'Done' : 'Not yet'}</span>`;
          return `<div class="adm__item"><span>${c.kind === 'mission' ? c.id + ' ' : ''}${escapeHtml(c.title)}</span><span class="adm__marks">${marks}</span></div>`;
        })
        .join('')}</div>`;
    }).join('');
    d.innerHTML = `
      <header><div><b>${escapeHtml(v.name || 'No name')}</b><small>${escapeHtml(v.device || '')}</small></div><button class="btn btn--icon btn--ghost" aria-label="Close">${icon('back')}</button></header>
      <div class="adm__facts">
        <div><span>Progress</span><b>${v.pct}%</b></div>
        <div><span>Visits</span><b>${v.visits}</b></div>
        <div><span>Stars</span><b>${v.stars}</b></div>
        <div><span>Now on</span><b>${escapeHtml(v.current_step || 'Home')}</b></div>
      </div>
      <p class="adm__dim">First seen ${fmtDate(v.first_seen)} · last seen ${fmtDate(v.last_seen)} · ${own.length} visit${own.length === 1 ? '' : 's'} in the last 60 days</p>
      <div class="adm__labs">${labs}</div>`;
    d.hidden = false;
    requestAnimationFrame(() => d.classList.add('is-in'));
    d.querySelector('header button').onclick = () => {
      d.classList.remove('is-in');
      setTimeout(() => (d.hidden = true), 250);
    };
  }

  // One series: visits per day, thin bars with rounded tops, hover tooltip per bar
  chart(host, visits) {
    const days = [];
    const today = new Date();
    for (let i = 29; i >= 0; i--) days.push(new Date(today.getFullYear(), today.getMonth(), today.getDate() - i));
    const counts = new Map(days.map((d) => [dayKey(d), 0]));
    for (const v of visits) {
      const k = dayKey(new Date(v.at));
      if (counts.has(k)) counts.set(k, counts.get(k) + 1);
    }
    const vals = days.map((d) => counts.get(dayKey(d)));
    const max = Math.max(4, ...vals);
    const step = max <= 8 ? 2 : Math.ceil(max / 4 / 5) * 5;
    const top = Math.ceil(max / step) * step;
    const W = 960;
    const H = 220;
    const L = 36;
    const B = 28;
    const bw = (W - L) / days.length;
    const y = (n) => H - B - (n / top) * (H - B - 10);
    const grid = [];
    for (let n = 0; n <= top; n += step) grid.push(`<line x1="${L}" x2="${W}" y1="${y(n)}" y2="${y(n)}" class="adm__grid"/><text x="${L - 8}" y="${y(n) + 4}" class="adm__axis" text-anchor="end">${n}</text>`);
    const bars = vals
      .map((n, i) => {
        const x = L + i * bw + 2;
        const w = bw - 4;
        const h = Math.max(0, H - B - y(n));
        const r = Math.min(4, w / 2, h);
        const path = h > 0 ? `M${x} ${H - B} V${y(n) + r} Q${x} ${y(n)} ${x + r} ${y(n)} H${x + w - r} Q${x + w} ${y(n)} ${x + w} ${y(n) + r} V${H - B} Z` : '';
        const label = i % 5 === 4 || i === 29 ? `<text x="${x + w / 2}" y="${H - 8}" class="adm__axis" text-anchor="middle">${days[i].toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</text>` : '';
        return `<g class="adm__bar" data-i="${i}"><rect x="${L + i * bw}" y="0" width="${bw}" height="${H - B}" fill="transparent"/>${path ? `<path d="${path}"/>` : ''}${label}</g>`;
      })
      .join('');
    host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Visits per day over the last 30 days">${grid.join('')}<line x1="${L}" x2="${W}" y1="${H - B}" y2="${H - B}" class="adm__base"/>${bars}</svg><div class="adm__tip" hidden></div>
      <details class="adm__tableview"><summary>Show as a table</summary><table>${days.map((d, i) => `<tr><td>${d.toLocaleDateString()}</td><td class="num">${vals[i]}</td></tr>`).join('')}</table></details>`;
    const tip = host.querySelector('.adm__tip');
    host.querySelectorAll('.adm__bar').forEach((g) => {
      g.onpointerenter = () => {
        const i = Number(g.dataset.i);
        tip.innerHTML = `<b>${vals[i]} visit${vals[i] === 1 ? '' : 's'}</b><span>${days[i].toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' })}</span>`;
        tip.hidden = false;
        const box = g.getBoundingClientRect();
        const hb = host.getBoundingClientRect();
        tip.style.left = Math.min(hb.width - 140, Math.max(0, box.left - hb.left + box.width / 2 - 60)) + 'px';
        g.classList.add('is-hot');
      };
      g.onpointerleave = () => {
        tip.hidden = true;
        g.classList.remove('is-hot');
      };
    });
  }
}

function tile(label, value, sub) {
  return `<div class="adm__tile panel"><span>${label}</span><b>${value}</b><small>${sub}</small></div>`;
}
