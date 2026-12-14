// Every cited fact in the platform: short excerpts quoted from the source (lab sheet headings and task text as printed).
// lines: what the source says (shown on the paper), marks: the exact words to highlight.

const SHEET = {
  1: { doc: 'Lab Exercise 1', short: 'Lab sheet, week 1' },
  2: { doc: 'Lab Work 02', short: 'Lab sheet, week 2' },
  3: { doc: 'Lab Week 03', short: 'Lab sheet, week 3' },
  4: { doc: 'Lab Work 04', short: 'Lab sheet, week 4' },
  5: { doc: 'Lab Work 05', short: 'Lab sheet, week 5' },
};

const sheet = (week, page, heading, lines, marks) => ({
  kind: 'Lab sheet',
  publisher: 'ATI00101 Introduction to Internet of Things',
  title: SHEET[week].doc,
  short: SHEET[week].short,
  where: `${SHEET[week].doc}, page ${page}`,
  heading,
  lines,
  marks,
});

// The task text of every lab question, from the five course lab sheets
export const LAB_SHEETS = {
  '1-1': sheet(1, 1, 'Question 1: LED with Short Delay', ['Task 1: Connect an LED to pin 13 of the Arduino. Write a program to turn the LED ON for 500 ms and OFF for 1500 ms. Repeat the pattern continuously.'], ['pin 13', 'ON for 500 ms and OFF for 1500 ms']),
  '1-2': sheet(1, 1, 'Question 2: Three LEDs – Different Timing', ['Task 2: Connect three LEDs to pins 9, 10 and 11. Turn ON LED 1 for 300 ms, LED 2 for 600 ms, and LED 3 for 900 ms. Only one LED should be ON at a time. Turn each LED OFF before switching to the next LED and repeat the sequence.'], ['pins 9, 10 and 11', '300 ms', '600 ms', '900 ms', 'Only one LED should be ON at a time']),
  '1-3': sheet(1, 1, 'Question 3: Reverse LED Sequence', ['Task 3: Connect three LEDs to pins 9, 10 and 11. Write a program that turns the LEDs ON in the following order:', 'LED 3 → LED 2 → LED 1', 'Each LED should remain ON for 1 second before switching to the next LED. Repeat the sequence continuously.'], ['LED 3 → LED 2 → LED 1', '1 second']),
  '1-4': sheet(1, 2, 'Question 4: Push Button – LED Control', ['Task 4: Connect a push button to pin 2 and an LED to pin 13. Write a program so that when the button is pressed, the LED turns ON, and when the button is released, the LED turns OFF.'], ['pin 2', 'pin 13', 'pressed, the LED turns ON', 'released, the LED turns OFF']),
  '1-5': sheet(1, 2, 'Question 5: Push Button Activated Blinking', ['Task 5: Connect a push button to pin 2 and an LED to pin 13. When the button is pressed, the LED should blink three times, with the LED ON for 500 ms and OFF for 500 ms. After three blinks, the LED should remain OFF until the button is pressed again.'], ['blink three times', 'ON for 500 ms and OFF for 500 ms', 'remain OFF until the button is pressed again']),
  '2-1': sheet(2, 1, 'Question 1: Motion-Activated Buzzer Using PIR Sensor', ['Task 1: Connect a PIR sensor and a buzzer to an Arduino board. Write a program that detects movement and turns the buzzer ON when motion is detected and OFF when no motion is detected. Display the PIR sensor status on the Serial Monitor.'], ['buzzer ON when motion is detected', 'OFF when no motion is detected', 'Serial Monitor']),
  '2-2': sheet(2, 1, 'Question 2: Distance Warning System using Ultrasonic Sensor', ['Task 2: Connect an ultrasonic sensor and an LED to the Arduino. Measure the distance of an object and display the distance on the Serial Monitor. Turn the LED ON when an object comes closer than 20 cm and turn it OFF when the object moves beyond 20 cm.'], ['Serial Monitor', 'ON when an object comes closer than 20 cm', 'OFF when the object moves beyond 20 cm']),
  '2-3': sheet(2, 1, 'Question 3: Smart Parking Indicator Using an Ultrasonic Sensor', ['Task 3: Design and implement a simple smart parking indicator using an ultrasonic sensor and two LEDs. The system should measure the distance between the sensor and an object and display the measured distance on the Serial Monitor.', '• Green LED ON → Distance is greater than 30 cm.', '• Red LED ON → Distance is 30 cm or less.', '• Only one LED should be ON at a time.', '• Invalid distance readings (e.g., an unusually large or out-of-range value such as 332 cm) should be handled using an appropriate exception/validation condition. In such cases, the system must not turn the Green LED ON.'], ['greater than 30 cm', '30 cm or less', '332 cm', 'must not turn the Green LED ON']),
  '3-1': sheet(3, 1, 'Question 1. Push Button Controlled Servo and LED', ['Task 1: Connect a push button, an LED, and a servo motor to the Arduino. Write a program so that when the button is pressed:', '• The LED turns ON.', '• The servo moves to 180°.', 'When the button is released:', '• The LED turns OFF.', '• The servo returns to 0°.'], ['The servo moves to 180°', 'The servo returns to 0°']),
  '3-2': sheet(3, 1, 'Question 2: Gas/Smoke Alert System', ['Task 2: Connect a gas/smoke sensor and an LED, buzzer to the Arduino. Write a program to monitor the sensor reading continuously. When the detected gas/smoke level exceeds a specified threshold (set a threshold as 410), activate the LED and buzzer as an alert. Display the sensor readings on the Serial Monitor.'], ['set a threshold as 410', 'activate the LED and buzzer']),
  '3-3': sheet(3, 1, 'Question 3: RGB LED Color Sequence', ['Task 3: Connect an RGB LED to the Arduino. Write a program to display the following color sequence:', 'Red → Green → Blue → Yellow → Purple', 'Each color should remain ON for 1 second before changing to the next color. Repeat the sequence continuously.'], ['Red → Green → Blue → Yellow → Purple', '1 second']),
  '4-1': sheet(4, 1, 'Question 1: Distance Measurement Using Ultrasonic Sensor and LCD Display', ['Task: Connect an ultrasonic sensor and an LCD display to the Arduino board. Write an Arduino program to measure the distance of an object using the ultrasonic sensor and display the measured distance on the LCD screen. Observe the LCD display and verify that the distance readings are updated correctly as the object moves closer to or farther away from the sensor.'], ['display the measured distance on the LCD screen']),
  '4-2': sheet(4, 1, 'Question 2: Motion Detection Using PIR Sensor and LCD Display', ['Task: Connect a PIR motion sensor and an LCD display to the Arduino board. Write an Arduino program to detect movement using the PIR sensor and display the corresponding status on the LCD screen.', '• "Motion Detected" when movement is detected.', '• "No Motion" when no movement is detected.'], ['"Motion Detected"', '"No Motion"']),
  '4-3': sheet(4, 1, 'Question 3: Gas Detection and Buzzer Alert System Using LCD Display', ['Task: Connect a gas detection sensor, buzzer and LCD display to the Arduino board. Write an Arduino program to monitor the gas sensor readings and generate an alert when the detected gas level exceeds the specified threshold.', '1. Continuously monitor the gas sensor readings.', '2. If the gas sensor value exceeds 490, activate the buzzer.', '3. Display "Gas Detected!" on the LCD screen when the gas level exceeds the threshold.', '4. Display "Gas Not Detected" when the gas level is within the acceptable range.', '5. Ensure that the buzzer remains OFF when gas is not detected.'], ['exceeds 490', '"Gas Detected!"', '"Gas Not Detected"', 'buzzer remains OFF']),
  '4-4': sheet(4, 2, 'Question 4: Temperature Measurement Using Temperature Sensor and LCD Display', ['Task: Connect a TMP36 temperature sensor and an LCD display to the Arduino board. Write an Arduino program to measure the surrounding temperature using the TMP36 sensor and display the temperature reading on the LCD screen.', '1. Analog-to-Digital Conversion (Voltage)', 'Voltage (V)=Sensor Reading*5.0/1023.0', '2. Voltage to Temperature (Celsius)', 'Temperature (°C) = (Voltage − 0.5) × 100', 'Display the calculated temperature on the LCD screen, including the degree Celsius (°C) symbol.'], ['Voltage (V)=Sensor Reading*5.0/1023.0', 'Temperature (°C) = (Voltage − 0.5) × 100', 'degree Celsius (°C) symbol']),
  '5-1': sheet(5, 1, 'Question 1: Automatic Streetlight Control Using an LDR and LCD', ['Task: Design, implement, and test an Arduino program that meets the following requirements:', '• Connect the LDR sensor to the Arduino Uno and read its analog value.', '• Use a threshold value of 500 to determine the light condition.', '• Display an appropriate status message on the LCD: “LIGHT ON” or “LIGHT OFF”, according to the LDR reading.', '• Continuously monitor the sensor and update the LCD whenever the detected condition changes.', 'Hint: Use a condition based on LDR_val > 500. Select the correct ON/OFF action according to the sensor reading and the circuit design.'], ['threshold value of 500', '“LIGHT ON”', '“LIGHT OFF”', 'LDR_val > 500']),
  '5-2': sheet(5, 1, 'Question 2: Force Detection Using a Force Sensor, LCD, and LED', ['Task: Design, implement, and test an Arduino program that meets the following requirements:', '• Connect the force sensor to the Arduino Uno and read its analog value.', '• Display the measured force-sensor value on the LCD.', '• Compare the reading with the threshold value of 500.', '• When force_val > 500, turn the LED ON and display an appropriate message on the LCD.', '• When force_val is 500 or below, turn the LED OFF and display the corresponding status.'], ['threshold value of 500', 'force_val > 500, turn the LED ON', '500 or below, turn the LED OFF']),
  '5-3': sheet(5, 2, 'Question 3: Flex Sensor-Based Bending Detection Using an LED and Buzzer', ['Task: Design, implement, and test an Arduino program that meets the following requirements:', '• Connect the flex sensor to the Arduino Uno and read its analog value while the sensor is bent gradually.', '• Use the measured sensor value to determine whether the flex sensor has reached the selected bending threshold.', '• Turn a single LED ON when the bending level crosses the selected threshold; otherwise, keep the LED OFF.', '• Activate the buzzer to produce a sound when the bending level increases beyond the selected threshold.', '• Test the circuit at different bending levels and observe how the LED and buzzer respond.'], ['selected bending threshold', 'single LED ON', 'Activate the buzzer']),
};

const doc = (kind, publisher, title, short, url) => (facts) => ({ kind, publisher, title, short, url, facts });

const HCSR04 = doc('Datasheet', 'ElecFreaks', 'Ultrasonic Ranging Module HC - SR04', 'HC-SR04 datasheet', 'https://cdn.sparkfun.com/datasheets/Sensors/Proximity/HCSR04.pdf')({
  ping: { where: 'Page 1, Product features', lines: ['The Module automatically sends eight 40 kHz and detect whether there is a pulse signal back.'], marks: ['sends eight 40 kHz'] },
  trig: { where: 'Page 1, Product features', lines: ['Using IO trigger for at least 10us high level signal,', '… the time from sending ultrasonic to returning.'], marks: ['at least 10us high level signal', 'time from sending ultrasonic to returning'] },
  formula: { where: 'Page 2, Timing diagram', lines: ['Formula: uS / 58 = centimeters …', '… the range = high level time * velocity (340M/S) / 2;'], marks: ['the range = high level time * velocity (340M/S) / 2', 'uS / 58 = centimeters'] },
  range: { where: 'Page 1, Product features and Electric Parameter', lines: ['HC - SR04 provides 2cm - 400cm non-contact measurement function', 'MeasuringAngle 15 degree'], marks: ['2cm - 400cm', 'MeasuringAngle 15 degree'] },
});

const MQ2 = doc('Datasheet', 'Datasheet hosted by Pololu', 'MQ-2 Semiconductor Sensor for Combustible Gas', 'MQ-2 datasheet', 'https://www.pololu.com/file/0J309/MQ2.pdf')({
  heater: { where: 'Page 1, Technical Data', lines: ['VH used to supply certified working temperature to the sensor', 'Heater Voltage VH 5.0V±0.2V ACorDC'], marks: ['VH used to supply certified working temperature to the sensor', '5.0V±0.2V'] },
  film: { where: 'Page 1', lines: ['The sensor’s conductivity is more higher along with the gas concentration rising.', 'High sensitivity to LPG, Propane and Hydrogen'], marks: ['conductivity is more higher along with the gas concentration rising', 'LPG, Propane and Hydrogen'] },
  divider: { where: 'Page 1 and 2, Basic test loop', lines: ['… load resistance（RL）whom is in series with sensor.', 'Rs=(Vc/VRL-1)×RL'], marks: ['load resistance（RL）whom is in series with sensor'] },
  pins: { where: 'Page 2, Structure and configuration', lines: ['… 6 pin, 4 of them are used to fetch signals, and other 2 are used for providing heating current.'], marks: ['6 pin, 4 of them are used to fetch signals', 'other 2 are used for providing heating current'] },
});

const FSR = doc('Datasheet', 'Interlink Electronics', 'FSR 402 Data Sheet', 'FSR 402 datasheet', 'https://cdn.sparkfun.com/assets/8/a/1/2/0/2010-10-26-DataSheet-FSR402-Layout2.pdf')({
  pad: { where: 'Page 1, Description', lines: ['… devices that exhibit a decrease in resistance with increase in force applied to the surface of the sensor.'], marks: ['decrease in resistance with increase in force'] },
  divider: { where: 'Page 3, Application Information', lines: ['… tied to a measuring resistor in a voltage divider configuration', 'In the shown configuration, the output voltage increases with increasing force.'], marks: ['voltage divider configuration', 'the output voltage increases with increasing force'] },
});

const SG90 = doc('Datasheet', 'Tower Pro (via FriendlyWire)', 'SG90 9 g Micro Servo', 'SG90 datasheet', 'https://www.friendlywire.com/projects/ne555-servo-safe/SG90-datasheet.pdf')({
  inside: { where: 'Page 1', lines: ['Servo can rotate approximately 180 degrees (90 in each direction)', 'Operating voltage: 4.8 V (~5V)'], marks: ['rotate approximately 180 degrees', '4.8 V (~5V)'] },
  wires: { where: 'Page 3', lines: ['The wire colors are Red = Battery(+) Brown = Battery(-) Orange = Signal'], marks: ['Red = Battery(+)', 'Brown = Battery(-)', 'Orange = Signal'] },
  pulse: { where: 'Page 2 and 7', lines: ['Rotational Range: 180°', 'Pulse Cycle: ca. 20 ms', '20 ms (50 Hz) PWM Period'], marks: ['Pulse Cycle: ca. 20 ms', '20 ms (50 Hz)'] },
});

const FLEX = doc('Product page', 'Spectra Symbol', 'Flex Sensors: Original Flex & SpectraFlex Datasheets', 'Spectra Symbol', 'https://www.spectrasymbol.com/resistive-flex-sensors')({
  strip: { where: 'Resistive flex sensors', lines: ['A flex sensor is a variable resistor.', 'It works by increasing the resistance in the circuit the more the component bends.'], marks: ['variable resistor', 'increasing the resistance in the circuit the more the component bends'] },
});

const PIR = doc('Guide', 'Adafruit Learning System', 'PIR Motion Sensor', 'Adafruit PIR guide', 'https://learn.adafruit.com/pir-passive-infrared-proximity-motion-sensor/overview')({
  heat: { where: 'Overview', lines: ['… which can detect levels of infrared radiation …', '… almost always used to detect whether a human has moved in or out of the sensors range …'], marks: ['detect levels of infrared radiation', 'whether a human has moved in or out of the sensors range'] },
  zone: { where: 'Overview', lines: ['Sensitivity range: up to 20 feet (6 meters) 110° x 70° detection range'], marks: ['up to 20 feet (6 meters)', '110° x 70°'] },
});

const TMP36 = doc('Guide', 'Adafruit Learning System', 'TMP36 Temperature Sensor', 'Adafruit TMP36 guide', 'https://learn.adafruit.com/tmp36-temperature-sensor/overview')({
  volts: { where: 'Overview', lines: ['Temp in °C = [(Vout in mV) - 500] / 10'], marks: ['[(Vout in mV) - 500] / 10'] },
});

const LDR = doc('Guide', 'Adafruit Learning System', 'Photocells', 'Adafruit photocell guide', 'https://learn.adafruit.com/photocells/overview')({
  range: { where: 'Overview', lines: ['Resistance range: 200KΩ (dark) to 10KΩ (10 lux brightness)'], marks: ['200KΩ (dark)', '10KΩ (10 lux brightness)'] },
});

const UNO = doc('Documentation', 'Arduino', 'UNO R3', 'Arduino docs', 'https://docs.arduino.cc/hardware/uno-rev3/')({
  board: { where: 'Overview', lines: ['… a microcontroller board based on the ATmega328P.', '… 14 digital input/output pins (of which 6 can be used as PWM outputs) …', '… 6 analog inputs …'], marks: ['based on the ATmega328P', '14 digital input/output pins', '6 can be used as PWM outputs', '6 analog inputs'] },
});

export const DOCS = { hcsr04: HCSR04, mq2: MQ2, fsr: FSR, sg90: SG90, flex: FLEX, pir: PIR, tmp36: TMP36, ldr: LDR, uno: UNO };

// Resolve 'doc.fact' or a lab sheet mission id into one viewable citation
export function cite(ref) {
  if (LAB_SHEETS[ref]) return LAB_SHEETS[ref];
  const [d, f] = ref.split('.');
  const src = DOCS[d];
  const fact = src?.facts[f];
  if (!fact) return null;
  return { kind: src.kind, publisher: src.publisher, title: src.title, short: src.short, url: src.url, where: fact.where, lines: fact.lines, marks: fact.marks };
}

// Which explainer chapter leans on which source (explainer id -> chapter title -> ref)
export const CHAPTER_SOURCES = {
  ultrasonic: { 'Ping and echo': 'hcsr04.ping', 'Trig and echo': 'hcsr04.trig', 'Measure it': 'hcsr04.formula', 'Bad readings': 'hcsr04.range' },
  gas: { 'Heated film': 'mq2.heater', 'Gas arrives': 'mq2.film', 'Voltage divider': 'mq2.divider', 'Alarm line': '3-2', 'Six pins': 'mq2.pins' },
  fsr: { 'Press harder': 'fsr.pad', 'Light an LED': 'fsr.divider' },
  servo: { 'Inside view': 'sg90.inside', 'Three wires': 'sg90.wires', 'Pulse = angle': 'sg90.pulse' },
  flex: { 'The strip': 'flex.strip', 'Pick a threshold': '5-3' },
  pir: { 'Body heat': 'pir.heat', 'Sensing zone': 'pir.zone' },
  tmp36: { 'Heat to volts': 'tmp36.volts', 'Two formulas': '4-4' },
  ldr: { 'What it senses': 'ldr.range', 'Day or night': '5-1' },
  arduino: { Explore: 'uno.board', 'The brain': 'uno.board', 'Digital pins': 'uno.board', 'PWM pins': 'uno.board', 'Analog in': 'uno.board' },
};

export function chapterSource(explainerId, chapterTitle) {
  const ref = CHAPTER_SOURCES[explainerId]?.[chapterTitle];
  return ref ? cite(ref) : null;
}
