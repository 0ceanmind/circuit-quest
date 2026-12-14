import lab1 from './lab1.js';
import lab2 from './lab2.js';
import lab3 from './lab3.js';
import lab4 from './lab4.js';
import lab5 from './lab5.js';

export const LABS = [
  { n: 0, title: 'Start Here', sub: 'Electricity, the Arduino, the breadboard and Tinkercad from zero', tone: '#c8ff5a' },
  { n: 1, title: 'Lab 1', sub: 'Digital outputs and inputs: LEDs and push buttons', tone: '#ffb86b' },
  { n: 2, title: 'Lab 2', sub: 'Motion and distance sensors', tone: '#7fe3ff' },
  { n: 3, title: 'Lab 3', sub: 'Servo, gas alarm and colour mixing', tone: '#ffd23a' },
  { n: 4, title: 'Lab 4', sub: 'Sensors with the LCD', tone: '#b28cff' },
  { n: 5, title: 'Lab 5', sub: 'Light, force and flex', tone: '#ff7aa8' },
];

// Lab 0: lessons before the first circuit.
export const LESSONS = [
  { id: '0-1', kind: 'explainer', explainer: 'electricity', title: 'Electricity from Zero', objective: 'What voltage, current, a circuit and GND are, and what HIGH, LOW and analog mean.' },
  { id: '0-2', kind: 'tour', tour: 'arduino', explainer: 'arduino', title: 'Meet the Arduino Uno', objective: 'Every part of the board you will use: pins, power, the chip and the LEDs.' },
  { id: '0-3', kind: 'tour', tour: 'breadboard', explainer: 'breadboard', title: 'Meet the Breadboard', objective: 'Which holes are joined inside, the rails and the middle gap.' },
  { id: '0-4', kind: 'explainer', explainer: 'tinkercad', title: 'Tinkercad in Five Minutes', objective: 'The components panel, drawing wires, the code blocks and Start Simulation.' },
  { id: '0-5', kind: 'explainer', explainer: 'blocks', title: 'How Code Blocks Work', objective: 'How a stack of blocks runs, repeats, waits and makes decisions.' },
].map((l, i) => ({ ...l, lab: 0, task: i + 1 }));

function compile(m, labN, taskN, byId) {
  const out = { ...m, kind: 'mission', lab: labN, task: taskN };
  if (m.reuse) {
    const src = byId.get(m.reuse);
    out.prebuilt = [...out.parts.map((p) => p.id), ...out.wires.map((w) => w.id)];
    out.steps = [{ kind: 'recap', show: out.prebuilt, say: `Same circuit as Mission ${src.lab}.${src.task}. Only the blocks change.`, tip: `Replay Mission ${src.lab}.${src.task} to rebuild it step by step.` }];
  }
  out.prebuilt = out.prebuilt || [];
  return out;
}

export const MISSIONS = [];
const byId = new Map();
[lab1, lab2, lab3, lab4, lab5].forEach((list, li) => {
  list.forEach((m, ti) => {
    const c = compile(m, li + 1, ti + 1, byId);
    byId.set(c.id, c);
    MISSIONS.push(c);
  });
});
for (const l of LESSONS) byId.set(l.id, l);

// The whole course in order: lessons first, then every lab task.
export const COURSE = [...LESSONS, ...MISSIONS];

export const getMission = (id) => byId.get(id);
export const nextMission = (id) => COURSE[COURSE.findIndex((m) => m.id === id) + 1] || null;
