// Tiny builder for Tinkercad-style block programs, serialized in Blockly's JSON format.
// Each builder can carry a `why` note explaining the values; mission code reads it in guided mode.

let seq = 0;
const mk = (type, fields, inputs, why) => {
  const b = { type, id: 'k' + ++seq };
  if (fields) b.fields = fields;
  if (inputs) b.inputs = inputs;
  if (why) b.why = why;
  return b;
};
const val = (x) => (x && typeof x === 'object' ? x : typeof x === 'number' ? num(x) : txt(String(x)));
const wrap = (b) => ({ block: b });

export const num = (n, why) => mk('tc_number', { NUM: n }, null, why);
export const txt = (s, why) => mk('tc_text', { TEXT: s }, null, why);
export const highLow = (s, why) => mk('tc_highlow', { STATE: s }, null, why);

// Output
export const setPin = (pin, state, why) => mk('tc_set_pin', { PIN: String(pin), STATE: state }, null, why);
export const rgb = (r, g, b, color, why) => mk('tc_set_rgb', { R: String(r), G: String(g), B: String(b), COLOR: color }, null, why);
export const servo = (pin, angle, why) => mk('tc_servo', { PIN: String(pin) }, { ANGLE: wrap(val(angle)) }, why);
export const speaker = (pin, hz, why) => mk('tc_speaker', { PIN: String(pin) }, { TONE: wrap(val(hz)) }, why);
export const speakerOff = (pin, why) => mk('tc_speaker_off', { PIN: String(pin) }, null, why);
export const serial = (x, newline = true, why) => mk('tc_print_serial', { NL: newline ? 'newline' : 'none' }, { TEXT: wrap(val(x)) }, why);
export const lcdPrint = (x, why) => mk('tc_lcd_print', null, { TEXT: wrap(val(x)) }, why);
export const lcdPos = (col, row, why) => mk('tc_lcd_pos', { COL: col, ROW: row }, null, why);
export const lcdClear = (why) => mk('tc_lcd_clear', null, null, why);

// Input
export const readDigital = (pin, why) => mk('tc_read_digital', { PIN: String(pin) }, null, why);
export const readAnalog = (pin, why) => mk('tc_read_analog', { PIN: pin }, null, why);
export const ultrasonic = (trig, echo, why) => mk('tc_read_ultrasonic', { TRIG: String(trig), ECHO: String(echo), UNIT: 'cm' }, null, why);

// Control
export const wait = (n, unit = 'millisecs', why) => mk('tc_wait', { TIME: n, UNIT: unit }, null, why);
export const repeat = (n, body, why) => mk('tc_repeat', { TIMES: n }, { DO: wrap(stack(body)) }, why);
export const repeatWhile = (cond, body, why) => mk('tc_repeat_while', null, { COND: wrap(cond), ...(body.length ? { DO: wrap(stack(body)) } : {}) }, why);
export const ifThen = (cond, body, why) => mk('tc_if', null, { COND: wrap(cond), DO: wrap(stack(body)) }, why);
export const ifElse = (cond, a, b, why) => mk('tc_if_else', null, { COND: wrap(cond), DO: wrap(stack(a)), ELSE: wrap(stack(b)) }, why);

// Math
export const cmp = (a, op, b, why) => mk('tc_compare', { OP: op }, { A: wrap(val(a)), B: wrap(val(b)) }, why);
export const logic = (a, op, b, why) => mk('tc_logic', { OP: op }, { A: wrap(a), B: wrap(b) }, why);
export const arith = (a, op, b, why) => mk('tc_arith', { OP: op }, { A: wrap(val(a)), B: wrap(val(b)) }, why);

// Variables
export const setVar = (name, x, why) => mk('tc_set_var', { VAR: { id: 'v_' + name } }, { VALUE: wrap(val(x)) }, why);
export const getVar = (name, why) => mk('tc_get_var', { VAR: { id: 'v_' + name } }, null, why);

export function stack(list) {
  const items = list.filter(Boolean);
  for (let i = 0; i < items.length - 1; i++) items[i].next = { block: items[i + 1] };
  return items[0];
}

export function program(list, vars = []) {
  const first = stack(list);
  return {
    blocks: { languageVersion: 0, blocks: [{ ...first, x: 30, y: 30 }] },
    variables: vars.map((name) => ({ name, id: 'v_' + name })),
  };
}

// ---------- tree helpers ----------

// Visit every block in build order: a statement, then its value inputs, then its statement inputs, then next.
export function flatten(prog) {
  const out = [];
  const visit = (b, parentId, rel) => {
    if (!b) return;
    out.push({ id: b.id, type: b.type, parentId, rel, block: b });
    for (const [name, inp] of Object.entries(b.inputs || {})) if (inp.block && !isStatementInput(b.type, name)) visit(inp.block, b.id, name);
    for (const [name, inp] of Object.entries(b.inputs || {})) if (inp.block && isStatementInput(b.type, name)) visit(inp.block, b.id, name);
    if (b.next) visit(b.next.block, b.id, 'next');
  };
  for (const top of prog.blocks.blocks) visit(top, null, null);
  return out;
}

export function isStatementInput(type, name) {
  return name === 'DO' || name === 'ELSE';
}

// Copy of the program keeping only blocks whose id is in `keep`; `why` notes are dropped so Blockly can load it.
export function prune(prog, keep) {
  const copy = (b) => {
    if (!b || !keep.has(b.id)) return null;
    const { why, next, inputs, ...rest } = b;
    void why;
    const o = { ...rest };
    if (inputs) {
      const ins = {};
      for (const [k, v] of Object.entries(inputs)) {
        const c = copy(v.block);
        if (c) ins[k] = { block: c };
      }
      if (Object.keys(ins).length) o.inputs = ins;
    }
    if (next) {
      const n = copy(next.block);
      if (n) o.next = { block: n };
    }
    return o;
  };
  return {
    blocks: { languageVersion: 0, blocks: prog.blocks.blocks.map((b) => copy(b)).filter(Boolean) },
    variables: prog.variables,
  };
}

export function whyMap(prog) {
  const m = {};
  for (const f of flatten(prog)) if (f.block.why) m[f.id] = f.block.why;
  return m;
}
