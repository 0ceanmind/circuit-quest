// First launch: ask the player's name, show what the platform is, credit the developer.
import gsap from 'gsap';
import { icon } from './icons.js';
import { user } from '../progress.js';
import { sfx, unlockAudio } from '../audio.js';
import { MARK, escapeHtml } from './home.js';
import { examBadge } from '../exam.js';

const SCENES = [
  {
    title: 'Meet every part',
    text: 'Each component comes alive: see inside it, play with it, find out what happens when it is wired wrong.',
    svg: `<svg viewBox="0 0 240 150"><defs><radialGradient id="ob-g"><stop offset="0" stop-color="#ff5a5a" stop-opacity=".9"/><stop offset="1" stop-color="#ff5a5a" stop-opacity="0"/></radialGradient></defs>
      <circle class="ob-glow" cx="150" cy="60" r="44" fill="url(#ob-g)"/>
      <path d="M140 92V52a10 10 0 0 1 20 0v40z" fill="#c43a3a" stroke="#ff9a9a" stroke-width="1.5"/><path d="M144 92v34M156 92v26" stroke="#cfd3d6" stroke-width="3"/>
      <path d="M20 110h40l6-10 10 20 10-20 10 20 6-10h38" fill="none" stroke="#dcc59a" stroke-width="5" stroke-linejoin="round"/>
      <circle class="ob-dot" r="4" fill="#c8ff5a"><animateMotion dur="1.8s" repeatCount="indefinite" path="M20 110h40l6-10 10 20 10-20 10 20 6-10h38V92"/></circle></svg>`,
  },
  {
    title: 'Build it like Tinkercad',
    text: 'Pick the right part from the Components panel, drag it onto the breadboard and draw every wire yourself.',
    svg: `<svg viewBox="0 0 240 150"><rect x="20" y="40" width="140" height="90" rx="8" fill="#e6e4dc"/>${Array.from({ length: 8 }, (_, r) => Array.from({ length: 14 }, (_, c) => `<rect x="${30 + c * 9.2}" y="${50 + r * 9.2 + (r > 3 ? 8 : 0)}" width="3.5" height="3.5" fill="#2a2c30"/>`).join('')).join('')}
      <rect x="176" y="40" width="50" height="90" rx="6" fill="#102927" stroke="#2d5953"/><rect x="184" y="50" width="34" height="30" rx="4" fill="#163533"/><rect x="184" y="88" width="34" height="30" rx="4" fill="#163533"/>
      <g class="ob-card"><rect x="184" y="50" width="34" height="30" rx="4" fill="#1f4844" stroke="#c8ff5a"/><circle cx="201" cy="63" r="7" fill="#ff5a5a"/></g>
      <g class="ob-hand" transform="translate(196 70)"><path d="M0 0c2 0 3 1 3 3v10c1-1 2-1 3-1 1 1 2 2 2 2 1-1 2-1 3 0 1 1 2 2 2 3v7c0 5-4 8-8 8h-4c-3 0-5-1-7-3l-5-7c-1-1-1-3 1-4 1-1 3-1 4 1l2 2V3c0-2 1-3 4-3z" fill="#f6f3ee" stroke="#1b2523" stroke-width="1.4"/></g></svg>`,
  },
  {
    title: 'Code with blocks',
    text: 'Snap Tinkercad code blocks together, guided first, then on your own in a practice test.',
    svg: `<svg viewBox="0 0 240 150"><g class="ob-b1"><rect x="40" y="30" width="150" height="28" rx="6" fill="#2b8fe0"/><text x="54" y="49" fill="#fff" font-family="Barlow" font-weight="700" font-size="13">set pin 13 to HIGH</text></g>
      <g class="ob-b2"><rect x="40" y="62" width="150" height="28" rx="6" fill="#f0a52b"/><text x="54" y="81" fill="#fff" font-family="Barlow" font-weight="700" font-size="13">wait 500 millisecs</text></g>
      <g class="ob-b3"><rect x="40" y="94" width="150" height="28" rx="6" fill="#2b8fe0"/><text x="54" y="113" fill="#fff" font-family="Barlow" font-weight="700" font-size="13">set pin 13 to LOW</text></g></svg>`,
  },
  {
    title: 'Run it, test it, report it',
    text: 'Start the simulation, poke the sensors inside their sensing zones, then print a finished lab report.',
    svg: `<svg viewBox="0 0 240 150"><path class="ob-zone" d="M60 120 L10 40 A95 95 0 0 1 110 40 Z" fill="#ffa35c" opacity=".18"/><circle cx="60" cy="120" r="12" fill="#f6f6f1"/>
      <rect x="140" y="30" width="80" height="100" rx="6" fill="#f2f2ee"/><path d="M152 50h56M152 64h40M152 78h50M152 92h30" stroke="#999" stroke-width="4" stroke-linecap="round"/>
      <path class="ob-check" d="M158 112l10 10 22-24" fill="none" stroke="#3fb950" stroke-width="6" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="60" stroke-dashoffset="60"/></svg>`,
  },
];

export function runOnboarding(host) {
  return new Promise((resolve) => {
    const root = document.createElement('div');
    root.className = 'ob';
    host.appendChild(root);
    let name = user.name;

    const step1 = () => {
      root.innerHTML = `
        <div class="ob__card panel">
          <div class="ob__brand">${MARK}<span>CIRCUIT QUEST</span></div>
          ${examBadge('exam--ob')}
          <h1 class="ob__title">Welcome. What should we call you?</h1>
          <p class="ob__sub">This is your revision for the IoT endterm on Thursday 17/12. Your name and lab progress are saved so your revision can be followed.</p>
          <form class="ob__form"><input class="ob__input" maxlength="28" placeholder="Your name" aria-label="Your name" required value="${escapeHtml(name)}"><button class="btn btn--primary" type="submit">Continue${icon('next')}</button></form>
        </div>`;
      const input = root.querySelector('input');
      setTimeout(() => input.focus(), 50);
      root.querySelector('form').onsubmit = (e) => {
        e.preventDefault();
        name = input.value.trim();
        if (!name) return;
        unlockAudio();
        sfx.click();
        user.name = name;
        step2(0);
      };
    };

    const step2 = (i) => {
      const s = SCENES[i];
      root.innerHTML = `
        <div class="ob__card ob__card--wide panel">
          <div class="ob__kicker">HOW IT WORKS, ${escapeHtml(name.toUpperCase())}</div>
          <div class="ob__scene">${s.svg}</div>
          <h2 class="ob__title">${s.title}</h2>
          <p class="ob__sub">${s.text}</p>
          <div class="ob__nav"><div class="ob__dots">${SCENES.map((_, k) => `<i class="${k === i ? 'is-on' : ''}"></i>`).join('')}</div><button class="btn btn--primary">${i === SCENES.length - 1 ? 'Got it' : 'Next'}${icon('next')}</button></div>
        </div>`;
      animate(root, i);
      root.querySelector('.ob__nav button').onclick = () => {
        sfx.select();
        if (i < SCENES.length - 1) step2(i + 1);
        else step3();
      };
    };

    const step3 = () => {
      root.innerHTML = `
        <div class="ob__card panel">
          <div class="ob__brand">${MARK}<span>CIRCUIT QUEST</span></div>
          ${examBadge('exam--ob')}
          <h1 class="ob__title">Ready, ${escapeHtml(name)}?</h1>
          <p class="ob__sub">We start from zero: what electricity is, the Arduino Uno, the breadboard and Tinkercad. Then the five labs of ATI00101, in order.</p>
          <div class="ob__credit"><span>Developed by</span><b>Faisal Albusaidi</b></div>
          <button class="btn btn--primary ob__go">${icon('play')}Start the lab path</button>
        </div>`;
      gsap.from(root.querySelector('.ob__credit'), { opacity: 0, y: 12, duration: 0.8, delay: 0.2, ease: 'power3.out' });
      root.querySelector('.ob__go').onclick = () => {
        sfx.power();
        root.classList.add('is-out');
        setTimeout(() => {
          root.remove();
          resolve(name);
        }, 600);
      };
    };

    step1();
  });
}

function animate(root, i) {
  const q = (s) => root.querySelector(s);
  const card = q('.ob__card');
  gsap.from(card.querySelectorAll('.ob__scene, .ob__title, .ob__sub'), { opacity: 0, y: 14, duration: 0.6, stagger: 0.1, ease: 'power3.out' });
  if (i === 0) gsap.to(q('.ob-glow'), { opacity: 0.25, duration: 0.6, yoyo: true, repeat: -1 });
  if (i === 1) {
    const tl = gsap.timeline({ repeat: -1, repeatDelay: 0.6 });
    tl.set([q('.ob-card'), q('.ob-hand')], { x: 0, y: 0 })
      .to([q('.ob-card'), q('.ob-hand')], { x: -110, y: 20, duration: 1.2, ease: 'power2.inOut' })
      .to(q('.ob-card'), { opacity: 0, duration: 0.3 })
      .set(q('.ob-card'), { opacity: 1, x: 0, y: 0 });
  }
  if (i === 2) gsap.from([q('.ob-b1'), q('.ob-b2'), q('.ob-b3')], { x: 120, opacity: 0, duration: 0.6, stagger: 0.35, ease: 'back.out(1.6)', repeat: -1, repeatDelay: 1.4 });
  if (i === 3) {
    gsap.to(q('.ob-zone'), { opacity: 0.4, duration: 0.9, yoyo: true, repeat: -1 });
    gsap.to(q('.ob-check'), { strokeDashoffset: 0, duration: 0.8, delay: 0.6, repeat: -1, repeatDelay: 1.6 });
  }
}
