# Circuit City Implementation Plan

**Goal:** A game-style 3D revision platform replaying the 18 ATI00101 lab tasks.
**Architecture:** One mission engine over data files; procedural Three.js parts with
named pin anchors; a JS Arduino runtime that runs transcribed sketches with line markers.
**Tech Stack:** Vite, Three.js, GSAP, Vitest, @fontsource fonts.
**Spec:** docs/circuit-city-spec.md, PROJECT_DNA.md
**Execution:** native (user approved "Approve and build").

## Global Constraints
- No emojis, no em-dashes in any UI text. No overlapping UI panels.
- Pin assignments and thresholds exactly as the design table.
- Only the current step's pin labels are visible.

## Review Focus
- Fast loops (button polling) must not freeze the tab: runtime yields every loop().
- Leaving a mission mid-simulation must stop its loop, sound and timers.
- Buzzer audio must start only after a user gesture and respect mute.
- LCD text longer than 16 chars must clip, not wrap into row 2.
- Lab 2 T3 out-of-range distance never lights the green LED (test).

## Tasks
1. Scaffold: package.json, vite config, index.html, fonts, base CSS. Check: `npm run build` passes.
2. Runtime (`src/runtime.js`): `createBoard()` state + API, `runSketch(sketch, board, {speed, onLine, signal})`.
   Tests `tests/runtime.test.js`: digitalWrite/Read, delay timing, LCD clip, abort stops loop.
3. Parts library (`src/parts/*.js`): each `create(opts) -> { group, pins: {name: Vector3 local}, update(state) }`.
4. Workbench engine (`src/engine/`): scene, lighting, bloom, breadboard grid helpers `hole(col,row)`,
   wire tube builder with draw animation, ghost cursor, camera director, label overlay.
5. Mission flow UI (`src/ui/`): stage bar, captions, code panel with active line, serial monitor,
   inputs dock, debrief report + quiz.
6. Mission data `src/missions/lab1..5.js`; test `tests/missions.test.js`: every wire endpoint resolves,
   Lab 2 T3 sim never sets green HIGH at 332 cm, thresholds match the design.
7. City hub `src/hub/`: districts, buildings, progress, click to enter mission.
8. Browser verification of one mission per lab and the hub.
