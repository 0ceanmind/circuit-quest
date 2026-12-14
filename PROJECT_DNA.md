# PROJECT DNA: Circuit Quest

Revision platform for ATI00101 Introduction to Internet of Things, developed by Faisal Albusaidi.
Lab 0 (start from zero) plus the 18 tasks of lab sheets 1 to 5, walked in order.

## Product philosophy
Learning a circuit is a sequence of physical moves. The platform shows each move with an animated
hand, lets the student make it the way Tinkercad Circuits does, then proves it works by running it.
Explanation is carried by motion and interaction, not paragraphs.

## Target user
An ATI00101 student who may know nothing about electronics, Arduino or Tinkercad. Codes with
Tinkercad visual blocks, not text. Needs to rebuild each lab, understand why every wire and pin is
chosen, pass the task on their own, and leave with a lab report.

## Signature features
1. First launch: name, how it works, credit to the developer.
2. Lab path: Lab 0 lessons (electricity, Arduino Uno tour, breadboard tour, Tinkercad, blocks), then labs 1 to 5 in order, each unlocking the next.
3. Mission loop: Briefing, Build, Code Blocks, Simulate, Practice Test, Report.
4. Build like Tinkercad: pick the right part from a full Components window, drag it onto the breadboard, draw each wire pin to pin (with bends and colours). A hand demonstrates every move. Every step has a "Why here?".
5. Code with Tinkercad-style blocks (Blockly): guided first (hand drags each block, values explained), then a free practice test checked by running the student's blocks against the reference.
6. Simulate: Start Simulation, the running block highlights, sensing zones are drawn, click a sensor to control it, X-ray shows signals.
7. Deep-dive explainers: every component has its own animated, interactive explanation (what it is, what goes wrong without it).

## Visual language
- Solder-mask night: deep teal-black ground, copper accent, flux-lime for targets, silkscreen white text.
- Oxanium display, Barlow body, JetBrains Mono for code and data.
- Detailed code-built 3D parts under a real studio HDRI (Poly Haven, CC0), PBR desk mat, ambient occlusion, soft shadows, bloom on light sources only.
- UI sounds: Kenney Interface Sounds (CC0). No synthesized UI beeps.
- No emojis, no em-dashes, no overlapping UI.

## Patterns to avoid
- City or map metaphors (rejected).
- Click-to-place parts, text-code-first teaching, arrow-only guidance.
- Text walls: captions are one short sentence; the "why" is collapsible.
