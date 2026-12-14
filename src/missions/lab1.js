import { combine, rails, ledUnit, buttonUnit } from './kit.js';
import { program, setPin, wait, ifElse, ifThen, cmp, readDigital, highLow, repeat, repeatWhile } from '../blocks/dsl.js';

const threeLeds = () =>
  combine(
    rails(),
    ledUnit({ id: 'led1', pin: 9, c: 8, color: 'red', wire: 'orange', label: 'red LED (LED 1)', pinWhy: 'The sheet puts LED 1 on pin 9. Pins 9, 10 and 11 sit side by side on the Uno, which keeps the three wires tidy.' }),
    ledUnit({ id: 'led2', pin: 10, c: 15, color: 'yellow', wire: 'yellow', label: 'yellow LED (LED 2)', pinWhy: 'LED 2 goes to pin 10, the next pin along.' }),
    ledUnit({ id: 'led3', pin: 11, c: 22, color: 'green', wire: 'green', label: 'green LED (LED 3)', pinWhy: 'LED 3 goes to pin 11.' })
  );

const buttonLed = () => combine(rails(), buttonUnit({ pin: 2, c: 8 }), ledUnit({ id: 'led', pin: 13, c: 20, color: 'red', pinWhy: 'The sheet uses pin 13 for the LED. Pin 13 also lights the small L LED on the Uno, a handy second check.' }));

export default [
  {
    id: '1-1',
    title: 'LED with Short Delay',
    objective: 'Blink one LED on pin 13: ON for 500 ms, OFF for 1500 ms, forever.',
    brief: {
      rules: [
        { when: 'Program starts', icon: 'chip', then: 'LED ON for 500 ms', out: 'led' },
        { when: 'Then', icon: 'clock', then: 'LED OFF for 1500 ms', out: 'led' },
      ],
      waves: [{ label: 'Pin 13', seq: [[1, 500], [0, 1500]] }],
    },
    ...combine(rails(), ledUnit({ id: 'led', pin: 13, c: 20, color: 'red', pinWhy: 'The sheet says pin 13. It also drives the small L LED on the Uno, so you see the blink twice.' })),
    blocks: program([
      setPin(13, 'HIGH', 'Pin 13 is where the LED wire goes. HIGH puts 5 V on it: the LED lights.'),
      wait(500, 'millisecs', '500 millisecs is half a second: the ON time from the sheet.'),
      setPin(13, 'LOW', 'LOW drops pin 13 to 0 V: the LED goes dark.'),
      wait(1500, 'millisecs', '1500 millisecs is the OFF time. Then the blocks start again from the top.'),
    ]),
    code: `void setup()
{
  pinMode(13, OUTPUT);
}

void loop()
{
  digitalWrite(13, HIGH);
  delay(500); // Wait for 500 millisecond(s)
  digitalWrite(13, LOW);
  delay(1500); // Wait for 1500 millisecond(s)
}`,
    checks: [{ env: {}, label: 'Blink timing' }],
    controls: [],
    io: {},
    report: {
      expected: 'The LED lights for 0.5 s, then stays dark for 1.5 s. One full cycle takes 2 s and repeats with no input.',
      conclusion: 'The "set pin" block switches a pin between 5 V and 0 V, and "wait" holds that state. Their order and values set the blink pattern.',
    },
    quiz: [
      { q: 'What does "wait 1500 millisecs" do here?', options: ['Keeps the LED OFF for 1.5 s', 'Blinks 1500 times', 'Sets brightness to 1500'], answer: 0 },
      { q: 'Why does the LED need the 220 Ω resistor?', options: ['To limit current through the LED', 'To make it blink', 'To store the program'], answer: 0 },
    ],
  },
  {
    id: '1-2',
    title: 'Three LEDs, Different Timing',
    objective: 'LEDs on pins 9, 10, 11 light one at a time: 300 ms, 600 ms, 900 ms.',
    brief: {
      rules: [
        { when: 'LED 1', icon: 'led', then: 'ON 300 ms, then OFF', out: 'led' },
        { when: 'LED 2', icon: 'led', then: 'ON 600 ms, then OFF', out: 'led' },
        { when: 'LED 3', icon: 'led', then: 'ON 900 ms, then OFF', out: 'led' },
      ],
      waves: [
        { label: 'Pin 9', seq: [[1, 300], [0, 1500]] },
        { label: 'Pin 10', seq: [[0, 300], [1, 600], [0, 900]] },
        { label: 'Pin 11', seq: [[0, 900], [1, 900]] },
      ],
    },
    ...threeLeds(),
    blocks: program([
      setPin(9, 'HIGH', 'LED 1 is on pin 9: switch it ON.'),
      wait(300, 'millisecs', 'LED 1 stays on for 300 ms.'),
      setPin(9, 'LOW', 'Turn LED 1 OFF before the next one, so only one is ever lit.'),
      setPin(10, 'HIGH', 'LED 2 on pin 10 comes on.'),
      wait(600, 'millisecs', '600 ms for LED 2.'),
      setPin(10, 'LOW', 'LED 2 OFF.'),
      setPin(11, 'HIGH', 'LED 3 on pin 11 comes on.'),
      wait(900, 'millisecs', '900 ms for LED 3.'),
      setPin(11, 'LOW', 'LED 3 OFF. The stack repeats from LED 1.'),
    ]),
    code: `void setup()
{
  pinMode(9, OUTPUT);
  pinMode(10, OUTPUT);
  pinMode(11, OUTPUT);
}

void loop()
{
  digitalWrite(9, HIGH);
  delay(300);
  digitalWrite(9, LOW);
  digitalWrite(10, HIGH);
  delay(600);
  digitalWrite(10, LOW);
  digitalWrite(11, HIGH);
  delay(900);
  digitalWrite(11, LOW);
}`,
    checks: [{ env: {}, label: 'Sequence and timing' }],
    controls: [],
    io: {},
    report: {
      expected: 'LED 1 lights for 0.3 s, then LED 2 for 0.6 s, then LED 3 for 0.9 s. Never two at once. The cycle is 1.8 s.',
      conclusion: "Switching each LED OFF before the next one goes ON keeps a strict one-at-a-time sequence, and each wait block sets that LED's time.",
    },
    quiz: [
      { q: 'How long is one full cycle?', options: ['1.8 s', '0.9 s', '3 s'], answer: 0 },
      { q: 'What keeps two LEDs from being ON together?', options: ['Setting LOW before the next HIGH', 'Using different resistors', 'Using pins 9 to 11'], answer: 0 },
    ],
  },
  {
    id: '1-3',
    title: 'Reverse LED Sequence',
    objective: 'Same three LEDs, now in reverse: LED 3, LED 2, LED 1, each for 1 second.',
    brief: {
      rules: [
        { when: 'First', icon: 'led', then: 'LED 3 (pin 11) for 1 s', out: 'led' },
        { when: 'Then', icon: 'led', then: 'LED 2 (pin 10) for 1 s', out: 'led' },
        { when: 'Then', icon: 'led', then: 'LED 1 (pin 9) for 1 s', out: 'led' },
      ],
      waves: [
        { label: 'Pin 11', seq: [[1, 1000], [0, 2000]] },
        { label: 'Pin 10', seq: [[0, 1000], [1, 1000], [0, 1000]] },
        { label: 'Pin 9', seq: [[0, 2000], [1, 1000]] },
      ],
    },
    ...threeLeds(),
    reuse: '1-2',
    blocks: program([
      setPin(11, 'HIGH', 'Start from LED 3 on pin 11.'),
      wait(1, 'secs', '1 secs is the same as 1000 millisecs.'),
      setPin(11, 'LOW', 'LED 3 OFF.'),
      setPin(10, 'HIGH', 'Then LED 2 on pin 10.'),
      wait(1, 'secs', 'One second again.'),
      setPin(10, 'LOW', 'LED 2 OFF.'),
      setPin(9, 'HIGH', 'Finally LED 1 on pin 9.'),
      wait(1, 'secs', 'One second.'),
      setPin(9, 'LOW', 'LED 1 OFF, then the order repeats: 3, 2, 1.'),
    ]),
    code: `void setup()
{
  pinMode(11, OUTPUT);
  pinMode(10, OUTPUT);
  pinMode(9, OUTPUT);
}

void loop()
{
  digitalWrite(11, HIGH);
  delay(1000);
  digitalWrite(11, LOW);
  digitalWrite(10, HIGH);
  delay(1000);
  digitalWrite(10, LOW);
  digitalWrite(9, HIGH);
  delay(1000);
  digitalWrite(9, LOW);
}`,
    checks: [{ env: {}, label: 'Reverse order, 1 s each' }],
    controls: [],
    io: {},
    report: {
      expected: 'The light walks right to left: LED 3, LED 2, LED 1, one second each, then repeats every 3 s.',
      conclusion: 'The hardware is unchanged from Task 2. Reordering the blocks reverses the sequence.',
    },
    quiz: [
      { q: 'What changed from Task 2 to Task 3?', options: ['Only the order and wait times of the blocks', 'The wiring', 'The resistor values'], answer: 0 },
      { q: 'Which pin lights first?', options: ['11', '9', '13'], answer: 0 },
    ],
  },
  {
    id: '1-4',
    title: 'Push Button LED Control',
    objective: 'Button on pin 2, LED on pin 13. Pressed: LED ON. Released: LED OFF.',
    brief: {
      rules: [
        { when: 'Button pressed', icon: 'button', then: 'LED ON', out: 'led' },
        { when: 'Button released', icon: 'button', then: 'LED OFF', out: 'led' },
      ],
      waves: [],
    },
    ...buttonLed(),
    blocks: program([
      ifElse(
        cmp(readDigital(2, 'Read pin 2, where the button is wired. It gives HIGH when pressed.'), 'EQ', highLow('HIGH', 'Compare with HIGH: is the button pressed?'), 'The "=" block asks a yes or no question.'),
        [setPin(13, 'HIGH', 'Yes, pressed: LED on pin 13 ON.')],
        [setPin(13, 'LOW', 'No, released: LED OFF.')],
        'If then else picks one of two paths every time the stack runs.'
      ),
    ]),
    code: `void setup()
{
  pinMode(2, INPUT);
  pinMode(13, OUTPUT);
}

void loop()
{
  if (digitalRead(2) == HIGH) {
    digitalWrite(13, HIGH);
  } else {
    digitalWrite(13, LOW);
  }
}`,
    checks: [
      { env: { button: false }, label: 'Button released' },
      { env: { button: true }, label: 'Button held' },
    ],
    controls: [{ type: 'hold', key: 'button', label: 'Hold the button', part: 'btn' }],
    io: { digital: { 2: (e) => e.button } },
    report: {
      expected: 'The LED is ON exactly while the button is held and goes OFF the moment it is released.',
      conclusion: '"read digital pin" turns the button into HIGH or LOW. The 10 kΩ pull-down keeps the reading a clean LOW when the button is up.',
    },
    quiz: [
      { q: 'What does the 10 kΩ resistor on pin 2 do?', options: ['Holds the pin LOW when released', 'Limits LED current', 'Makes the LED blink'], answer: 0 },
      { q: 'What does "read digital pin 2" give while pressed?', options: ['HIGH', 'LOW', '1023'], answer: 0 },
    ],
  },
  {
    id: '1-5',
    title: 'Push Button Activated Blinking',
    objective: 'Each press blinks the LED exactly three times (500 ms ON, 500 ms OFF), then it stays OFF.',
    brief: {
      rules: [
        { when: 'Button pressed', icon: 'button', then: 'Blink 3 times', out: 'led' },
        { when: 'After 3 blinks', icon: 'clock', then: 'LED stays OFF until next press', out: 'led' },
      ],
      waves: [{ label: 'Pin 13', seq: [[1, 500], [0, 500], [1, 500], [0, 500], [1, 500], [0, 1500]] }],
    },
    ...buttonLed(),
    reuse: '1-4',
    blocks: program([
      ifThen(
        cmp(readDigital(2, 'Read the button on pin 2.'), 'EQ', highLow('HIGH'), 'Is it pressed?'),
        [
          repeat(3, [
            setPin(13, 'HIGH', 'LED ON.'),
            wait(500, 'millisecs', 'ON for 500 ms.'),
            setPin(13, 'LOW', 'LED OFF.'),
            wait(500, 'millisecs', 'OFF for 500 ms. That is one blink.'),
          ], 'repeat 3 times runs the blink exactly three times.'),
          repeatWhile(cmp(readDigital(2, 'Keep checking the button.'), 'EQ', highLow('HIGH'), 'Still pressed?'), [], 'Wait here until the button is released, so holding it does not blink again.'),
        ],
        'Nothing happens until the button reads HIGH.'
      ),
    ]),
    code: `void setup()
{
  pinMode(2, INPUT);
  pinMode(13, OUTPUT);
}

void loop()
{
  if (digitalRead(2) == HIGH) {
    for (int counter = 0; counter < 3; ++counter) {
      digitalWrite(13, HIGH);
      delay(500);
      digitalWrite(13, LOW);
      delay(500);
    }
    while (digitalRead(2) == HIGH) {
    }
  }
}`,
    checks: [
      { env: { button: false }, label: 'Button not pressed' },
      { env: { button: true }, label: 'Button pressed and held' },
    ],
    controls: [{ type: 'hold', key: 'button', label: 'Press the button', part: 'btn' }],
    io: { digital: { 2: (e) => e.button } },
    report: {
      expected: 'One press gives three blinks over 3 s, then the LED stays dark. Holding the button does not repeat the blinks.',
      conclusion: 'A repeat block runs the blink a fixed number of times, and waiting for release turns a held button into a single event.',
    },
    quiz: [
      { q: 'Why use "repeat 3 times"?', options: ['To blink exactly three times', 'To wait 3 seconds', 'To use pin 3'], answer: 0 },
      { q: 'What does the "repeat while" at the end prevent?', options: ['Repeating blinks while the button is held', 'The LED burning out', 'Serial errors'], answer: 0 },
    ],
  },
];
