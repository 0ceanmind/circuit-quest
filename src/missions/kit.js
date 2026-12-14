// Reusable circuit blocks. Each returns { parts, wires, steps } in breadboard coordinates.
// Rows a-e are the lower half, f-j the upper half. Rails: +b/-b near the player.
// Every step carries `say` (what to do), `tip` (what it does) and `why` (why this hole or pin).

// Rail holes skip every sixth column, so nudge to a real hole.
export const rc = (c) => (c % 6 === 0 ? c + 1 : c);

export function combine(...units) {
  return {
    parts: units.flatMap((u) => u.parts || []),
    wires: units.flatMap((u) => u.wires || []),
    steps: units.flatMap((u) => u.steps || []),
  };
}

export function rails() {
  return {
    wires: [
      { id: 'w5v', from: 'uno:5V', to: 'bb:+b2', color: 'red' },
      { id: 'wgnd', from: 'uno:GND1', to: 'bb:-b3', color: 'black' },
    ],
    steps: [
      {
        kind: 'wire',
        wires: ['w5v', 'wgnd'],
        say: 'Feed the rails: Uno 5V to the red + rail, Uno GND to the blue - rail.',
        tip: 'Now every part can reach 5 V and ground from the rails.',
        why: 'The Uno has only one 5V pin. Wiring it to the long rail shares 5 V and GND with every part on the breadboard. Red for 5 V and black for GND is a habit that prevents mistakes.',
      },
    ],
  };
}

export function topRailBridge() {
  return {
    wires: [{ id: 'wbridge', from: 'bb:+b4', to: 'bb:+t4', color: 'red' }],
    steps: [{ kind: 'wire', wires: ['wbridge'], say: 'Bridge 5 V to the top + rail so the upper half has power too.', tip: 'The top and bottom rails are not joined inside the breadboard.', why: 'Parts on the upper half are far from the bottom rail. One short bridge gives the top rail 5 V too.' }],
  };
}

// pin -> resistor -> LED -> GND
export function ledUnit({ id = 'led', pin, c, color = 'red', wire = 'orange', ohms = 220, label, pinWhy }) {
  const r = id + 'R';
  const name = label || `${color} LED`;
  return {
    parts: [
      { id: r, type: 'resistor', ohms, at: { a: 'b' + c, b: 'b' + (c + 3) }, role: 'Limits the LED current to a safe level.' },
      { id, type: 'led', color, drive: pin, label: name, at: { a: 'e' + (c + 3), k: 'e' + (c + 4) } },
    ],
    wires: [
      { id: id + 'W', from: 'uno:' + pin, to: 'bb:a' + c, color: wire },
      { id: id + 'G', from: 'bb:a' + (c + 4), to: 'bb:-b' + rc(c + 4), color: 'black' },
    ],
    steps: [
      { kind: 'place', part: r, say: `Find the 220 Ω resistor and place it from B${c} to B${c + 3}.`, tip: 'It limits current so the LED does not burn out.', why: `It bridges column ${c} (where the pin wire will arrive) to column ${c + 3} (where the LED will sit). Every LED needs a resistor in its path.` },
      { kind: 'place', part: id, say: `Find the ${name} and place it: long leg (anode) in E${c + 3}, short leg in E${c + 4}.`, tip: 'An LED only lets current flow from anode to cathode.', why: `The long leg shares column ${c + 3} with the resistor, so current from the pin reaches it. The short leg gets its own column so we can lead it to GND.` },
      { kind: 'wire', wires: [id + 'W'], say: `Draw a wire from Uno pin ${pin} to A${c}, the resistor's column.`, tip: `Pin ${pin} now feeds the resistor, then the LED.`, why: pinWhy || `The lab sheet uses pin ${pin} for this LED. Any hole in column ${c} works, because the five holes are joined inside.` },
      { kind: 'wire', wires: [id + 'G'], say: `Close the loop: from A${c + 4} to the - rail.`, tip: 'The cathode returns the current to GND.', why: 'Current must flow back to GND to complete the circle. No loop, no light.' },
    ],
  };
}

// 5V -> button -> pin, with a 10k pull-down to GND
export function buttonUnit({ id = 'btn', pin = 2, c }) {
  const r = id + 'R';
  return {
    parts: [
      { id, type: 'button', input: 'button', label: 'push button', at: { legs: ['e' + c, 'e' + (c + 2), 'f' + c, 'f' + (c + 2)] } },
      { id: r, type: 'resistor', ohms: 10000, at: { a: 'c' + (c + 2), b: 'c' + (c + 6) }, role: 'Pull-down: holds the pin at LOW while the button is up.' },
    ],
    wires: [
      { id: id + 'V', from: 'bb:a' + c, to: 'bb:+b' + rc(c), color: 'red' },
      { id: id + 'G', from: 'bb:a' + (c + 6), to: 'bb:-b' + rc(c + 6), color: 'black' },
      { id: id + 'W', from: 'uno:' + pin, to: 'bb:a' + (c + 2), color: 'blue', sig: pin },
    ],
    steps: [
      { kind: 'place', part: id, say: `Find the push button and place it across the middle gap at columns ${c} and ${c + 2}.`, tip: 'The two lower legs join only while the button is held.', why: 'Straddling the gap puts each leg in its own column, so the button can connect them only when pressed.' },
      { kind: 'wire', wires: [id + 'V'], say: `Give the left leg 5 V: from A${c} to the + rail.`, tip: 'Pressing will connect this 5 V to the right leg.', why: 'The button needs a voltage to pass on. When pressed, this 5 V flows through to the pin side.' },
      { kind: 'place', part: r, say: `Find the 10 kΩ resistor and place it from C${c + 2} to C${c + 6}.`, tip: 'This is a pull-down resistor.', why: 'Without it, the pin is connected to nothing when the button is up and reads random HIGH and LOW. The pull-down gently holds it at LOW.' },
      { kind: 'wire', wires: [id + 'G'], say: `Ground the pull-down: from A${c + 6} to the - rail.`, tip: 'Released button: the pin sees GND through 10 kΩ, so LOW.', why: '10 kΩ is large enough that pressing still wins: the pin then reads HIGH.' },
      { kind: 'wire', wires: [id + 'W'], say: `Draw a wire from Uno pin ${pin} to A${c + 2}, the right leg's column.`, tip: 'Pressed reads HIGH, released reads LOW.', why: `The sheet uses pin ${pin} as the button input. Digital pins can read HIGH or LOW, exactly what a button gives.` },
    ],
  };
}

export function buzzerUnit({ id = 'bz', pin = 8, c }) {
  return {
    parts: [{ id, type: 'buzzer', drive: pin, label: 'buzzer', at: { p: 'e' + c, n: 'e' + (c + 3) } }],
    wires: [
      { id: id + 'W', from: 'uno:' + pin, to: 'bb:a' + c, color: 'purple' },
      { id: id + 'G', from: 'bb:a' + (c + 3), to: 'bb:-b' + rc(c + 3), color: 'black' },
    ],
    steps: [
      { kind: 'place', part: id, say: `Find the piezo buzzer and place it: + leg in E${c}, - leg in E${c + 3}.`, tip: 'The + mark on top shows the positive leg.', why: 'Each leg needs its own column so one can be driven by the pin and the other grounded.' },
      { kind: 'wire', wires: [id + 'W'], say: `Draw a wire from Uno pin ${pin} to A${c}.`, tip: 'The play speaker block makes the sound on this pin.', why: `Pin ${pin} is a free digital pin. The Arduino flips it on and off very fast to make a tone.` },
      { kind: 'wire', wires: [id + 'G'], say: `Ground the buzzer: from A${c + 3} to the - rail.`, tip: 'Sound needs a full path back to GND.', why: 'Like every part, the buzzer needs a return path to GND.' },
    ],
  };
}

export function pirUnit({ id = 'pir', pin, c = 14 }) {
  return {
    parts: [{ id, type: 'pir', drive: pin, label: 'PIR sensor', at: { sig: 'j' + c, pwr: 'j' + (c + 1), gnd: 'j' + (c + 2) } }],
    wires: [
      { id: id + 'V', from: 'bb:g' + (c + 1), to: 'bb:+b' + rc(c + 1), color: 'red' },
      { id: id + 'G', from: 'bb:g' + (c + 2), to: 'bb:-b' + rc(c + 2), color: 'black' },
      { id: id + 'W', from: 'uno:' + pin, to: 'bb:h' + c, color: 'yellow', sig: pin },
    ],
    steps: [
      { kind: 'place', part: id, say: `Find the PIR sensor and plug it into J${c}, J${c + 1}, J${c + 2}: Signal, Power, Ground.`, tip: 'The white dome focuses heat from moving bodies.', why: 'Three columns, one per pin. Its dome faces away from you, toward where people walk.' },
      { kind: 'wire', wires: [id + 'V', id + 'G'], say: 'Power it: Power column to the + rail, Ground column to the - rail.', tip: 'The PIR needs 5 V to run.', why: 'The sensor has its own electronics inside that need power before they can sense anything.' },
      { kind: 'wire', wires: [id + 'W'], say: `Draw a wire from the Signal column (H${c}) to Uno pin ${pin}.`, tip: 'Signal goes HIGH while it senses movement.', why: `Motion is a yes or no answer, so a digital pin is enough. The sheet uses pin ${pin}.` },
    ],
  };
}

export function ultrasonicUnit({ id = 'us', trig = 9, echo = 10, c = 14 }) {
  return {
    parts: [{ id, type: 'ultrasonic', label: 'ultrasonic sensor', at: { vcc: 'j' + c, trig: 'j' + (c + 1), echo: 'j' + (c + 2), gnd: 'j' + (c + 3) } }],
    wires: [
      { id: id + 'V', from: 'bb:g' + c, to: 'bb:+b' + rc(c), color: 'red' },
      { id: id + 'G', from: 'bb:g' + (c + 3), to: 'bb:-b' + rc(c + 3), color: 'black' },
      { id: id + 'T', from: 'uno:' + trig, to: 'bb:h' + (c + 1), color: 'yellow' },
      { id: id + 'E', from: 'uno:' + echo, to: 'bb:h' + (c + 2), color: 'green', sig: echo },
    ],
    steps: [
      { kind: 'place', part: id, say: `Find the ultrasonic distance sensor and plug it into J${c} to J${c + 3}: VCC, TRIG, ECHO, GND.`, tip: 'The two silver cans are a speaker and a microphone.', why: 'Four pins, four columns. The cans face away so the ping travels out over the desk.' },
      { kind: 'wire', wires: [id + 'V', id + 'G'], say: 'Power it: VCC column to the + rail, GND column to the - rail.', tip: 'The sensor runs on 5 V.', why: 'It needs power to make its 40 kHz ping.' },
      { kind: 'wire', wires: [id + 'T'], say: `Draw a wire from TRIG (H${c + 1}) to Uno pin ${trig}.`, tip: 'A short HIGH pulse here fires one ping.', why: `TRIG is an output from the Arduino's side: pin ${trig} sends the fire command.` },
      { kind: 'wire', wires: [id + 'E'], say: `Draw a wire from ECHO (H${c + 2}) to Uno pin ${echo}.`, tip: 'ECHO stays HIGH for the round trip time.', why: `ECHO is read by the Arduino. Pin ${echo} times how long it stays HIGH.` },
    ],
  };
}

// Gas sensor straddling the gap: A1 H1 A2 on the upper half, B1 H2 B2 on the lower half.
export function gasUnit({ id = 'gas', c = 13 }) {
  return {
    parts: [
      { id, type: 'gas', label: 'gas sensor', at: { a1: 'f' + c, h1: 'f' + (c + 2), a2: 'f' + (c + 4), b1: 'e' + (c + 1), h2: 'e' + (c + 3), b2: 'e' + (c + 5) } },
      { id: id + 'R', type: 'resistor', ohms: 4700, at: { a: 'b' + (c + 1), b: 'b' + (c - 3) }, role: 'Load resistor: turns the sensor resistance into a voltage on A0.' },
    ],
    wires: [
      { id: id + 'A', from: 'bb:i' + c, to: 'bb:+t' + rc(c), color: 'red' },
      { id: id + 'H', from: 'bb:i' + (c + 2), to: 'bb:+t' + rc(c + 2), color: 'red' },
      { id: id + 'HG', from: 'bb:a' + (c + 3), to: 'bb:-b' + rc(c + 3), color: 'black' },
      { id: id + 'RG', from: 'bb:a' + (c - 3), to: 'bb:-b' + rc(c - 3), color: 'black' },
      { id: id + 'W', from: 'uno:A0', to: 'bb:a' + (c + 1), color: 'green' },
    ],
    steps: [
      { kind: 'place', part: id, say: `Find the gas sensor and place it across the gap: A1, H1, A2 in F${c}, F${c + 2}, F${c + 4}.`, tip: 'B1, H2, B2 land on the lower half in row E.', why: 'Its six pins need six separate columns. Straddling the gap gives them that.' },
      { kind: 'wire', wires: [id + 'A', id + 'H'], say: 'A1 and H1 to the top + rail.', tip: 'H1 to H2 is the heater. A1 to B1 is the sensing film.', why: 'The heater must be hot for the film to react to gas, and the film needs 5 V across it.' },
      { kind: 'wire', wires: [id + 'HG'], say: `H2 to ground: from A${c + 3} to the - rail.`, tip: 'Current through the heater warms the film.', why: 'The heater only warms up when current can flow through it to GND.' },
      { kind: 'place', part: id + 'R', say: `Find the 4.7 kΩ resistor and place it from B${c + 1} to B${c - 3}.`, tip: 'B1, then the resistor, then GND makes a voltage divider.', why: 'The Arduino cannot measure resistance, only voltage. This resistor turns the film change into a voltage.' },
      { kind: 'wire', wires: [id + 'RG'], say: `Ground the resistor: from A${c - 3} to the - rail.`, tip: 'More gas, lower film resistance, higher voltage on B1.' },
      { kind: 'wire', wires: [id + 'W'], say: `Read B1: wire A${c + 1} to Uno A0.`, tip: 'read analog pin turns 0 to 5 V into 0 to 1023.', why: 'Gas comes in amounts, not just yes or no. Only the analog pins A0 to A5 can measure in-between values.' },
    ],
  };
}

// I2C LCD 16x2 (Tinkercad "LCD 16 x 2 (I2C)"): four wires, the backpack does the rest.
export function lcdUnit() {
  const parts = [{ id: 'lcd', type: 'lcd', label: 'LCD', pos: [5.6, -6.6] }];
  const wires = [
    { id: 'lcdG', from: 'part:lcd:gnd', to: 'bb:-t49', color: 'black' },
    { id: 'lcdV', from: 'part:lcd:vcc', to: 'bb:+t50', color: 'red' },
    { id: 'lcdSDA', from: 'part:lcd:sda', to: 'uno:A4', color: 'blue', sig: 'SDA' },
    { id: 'lcdSCL', from: 'part:lcd:scl', to: 'uno:A5', color: 'yellow', sig: 'SCL' },
    { id: 'lcdBP', from: 'bb:+b52', to: 'bb:+t52', color: 'red' },
    { id: 'lcdBG', from: 'bb:-b53', to: 'bb:-t53', color: 'black' },
  ];
  const steps = [
    { kind: 'place', part: 'lcd', say: 'Find the LCD 16 x 2 (I2C) and stand it behind the breadboard.', tip: 'This LCD has a small I2C chip on its back, so it needs only 4 wires.', why: 'It does not sit in the breadboard. Its 4 pins (GND, VCC, SDA, SCL) take wires directly.' },
    { kind: 'wire', wires: ['lcdBP', 'lcdBG'], say: 'Bridge both rails to the top of the breadboard: + to +, - to -.', tip: 'The top rails are separate until you bridge them.', why: 'The LCD stands behind the board, so the top rails are its closest power.' },
    { kind: 'wire', wires: ['lcdG', 'lcdV'], say: 'Power the LCD: GND to the top - rail, VCC to the top + rail.', tip: 'The screen and its backlight run on 5 V.' },
    { kind: 'wire', wires: ['lcdSDA', 'lcdSCL'], say: 'Data wires: SDA to Uno A4, SCL to Uno A5.', tip: 'SDA carries the data, SCL is the clock that times it.', why: 'On the Uno, I2C lives on A4 (SDA) and A5 (SCL). The Arduino can only talk I2C on these two pins.' },
  ];
  return { parts, wires, steps, ids: [...parts.map((x) => x.id), ...wires.map((x) => x.id)] };
}

export const LCD_INCLUDE = `#include <Adafruit_LiquidCrystal.h>

Adafruit_LiquidCrystal lcd_1(0);`;
