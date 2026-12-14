// UI sounds: Kenney "Interface Sounds" (CC0, www.kenney.nl), decoded once and played through Web Audio.
const BASE = import.meta.env.BASE_URL + 'assets/sfx/';
const FILES = {
  click: ['click_002', 0.5],
  select: ['select_003', 0.35],
  drop: ['drop_002', 0.7],
  pickup: ['pluck_001', 0.5],
  snap: ['switch_003', 0.55],
  tick: ['tick_002', 0.4],
  wrong: ['error_004', 0.45],
  step: ['confirmation_002', 0.5],
  win: ['confirmation_004', 0.6],
  open: ['maximize_006', 0.45],
  close: ['minimize_006', 0.4],
  toggle: ['toggle_002', 0.5],
  glass: ['glass_002', 0.45],
  back: ['back_002', 0.45],
  scroll: ['scroll_002', 0.3],
  question: ['question_002', 0.45],
  power: ['open_002', 0.55],
};

let ctx = null;
let master = null;
let muted = localStorage.getItem('cc-muted') === '1';
const buffers = {};
let buzz = null;

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.9;
    master.connect(ctx.destination);
    for (const [key, [file]] of Object.entries(FILES)) {
      fetch(BASE + file + '.wav')
        .then((r) => r.arrayBuffer())
        .then((a) => ctx.decodeAudioData(a))
        .then((b) => (buffers[key] = b))
        .catch(() => {});
    }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function unlockAudio() {
  ensure();
}

export function isMuted() {
  return muted;
}

export function setMuted(m) {
  muted = m;
  localStorage.setItem('cc-muted', m ? '1' : '0');
  if (master) master.gain.setTargetAtTime(m ? 0 : 0.9, ctx.currentTime, 0.02);
}

let lastPlay = {};
function play(key) {
  const c = ctx;
  if (!c || muted || !buffers[key]) return;
  const now = performance.now();
  if (now - (lastPlay[key] || 0) < 60) return; // no machine-gun repeats
  lastPlay[key] = now;
  const src = c.createBufferSource();
  src.buffer = buffers[key];
  const g = c.createGain();
  g.gain.value = FILES[key][1];
  src.connect(g).connect(master);
  src.start();
}

export const sfx = new Proxy({}, { get: (_, key) => () => play(key) });

// The simulated piezo buzzer is part of the circuit, so it plays the tone the program asks for.
export function setBuzzer(freq) {
  const c = ctx;
  if (!c) return;
  if (freq > 0 && !muted) {
    if (!buzz) {
      const o = c.createOscillator();
      const f = c.createBiquadFilter();
      const g = c.createGain();
      o.type = 'square';
      f.type = 'lowpass';
      f.frequency.value = 2400;
      g.gain.value = 0;
      o.connect(f).connect(g).connect(master);
      o.start();
      buzz = { o, g };
    }
    buzz.o.frequency.setTargetAtTime(freq, c.currentTime, 0.01);
    buzz.g.gain.setTargetAtTime(0.025, c.currentTime, 0.03);
  } else if (buzz) {
    buzz.g.gain.setTargetAtTime(0, c.currentTime, 0.03);
  }
}
