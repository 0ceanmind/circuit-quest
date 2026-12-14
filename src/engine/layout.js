// World layout in centimetres. Breadboard centred on the origin, Arduino Uno to its left.
export const P = 0.254; // 0.1 inch pitch
export const COLS = 60;
export const BB = {
  x0: -((COLS - 1) / 2) * P,
  top: 0.85,
  width: COLS * P + 1.1,
  depth: 5.6,
};
export const ROWS = { a: 1.397, b: 1.143, c: 0.889, d: 0.635, e: 0.381, f: -0.381, g: -0.635, h: -0.889, i: -1.143, j: -1.397 };
export const RAILS = { '-b': 2.032, '+b': 2.286, '-t': -2.032, '+t': -2.286 };

export const colX = (c) => BB.x0 + (c - 1) * P;

// "e12", "+b3", "-t40"
export function parseHole(ref) {
  const m = ref.match(/^([+-][bt]|[a-j])(\d+)$/);
  if (!m) throw new Error('Bad hole ' + ref);
  const key = m[1];
  const col = Number(m[2]);
  const z = key.length === 2 ? RAILS[key] : ROWS[key];
  return { key, col, x: colX(col), z, rail: key.length === 2 };
}

export const UNO = {
  w: 6.858,
  d: 5.334,
  cx: BB.x0 - 0.55 - 1.55 - 3.429,
  cz: 0,
  pcbY: 0.36,
  headerH: 0.86,
};

// Uno pin positions in inches from the board's left edge (USB side) and near edge.
const IN = 2.54;
const digital = { SCL: 0.84, SDA: 0.94, AREF: 1.04, GND3: 1.14, 13: 1.24, 12: 1.34, 11: 1.44, 10: 1.54, 9: 1.64, 8: 1.74, 7: 1.9, 6: 2.0, 5: 2.1, 4: 2.2, 3: 2.3, 2: 2.4, 1: 2.5, 0: 2.6 };
const power = { IOREF: 1.14, RESET: 1.24, '3V3': 1.34, '5V': 1.44, GND1: 1.54, GND2: 1.64, VIN: 1.74, A0: 2.04, A1: 2.14, A2: 2.24, A3: 2.34, A4: 2.44, A5: 2.54 };

export const UNO_PINS = {};
for (const [k, v] of Object.entries(digital)) UNO_PINS[k] = { x: v, y: 2.0, edge: 'far' };
for (const [k, v] of Object.entries(power)) UNO_PINS[k] = { x: v, y: 0.1, edge: 'near' };

export function unoPin(name) {
  const p = UNO_PINS[name];
  if (!p) throw new Error('Bad Uno pin ' + name);
  return {
    x: UNO.cx - UNO.w / 2 + p.x * IN,
    z: UNO.cz + UNO.d / 2 - p.y * IN,
    y: UNO.pcbY + UNO.headerH,
    edge: p.edge,
  };
}

export const UNO_LABELS = {
  SCL: 'SCL', SDA: 'SDA', AREF: 'AREF', GND3: 'GND', '5V': '5V', '3V3': '3.3V', GND1: 'GND', GND2: 'GND', VIN: 'Vin', IOREF: 'IOREF', RESET: 'RESET',
};
const PWM = new Set(['3', '5', '6', '9', '10', '11']);
export const unoLabel = (n) => UNO_LABELS[n] || (PWM.has(String(n)) ? '~' + n : String(n));

export function partHoles(def) {
  if (!def.at) return [];
  const out = [];
  for (const v of Object.values(def.at)) {
    if (Array.isArray(v)) out.push(...v);
    else if (typeof v === 'string') out.push(v);
  }
  if (def.type === 'lcd') {
    const m = def.at.first.match(/^([a-j])(\d+)$/);
    out.length = 0;
    for (let i = 0; i < 16; i++) out.push(m[1] + (Number(m[2]) + i));
  }
  return out;
}
