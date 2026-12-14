import { partName, endpointLabel, fmtOhms, CATALOG } from '../missions/catalog.js';
import { highlight } from './code.js';
import { WIRE_HEX } from '../engine/bench.js';
import { partHoles } from '../engine/layout.js';

const hex = (n) => '#' + n.toString(16).padStart(6, '0');

export function componentRows(m) {
  const rows = [['Arduino Uno', '', 1], ['Breadboard (full size)', '', 1]];
  const map = new Map();
  for (const p of m.parts) {
    const name = p.type === 'resistor' ? 'Resistor' : partName(p);
    const value = p.type === 'resistor' ? fmtOhms(p.ohms) : '';
    const key = name + value;
    map.set(key, map.has(key) ? { ...map.get(key), n: map.get(key).n + 1 } : { name, value, n: 1 });
  }
  for (const v of map.values()) rows.push([v.name, v.value, v.n]);
  rows.push(['Jumper wires', '', m.wires.length]);
  return rows;
}

function placement(p) {
  const holes = partHoles(p).map((h) => h[0].toUpperCase() + h.slice(1));
  if (p.type === 'servo') return 'On the desk, own leads';
  if (p.type === 'lcd') return 'Behind the breadboard, wired by its 4 pins';
  const names = CATALOG[p.type]?.pins || {};
  const keys = Object.keys(p.at || {});
  if (p.type === 'button') return holes.join(', ');
  return keys.map((k, i) => (names[k] && names[k] !== 'Lead' ? `${names[k]} ${holes[i]}` : holes[i])).join(', ');
}

export function buildReport(m, snapshot, blocksSvg = '') {
  const comps = componentRows(m)
    .map(([n, v, q]) => `<tr><td>${n}</td><td>${v}</td><td>${q}</td></tr>`)
    .join('');
  const places = m.parts.map((p) => `<tr><td>${partName(p)}</td><td>${placement(p)}</td></tr>`).join('');
  const wires = m.wires
    .map((w) => `<tr><td>${endpointLabel(w.from, m)}</td><td>${endpointLabel(w.to, m)}</td><td><span class="swatch" style="background:${hex(WIRE_HEX[w.color] ?? 0xff8a24)}"></span>${w.color}</td></tr>`)
    .join('');
  const code = m.code.split('\n').map(highlight).join('\n');
  return `
  <article class="report panel" aria-label="Lab report">
    <div class="report__code">ATI00101 · LAB ${m.lab} · TASK ${m.task}</div>
    <h1>${m.title}</h1>
    <section><h2>Aim</h2><p>${m.objective}</p></section>
    <section><h2>Components</h2><table><thead><tr><th>Component</th><th>Value</th><th>Qty</th></tr></thead><tbody>${comps}</tbody></table></section>
    <section><h2>Circuit</h2><img src="${snapshot}" alt="3D view of the finished circuit for ${m.title}" /></section>
    <section><h2>Part placement</h2><table><thead><tr><th>Part</th><th>Breadboard position</th></tr></thead><tbody>${places}</tbody></table></section>
    <section><h2>Connections</h2><table><thead><tr><th>From</th><th>To</th><th>Wire</th></tr></thead><tbody>${wires}</tbody></table></section>
    <section><h2>Code blocks</h2><div class="report__blocks">${blocksSvg}</div></section>
    <section><h2>Arduino code (Text view)</h2><pre>${code}</pre></section>
    <section><h2>Expected output</h2><p>${m.report.expected}</p></section>
    <section><h2>Conclusion</h2><p>${m.report.conclusion}</p></section>
  </article>`;
}
