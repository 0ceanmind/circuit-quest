// Practice-test checker: runs the student's blocks and the reference blocks under the same
// inputs, samples the outputs over time and reports the first meaningful difference.
import { createBoard } from '../runtime.js';
import { runBlocks } from './interp.js';

const STEP = 20;

function snapshot(board, pins) {
  return {
    pins: pins.map((p) => board.out[p] || 0),
    pwm: pins.map((p) => board.pwm[p] || 0),
    tone: board.tone.freq > 0 ? 1 : 0,
    servo: Math.round(board.servo.angle),
    lcd: board.lcd.rows.map((r) => r.trimEnd()),
  };
}

async function trace(prog, io, env, pins, ms) {
  const board = createBoard();
  board.io = { digital: {}, analog: {}, echo: {}, ...io };
  board.env = { ...env };
  const segs = [];
  const ctrl = new AbortController();
  let guard = 0;
  const sleep = async (dur) => {
    segs.push({ t0: board.time - dur, t1: board.time, s: snapshot(board, pins) });
    if (board.time > ms || ++guard > 20000) ctrl.abort();
  };
  let error = null;
  try {
    await runBlocks(prog, board, { sleep, signal: ctrl.signal, until: ms + 1 });
  } catch (e) {
    error = e;
  }
  const at = (t) => {
    for (const s of segs) if (t >= s.t0 && t < s.t1) return s.s;
    return segs.at(-1)?.s || snapshot(board, pins);
  };
  return { at, serial: new Set(board.serial.map((l) => l.trim()).filter(Boolean)), lcd: board.lcd.rows.map((r) => r.trimEnd()), error, ran: segs.length };
}

// mission: { blocks, io, checks: [{ env, label }], parts }, student: Blockly JSON
export async function checkProgram(mission, student, { ms = 4000 } = {}) {
  const pins = [...new Set(mission.parts.flatMap((p) => (typeof p.drive === 'object' ? Object.values(p.drive) : p.drive != null ? [p.drive] : [])))];
  const name = (p) => {
    const part = mission.parts.find((x) => x.drive === p || (typeof x.drive === 'object' && Object.values(x.drive).includes(p)));
    return part ? `pin ${p} (${part.label || part.type})` : `pin ${p}`;
  };
  if (!student?.blocks?.blocks?.length) return { ok: false, results: [{ ok: false, msg: 'Your workspace is empty. Drag blocks in to build the program.' }] };
  const results = [];
  for (const c of mission.checks) {
    const ref = await trace(mission.blocks, mission.io, c.env, pins, ms);
    const you = await trace(student, mission.io, c.env, pins, ms);
    let msg = null;
    if (you.error) msg = 'Your program stopped with an error.';
    for (let t = 200; !msg && t < ms; t += STEP) {
      const A = ref.at(t), B = you.at(t);
      for (let i = 0; i < pins.length && !msg; i++) {
        if (A.pins[i] !== B.pins[i]) {
          // tolerate a short timing offset near an edge
          const near = [t - 60, t + 60].some((tt) => ref.at(tt).pins[i] === B.pins[i]);
          if (!near) msg = `${name(pins[i])} should be ${A.pins[i] ? 'ON (HIGH)' : 'OFF (LOW)'} at ${(t / 1000).toFixed(1)} s, but yours is ${B.pins[i] ? 'ON' : 'OFF'}.`;
        } else if (Math.abs(A.pwm[i] - B.pwm[i]) > 20 && A.pins[i]) {
          const near = [t - 60, t + 60].some((tt) => Math.abs(ref.at(tt).pwm[i] - B.pwm[i]) <= 20);
          if (!near) msg = `${name(pins[i])} has the wrong brightness or colour at ${(t / 1000).toFixed(1)} s.`;
        }
      }
      if (!msg && A.tone !== B.tone && ![t - 60, t + 60].some((tt) => ref.at(tt).tone === B.tone)) msg = `The buzzer should be ${A.tone ? 'sounding' : 'silent'} at ${(t / 1000).toFixed(1)} s.`;
      if (!msg && Math.abs(A.servo - B.servo) > 5) msg = `The servo should point to ${A.servo} degrees, yours is at ${B.servo}.`;
    }
    if (!msg) {
      for (let r = 0; r < 2 && !msg; r++) if (ref.lcd[r] !== you.lcd[r]) msg = `LCD row ${r + 1} should show "${ref.lcd[r]}" but shows "${you.lcd[r] || '(empty)'}".`;
    }
    if (!msg && ref.serial.size) {
      for (const line of ref.serial) if (!you.serial.has(line)) { msg = `The Serial Monitor should print "${line}".`; break; }
    }
    results.push({ ok: !msg, label: c.label, msg: msg || 'Matches the expected behaviour.' });
  }
  return { ok: results.every((r) => r.ok), results };
}
