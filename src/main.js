import './styles.css';
import gsap from 'gsap';
import { Stage } from './engine/stage.js';
import { Bench } from './engine/bench.js';
import { Labels } from './engine/labels.js';
import { Hand } from './ui/hand.js';
import { HomeView } from './ui/home.js';
import { MissionView } from './ui/mission.js';
import { LessonView } from './ui/lesson.js';
import { runOnboarding } from './ui/onboarding.js';
import { getMission, nextMission } from './missions/index.js';
import { unlockAudio } from './audio.js';
import { user } from './progress.js';
import { renderThumbs } from './ui/parts-panel.js';
import { AdminView } from './ui/admin.js';
import { startTracking, trackStep } from './track.js';

// Animations run on real time, so guided steps never stall on a slow or throttled frame rate.
gsap.ticker.lagSmoothing(0);

async function boot() {
  // Canvas textures draw text with these faces, so wait for them first.
  await Promise.all(['700 20px Oxanium', '800 20px Oxanium', '600 20px Barlow', '700 20px Barlow'].map((f) => document.fonts.load(f))).catch(() => {});

  // iPad portrait gets its own layout (bottom sheet); phones get a note
  const portraitMQ = window.matchMedia('(orientation: portrait) and (max-width: 1100px)');
  const applyPortrait = () => document.documentElement.classList.toggle('portrait', portraitMQ.matches);
  applyPortrait();
  portraitMQ.addEventListener('change', () => {
    applyPortrait();
    window.dispatchEvent(new Event('resize'));
  });
  if (matchMedia('(pointer: coarse)').matches) document.documentElement.classList.add('touch');
  const viewport = document.getElementById('viewport');
  const hud = document.getElementById('hud');
  const app = document.getElementById('app');
  const stage = new Stage(viewport);
  const labelHost = document.createElement('div');
  labelHost.style.cssText = 'position:absolute;inset:0;pointer-events:none';
  viewport.after(labelHost);
  const labels = new Labels(stage, labelHost);
  const bench = new Bench(stage);
  const hand = new Hand(document.body);
  setTimeout(() => renderThumbs(), 300);

  let current = null;
  const show = (view, ...args) => {
    current?.close();
    hand.stop();
    current = view;
    view.open(...args);
  };

  const openItem = (id, at = 0) => {
    location.hash = `#/m/${id}${at ? '/' + at : ''}`;
  };
  const home = new HomeView({ stage, bench, hud, onOpen: (id) => openItem(id) });
  const goNext = (id) => {
    const n = nextMission(id);
    location.hash = n ? `#/m/${n.id}` : '#/home';
  };
  const mission = new MissionView({ stage, bench, labels, hud, hand, onExit: () => (location.hash = '#/home'), onNext: () => goNext(mission.m.id) });
  const lesson = new LessonView({ stage, bench, labels, hud, hand, onExit: () => (location.hash = '#/home'), onNext: () => goNext(lesson.lesson.id) });

  const admin = new AdminView({ stage });
  if (import.meta.env.DEV) window.__cq = { stage, bench, mission, admin };
  const route = () => {
    const [, kind, id, at] = location.hash.split('/');
    if (kind === 'admin') return show(admin);
    const item = kind === 'm' ? getMission(id) : null;
    if (item?.kind === 'mission') show(mission, item, Number(at) || 0);
    else if (item) {
      trackStep(`${item.id} lesson`);
      show(lesson, item);
    } else {
      trackStep('home');
      show(home);
    }
  };
  window.addEventListener('hashchange', route);
  window.addEventListener('pointerdown', unlockAudio, { once: true });

  const narrow = document.createElement('div');
  narrow.className = 'narrow-note';
  narrow.innerHTML = '<p>Circuit Quest is a 3D workbench built for iPad, laptop and desktop screens. Open it on a bigger screen, or widen the window to play.</p>';
  app.appendChild(narrow);

  if (location.hash.startsWith('#/admin')) route();
  else if (!user.name) {
    home.open();
    current = home;
    await runOnboarding(app);
    startTracking();
    if (location.hash === '#/m/0-1') route();
    else location.hash = '#/m/0-1';
  } else {
    startTracking();
    route();
  }
}

boot();
