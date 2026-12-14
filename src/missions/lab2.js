import { combine, rails, ledUnit, buzzerUnit, pirUnit, ultrasonicUnit } from './kit.js';
import { program, setPin, wait, ifElse, cmp, logic, readDigital, highLow, setVar, getVar, speaker, speakerOff, serial, ultrasonic } from '../blocks/dsl.js';

export const distanceControl = { type: 'range', key: 'distance', label: 'Object distance', min: 2, max: 360, step: 1, unit: 'cm', read: 'echo', part: 'us', presets: [{ label: 'Near 10 cm', value: 10 }, { label: 'Far 80 cm', value: 80 }, { label: 'No object', value: 332 }] };

const ULTRA = `long readUltrasonicDistance(int triggerPin, int echoPin)
{
  pinMode(triggerPin, OUTPUT);
  digitalWrite(triggerPin, LOW);
  delayMicroseconds(2);
  digitalWrite(triggerPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(triggerPin, LOW);
  pinMode(echoPin, INPUT);
  return pulseIn(echoPin, HIGH);
}`;

export const readDistance = (why = 'TRIG is on pin 9 and ECHO on pin 10, exactly as wired. The block fires a ping and turns the echo time into cm.') => ultrasonic(9, 10, why);

export default [
  {
    id: '2-1',
    title: 'Motion-Activated Buzzer',
    objective: 'PIR sensor on pin 2 and buzzer on pin 8. Motion: buzzer ON. No motion: buzzer OFF. Show the status on the Serial Monitor.',
    brief: {
      rules: [
        { when: 'Motion detected', icon: 'pir', then: 'Buzzer ON', out: 'buzzer' },
        { when: 'No motion', icon: 'pir', then: 'Buzzer OFF', out: 'buzzer' },
        { when: 'Every reading', icon: 'chip', then: 'Status on Serial Monitor', out: 'serial' },
      ],
      waves: [],
    },
    ...combine(rails(), pirUnit({ pin: 2, c: 14 }), buzzerUnit({ pin: 8, c: 24 })),
    blocks: program(
      [
        setVar('motion', readDigital(2, 'The PIR signal wire goes to pin 2. HIGH means it sees movement.'), 'Store the reading in a variable called motion, so we can use it twice.'),
        ifElse(
          cmp(getVar('motion'), 'EQ', highLow('HIGH'), 'Did the PIR see movement?'),
          [speaker(8, 1000, 'The buzzer is on pin 8. 1000 Hz is a clear alarm beep.'), serial('Motion detected', true, 'Report it on the Serial Monitor.')],
          [speakerOff(8, 'No movement: silence the buzzer.'), serial('No motion', true, 'Report the quiet state too.')],
          'Two paths: alarm or quiet.'
        ),
        wait(500, 'millisecs', 'Check twice a second so the monitor stays readable.'),
      ],
      ['motion']
    ),
    code: `int motion = 0;

void setup()
{
  pinMode(2, INPUT);
  Serial.begin(9600);
  pinMode(8, OUTPUT);
}

void loop()
{
  motion = digitalRead(2);
  if (motion == HIGH) {
    tone(8, 1000);
    Serial.println("Motion detected");
  } else {
    noTone(8);
    Serial.println("No motion");
  }
  delay(500);
}`,
    checks: [
      { env: { motion: false }, label: 'Nobody there' },
      { env: { motion: true }, label: 'Someone walks past' },
    ],
    controls: [{ type: 'toggle', key: 'motion', label: 'Someone walks past', on: 'Walking', off: 'Nobody', part: 'pir' }],
    io: { digital: { 2: (e) => e.motion } },
    report: {
      expected: 'With someone moving in front of the PIR, the buzzer sounds and the monitor prints "Motion detected". When the area is still, the buzzer stops and "No motion" is printed.',
      conclusion: 'A PIR sensor gives a simple digital output, so one "read digital pin" and an if then else are enough to drive an alarm and log its state.',
    },
    quiz: [
      { q: 'What kind of signal does the PIR give the Arduino?', options: ['Digital HIGH or LOW', 'Analog 0 to 1023', 'A colour'], answer: 0 },
      { q: 'Which block silences the buzzer?', options: ['turn off speaker on pin 8', 'set pin 8 to HIGH', 'print to serial monitor'], answer: 0 },
    ],
  },
  {
    id: '2-2',
    title: 'Distance Warning System',
    objective: 'Measure distance with the ultrasonic sensor and print it. LED ON when an object is closer than 20 cm, OFF beyond 20 cm.',
    brief: {
      rules: [
        { when: 'Closer than 20 cm', icon: 'ultrasonic', then: 'LED ON', out: 'led' },
        { when: '20 cm or more', icon: 'ultrasonic', then: 'LED OFF', out: 'led' },
        { when: 'Every reading', icon: 'chip', then: 'Distance on Serial Monitor', out: 'serial' },
      ],
      waves: [],
    },
    ...combine(rails(), ultrasonicUnit({ c: 14 }), ledUnit({ id: 'led', pin: 13, c: 24, color: 'red', pinWhy: 'The warning LED uses pin 13, a free digital output.' })),
    blocks: program(
      [
        setVar('distance', readDistance(), 'Keep the measured distance in a variable.'),
        serial('Distance: ', false, 'Print the label without a new line...'),
        serial(getVar('distance'), false, '...then the number...'),
        serial(' cm', true, '...then the unit, and end the line.'),
        ifElse(
          cmp(getVar('distance'), 'LT', 20, 'Closer than 20 cm?'),
          [setPin(13, 'HIGH', 'Too close: warning LED ON.')],
          [setPin(13, 'LOW', 'Far enough: LED OFF.')],
          'The warning decision.'
        ),
        wait(200, 'millisecs', 'Measure about five times a second.'),
      ],
      ['distance']
    ),
    code: `int distance = 0;

${ULTRA}

void setup()
{
  Serial.begin(9600);
  pinMode(13, OUTPUT);
}

void loop()
{
  distance = 0.01723 * readUltrasonicDistance(9, 10);
  Serial.print("Distance: ");
  Serial.print(distance);
  Serial.println(" cm");
  if (distance < 20) {
    digitalWrite(13, HIGH);
  } else {
    digitalWrite(13, LOW);
  }
  delay(200);
}`,
    checks: [
      { env: { distance: 10 }, label: 'Object at 10 cm' },
      { env: { distance: 20 }, label: 'Object at exactly 20 cm' },
      { env: { distance: 80 }, label: 'Object at 80 cm' },
    ],
    controls: [distanceControl],
    io: { echo: { 10: (e) => e.distance } },
    report: {
      expected: 'The monitor prints the distance about five times a second. Moving the object under 20 cm lights the LED; moving it back to 20 cm or more turns it off.',
      conclusion: 'The ultrasonic block turns the echo time into centimetres (time x 0.034 / 2), and one comparison with 20 cm drives the warning LED.',
    },
    quiz: [
      { q: 'Why is the echo time divided by 2?', options: ['The ping travels to the object and back', 'The sensor has two cans', 'To convert mm to cm'], answer: 0 },
      { q: 'At exactly 20 cm the LED is:', options: ['OFF', 'ON', 'Blinking'], answer: 0 },
    ],
  },
  {
    id: '2-3',
    title: 'Smart Parking Indicator',
    objective: 'Green LED when the distance is over 30 cm, red at 30 cm or less, only one at a time. Invalid readings (like 332 cm) must never turn green on.',
    brief: {
      rules: [
        { when: 'Distance over 30 cm', icon: 'ultrasonic', then: 'Green ON, red OFF', out: 'led' },
        { when: '30 cm or less', icon: 'ultrasonic', then: 'Red ON, green OFF', out: 'led' },
        { when: 'Invalid reading', icon: 'warn', then: 'Green stays OFF', out: 'led' },
      ],
      waves: [],
    },
    ...combine(
      rails(),
      ultrasonicUnit({ c: 14 }),
      ledUnit({ id: 'green', pin: 6, c: 24, color: 'green', wire: 'green', label: 'green LED', pinWhy: 'Green on pin 6 and red on pin 7: two neighbouring free pins, one per LED.' }),
      ledUnit({ id: 'red', pin: 7, c: 31, color: 'red', wire: 'orange', label: 'red LED', pinWhy: 'Red goes to pin 7, right next to green.' })
    ),
    blocks: program(
      [
        setVar('distance', readDistance(), 'Measure once and keep it.'),
        serial('Distance: ', false, 'Print the measurement.'),
        serial(getVar('distance'), false),
        serial(' cm', true),
        ifElse(
          logic(cmp(getVar('distance'), 'LTE', 0, 'Zero or less is impossible.'), 'OR', cmp(getVar('distance'), 'GT', 300, 'Over 300 cm is a lost echo, like 332.'), 'Invalid if either is true.'),
          [setPin(6, 'LOW', 'Invalid: green must stay OFF.'), setPin(7, 'LOW', 'Red OFF too: we cannot trust this reading.'), serial('Invalid reading', true)],
          [
            ifElse(
              cmp(getVar('distance'), 'GT', 30, 'More than 30 cm away?'),
              [setPin(7, 'LOW', 'Red OFF first...'), setPin(6, 'HIGH', '...then green ON: never both.'), serial('Space free', true)],
              [setPin(6, 'LOW', 'Green OFF first...'), setPin(7, 'HIGH', '...then red ON.'), serial('Too close', true)],
              'A valid reading: free or too close.'
            ),
          ],
          'Check that the reading makes sense before trusting it.'
        ),
        wait(200, 'millisecs'),
      ],
      ['distance']
    ),
    code: `int distance = 0;

${ULTRA}

void setup()
{
  Serial.begin(9600);
  pinMode(6, OUTPUT);
  pinMode(7, OUTPUT);
}

void loop()
{
  distance = 0.01723 * readUltrasonicDistance(9, 10);
  Serial.print("Distance: ");
  Serial.print(distance);
  Serial.println(" cm");
  if (distance <= 0 || distance > 300) {
    digitalWrite(6, LOW);
    digitalWrite(7, LOW);
    Serial.println("Invalid reading");
  } else {
    if (distance > 30) {
      digitalWrite(7, LOW);
      digitalWrite(6, HIGH);
      Serial.println("Space free");
    } else {
      digitalWrite(6, LOW);
      digitalWrite(7, HIGH);
      Serial.println("Too close");
    }
  }
  delay(200);
}`,
    checks: [
      { env: { distance: 15 }, label: 'Car at 15 cm' },
      { env: { distance: 30 }, label: 'Car at exactly 30 cm' },
      { env: { distance: 31 }, label: 'Car at 31 cm' },
      { env: { distance: 332 }, label: 'Invalid 332 cm reading' },
    ],
    controls: [distanceControl],
    io: { echo: { 10: (e) => e.distance } },
    report: {
      expected: 'Above 30 cm only the green LED is lit ("Space free"). At 30 cm or closer only the red LED is lit ("Too close"). With no object the sensor reports about 332 cm, which is rejected: both LEDs stay off and "Invalid reading" is printed.',
      conclusion: 'Checking that the reading is valid before using it stops a sensor fault from showing a false "free" space. Turning one LED off before the other goes on keeps them exclusive.',
    },
    quiz: [
      { q: 'A reading of 332 cm makes the green LED:', options: ['Stay OFF', 'Turn ON', 'Blink'], answer: 0 },
      { q: 'At exactly 30 cm which LED is ON?', options: ['Red', 'Green', 'Both'], answer: 0 },
    ],
  },
];
