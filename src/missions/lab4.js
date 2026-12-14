import { combine, rails, lcdUnit, ultrasonicUnit, pirUnit, gasUnit, buzzerUnit, topRailBridge, LCD_INCLUDE } from './kit.js';
import { program, wait, ifElse, cmp, readDigital, readAnalog, highLow, setVar, getVar, speaker, speakerOff, lcdPrint, lcdPos, lcdClear, arith } from '../blocks/dsl.js';
import { readDistance } from './lab2.js';
import { gasRead, gasControl } from './lab3.js';

// The LCD kit is built step by step in 4.1, then carried over to later missions.
export function withLcdKit(sensor, { teach = false } = {}) {
  const kit = lcdUnit();
  const all = combine(rails(), kit, sensor);
  if (teach) return all;
  return {
    ...all,
    prebuilt: [...kit.ids, 'w5v', 'wgnd'],
    steps: [
      { kind: 'recap', show: kit.ids, say: 'The I2C LCD from Mission 4.1 is already wired: power, SDA to A4 and SCL to A5.', tip: 'Replay Mission 4.1 to rebuild it step by step.' },
      ...sensor.steps,
    ],
  };
}

export default [
  {
    id: '4-1',
    title: 'Distance on the LCD',
    objective: 'Measure distance with the ultrasonic sensor and show it live on the 16x2 LCD.',
    brief: {
      rules: [
        { when: 'Every 300 ms', icon: 'ultrasonic', then: 'Measure the distance', out: 'chip' },
        { when: 'Reading ready', icon: 'chip', then: 'Show "Distance:" and the cm value', out: 'lcd' },
      ],
      waves: [],
    },
    ...withLcdKit(ultrasonicUnit({ c: 14 }), { teach: true }),
    blocks: program(
      [
        setVar('distance', readDistance(), 'Measure and keep the distance.'),
        lcdClear('Wipe the screen so old digits do not stay behind.'),
        lcdPos(0, 0, 'Column 0, row 0 is the top-left corner.'),
        lcdPrint('Distance:', 'The title on the top row.'),
        lcdPos(0, 1, 'Row 1 is the second line.'),
        lcdPrint(getVar('distance'), 'The number itself.'),
        lcdPrint(' cm', 'And its unit, right after it.'),
        wait(300, 'millisecs', 'Refresh about three times a second.'),
      ],
      ['distance']
    ),
    code: `${LCD_INCLUDE}

int distance = 0;

long readUltrasonicDistance(int triggerPin, int echoPin)
{
  pinMode(triggerPin, OUTPUT);
  digitalWrite(triggerPin, LOW);
  delayMicroseconds(2);
  digitalWrite(triggerPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(triggerPin, LOW);
  pinMode(echoPin, INPUT);
  return pulseIn(echoPin, HIGH);
}

void setup()
{
  lcd_1.begin(16, 2);
}

void loop()
{
  distance = 0.01723 * readUltrasonicDistance(9, 10);
  lcd_1.clear();
  lcd_1.setCursor(0, 0);
  lcd_1.print("Distance:");
  lcd_1.setCursor(0, 1);
  lcd_1.print(distance);
  lcd_1.print(" cm");
  delay(300);
}`,
    checks: [
      { env: { distance: 8 }, label: 'Object at 8 cm' },
      { env: { distance: 150 }, label: 'Object at 150 cm' },
    ],
    controls: [{ type: 'range', key: 'distance', label: 'Object distance', min: 2, max: 300, step: 1, unit: 'cm', read: 'echo', part: 'us', presets: [{ label: 'Close 8 cm', value: 8 }, { label: 'Far 150 cm', value: 150 }] }],
    io: { echo: { 10: (e) => e.distance } },
    report: {
      expected: 'Row 1 reads "Distance:" and row 2 shows the value, for example "45 cm". Moving the object closer or further updates the number about three times a second.',
      conclusion: 'The LCD works as a standalone display. With the I2C LCD only two data wires (SDA and SCL) are needed, and the LCD blocks handle the rest.',
    },
    quiz: [
      { q: 'Which Uno pins does the I2C LCD use for data?', options: ['A4 (SDA) and A5 (SCL)', '12 and 11', 'A0 and A1'], answer: 0 },
      { q: 'What does "set position on LCD to column 0 row 1" do?', options: ['Moves to the start of the second line', 'Clears the screen', 'Turns on the backlight'], answer: 0 },
    ],
  },
  {
    id: '4-2',
    title: 'Motion Status on the LCD',
    objective: 'Show "Motion Detected" or "No Motion" on the LCD from the PIR sensor.',
    brief: {
      rules: [
        { when: 'Motion', icon: 'pir', then: 'LCD: Motion Detected', out: 'lcd' },
        { when: 'No motion', icon: 'pir', then: 'LCD: No Motion', out: 'lcd' },
      ],
      waves: [],
    },
    ...withLcdKit(pirUnit({ pin: 7, c: 14 })),
    blocks: program([
      lcdPos(0, 0, 'Always write from the top-left corner.'),
      ifElse(
        cmp(readDigital(7, 'The PIR signal goes to pin 7.'), 'EQ', highLow('HIGH'), 'Movement?'),
        [lcdPrint('Motion Detected ', '16 characters wide: the space at the end wipes old letters.')],
        [lcdPrint('No Motion       ', 'Padded with spaces to 16, so nothing from "Motion Detected" is left behind.')],
        'Pick the message.'
      ),
      wait(200, 'millisecs', 'Check five times a second.'),
    ]),
    code: `${LCD_INCLUDE}

void setup()
{
  lcd_1.begin(16, 2);
  pinMode(7, INPUT);
}

void loop()
{
  lcd_1.setCursor(0, 0);
  if (digitalRead(7) == HIGH) {
    lcd_1.print("Motion Detected ");
  } else {
    lcd_1.print("No Motion       ");
  }
  delay(200);
}`,
    checks: [
      { env: { motion: false }, label: 'Nobody there' },
      { env: { motion: true }, label: 'Someone walks past' },
    ],
    controls: [{ type: 'toggle', key: 'motion', label: 'Someone walks past', on: 'Walking', off: 'Nobody', part: 'pir' }],
    io: { digital: { 7: (e) => e.motion } },
    report: {
      expected: 'The LCD shows "Motion Detected" while someone moves in front of the sensor and "No Motion" when the area is still.',
      conclusion: 'Writing fixed-width messages at the same cursor position updates the display without clearing it, so there is no flicker and no leftover characters.',
    },
    quiz: [
      { q: 'Why is "No Motion" padded with spaces?', options: ['To erase leftover letters', 'To centre the text', 'To slow the LCD'], answer: 0 },
      { q: 'Which pin reads the PIR here?', options: ['7', 'A4', '13'], answer: 0 },
    ],
  },
  {
    id: '4-3',
    title: 'Gas Alert with LCD',
    objective: 'Above 490: buzzer ON and "Gas Detected!". Otherwise: "Gas Not Detected" and the buzzer stays OFF.',
    brief: {
      rules: [
        { when: 'Reading above 490', icon: 'gas', then: 'Buzzer ON, LCD: Gas Detected!', out: 'buzzer' },
        { when: '490 or below', icon: 'gas', then: 'Buzzer OFF, LCD: Gas Not Detected', out: 'lcd' },
      ],
      waves: [],
    },
    ...withLcdKit(combine(topRailBridge(), gasUnit({ c: 13 }), buzzerUnit({ pin: 8, c: 22 }))),
    blocks: program(
      [
        setVar('gas', readAnalog('A0', 'Gas sensor on A0.'), 'Keep the reading.'),
        lcdPos(0, 0, 'Top row for the status.'),
        ifElse(
          cmp(getVar('gas'), 'GT', 490, 'This lab uses 490 as the alarm level.'),
          [speaker(8, 1000, 'Alarm tone on pin 8.'), lcdPrint('Gas Detected!   ', 'Padded to 16 characters.')],
          [speakerOff(8, 'The sheet insists: buzzer OFF when safe.'), lcdPrint('Gas Not Detected', 'Exactly 16 characters.')],
          'Alarm or safe.'
        ),
        lcdPos(0, 1, 'Second row for the live level.'),
        lcdPrint('Level: '),
        lcdPrint(getVar('gas')),
        lcdPrint('    ', 'Spaces wipe digits left from a longer number.'),
        wait(300, 'millisecs'),
      ],
      ['gas']
    ),
    code: `${LCD_INCLUDE}

int gas = 0;

void setup()
{
  lcd_1.begin(16, 2);
  pinMode(A0, INPUT);
  pinMode(8, OUTPUT);
}

void loop()
{
  gas = analogRead(A0);
  lcd_1.setCursor(0, 0);
  if (gas > 490) {
    tone(8, 1000);
    lcd_1.print("Gas Detected!   ");
  } else {
    noTone(8);
    lcd_1.print("Gas Not Detected");
  }
  lcd_1.setCursor(0, 1);
  lcd_1.print("Level: ");
  lcd_1.print(gas);
  lcd_1.print("    ");
  delay(300);
}`,
    checks: [
      { env: { gas: 0.2 }, label: 'Clean air' },
      { env: { gas: (490 - 85) / 850 }, label: 'Reading exactly 490' },
      { env: { gas: 0.7 }, label: 'Gas leak' },
    ],
    controls: [gasControl],
    io: { analog: { A0: gasRead } },
    report: {
      expected: 'With clean air the LCD shows "Gas Not Detected" and the buzzer is silent. When the reading passes 490 the buzzer sounds and the LCD shows "Gas Detected!". Row 2 shows the live level.',
      conclusion: 'Combining an analog threshold with an LCD message gives both an audible and a readable alert, and the buzzer is guaranteed OFF in the safe branch.',
    },
    quiz: [
      { q: 'Which branch guarantees the buzzer is OFF?', options: ['The else branch with "turn off speaker"', 'The first block', 'The LCD print block'], answer: 0 },
      { q: 'The threshold in this task is:', options: ['490', '410', '500'], answer: 0 },
    ],
  },
  {
    id: '4-4',
    title: 'Temperature on the LCD',
    objective: 'Read the TMP36, convert to volts then °C with the given formulas, and show the temperature with °C.',
    brief: {
      rules: [
        { when: 'Reading', icon: 'tmp36', then: 'V = reading x 5.0 / 1023.0', out: 'chip' },
        { when: 'Voltage', icon: 'chip', then: '°C = (V - 0.5) x 100', out: 'chip' },
        { when: 'Result', icon: 'chip', then: 'LCD: Temp: 24.78°C', out: 'lcd' },
      ],
      waves: [],
    },
    ...withLcdKit({
      parts: [{ id: 'tmp', type: 'tmp36', label: 'temperature sensor', at: { vs: 'e14', out: 'e15', gnd: 'e16' } }],
      wires: [
        { id: 'tmpV', from: 'bb:a14', to: 'bb:+b14', color: 'red' },
        { id: 'tmpG', from: 'bb:a16', to: 'bb:-b16', color: 'black' },
        { id: 'tmpW', from: 'uno:A0', to: 'bb:a15', color: 'green' },
      ],
      steps: [
        { kind: 'place', part: 'tmp', say: 'Find the TMP36 and place it in E14, E15, E16 with the flat face toward you.', tip: 'Flat face front: +Vs left, Vout middle, GND right.', why: 'Each leg needs its own column. The flat face tells you which leg is which.' },
        { kind: 'wire', wires: ['tmpV', 'tmpG'], say: 'Left leg to the + rail, right leg to the - rail.', tip: 'Swapping these makes the sensor hot. Check the flat face.', why: 'The sensor needs 5 V on +Vs and GND on the right leg to work.' },
        { kind: 'wire', wires: ['tmpW'], say: 'Middle leg (Vout) to Uno A0.', tip: 'Vout rises 10 mV for each degree.', why: 'Temperature is a smooth value, so it must go to an analog pin. A0 is the first one.' },
      ],
    }),
    blocks: program(
      [
        setVar('reading', readAnalog('A0', 'Vout is wired to A0.'), 'Raw number 0 to 1023.'),
        setVar('voltage', arith(arith(getVar('reading'), 'MULTIPLY', 5, 'Step 1: times 5.0...'), 'DIVIDE', 1023, '...divided by 1023.0 gives volts.'), 'Formula 1 from the sheet.'),
        setVar('temperature', arith(arith(getVar('voltage'), 'MINUS', 0.5, 'Remove the 0.5 V offset...'), 'MULTIPLY', 100, '...then x 100, because 10 mV is one degree.'), 'Formula 2 from the sheet.'),
        lcdPos(0, 0),
        lcdPrint('Temp: '),
        lcdPrint(getVar('temperature'), 'Shown with two decimals.'),
        lcdPrint('°C   ', 'The degree symbol and C, then spaces to wipe old characters.'),
        lcdPos(0, 1),
        lcdPrint('V: '),
        lcdPrint(getVar('voltage')),
        lcdPrint(' V   '),
        wait(500, 'millisecs', 'Update twice a second.'),
      ],
      ['reading', 'voltage', 'temperature']
    ),
    code: `${LCD_INCLUDE}

float reading = 0;
float voltage = 0;
float temperature = 0;

void setup()
{
  lcd_1.begin(16, 2);
  pinMode(A0, INPUT);
}

void loop()
{
  reading = analogRead(A0);
  voltage = reading * 5.0 / 1023.0;
  temperature = (voltage - 0.5) * 100;
  lcd_1.setCursor(0, 0);
  lcd_1.print("Temp: ");
  lcd_1.print(temperature);
  lcd_1.print((char)223);
  lcd_1.print("C   ");
  lcd_1.setCursor(0, 1);
  lcd_1.print("V: ");
  lcd_1.print(voltage);
  lcd_1.print(" V   ");
  delay(500);
}`,
    checks: [
      { env: { temp: 25 }, label: 'Room at 25 °C' },
      { env: { temp: 60 }, label: 'Hot at 60 °C' },
    ],
    controls: [{ type: 'range', key: 'temp', label: 'Room temperature', min: -40, max: 125, step: 1, unit: '°C', read: 'A0', part: 'tmp' }],
    io: { analog: { A0: (e) => ((0.5 + e.temp / 100) * 1023) / 5 } },
    report: {
      expected: 'At 25 °C the sensor outputs about 0.75 V, the reading is about 153, and the LCD shows roughly "Temp: 24.78°C" and "V: 0.75 V". Changing the temperature updates both rows every half second.',
      conclusion: 'The two formulas undo the 0 to 1023 scaling and the TMP36 offset. Small steps in the result come from the 10-bit resolution, about 4.9 mV, close to half a degree.',
    },
    quiz: [
      { q: 'What does the TMP36 output at 0 °C?', options: ['0.5 V', '0 V', '5 V'], answer: 0 },
      { q: 'Why subtract 0.5 before multiplying by 100?', options: ['To remove the sensor offset', 'To round the value', 'To convert to Fahrenheit'], answer: 0 },
    ],
  },
];
