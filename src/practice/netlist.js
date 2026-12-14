// Electrical comparison of a student's circuit with the reference circuit.
// Works on connectivity (which pins share a node), so any correct layout passes.
import { parseHole, partHoles } from '../engine/layout.js';
import { CATALOG, fmtOhms } from '../missions/catalog.js';

// Which pins of a part can swap without changing the circuit
const SYMMETRIC = new Set(['resistor', 'ldr', 'fsr', 'flex']);

export const kindOf = (def) => `${def.type}|${def.ohms || ''}|${def.color || ''}`;

// node key for a terminal reference
function nodeOf(ref) {
  const [kind, a, b] = ref.split(':');
  if (kind === 'uno') return 'U:' + (a.startsWith('GND') ? 'GND' : a);
  if (kind === 'part') return `P:${a}:${b}`;
  const h = parseHole(a);
  if (h.rail) return 'R:' + h.key;
  return `S:${h.col}:${'abcde'.includes(h.key) ? 'L' : 'H'}`;
}

class UF {
  constructor() {
    this.p = new Map();
  }
  find(x) {
    if (!this.p.has(x)) this.p.set(x, x);
    let r = x;
    while (this.p.get(r) !== r) r = this.p.get(r);
    this.p.set(x, r);
    return r;
  }
  union(a, b) {
    this.p.set(this.find(a), this.find(b));
  }
}

// circuit: { parts: [{ id, def, shift }], wires: [{ from, to }] }
// Returns a list of nets; each net is a Set of labels: 'U:13', 'U:5V', 'U:GND' or `${partId}:${pin}`.
export function buildNets(circuit) {
  const uf = new UF();
  const labelNode = new Map();
  for (const { id, def, shift = 0 } of circuit.parts) {
    const at = def.at || {};
    for (const [pin, v] of Object.entries(at)) {
      if (typeof v !== 'string') continue;
      const h = parseHole(v);
      const ref = 'bb:' + h.key + (h.col + shift);
      labelNode.set(`${id}:${pin}`, nodeOf(ref));
    }
    if (def.type === 'button') {
      // lower legs are the switched pair; each leg is in its own column
      const legs = at.legs.map((r) => {
        const h = parseHole(r);
        return 'bb:' + h.key + (h.col + shift);
      });
      labelNode.set(`${id}:in`, nodeOf(legs[0]));
      labelNode.set(`${id}:out`, nodeOf(legs[1]));
    }
    if (!def.at) for (const pin of offBoardPins(def)) labelNode.set(`${id}:${pin}`, `P:${id}:${pin}`);
  }
  for (const w of circuit.wires) uf.union(nodeOf(w.from), nodeOf(w.to));
  // 5V and GND have several pins on the Uno; treat each as one node
  const nets = new Map();
  const add = (label, node) => {
    const r = uf.find(node);
    if (!nets.has(r)) nets.set(r, new Set());
    nets.get(r).add(label);
  };
  for (const [label, node] of labelNode) add(label, node);
  for (const u of ['U:5V', 'U:GND', 'U:A0', 'U:A4', 'U:A5', ...Array.from({ length: 14 }, (_, i) => 'U:' + i)]) add(u, u);
  return [...nets.values()].filter((s) => s.size > 1 || [...s].some((l) => !l.startsWith('U:')));
}

function offBoardPins(def) {
  if (def.type === 'servo') return ['gnd', 'pwr', 'sig'];
  if (def.type === 'lcd') return ['gnd', 'vcc', 'sda', 'scl'];
  return [];
}

// Rename part labels through a mapping (student id -> reference id) and optional pin swaps
function rename(nets, map, swaps) {
  return nets.map((s) => {
    const out = new Set();
    for (const l of s) {
      if (l.startsWith('U:')) {
        out.add(l);
        continue;
      }
      const [id, pin] = l.split(':');
      const rid = map.get(id) || id;
      let p = pin;
      if (swaps.has(rid)) p = pin === 'a' ? 'b' : pin === 'b' ? 'a' : pin;
      out.add(`${rid}:${p}`);
    }
    return out;
  });
}

const key = (s) => [...s].sort().join(',');

function permutations(arr) {
  if (arr.length <= 1) return [arr];
  const out = [];
  arr.forEach((x, i) => {
    for (const p of permutations([...arr.slice(0, i), ...arr.slice(i + 1)])) out.push([x, ...p]);
  });
  return out;
}

// Compare: reference circuit vs student circuit. Returns { ok, issues: [...] }
export function compareCircuits(ref, student) {
  const issues = [];
  const refNets = buildNets(ref);
  // group reference parts by kind, and assign student parts of the same kind
  const byKind = new Map();
  for (const p of ref.parts) {
    const k = kindOf(p.def);
    if (!byKind.has(k)) byKind.set(k, { ref: [], stu: [] });
    byKind.get(k).ref.push(p.id);
  }
  for (const p of student.parts) {
    const k = kindOf(p.def);
    if (!byKind.has(k)) {
      issues.push({ type: 'extra', part: p.id, text: `This task does not use the ${nameOfDef(p.def)}. Remove it.` });
      continue;
    }
    byKind.get(k).stu.push(p.id);
  }
  for (const [, g] of byKind) {
    if (g.stu.length < g.ref.length) {
      const def = ref.parts.find((p) => p.id === g.ref[0]).def;
      issues.push({ type: 'missing', part: g.ref[g.stu.length], text: `You still need ${g.ref.length - g.stu.length === 1 ? 'a' : g.ref.length - g.stu.length} ${nameOfDef(def)}${g.ref.length - g.stu.length > 1 ? 's' : ''}.` });
    }
  }
  const stuNets = buildNets(student);
  // short circuit check before anything else
  for (const s of stuNets) {
    if (s.has('U:5V') && s.has('U:GND')) issues.unshift({ type: 'short', labels: ['U:5V', 'U:GND'], text: 'Short circuit: 5V is wired straight to GND. Find the wire that joins the + and - sides and remove it.' });
  }
  // try every mapping of identical parts and every flip of symmetric parts; keep the best
  const groups = [...byKind.values()].filter((g) => g.stu.length);
  let best = null;
  const tryMap = (map) => {
    const symIds = ref.parts.filter((p) => SYMMETRIC.has(p.def.type)).map((p) => p.id);
    const n = Math.min(symIds.length, 8);
    for (let mask = 0; mask < 1 << n; mask++) {
      const swaps = new Set(symIds.filter((_, i) => mask & (1 << i)));
      const mapped = rename(stuNets, map, swaps);
      const have = new Set(mapped.map(key));
      const score = refNets.filter((r) => have.has(key(r))).length;
      if (!best || score > best.score) best = { score, mapped, map };
      if (score === refNets.length) return true;
    }
    return false;
  };
  const assign = (gi, map) => {
    if (gi === groups.length) return tryMap(map);
    const g = groups[gi];
    for (const perm of permutations(g.ref).slice(0, 120)) {
      const m = new Map(map);
      g.stu.forEach((sid, i) => perm[i] && m.set(sid, perm[i]));
      if (assign(gi + 1, m)) return true;
    }
    return false;
  };
  assign(0, new Map());
  const mapped = best ? best.mapped : stuNets;
  // connection issues, in the order the reference was built
  const placed = new Set(student.parts.map((p) => (best?.map.get(p.id)) || p.id));
  for (const r of refNets) {
    const labels = [...r].filter((l) => l.startsWith('U:') || placed.has(l.split(':')[0]));
    if (labels.length < 2) continue;
    const homes = labels.map((l) => mapped.findIndex((s) => s.has(l)));
    for (let i = 1; i < labels.length; i++) {
      if (homes[i] === -1 || homes[0] === -1 || homes[i] !== homes[0]) {
        issues.push({ type: 'open', labels: [labels[0], labels[i]], text: `${describe(labels[0], ref)} should connect to ${describe(labels[i], ref)}.` });
        break;
      }
    }
  }
  for (const s of mapped) {
    const refIdx = [...s].map((l) => refNets.findIndex((r) => r.has(l))).filter((i) => i >= 0);
    const distinct = [...new Set(refIdx)];
    if (distinct.length > 1) {
      const a = [...refNets[distinct[0]]][0], b = [...refNets[distinct[1]]][0];
      const la = [...s].find((l) => refNets[distinct[0]].has(l)), lb = [...s].find((l) => refNets[distinct[1]].has(l));
      issues.push({ type: 'joined', labels: [la || a, lb || b], text: `${describe(la || a, ref)} and ${describe(lb || b, ref)} are joined, but they must stay separate. Check for a wire or leg in the wrong column.` });
    }
  }
  const order = { short: 0, extra: 1, missing: 2, joined: 3, open: 4 };
  issues.sort((x, y) => order[x.type] - order[y.type]);
  return { ok: issues.length === 0, issues, map: best?.map || new Map() };
}

function nameOfDef(def) {
  if (def.type === 'resistor') return `${fmtOhms(def.ohms)} resistor`;
  if (def.type === 'led') return `${def.color} LED`;
  return CATALOG[def.type]?.name || def.type;
}

const PIN_WORDS = { a: 'long leg (anode)', k: 'short leg (cathode)', p: '+ leg', n: '- leg', in: 'left leg', out: 'right leg' };

export function describe(label, ref) {
  if (label.startsWith('U:')) {
    const p = label.slice(2);
    if (p === '5V') return 'Uno 5V';
    if (p === 'GND') return 'Uno GND';
    return /^A\d$/.test(p) ? 'Uno pin ' + p : 'Uno pin ' + p;
  }
  const [id, pin] = label.split(':');
  const def = ref.parts.find((p) => p.id === id)?.def;
  if (!def) return label;
  const name = def.label || nameOfDef(def);
  if (def.type === 'resistor') return `the ${fmtOhms(def.ohms)} resistor`;
  if (def.type === 'led') return `the ${name} ${PIN_WORDS[pin] || pin}`;
  const pinName = CATALOG[def.type]?.pins?.[pin] || PIN_WORDS[pin] || pin.toUpperCase();
  return `the ${name} ${pinName}`;
}

// Reference circuit from mission data
export function referenceCircuit(m) {
  return { parts: m.parts.map((def) => ({ id: def.id, def, shift: 0 })), wires: m.wires.map((w) => ({ from: w.from, to: w.to })) };
}

export { partHoles };
