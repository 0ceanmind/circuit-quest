# Circuit City: design

Approved direction: "Circuit City" (see PROJECT_DNA.md). Approved 2026-12-13.

## Intent
Revise the 18 tasks of ATI00101 labs 1 to 5 by replaying each one as a guided,
animated Tinkercad-style build, then running it, then producing its lab report.

## Goals
- Every task: objective, components, wiring, code, live simulation, report.
- Step-by-step animation carries the explanation (ghost hand, camera flights, X-ray).
- Feels like a game: city map, missions, stars, sounds, keyboard flow.

## Non-goals
- Real AVR emulation or free-form circuit building.
- Accounts or servers. Progress lives in localStorage.

## Anti-goals
- Text-heavy tutorial pages. Cloned Tinkercad UI. Overlapping UI elements.
- Emojis or em-dashes in any UI text.

## Approaches considered
1. Text and code tutorial site: cheap, but boring and generic. Rejected.
2. Circuit repair game: good revision, but no report output. Rejected.
3. Circuit City mission engine with 3D workbench and data-driven tasks. Chosen.

## Architecture
- Vite, vanilla JS modules, Three.js (scene, bloom), GSAP (timelines).
- `src/parts/`: procedural 3D parts with named pin anchors.
- `src/engine/`: workbench scene, wiring, ghost, camera director, runtime.
- `src/runtime.js`: Arduino-like API in JS (pinMode, digitalWrite, delay,
  analogRead, pulseIn, Serial, LiquidCrystal, Servo, tone). Each task's
  simulation is the reference sketch transcribed against this API, with line
  markers so the code panel shows the executing line.
- `src/missions/labN.js`: task data (parts, wires, steps, code, inputs, sim, quiz,
  report text).
- `src/hub/`: 3D night city map, one building per task.

## Reference circuits (author's calls; sheets leave most pins open)
Common: LED via 220 ohm to GND. Button to 5V with 10k pulldown to GND.
LCD 16x2 parallel: RS 12, E 11, D4 5, D5 4, D6 3, D7 2, RW GND, V0 pot wiper,
backlight A via 220 ohm to 5V, K to GND.

| Task | Connections |
|---|---|
| L1 T1 | LED 13 |
| L1 T2, T3 | LEDs 9, 10, 11 |
| L1 T4, T5 | Button 2, LED 13 |
| L2 T1 | PIR OUT 2, buzzer 8 |
| L2 T2 | HC-SR04 Trig 9 Echo 10, LED 13 |
| L2 T3 | HC-SR04 Trig 9 Echo 10, green LED 6, red LED 7, valid range 2 to 300 cm |
| L3 T1 | Button 2, LED 13, servo 9 |
| L3 T2 | Gas B1 to A0 (4.7k load to GND), LED 13, buzzer 8, threshold 410 |
| L3 T3 | RGB common cathode R 9, G 10, B 11 |
| L4 T1 | LCD, HC-SR04 Trig 9 Echo 10 |
| L4 T2 | LCD, PIR OUT 7 |
| L4 T3 | LCD, gas A0, buzzer 8, threshold 490 |
| L4 T4 | LCD, TMP36 Vout A0 |
| L5 T1 | LCD, LDR 5V to A0 with 10k to GND, lamp LED 13; >500 bright so LIGHT OFF |
| L5 T2 | LCD, FSR 5V to A0 with 10k to GND, LED 13, threshold 500 |
| L5 T3 | Flex A0 to GND with 47k to 5V, LED 13, buzzer 8, threshold 550 |

## Report format (author's call; no instructor format given)
Aim, components, connections table, circuit snapshot, code, expected output,
observation, conclusion. Printable via the browser.
