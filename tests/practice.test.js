import { describe, it, expect } from 'vitest';
import { MISSIONS, getMission } from '../src/missions/index.js';
import { compareCircuits, referenceCircuit } from '../src/practice/netlist.js';
import { blockHints } from '../src/practice/hints.js';
import { program, setPin, wait } from '../src/blocks/dsl.js';

const shiftRef = (ref, k) => {
  const sh = (r) => {
    const [kind, a] = r.split(':');
    if (kind !== 'bb') return r;
    const m = a.match(/^([+-][bt]|[a-j])(\d+)$/);
    let c = Number(m[2]) + k;
    if (m[1].length === 2 && c % 6 === 0) c += 0; // rails: any hole on the rail is the same node
    return `bb:${m[1]}${c}`;
  };
  return { parts: ref.parts.map((p) => ({ ...p, shift: p.def.at ? k : 0 })), wires: ref.wires.map((w) => ({ from: sh(w.from), to: sh(w.to) })) };
};

describe('circuit checker', () => {
  for (const m of MISSIONS) {
    it(`${m.id} reference matches itself`, () => {
      const ref = referenceCircuit(m);
      const r = compareCircuits(ref, ref);
      expect(r.ok, JSON.stringify(r.issues)).toBe(true);
    });
  }

  it('accepts the same circuit moved along the breadboard', () => {
    const ref = referenceCircuit(getMission('1-1'));
    expect(compareCircuits(ref, shiftRef(ref, 3)).ok).toBe(true);
  });

  it('finds a missing wire and names the pins', () => {
    const ref = referenceCircuit(getMission('1-1'));
    const stu = { parts: ref.parts, wires: ref.wires.filter((w) => w.from !== 'uno:13') };
    const r = compareCircuits(ref, stu);
    expect(r.ok).toBe(false);
    expect(r.issues[0].type).toBe('open');
    expect(r.issues[0].text).toMatch(/pin 13|resistor/i);
  });

  it('finds a missing part', () => {
    const ref = referenceCircuit(getMission('1-1'));
    const stu = { parts: ref.parts.filter((p) => p.def.type !== 'led'), wires: ref.wires };
    const r = compareCircuits(ref, stu);
    expect(r.issues[0].type).toBe('missing');
    expect(r.issues[0].text).toMatch(/LED/);
  });

  it('flags a short circuit first', () => {
    const ref = referenceCircuit(getMission('1-1'));
    const stu = { parts: ref.parts, wires: [...ref.wires, { from: 'bb:+b5', to: 'bb:-b5' }] };
    expect(compareCircuits(ref, stu).issues[0].type).toBe('short');
  });

  it('accepts identical resistors in swapped roles (1-2)', () => {
    const m = getMission('1-2');
    const ref = referenceCircuit(m);
    const ids = ref.parts.filter((p) => p.def.type === 'resistor').map((p) => p.id);
    const swap = { [ids[0]]: ids[1], [ids[1]]: ids[0] };
    const stu = { parts: ref.parts.map((p) => ({ ...p, id: swap[p.id] || p.id })), wires: ref.wires };
    expect(compareCircuits(ref, stu).ok).toBe(true);
  });
});

describe('block hints', () => {
  it('spots a wrong timing value', () => {
    const m = getMission('1-1');
    const h = blockHints(m, program([setPin(13, 'HIGH'), wait(1000), setPin(13, 'LOW'), wait(1500)]));
    expect(h.some((x) => /500/.test(x))).toBe(true);
  });
  it('spots a wrong pin', () => {
    const m = getMission('1-1');
    const h = blockHints(m, program([setPin(12, 'HIGH'), wait(500), setPin(12, 'LOW'), wait(1500)]));
    expect(h.some((x) => /pin 13/.test(x))).toBe(true);
  });
  it('says nothing about a correct program', () => {
    const m = getMission('2-3');
    expect(blockHints(m, m.blocks)).toEqual([]);
  });
});
