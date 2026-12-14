// Runs a Tinkercad-style block program (Blockly JSON) on the Arduino runtime, forever, like Tinkercad does.
import { makeApi, realSleep, Abort } from '../runtime.js';

export const COLORS = {
  red: [255, 0, 0],
  green: [0, 255, 0],
  blue: [0, 0, 255],
  yellow: [255, 255, 0],
  purple: [128, 0, 128],
  white: [255, 255, 255],
  off: [0, 0, 0],
};

const num = (v) => (typeof v === 'number' ? v : typeof v === 'boolean' ? (v ? 1 : 0) : Number(v) || 0);

function topStacks(prog) {
  const tops = (prog?.blocks?.blocks || []).slice();
  tops.sort((a, b) => (a.y || 0) - (b.y || 0));
  return tops;
}

export function makeRunner(prog, board, ctl) {
  const a = makeApi(board, ctl);
  const vars = {};
  const lcdReady = { on: false };
  const varName = (f) => (f && (f.id || f.name)) || 'x';
  const lcd = () => {
    if (!lcdReady.on) {
      a.lcd.begin(16, 2);
      lcdReady.on = true;
    }
    return a.lcd;
  };

  async function ev(b) {
    if (!b) return 0;
    const f = b.fields || {};
    const I = (name) => b.inputs?.[name]?.block;
    switch (b.type) {
      case 'tc_number':
        return Number(f.NUM);
      case 'tc_text':
        return String(f.TEXT ?? '');
      case 'tc_highlow':
        return f.STATE === 'HIGH' ? 1 : 0;
      case 'tc_read_digital': {
        const p = Number(f.PIN);
        a.pinMode(p, a.INPUT);
        return a.digitalRead(p);
      }
      case 'tc_read_analog':
        return a.analogRead(f.PIN);
      case 'tc_read_ultrasonic': {
        const t = Number(f.TRIG), e = Number(f.ECHO);
        a.pinMode(t, a.OUTPUT);
        a.digitalWrite(t, 0);
        a.delayMicroseconds(2);
        a.digitalWrite(t, 1);
        a.delayMicroseconds(10);
        a.digitalWrite(t, 0);
        a.pinMode(e, a.INPUT);
        const us = a.pulseIn(e, 1);
        const cm = Math.trunc((us * 0.034) / 2);
        return f.UNIT === 'inch' ? Math.trunc(cm / 2.54) : cm;
      }
      case 'tc_compare': {
        const x = await ev(I('A')), y = await ev(I('B'));
        const X = typeof x === 'string' || typeof y === 'string' ? x : num(x);
        const Y = typeof x === 'string' || typeof y === 'string' ? y : num(y);
        switch (f.OP) {
          case 'EQ': return X == Y; // eslint-disable-line eqeqeq
          case 'NEQ': return X != Y; // eslint-disable-line eqeqeq
          case 'LT': return X < Y;
          case 'LTE': return X <= Y;
          case 'GT': return X > Y;
          case 'GTE': return X >= Y;
        }
        return false;
      }
      case 'tc_logic': {
        const x = await ev(I('A'));
        if (f.OP === 'AND') return !!x && !!(await ev(I('B')));
        return !!x || !!(await ev(I('B')));
      }
      case 'tc_arith': {
        const x = num(await ev(I('A'))), y = num(await ev(I('B')));
        switch (f.OP) {
          case 'ADD': return x + y;
          case 'MINUS': return x - y;
          case 'MULTIPLY': return x * y;
          case 'DIVIDE': return y === 0 ? 0 : x / y;
        }
        return 0;
      }
      case 'tc_get_var':
        return vars[varName(f.VAR)] ?? 0;
    }
    return 0;
  }

  async function run(b) {
    while (b) {
      await exec(b);
      b = b.next?.block;
    }
  }

  async function exec(b) {
    ctl.onBlock?.(b.id);
    if (ctl.signal?.aborted) throw new Abort();
    const f = b.fields || {};
    const I = (name) => b.inputs?.[name]?.block;
    switch (b.type) {
      case 'tc_set_pin': {
        const p = Number(f.PIN);
        a.pinMode(p, a.OUTPUT);
        a.digitalWrite(p, f.STATE === 'HIGH' ? 1 : 0);
        break;
      }
      case 'tc_set_rgb': {
        const c = COLORS[f.COLOR] || COLORS.off;
        [f.R, f.G, f.B].forEach((p, i) => {
          a.pinMode(Number(p), a.OUTPUT);
          a.analogWrite(Number(p), c[i]);
        });
        break;
      }
      case 'tc_servo': {
        if (!board.servo.attached) a.servo.attach(Number(f.PIN));
        a.servo.write(num(await ev(I('ANGLE'))));
        break;
      }
      case 'tc_speaker':
        a.tone(Number(f.PIN), num(await ev(I('TONE'))));
        break;
      case 'tc_speaker_off':
        a.noTone(Number(f.PIN));
        break;
      case 'tc_print_serial': {
        const v = await ev(I('TEXT'));
        if (f.NL === 'none') a.Serial.print(v);
        else a.Serial.println(v);
        break;
      }
      case 'tc_lcd_print':
        lcd().print(await ev(I('TEXT')));
        break;
      case 'tc_lcd_pos':
        lcd().setCursor(Number(f.COL), Number(f.ROW));
        break;
      case 'tc_lcd_clear':
        lcd().clear();
        break;
      case 'tc_wait':
        await a.delay(f.UNIT === 'secs' ? Number(f.TIME) * 1000 : Number(f.TIME));
        break;
      case 'tc_repeat':
        for (let i = 0; i < Number(f.TIMES); i++) await run(I('DO'));
        break;
      case 'tc_repeat_while': {
        let guard = 0;
        while (await ev(I('COND'))) {
          await run(I('DO'));
          // an empty "repeat while" still has to let time pass in the simulator
          a.delayMicroseconds(0);
          await a.delay(10);
          if (++guard > 1e6) break;
        }
        break;
      }
      case 'tc_if':
        if (await ev(I('COND'))) await run(I('DO'));
        break;
      case 'tc_if_else':
        if (await ev(I('COND'))) await run(I('DO'));
        else await run(I('ELSE'));
        break;
      case 'tc_set_var':
        vars[varName(f.VAR)] = await ev(I('VALUE'));
        break;
      default:
        break;
    }
  }

  return {
    api: a,
    async loopOnce() {
      for (const top of topStacks(prog)) await run(top);
    },
  };
}

// Run forever (until aborted), like Tinkercad's simulation. Same contract as runtime.runSketch.
export async function runBlocks(prog, board, opts = {}) {
  const ctl = { sleep: opts.sleep || realSleep(() => 1), signal: opts.signal, onBlock: opts.onBlock, lines: {} };
  const r = makeRunner(prog, board, ctl);
  try {
    let n = 0;
    while (!(opts.maxLoops && n >= opts.maxLoops)) {
      const t0 = board.time;
      await r.loopOnce();
      n++;
      if (board.time === t0) {
        board.time += 16;
        await ctl.sleep(16, true, ctl.signal);
        if (ctl.signal?.aborted) throw new Abort();
      }
      if (opts.until && board.time >= opts.until) break;
    }
  } catch (e) {
    if (!(e instanceof Abort)) throw e;
  }
}
