import { combine, rails, ledUnit, buzzerUnit, LCD_INCLUDE } from './kit.js';
import { withLcdKit } from './lab4.js';
import { program, setPin, wait, ifElse, cmp, readAnalog, setVar, getVar, speaker, speakerOff, serial, lcdPrint, lcdPos } from '../blocks/dsl.js';

const ldrSensor = combine(
  {
    parts: [
      { id: 'ldr', type: 'ldr', label: 'photoresistor', at: { a: 'e14', b: 'e16' } },
      { id: 'ldrR', type: 'resistor', ohms: 10000, at: { a: 'b16', b: 'b20' }, role: 'Lower half of the divider: turns light into a voltage on A0.' },
    ],
    wires: [
      { id: 'ldrV', from: 'bb:a14', to: 'bb:+b14', color: 'red' },
      { id: 'ldrW', from: 'uno:A0', to: 'bb:a16', color: 'green' },
      { id: 'ldrG', from: 'bb:a20', to: 'bb:-b20', color: 'black' },
    ],
    steps: [
      { kind: 'place', part: 'ldr', say: 'Find the photoresistor and place it in E14 and E16.', tip: 'It has no polarity. Either way round works.', why: 'Two legs, two columns. Column 16 will become the measuring point.' },
      { kind: 'wire', wires: ['ldrV'], say: 'Top of the divider: from A14 to the + rail.', tip: '5 V, then the LDR, then the A0 point.', why: 'With the LDR on the 5 V side, more light means a higher reading.' },
      { kind: 'place', part: 'ldrR', say: 'Find the 10 kΩ resistor and place it from B16 to B20.', tip: 'LDR on top, 10 kΩ below: a voltage divider.', why: 'The Arduino reads voltage, not resistance. The fixed resistor turns the LDR change into a voltage change.' },
      { kind: 'wire', wires: ['ldrG'], say: 'Bottom of the divider: from A20 to the - rail.' },
      { kind: 'wire', wires: ['ldrW'], say: 'Middle of the divider: from A16 to Uno A0.', tip: 'A0 reads the voltage between the LDR and the resistor.', why: 'Light level is a smooth value, so it needs an analog pin.' },
    ],
  },
  ledUnit({ id: 'lamp', pin: 13, c: 23, color: 'yellow', wire: 'orange', label: 'street lamp LED', pinWhy: 'An LED on pin 13 plays the street lamp so you can see the decision.' })
);

const fsrSensor = combine(
  {
    parts: [
      { id: 'fsr', type: 'fsr', label: 'force sensor', at: { a: 'j14', b: 'j15' } },
      { id: 'fsrR', type: 'resistor', ohms: 10000, at: { a: 'f15', b: 'e15' }, role: 'Pull-down half of the divider for the force sensor.' },
    ],
    wires: [
      { id: 'fsrV', from: 'bb:g14', to: 'bb:+b14', color: 'red' },
      { id: 'fsrW', from: 'uno:A0', to: 'bb:h15', color: 'green' },
      { id: 'fsrG', from: 'bb:a15', to: 'bb:-b15', color: 'black' },
    ],
    steps: [
      { kind: 'place', part: 'fsr', say: 'Find the force sensor and plug its leads into J14 and J15. The pad rests on the desk.', tip: 'Press the round pad, not the tail.', why: 'Two leads, two columns. The pad lies flat so you can press it.' },
      { kind: 'wire', wires: ['fsrV'], say: 'One lead to 5 V: from G14 to the + rail.' },
      { kind: 'place', part: 'fsrR', say: 'Find a 10 kΩ resistor and place it across the gap: F15 to E15.', tip: 'Harder press, lower resistance, higher reading.', why: 'This makes a voltage divider, the same trick as the LDR.' },
      { kind: 'wire', wires: ['fsrG'], say: 'Ground the resistor: from A15 to the - rail.' },
      { kind: 'wire', wires: ['fsrW'], say: 'Divider middle: from H15 to Uno A0.', why: 'Force is measured in amounts, so A0 (analog) reads it.' },
    ],
  },
  ledUnit({ id: 'led', pin: 13, c: 22, color: 'red', pinWhy: 'The indicator LED uses pin 13.' })
);

export default [
  {
    id: '5-1',
    title: 'Automatic Streetlight',
    objective: 'Read the LDR on A0 with a threshold of 500 and show "LIGHT ON" or "LIGHT OFF", updating whenever the condition changes.',
    brief: {
      rules: [
        { when: 'LDR_val above 500 (bright)', icon: 'ldr', then: 'LCD: LIGHT OFF, lamp off', out: 'lcd' },
        { when: 'LDR_val 500 or below (dark)', icon: 'ldr', then: 'LCD: LIGHT ON, lamp on', out: 'lcd' },
      ],
      waves: [],
    },
    ...withLcdKit(ldrSensor),
    blocks: program(
      [
        setVar('LDR_val', readAnalog('A0', 'The divider middle is on A0.'), 'Named LDR_val, like the hint in the sheet.'),
        lcdPos(0, 0),
        ifElse(
          cmp(getVar('LDR_val'), 'GT', 500, 'In this wiring, more light gives a higher value. Over 500 means daylight.'),
          [setPin(13, 'LOW', 'Daylight: the street lamp is not needed.'), lcdPrint('LIGHT OFF', 'Show the state.')],
          [setPin(13, 'HIGH', 'Dark: switch the lamp on.'), lcdPrint('LIGHT ON ', 'One space keeps it 9 characters, wiping the F of OFF.')],
          'Day or night?'
        ),
        lcdPos(0, 1),
        lcdPrint('LDR: '),
        lcdPrint(getVar('LDR_val'), 'Show the raw value for testing.'),
        lcdPrint('    '),
        wait(200, 'millisecs', 'Checked five times a second, so the LCD changes as soon as the light does.'),
      ],
      ['LDR_val']
    ),
    code: `${LCD_INCLUDE}

int LDR_val = 0;

void setup()
{
  lcd_1.begin(16, 2);
  pinMode(A0, INPUT);
  pinMode(13, OUTPUT);
}

void loop()
{
  LDR_val = analogRead(A0);
  lcd_1.setCursor(0, 0);
  if (LDR_val > 500) {
    digitalWrite(13, LOW);
    lcd_1.print("LIGHT OFF");
  } else {
    digitalWrite(13, HIGH);
    lcd_1.print("LIGHT ON ");
  }
  lcd_1.setCursor(0, 1);
  lcd_1.print("LDR: ");
  lcd_1.print(LDR_val);
  lcd_1.print("    ");
  delay(200);
}`,
    checks: [
      { env: { light: 0.1 }, label: 'Night' },
      { env: { light: 0.9 }, label: 'Noon' },
    ],
    controls: [{ type: 'range', key: 'light', label: 'Ambient light', min: 0, max: 1, step: 0.01, unit: '%', scale: 100, read: 'A0', part: 'ldr', presets: [{ label: 'Night', value: 0.12 }, { label: 'Noon', value: 0.92 }] }],
    io: { analog: { A0: (e) => 20 + e.light * 950 } },
    report: {
      expected: 'In bright light the reading is above 500, the lamp LED is off and the LCD shows "LIGHT OFF". Dimming the light below the threshold switches the lamp on and the LCD changes to "LIGHT ON".',
      conclusion: 'With the LDR on the 5 V side of the divider, more light raises A0. That is why LDR_val > 500 means daylight and the streetlight should be OFF.',
    },
    quiz: [
      { q: 'In this circuit LDR_val > 500 means:', options: ['Bright, so LIGHT OFF', 'Dark, so LIGHT ON', 'The sensor is broken'], answer: 0 },
      { q: 'What happens to the LDR resistance in bright light?', options: ['It falls', 'It rises', 'It stays the same'], answer: 0 },
    ],
  },
  {
    id: '5-2',
    title: 'Force Detection',
    objective: 'Show the force sensor value on the LCD. Above 500: LED ON with a message. 500 or below: LED OFF with its status.',
    brief: {
      rules: [
        { when: 'force_val above 500', icon: 'fsr', then: 'LED ON, LCD: Pressed', out: 'led' },
        { when: '500 or below', icon: 'fsr', then: 'LED OFF, LCD: Released', out: 'lcd' },
      ],
      waves: [],
    },
    ...withLcdKit(fsrSensor),
    blocks: program(
      [
        setVar('force_val', readAnalog('A0', 'The force divider is on A0.'), 'Named force_val, like the sheet.'),
        lcdPos(0, 0),
        lcdPrint('Force: '),
        lcdPrint(getVar('force_val'), 'Row 1 always shows the measured value.'),
        lcdPrint('    '),
        lcdPos(0, 1),
        ifElse(
          cmp(getVar('force_val'), 'GT', 500, 'The sheet threshold is 500.'),
          [setPin(13, 'HIGH', 'Pressed hard: LED ON.'), lcdPrint('Pressed  LED ON ', '16 characters.')],
          [setPin(13, 'LOW', 'Light or no press: LED OFF.'), lcdPrint('Released LED OFF', '16 characters.')],
          'LED and message always agree.'
        ),
        wait(200, 'millisecs'),
      ],
      ['force_val']
    ),
    code: `${LCD_INCLUDE}

int force_val = 0;

void setup()
{
  lcd_1.begin(16, 2);
  pinMode(A0, INPUT);
  pinMode(13, OUTPUT);
}

void loop()
{
  force_val = analogRead(A0);
  lcd_1.setCursor(0, 0);
  lcd_1.print("Force: ");
  lcd_1.print(force_val);
  lcd_1.print("    ");
  lcd_1.setCursor(0, 1);
  if (force_val > 500) {
    digitalWrite(13, HIGH);
    lcd_1.print("Pressed  LED ON ");
  } else {
    digitalWrite(13, LOW);
    lcd_1.print("Released LED OFF");
  }
  delay(200);
}`,
    checks: [
      { env: { force: 0 }, label: 'No press' },
      { env: { force: 8 }, label: 'Hard press' },
    ],
    controls: [{ type: 'range', key: 'force', label: 'Press on the pad', min: 0, max: 10, step: 0.1, unit: 'N', read: 'A0', part: 'fsr' }],
    io: { analog: { A0: (e) => 914 * (1 - Math.exp(-e.force / 2.5)) } },
    report: {
      expected: 'With no press the LCD shows "Force: 0" and "Released LED OFF". Pressing harder raises the value; above 500 the LED lights and row 2 reads "Pressed  LED ON".',
      conclusion: 'An FSR in a voltage divider turns pressure into a voltage. One threshold drives both the LED and the LCD message, so they always agree.',
    },
    quiz: [
      { q: 'What happens to the FSR resistance when you press harder?', options: ['It falls', 'It rises', 'It stays the same'], answer: 0 },
      { q: 'At force_val = 500 the LED is:', options: ['OFF', 'ON', 'Dim'], answer: 0 },
    ],
  },
  {
    id: '5-3',
    title: 'Flex Sensor Bend Detection',
    objective: 'Read the flex sensor while it bends. Past the chosen threshold (550): LED ON and the buzzer sounds. Otherwise both OFF.',
    brief: {
      rules: [
        { when: 'Bend past threshold 550', icon: 'flex', then: 'LED ON and buzzer ON', out: 'buzzer' },
        { when: 'Below threshold', icon: 'flex', then: 'LED OFF and buzzer OFF', out: 'led' },
      ],
      waves: [],
    },
    ...combine(
      rails(),
      {
        parts: [
          { id: 'flex', type: 'flex', label: 'flex sensor', at: { a: 'j14', b: 'j15' } },
          { id: 'flexR', type: 'resistor', ohms: 47000, at: { a: 'f14', b: 'e14' }, role: 'Top half of the divider. 47 kΩ suits the flex range.' },
        ],
        wires: [
          { id: 'flexV', from: 'bb:a14', to: 'bb:+b14', color: 'red' },
          { id: 'flexG', from: 'bb:g15', to: 'bb:-b15', color: 'black' },
          { id: 'flexW', from: 'uno:A0', to: 'bb:h14', color: 'green' },
        ],
        steps: [
          { kind: 'place', part: 'flex', say: 'Find the flex sensor and plug its leads into J14 and J15. The strip lies on the desk.', tip: 'It bends upward, away from the printed stripes.', why: 'Two leads, two columns, the strip free to bend.' },
          { kind: 'place', part: 'flexR', say: 'Find the 47 kΩ resistor and place it across the gap: F14 to E14.', why: '47 kΩ sits in the middle of the flex range (about 25 to 125 kΩ), giving the biggest change on A0.' },
          { kind: 'wire', wires: ['flexV'], say: 'Resistor to 5 V: from A14 to the + rail.', tip: '5 V, 47 kΩ, the A0 point, the flex sensor, GND.' },
          { kind: 'wire', wires: ['flexG'], say: 'Other flex lead to ground: from G15 to the - rail.' },
          { kind: 'wire', wires: ['flexW'], say: 'Divider middle: from H14 to Uno A0.', tip: 'More bend, more resistance, higher reading.', why: 'Bending is a smooth amount, so an analog pin reads it.' },
        ],
      },
      ledUnit({ id: 'led', pin: 13, c: 22, color: 'red', pinWhy: 'Indicator LED on pin 13.' }),
      buzzerUnit({ pin: 8, c: 31 })
    ),
    blocks: program(
      [
        setVar('flexValue', readAnalog('A0', 'The flex divider is on A0.'), 'Keep the bend reading.'),
        serial('Flex: ', false, 'Log the values while testing to choose the threshold.'),
        serial(getVar('flexValue'), true),
        ifElse(
          cmp(getVar('flexValue'), 'GT', 550, 'Flat reads about 355, full bend about 740. 550 is near half bend.'),
          [setPin(13, 'HIGH', 'Bent past the threshold: LED ON.'), speaker(8, 1500, 'And a 1500 Hz tone on pin 8.')],
          [setPin(13, 'LOW', 'Below it: LED OFF.'), speakerOff(8, 'Buzzer OFF.')],
          'Bent enough?'
        ),
        wait(100, 'millisecs', 'React quickly while the sensor moves.'),
      ],
      ['flexValue']
    ),
    code: `int flexValue = 0;

void setup()
{
  pinMode(A0, INPUT);
  Serial.begin(9600);
  pinMode(13, OUTPUT);
  pinMode(8, OUTPUT);
}

void loop()
{
  flexValue = analogRead(A0);
  Serial.print("Flex: ");
  Serial.println(flexValue);
  if (flexValue > 550) {
    digitalWrite(13, HIGH);
    tone(8, 1500);
  } else {
    digitalWrite(13, LOW);
    noTone(8);
  }
  delay(100);
}`,
    checks: [
      { env: { flex: 0 }, label: 'Flat' },
      { env: { flex: 1 }, label: 'Fully bent' },
    ],
    controls: [{ type: 'range', key: 'flex', label: 'Bend the sensor', min: 0, max: 1, step: 0.01, unit: '°', scale: 135, read: 'A0', part: 'flex', presets: [{ label: 'Flat', value: 0 }, { label: 'Half', value: 0.55 }, { label: 'Full', value: 1 }] }],
    io: { analog: { A0: (e) => 355 + e.flex * 388 } },
    report: {
      expected: 'Flat, the reading is about 355 and both outputs are off. Bending gradually raises the value; past about half a bend it crosses 550, the LED lights and the buzzer sounds. Straightening it turns both off again.',
      conclusion: 'A flex sensor is a variable resistor, so a divider turns bending into a voltage. Testing at several bend levels is how the threshold of 550 was chosen.',
    },
    quiz: [
      { q: 'What happens to the flex sensor resistance as it bends?', options: ['It rises', 'It falls', 'It becomes zero'], answer: 0 },
      { q: 'Why print the values on the Serial Monitor?', options: ['To pick and check the threshold', 'To power the buzzer', 'The LCD needs it'], answer: 0 },
    ],
  },
];
