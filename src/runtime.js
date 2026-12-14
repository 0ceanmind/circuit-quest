// A small Arduino-like runtime. Each mission's sketch is transcribed into JS
// against this API, with a.L('marker') calls that point at the C++ line.

export class Abort extends Error {}

const LCD_COLS = 16;
const blankRow = () => ' '.repeat(LCD_COLS);

export function createBoard() {
  return {
    mode: {},
    out: {},
    pwm: {},
    serial: [],
    serialPartial: '',
    serialVersion: 0,
    lcd: { rows: [blankRow(), blankRow()], col: 0, row: 0, on: false, version: 0 },
    servo: { attached: false, pin: null, angle: 0 },
    tone: { pin: null, freq: 0 },
    time: 0,
    line: -1,
    env: {},
    io: { digital: {}, analog: {}, echo: {} },
    reads: {},
  };
}

// Float marker so print() shows two decimals like Arduino does for float values.
export const F = (x) => ({ f: x });

function fmt(x) {
  if (x && typeof x === 'object' && 'f' in x) return Number(x.f).toFixed(2);
  if (typeof x === 'number') return Number.isInteger(x) ? String(x) : x.toFixed(2);
  return String(x);
}

function lcdWrite(lcd, text) {
  for (const ch of text) {
    if (lcd.col >= LCD_COLS) break; // characters past column 16 are clipped
    const row = lcd.rows[lcd.row];
    lcd.rows[lcd.row] = row.slice(0, lcd.col) + ch + row.slice(lcd.col + 1);
    lcd.col++;
  }
  lcd.version++;
}

export function makeApi(board, ctl) {
  const lines = ctl.lines || {};
  const check = () => {
    if (ctl.signal && ctl.signal.aborted) throw new Abort();
  };
  const emitSerial = (text, newline) => {
    board.serialPartial += text;
    if (newline) {
      board.serial.push(board.serialPartial);
      board.serialPartial = '';
      if (board.serial.length > 200) board.serial.splice(0, board.serial.length - 200);
    }
    board.serialVersion++;
  };

  const api = {
    HIGH: 1,
    LOW: 0,
    INPUT: 'INPUT',
    OUTPUT: 'OUTPUT',
    A0: 'A0',
    A1: 'A1',
    F,
    L(name) {
      check();
      const n = typeof name === 'number' ? name : lines[name];
      board.line = n ?? -1;
      if (ctl.onLine) ctl.onLine(board.line);
    },
    pinMode(p, m) {
      board.mode[p] = m;
    },
    digitalWrite(p, v) {
      board.out[p] = v ? 1 : 0;
      board.pwm[p] = v ? 255 : 0;
    },
    analogWrite(p, v) {
      const val = Math.max(0, Math.min(255, Math.round(v)));
      board.pwm[p] = val;
      board.out[p] = val > 0 ? 1 : 0;
    },
    digitalRead(p) {
      const f = board.io.digital[p];
      const v = f ? (f(board.env) ? 1 : 0) : 0;
      board.reads['D' + p] = v;
      return v;
    },
    analogRead(p) {
      const f = board.io.analog[p];
      const v = f ? Math.max(0, Math.min(1023, Math.round(f(board.env)))) : 0;
      board.reads[p] = v;
      return v;
    },
    pulseIn(p) {
      const f = board.io.echo[p];
      const cm = f ? f(board.env) : 0;
      // speed of sound 0.034 cm/us, rounded up so the sketch's int maths gives back the exact cm
      return Math.ceil((cm * 2) / 0.034);
    },
    delayMicroseconds(us) {
      board.time += us / 1000;
    },
    async delay(ms) {
      check();
      board.time += ms;
      await ctl.sleep(ms, false, ctl.signal);
      check();
    },
    millis() {
      return Math.floor(board.time);
    },
    Serial: {
      begin() {},
      print(x) {
        emitSerial(fmt(x), false);
      },
      println(x = '') {
        emitSerial(fmt(x), true);
      },
    },
    lcd: {
      begin() {
        board.lcd.on = true;
        board.lcd.version++;
      },
      clear() {
        board.lcd.rows = [blankRow(), blankRow()];
        board.lcd.col = 0;
        board.lcd.row = 0;
        board.lcd.version++;
      },
      setCursor(c, r) {
        board.lcd.col = Math.max(0, Math.min(LCD_COLS, c));
        board.lcd.row = Math.max(0, Math.min(1, r));
      },
      print(x) {
        lcdWrite(board.lcd, fmt(x));
      },
      write(ch) {
        lcdWrite(board.lcd, typeof ch === 'number' ? String.fromCharCode(ch) : String(ch));
      },
    },
    servo: {
      attach(p) {
        board.servo.attached = true;
        board.servo.pin = p;
      },
      write(angle) {
        board.servo.angle = Math.max(0, Math.min(180, angle));
      },
    },
    tone(p, freq) {
      board.tone = { pin: p, freq };
    },
    noTone() {
      board.tone = { pin: null, freq: 0 };
    },
  };
  return api;
}

export function realSleep(speed = 1) {
  return (ms, isYield, signal) =>
    new Promise((resolve) => {
      const wait = isYield ? ms : ms / speed();
      const id = setTimeout(done, wait);
      function done() {
        if (signal) signal.removeEventListener('abort', done);
        clearTimeout(id);
        resolve();
      }
      if (signal) signal.addEventListener('abort', done, { once: true });
    });
}

export async function runSketch(sketch, board, opts = {}) {
  const ctl = {
    sleep: opts.sleep || realSleep(() => 1),
    onLine: opts.onLine,
    signal: opts.signal,
    lines: opts.lines,
  };
  const a = makeApi(board, ctl);
  try {
    await sketch.setup(a);
    let n = 0;
    while (!(opts.maxLoops && n >= opts.maxLoops)) {
      const t0 = board.time;
      await sketch.loop(a);
      n++;
      if (board.time === t0) {
        // loop() without delay(): yield a frame so the page never freezes
        board.time += 16;
        await ctl.sleep(16, true, ctl.signal);
        if (ctl.signal && ctl.signal.aborted) throw new Abort();
      }
    }
  } catch (e) {
    if (!(e instanceof Abort)) throw e;
  }
  return a;
}

// Code with "@@marker" tags at line ends: returns clean code and marker -> line map.
export function parseCode(src) {
  const lines = {};
  const out = src
    .replace(/^\n/, '')
    .split('\n')
    .map((line, i) => {
      const m = line.match(/\s*@@([\w-]+)\s*$/);
      if (m) {
        lines[m[1]] = i + 1;
        return line.slice(0, m.index);
      }
      return line;
    });
  return { code: out.join('\n'), lines };
}
