import { describe, it, expect } from 'vitest';
import { createBoard, runSketch } from '../src/runtime.js';
import { runBlocks } from '../src/blocks/interp.js';
import { checkProgram } from '../src/blocks/check.js';
import { flatten, prune, program, setPin, wait } from '../src/blocks/dsl.js';
import { MISSIONS, getMission, COURSE } from '../src/missions/index.js';
import { parseHole, partHoles, UNO_PINS } from '../src/engine/layout.js';

const KNOWN = new Set(['tc_set_pin', 'tc_set_rgb', 'tc_servo', 'tc_speaker', 'tc_speaker_off', 'tc_print_serial', 'tc_lcd_print', 'tc_lcd_pos', 'tc_lcd_clear', 'tc_read_digital', 'tc_read_analog', 'tc_read_ultrasonic', 'tc_wait', 'tc_repeat', 'tc_repeat_while', 'tc_if', 'tc_if_else', 'tc_compare', 'tc_logic', 'tc_arith', 'tc_number', 'tc_text', 'tc_highlow', 'tc_set_var', 'tc_get_var']);

async function run(m, env, loops = 3) {
  const board = createBoard();
  board.io = { digital: {}, analog: {}, echo: {}, ...m.io };
  board.env = env;
  const ctrl = new AbortController();
  let waits = 0;
  const sleep = async () => {
    if (++waits > 3000) ctrl.abort();
  };
  await runBlocks(m.blocks, board, { sleep, maxLoops: loops, signal: ctrl.signal });
  return board;
}

describe('runtime', () => {
  it('clips LCD text at 16 columns', async () => {
    const board = createBoard();
    await runSketch(
      { setup: async (a) => { a.lcd.begin(16, 2); a.lcd.print('12345678901234567890'); }, loop: async (a) => a.delay(1) },
      board,
      { sleep: async () => {}, maxLoops: 1 }
    );
    expect(board.lcd.rows[0]).toBe('1234567890123456');
  });

  it('stops block programs when aborted', async () => {
    const ctrl = new AbortController();
    const board = createBoard();
    let n = 0;
    await runBlocks(program([setPin(13, 'HIGH'), wait(10)]), board, { sleep: async () => { if (++n === 5) ctrl.abort(); }, signal: ctrl.signal });
    expect(n).toBe(5);
  });
});

describe('course', () => {
  it('has 5 lessons and 18 lab tasks in order', () => {
    expect(COURSE.filter((m) => m.kind === 'mission').map((m) => m.id)).toEqual(['1-1', '1-2', '1-3', '1-4', '1-5', '2-1', '2-2', '2-3', '3-1', '3-2', '3-3', '4-1', '4-2', '4-3', '4-4', '5-1', '5-2', '5-3']);
    expect(COURSE.filter((m) => m.lab === 0).length).toBe(5);
  });

  for (const m of MISSIONS) {
    describe(m.id + ' ' + m.title, () => {
      it('wires point at real holes, pins and parts', () => {
        const partIds = new Set(m.parts.map((p) => p.id));
        for (const w of m.wires) {
          for (const ref of [w.from, w.to]) {
            const [kind, a, b] = ref.split(':');
            if (kind === 'uno') expect(UNO_PINS[a], `${w.id} ${ref}`).toBeTruthy();
            else if (kind === 'bb') {
              const h = parseHole(a);
              if (h.rail) expect(h.col % 6, `${w.id} rail hole ${a}`).not.toBe(0);
            } else if (kind === 'part') {
              expect(partIds.has(a), ref).toBe(true);
              expect(['gnd', 'pwr', 'sig', 'vcc', 'sda', 'scl']).toContain(b);
            } else throw new Error('bad ref ' + ref);
          }
        }
      });

      it('never puts two leads in one hole', () => {
        const used = new Map();
        const take = (h, who) => {
          if (used.has(h)) throw new Error(`${m.id}: hole ${h} used by ${used.get(h)} and ${who}`);
          used.set(h, who);
        };
        for (const p of m.parts) for (const h of partHoles(p)) take(h, p.id);
        for (const w of m.wires) for (const ref of [w.from, w.to]) if (ref.startsWith('bb:')) take(ref.slice(3), w.id);
      });

      it('every part and wire is built by a step or prebuilt', () => {
        const covered = new Set(m.prebuilt);
        for (const s of m.steps) {
          if (s.part) covered.add(s.part);
          for (const w of s.wires || []) covered.add(w);
          for (const x of s.show || []) covered.add(x);
        }
        for (const p of m.parts) expect(covered.has(p.id), `${m.id} part ${p.id}`).toBe(true);
        for (const w of m.wires) expect(covered.has(w.id), `${m.id} wire ${w.id}`).toBe(true);
      });

      it('uses only known blocks with unique ids', () => {
        const flat = flatten(m.blocks);
        for (const f of flat) expect(KNOWN.has(f.type), f.type).toBe(true);
        expect(new Set(flat.map((f) => f.id)).size).toBe(flat.length);
        const pruned = prune(m.blocks, new Set(flat.map((f) => f.id)));
        expect(JSON.stringify(pruned)).not.toContain('"why"');
      });

      it('runs under every check scenario', async () => {
        for (const c of m.checks) await run(m, c.env);
      });

      it('passes its own practice check', async () => {
        const res = await checkProgram(m, m.blocks, { ms: 2500 });
        expect(res.ok, JSON.stringify(res.results)).toBe(true);
      });
    });
  }
});

describe('task rules from the lab sheets', () => {
  it('1-1 blinks 500 ON and 1500 OFF', async () => {
    const board = createBoard();
    const log = [];
    await runBlocks(getMission('1-1').blocks, board, { sleep: async (ms) => log.push([board.out[13], ms]), maxLoops: 1 });
    expect(log).toEqual([[1, 500], [0, 1500]]);
  });

  it('1-2 never lights two LEDs at once', async () => {
    const board = createBoard();
    const seen = [];
    await runBlocks(getMission('1-2').blocks, board, { sleep: async (ms) => seen.push({ on: [9, 10, 11].filter((p) => board.out[p]), ms }), maxLoops: 1 });
    expect(seen).toEqual([{ on: [9], ms: 300 }, { on: [10], ms: 600 }, { on: [11], ms: 900 }]);
  });

  it('1-3 runs 11, 10, 9 for 1 s each', async () => {
    const board = createBoard();
    const seen = [];
    await runBlocks(getMission('1-3').blocks, board, { sleep: async (ms) => seen.push([[9, 10, 11].filter((p) => board.out[p]), ms]), maxLoops: 1 });
    expect(seen).toEqual([[[11], 1000], [[10], 1000], [[9], 1000]]);
  });

  it('1-5 blinks exactly three times per press', async () => {
    const m = getMission('1-5');
    const board = createBoard();
    board.io = { digital: { 2: (e) => e.button } };
    board.env = { button: true };
    let highs = 0, prev = 0;
    await runBlocks(m.blocks, board, {
      sleep: async () => {
        if (board.out[13] && !prev) highs++;
        prev = board.out[13];
        if (highs === 3 && !board.out[13]) board.env.button = false;
      },
      maxLoops: 6,
    });
    expect(highs).toBe(3);
  });

  it('2-3 rejects 332 cm and keeps green off', async () => {
    const b = await run(getMission('2-3'), { distance: 332 });
    expect([b.out[6], b.out[7]]).toEqual([0, 0]);
    expect(b.serial).toContain('Invalid reading');
  });

  it('2-3 green over 30 cm, red at 30 cm', async () => {
    const m = getMission('2-3');
    let b = await run(m, { distance: 31 });
    expect([b.out[6], b.out[7]]).toEqual([1, 0]);
    b = await run(m, { distance: 30 });
    expect([b.out[6], b.out[7]]).toEqual([0, 1]);
  });

  it('2-2 LED on under 20 cm only, prints the distance', async () => {
    const m = getMission('2-2');
    expect((await run(m, { distance: 19 })).out[13]).toBe(1);
    const b = await run(m, { distance: 20 });
    expect(b.out[13]).toBe(0);
    expect(b.serial.at(-1)).toBe('Distance: 20 cm');
  });

  it('3-2 alarm above 410 only', async () => {
    const m = getMission('3-2');
    let b = await run(m, { gas: (411 - 85) / 850 });
    expect(b.out[13]).toBe(1);
    expect(b.tone.freq).toBeGreaterThan(0);
    b = await run(m, { gas: (410 - 85) / 850 });
    expect(b.out[13]).toBe(0);
    expect(b.tone.freq).toBe(0);
  });

  it('3-3 mixes yellow and purple', async () => {
    const board = createBoard();
    const colors = [];
    await runBlocks(getMission('3-3').blocks, board, { sleep: async () => colors.push([board.pwm[9], board.pwm[10], board.pwm[11]]), maxLoops: 1 });
    expect(colors).toEqual([[255, 0, 0], [0, 255, 0], [0, 0, 255], [255, 255, 0], [128, 0, 128]]);
  });

  it('4-3 LCD messages and buzzer follow 490', async () => {
    const m = getMission('4-3');
    let b = await run(m, { gas: (491 - 85) / 850 });
    expect(b.lcd.rows[0]).toBe('Gas Detected!   ');
    expect(b.tone.freq).toBeGreaterThan(0);
    b = await run(m, { gas: (490 - 85) / 850 });
    expect(b.lcd.rows[0]).toBe('Gas Not Detected');
    expect(b.tone.freq).toBe(0);
  });

  it('4-4 shows temperature with a degree sign', async () => {
    const b = await run(getMission('4-4'), { temp: 25 });
    expect(b.lcd.rows[0]).toMatch(/^Temp: 24\.\d\d°C/);
  });

  it('5-1 bright means LIGHT OFF, dark means LIGHT ON', async () => {
    const m = getMission('5-1');
    expect((await run(m, { light: 0.9 })).lcd.rows[0].trim()).toBe('LIGHT OFF');
    expect((await run(m, { light: 0.1 })).lcd.rows[0].trim()).toBe('LIGHT ON');
  });

  it('practice checker catches a wrong program', async () => {
    const m = getMission('1-1');
    const wrong = program([setPin(13, 'HIGH'), wait(1000), setPin(13, 'LOW'), wait(1000)]);
    const res = await checkProgram(m, wrong, { ms: 3000 });
    expect(res.ok).toBe(false);
    expect(res.results[0].msg).toMatch(/pin 13/);
  });
});
