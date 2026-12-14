// Reads a student's block program next to the reference and says, in plain words,
// what is most likely wrong: a missing kind of block, a wrong pin, or a wrong value.
import { flatten } from '../blocks/dsl.js';

const MISSING = {
  tc_wait: 'Your program has no "wait" block, so changes happen too fast to see. Add a wait from Control.',
  tc_read_ultrasonic: 'Your program never measures distance. Add "read ultrasonic distance sensor" from Input.',
  tc_read_digital: 'Your program never reads the input pin. Add "read digital pin" from Input.',
  tc_read_analog: 'Your program never reads the sensor on A0. Add "read analog pin" from Input.',
  tc_if_else: 'The task makes a decision with two outcomes. Use "if then else" from Control.',
  tc_if: 'The task only acts when something is true. Use "if then" from Control.',
  tc_repeat: 'Something must happen a fixed number of times. Use "repeat times" from Control.',
  tc_repeat_while: 'Wait for the button to be released with "repeat while", so one press acts only once.',
  tc_print_serial: 'Nothing is printed. Add "print to serial monitor" from Output.',
  tc_lcd_print: 'Nothing is written on the LCD. Add "print to LCD" from Output.',
  tc_lcd_pos: 'Tell the LCD where to write first with "set position on LCD".',
  tc_lcd_clear: 'Clear the LCD each time with "clear LCD", or old digits stay behind.',
  tc_speaker: 'Nothing makes the buzzer sound. Add "play speaker" from Output.',
  tc_speaker_off: 'The buzzer is never switched off. Add "turn off speaker" in the safe case.',
  tc_servo: 'The servo never moves. Add "rotate servo" from Output.',
  tc_set_rgb: 'The RGB LED is never set. Add "set RGB LED" from Output.',
  tc_logic: 'You need two conditions joined with "or" (for example: too small OR too big).',
  tc_arith: 'The value needs a calculation. Use the maths block (+, -, x, /) from Math.',
  tc_set_pin: 'No output pin is switched. Add "set pin" from Output.',
};

function pinsOf(flat) {
  const pins = new Set();
  for (const { block: b } of flat) {
    const f = b.fields || {};
    if (['tc_set_pin', 'tc_read_digital', 'tc_servo', 'tc_speaker', 'tc_speaker_off'].includes(b.type)) pins.add(String(f.PIN));
    if (b.type === 'tc_read_analog') pins.add(String(f.PIN));
    if (b.type === 'tc_read_ultrasonic') pins.add(String(f.TRIG)).add(String(f.ECHO));
    if (b.type === 'tc_set_rgb') [f.R, f.G, f.B].forEach((p) => pins.add(String(p)));
  }
  return pins;
}

function valuesOf(flat) {
  const waits = new Set(), compares = new Set(), angles = new Set();
  const byId = new Map(flat.map((f) => [f.id, f]));
  for (const { block: b, parentId, rel } of flat) {
    const f = b.fields || {};
    if (b.type === 'tc_wait') waits.add(f.UNIT === 'secs' ? Number(f.TIME) * 1000 : Number(f.TIME));
    if (b.type === 'tc_number') {
      const parent = byId.get(parentId)?.block;
      if (parent?.type === 'tc_compare') compares.add(Number(f.NUM));
      if (parent?.type === 'tc_servo') angles.add(Number(f.NUM));
      void rel;
    }
  }
  return { waits, compares, angles };
}

const count = (flat) => flat.reduce((m, f) => m.set(f.type, (m.get(f.type) || 0) + 1), new Map());

export function blockHints(mission, student) {
  const ref = flatten(mission.blocks);
  const stu = student?.blocks?.blocks?.length ? flatten(student) : [];
  if (!stu.length) return ['Your workspace is empty. Start with the first thing the task does, for example "set pin" or "read" a sensor.'];
  const out = [];
  const rc = count(ref), sc = count(stu);
  for (const t of Object.keys(MISSING)) if (rc.get(t) && !sc.get(t)) out.push(MISSING[t]);

  const rp = pinsOf(ref), sp = pinsOf(stu);
  const wrong = [...sp].filter((p) => !rp.has(p));
  const missingPins = [...rp].filter((p) => !sp.has(p));
  if (wrong.length) {
    const should = missingPins.length ? ` The circuit uses ${missingPins.map((p) => 'pin ' + p).join(', ')}.` : '';
    out.push(`Your blocks use ${wrong.map((p) => 'pin ' + p).join(', ')}, but nothing in this circuit is wired there.${should}`);
  } else if (missingPins.length && !out.length) {
    out.push(`Your blocks never use ${missingPins.map((p) => 'pin ' + p).join(', ')}, which is wired in the circuit.`);
  }

  const rv = valuesOf(ref), sv = valuesOf(stu);
  const missWait = [...rv.waits].filter((v) => !sv.waits.has(v));
  if (missWait.length && sc.get('tc_wait')) out.push(`Check your wait times: the lab uses ${missWait.map((v) => v + ' ms').join(', ')}.`);
  const missCmp = [...rv.compares].filter((v) => !sv.compares.has(v));
  if (missCmp.length && (sc.get('tc_compare') || 0) > 0) out.push(`Check the number you compare with: the lab uses ${missCmp.join(' and ')}.`);
  const missAng = [...rv.angles].filter((v) => !sv.angles.has(v));
  if (missAng.length && sc.get('tc_servo')) out.push(`Check the servo angles: the task uses ${missAng.join(' and ')} degrees.`);
  return out.slice(0, 3);
}
