import { combine, rails, ledUnit, buttonUnit, buzzerUnit, gasUnit, topRailBridge, rc } from './kit.js';
import { program, setPin, wait, ifElse, cmp, readDigital, readAnalog, highLow, setVar, getVar, speaker, speakerOff, serial, servo, rgb } from '../blocks/dsl.js';

export const gasRead = (e) => 85 + e.gas * 850;
export const gasControl = { type: 'range', key: 'gas', label: 'Gas or smoke in the air', min: 0, max: 1, step: 0.01, unit: '%', scale: 100, read: 'A0', part: 'gas' };

const servoUnit = () => ({
  parts: [{ id: 'servo', type: 'servo', drive: 9, label: 'servo', pos: [-2.5, 8], lead: [-3.2, -2.6] }],
  wires: [
    { id: 'svG', from: 'part:servo:gnd', to: 'bb:-b' + rc(9), color: 'black' },
    { id: 'svV', from: 'part:servo:pwr', to: 'bb:+b' + rc(7), color: 'red' },
    { id: 'svS', from: 'part:servo:sig', to: 'uno:9', color: 'orange', sig: 9 },
  ],
  steps: [
    { kind: 'place', part: 'servo', say: 'Find the micro servo and put it on the desk in front of the breadboard.', tip: 'Brown is GND, red is 5 V, orange is the signal.', why: 'A servo does not plug into the breadboard. Its three leads take wires directly.' },
    { kind: 'wire', wires: ['svG', 'svV'], say: 'Servo power: brown to the - rail, red to the + rail.', tip: 'The motor draws its power from the rails.', why: 'The motor needs 5 V and GND before it can move at all.' },
    { kind: 'wire', wires: ['svS'], say: 'Draw a wire from the orange signal lead to Uno pin 9.', tip: 'Pin 9 sends the position pulses.', why: 'Pin 9 is marked ~ (PWM). Servo pulses are timed signals, and the ~ pins make them easily.' },
  ],
});

const rgbUnit = () => ({
  parts: [
    { id: 'rgb', type: 'rgbLed', drive: { r: 9, g: 10, b: 11 }, label: 'RGB LED', at: { r: 'e20', k: 'e21', b: 'e22', g: 'e23' } },
    { id: 'rR', type: 'resistor', ohms: 220, at: { a: 'b20', b: 'b16' }, role: 'Limits current on the red channel.' },
    { id: 'rB', type: 'resistor', ohms: 220, at: { a: 'c22', b: 'c26' }, role: 'Limits current on the blue channel.' },
    { id: 'rG', type: 'resistor', ohms: 220, at: { a: 'd23', b: 'd27' }, role: 'Limits current on the green channel.' },
  ],
  wires: [
    { id: 'rgbK', from: 'bb:a21', to: 'bb:-b21', color: 'black' },
    { id: 'rgbR', from: 'uno:9', to: 'bb:a16', color: 'red', sig: 9 },
    { id: 'rgbB', from: 'uno:11', to: 'bb:a26', color: 'blue' },
    { id: 'rgbG', from: 'uno:10', to: 'bb:a27', color: 'green' },
  ],
  steps: [
    { kind: 'place', part: 'rgb', say: 'Find the RGB LED and place it in E20 to E23: Red, Cathode, Blue, Green.', tip: 'The longest leg is the shared cathode.', why: 'Four legs, four columns. In Tinkercad the order is Red, Cathode, Blue, Green.' },
    { kind: 'wire', wires: ['rgbK'], say: 'Cathode to ground: from A21 to the - rail.', tip: 'All three colours share this one ground.', why: 'Common cathode means the three tiny LEDs return through this one leg.' },
    { kind: 'place', part: 'rR', say: 'Red channel: find a 220 Ω resistor and place it from B20 to B16.', tip: 'Each colour gets its own resistor.', why: 'Each colour is its own LED, so each needs its own current limit.' },
    { kind: 'place', part: 'rB', say: 'Blue channel: 220 Ω from C22 to C26.' },
    { kind: 'place', part: 'rG', say: 'Green channel: 220 Ω from D23 to D27.' },
    { kind: 'wire', wires: ['rgbR', 'rgbB', 'rgbG'], say: 'Pin 9 to A16 (red), pin 11 to A26 (blue), pin 10 to A27 (green).', tip: 'These are PWM pins, marked ~.', why: 'Mixing colours needs in-between brightness. Only the ~ pins (3, 5, 6, 9, 10, 11) can do that.' },
  ],
});

export default [
  {
    id: '3-1',
    title: 'Button Controlled Servo and LED',
    objective: 'Pressed: LED ON and servo to 180°. Released: LED OFF and servo back to 0°.',
    brief: {
      rules: [
        { when: 'Button pressed', icon: 'button', then: 'LED ON, servo to 180°', out: 'servo' },
        { when: 'Button released', icon: 'button', then: 'LED OFF, servo to 0°', out: 'servo' },
      ],
      waves: [],
    },
    ...combine(rails(), buttonUnit({ pin: 2, c: 8 }), ledUnit({ id: 'led', pin: 13, c: 20, color: 'red', pinWhy: 'LED on pin 13, as in Lab 1.' }), servoUnit()),
    blocks: program([
      ifElse(
        cmp(readDigital(2, 'Button on pin 2.'), 'EQ', highLow('HIGH'), 'Pressed?'),
        [setPin(13, 'HIGH', 'LED on pin 13 ON.'), servo(9, 180, 'Servo on pin 9 swings to 180 degrees.')],
        [setPin(13, 'LOW', 'LED OFF.'), servo(9, 0, 'Servo returns to 0 degrees.')],
        'Both outputs follow the button.'
      ),
      wait(15, 'millisecs', 'A tiny pause gives the servo time to move.'),
    ]),
    code: `#include <Servo.h>

Servo servo_9;

void setup()
{
  pinMode(2, INPUT);
  pinMode(13, OUTPUT);
  servo_9.attach(9, 500, 2500);
}

void loop()
{
  if (digitalRead(2) == HIGH) {
    digitalWrite(13, HIGH);
    servo_9.write(180);
  } else {
    digitalWrite(13, LOW);
    servo_9.write(0);
  }
  delay(15);
}`,
    checks: [
      { env: { button: false }, label: 'Button released' },
      { env: { button: true }, label: 'Button held' },
    ],
    controls: [{ type: 'hold', key: 'button', label: 'Hold the button', part: 'btn' }],
    io: { digital: { 2: (e) => e.button } },
    report: {
      expected: 'Holding the button lights the LED and swings the servo arm to 180°. Releasing it turns the LED off and the arm returns to 0°.',
      conclusion: 'One digital input can drive two outputs at once. The "rotate servo" block turns an angle from 0 to 180 into the pulse the motor needs.',
    },
    quiz: [
      { q: 'What does "rotate servo on pin 9 to 180 degrees" set?', options: ['The arm angle', 'The speed', 'The pin voltage'], answer: 0 },
      { q: 'Which servo lead carries the signal?', options: ['Orange', 'Brown', 'Red'], answer: 0 },
    ],
  },
  {
    id: '3-2',
    title: 'Gas and Smoke Alert',
    objective: 'Monitor the gas sensor. Above 410: LED and buzzer alert. Print every reading on the Serial Monitor.',
    brief: {
      rules: [
        { when: 'Reading above 410', icon: 'gas', then: 'LED ON and buzzer ON', out: 'buzzer' },
        { when: 'Reading 410 or below', icon: 'gas', then: 'LED OFF and buzzer OFF', out: 'led' },
        { when: 'Every reading', icon: 'chip', then: 'Value on Serial Monitor', out: 'serial' },
      ],
      waves: [],
    },
    ...combine(rails(), topRailBridge(), gasUnit({ c: 13 }), ledUnit({ id: 'led', pin: 13, c: 24, color: 'red', pinWhy: 'The alert LED uses pin 13.' }), buzzerUnit({ pin: 8, c: 33 })),
    blocks: program(
      [
        setVar('gas', readAnalog('A0', 'The sensor output B1 is wired to A0. Analog gives 0 to 1023.'), 'Keep the reading.'),
        serial('Gas level: ', false, 'Log the label...'),
        serial(getVar('gas'), true, '...and the value on one line.'),
        ifElse(
          cmp(getVar('gas'), 'GT', 410, '410 is the alarm level from the sheet.'),
          [setPin(13, 'HIGH', 'Alert LED ON.'), speaker(8, 1000, 'Alarm tone on pin 8.')],
          [setPin(13, 'LOW', 'Safe: LED OFF.'), speakerOff(8, 'Safe: buzzer OFF.')],
          'Alarm or safe.'
        ),
        wait(300, 'millisecs', 'Read about three times a second.'),
      ],
      ['gas']
    ),
    code: `int gas = 0;

void setup()
{
  pinMode(A0, INPUT);
  Serial.begin(9600);
  pinMode(13, OUTPUT);
  pinMode(8, OUTPUT);
}

void loop()
{
  gas = analogRead(A0);
  Serial.print("Gas level: ");
  Serial.println(gas);
  if (gas > 410) {
    digitalWrite(13, HIGH);
    tone(8, 1000);
  } else {
    digitalWrite(13, LOW);
    noTone(8);
  }
  delay(300);
}`,
    checks: [
      { env: { gas: 0.1 }, label: 'Clean air' },
      { env: { gas: (410 - 85) / 850 }, label: 'Reading exactly 410' },
      { env: { gas: 0.6 }, label: 'Smoke' },
    ],
    controls: [gasControl],
    io: { analog: { A0: gasRead } },
    report: {
      expected: 'In clean air the reading stays low and nothing happens. As gas increases the reading climbs; once it passes 410 the LED lights and the buzzer sounds until the level falls back.',
      conclusion: 'An analog sensor gives a range of values, and a threshold turns that range into an alarm decision. Logging the values helps choose the threshold.',
    },
    quiz: [
      { q: 'What range does "read analog pin" give?', options: ['0 to 1023', '0 to 255', '0 to 5'], answer: 0 },
      { q: 'At a reading of exactly 410 the alarm is:', options: ['OFF', 'ON', 'Half on'], answer: 0 },
    ],
  },
  {
    id: '3-3',
    title: 'RGB LED Colour Sequence',
    objective: 'Show Red, Green, Blue, Yellow, Purple on one RGB LED, 1 second each, forever.',
    brief: {
      rules: [
        { when: 'Red, Green, Blue', icon: 'rgb', then: 'One channel at a time', out: 'rgb' },
        { when: 'Yellow', icon: 'rgb', then: 'Red + Green', out: 'rgb' },
        { when: 'Purple', icon: 'rgb', then: 'Red + Blue', out: 'rgb' },
      ],
      waves: [],
    },
    ...combine(rails(), rgbUnit()),
    blocks: program([
      rgb(9, 10, 11, 'red', 'Red pin 9, green pin 10, blue pin 11: exactly how we wired it. Red first.'),
      wait(1, 'secs', 'Each colour shows for 1 second.'),
      rgb(9, 10, 11, 'green', 'Green.'),
      wait(1, 'secs'),
      rgb(9, 10, 11, 'blue', 'Blue.'),
      wait(1, 'secs'),
      rgb(9, 10, 11, 'yellow', 'Yellow is red and green together.'),
      wait(1, 'secs'),
      rgb(9, 10, 11, 'purple', 'Purple is red and blue at half power.'),
      wait(1, 'secs'),
    ]),
    code: `void setup()
{
  pinMode(9, OUTPUT);
  pinMode(10, OUTPUT);
  pinMode(11, OUTPUT);
}

void loop()
{
  analogWrite(9, 255);
  analogWrite(10, 0);
  analogWrite(11, 0);
  delay(1000);
  analogWrite(9, 0);
  analogWrite(10, 255);
  analogWrite(11, 0);
  delay(1000);
  analogWrite(9, 0);
  analogWrite(10, 0);
  analogWrite(11, 255);
  delay(1000);
  analogWrite(9, 255);
  analogWrite(10, 255);
  analogWrite(11, 0);
  delay(1000);
  analogWrite(9, 128);
  analogWrite(10, 0);
  analogWrite(11, 128);
  delay(1000);
}`,
    checks: [{ env: {}, label: 'Colour order and timing' }],
    controls: [],
    io: {},
    report: {
      expected: 'The LED cycles Red, Green, Blue, Yellow, Purple, one second each, and repeats every 5 seconds.',
      conclusion: 'An RGB LED is three LEDs in one package. Mixing channel brightness creates new colours such as yellow (R + G) and purple (R + B).',
    },
    quiz: [
      { q: 'Which channels make yellow?', options: ['Red and green', 'Red and blue', 'Green and blue'], answer: 0 },
      { q: 'Why use pins 9, 10 and 11?', options: ['They support PWM (marked ~)', 'They are the only outputs', 'They give 12 V'], answer: 0 },
    ],
  },
];
