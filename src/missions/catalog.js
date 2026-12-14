// Part knowledge used by Loadout, labels and reports.
export const CATALOG = {
  uno: { name: 'Arduino Uno', role: 'Runs the sketch. Each pin can output 5 V (HIGH) or 0 V (LOW), or read a sensor.' },
  breadboard: { name: 'Breadboard', role: 'Columns of 5 holes are joined inside. The long rails carry 5 V and GND.' },
  wire: { name: 'Jumper wires', role: 'Carry signals and power between the board and the parts.' },
  led: { name: 'LED', role: 'Lights when current flows from the long leg (anode) to the short leg (cathode).', pins: { a: 'Anode +', k: 'Cathode -' } },
  resistor: { name: 'Resistor', role: 'Limits current. Colour bands give its value.', pins: { a: 'Lead', b: 'Lead' } },
  button: { name: 'Push button', role: 'Joins its two lower legs only while it is pressed.', pins: {} },
  buzzer: { name: 'Piezo buzzer', role: 'Vibrates and makes sound when the pin plays a tone.', pins: { p: 'Positive +', n: 'Negative -' } },
  pir: { name: 'PIR motion sensor', role: 'Senses moving body heat and sets its signal pin HIGH.', pins: { sig: 'Signal', pwr: 'Power 5V', gnd: 'Ground' } },
  ultrasonic: { name: 'Ultrasonic sensor HC-SR04', role: 'TRIG fires a sound ping, ECHO stays HIGH until the echo returns.', pins: { vcc: 'VCC', trig: 'TRIG', echo: 'ECHO', gnd: 'GND' } },
  servo: { name: 'Micro servo', role: 'Turns its arm to the angle you write, from 0 to 180 degrees.', pins: { gnd: 'GND brown', pwr: '5V red', sig: 'Signal orange' } },
  gas: { name: 'Gas sensor', role: 'A heated film whose resistance drops in gas or smoke, so A0 rises.', pins: { a1: 'A1', h1: 'H1 heater', a2: 'A2', b1: 'B1 output', h2: 'H2 heater', b2: 'B2' } },
  rgbLed: { name: 'RGB LED (common cathode)', role: 'Red, green and blue LEDs in one dome that share one ground leg.', pins: { r: 'Red', k: 'Cathode -', b: 'Blue', g: 'Green' } },
  lcd: { name: 'LCD 16 x 2 (I2C)', role: 'Two rows of 16 characters. Its I2C backpack needs only 4 wires: GND, VCC, SDA and SCL.', pins: { gnd: 'GND', vcc: 'VCC', sda: 'SDA', scl: 'SCL' } },
  pot: { name: 'Potentiometer', role: 'A turnable divider. Its wiper sets the LCD contrast on V0.', pins: { t1: 'Terminal 1', w: 'Wiper', t2: 'Terminal 2' } },
  tmp36: { name: 'TMP36 temperature sensor', role: 'Outputs 0.5 V at 0 °C and adds 10 mV per degree.', pins: { vs: '+Vs', out: 'Vout', gnd: 'GND' } },
  ldr: { name: 'Photoresistor (LDR)', role: 'Its resistance falls as light gets brighter.', pins: { a: 'Lead', b: 'Lead' } },
  fsr: { name: 'Force sensor (FSR)', role: 'Its resistance falls as you press harder on the pad.', pins: { a: 'Lead', b: 'Lead' } },
  flex: { name: 'Flex sensor', role: 'Its resistance rises as the strip bends.', pins: { a: 'Lead', b: 'Lead' } },
};

export function partName(def) {
  if (def.name) return def.name;
  const base = CATALOG[def.type]?.name || def.type;
  if (def.type === 'resistor') return `${fmtOhms(def.ohms)} resistor`;
  if (def.type === 'led' && def.color) return `${cap(def.color)} LED`;
  return base;
}

export const fmtOhms = (o) => (o >= 1000 ? `${o / 1000} kΩ` : `${o} Ω`);
const cap = (s) => s[0].toUpperCase() + s.slice(1);

export function endpointLabel(ref, mission) {
  const [kind, a, b] = ref.split(':');
  if (kind === 'uno') {
    if (a === '5V') return 'Uno 5V';
    if (a.startsWith('GND')) return 'Uno GND';
    if (/^A\d$/.test(a)) return 'Uno ' + a;
    return 'Pin ' + a;
  }
  if (kind === 'bb') {
    if (a[0] === '+') return '+ rail';
    if (a[0] === '-') return '- rail';
    return a[0].toUpperCase() + a.slice(1);
  }
  if (kind === 'part') {
    const def = mission?.parts.find((p) => p.id === a);
    return `${def ? partName(def) : a} ${CATALOG[def?.type]?.pins?.[b] || b}`;
  }
  return ref;
}
