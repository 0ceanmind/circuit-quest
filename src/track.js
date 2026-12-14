// Visit and progress tracking for the admin dashboard (Supabase RPCs; the publishable key is meant to be public).
import { progress, user } from './progress.js';

const API = 'https://nhswgfhdkgftzafjcyjn.supabase.co/rest/v1/rpc/';
const KEY = 'sb_publishable_dIRxV176-TBraQPpyo18HA_9fEMqdCZ';

export async function rpc(name, body) {
  const r = await fetch(API + name, {
    method: 'POST',
    headers: { apikey: KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!r.ok) throw new Error(`${name} failed (${r.status})`);
  const txt = await r.text();
  return txt ? JSON.parse(txt) : null;
}

function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 15) | 64;
  b[8] = (b[8] & 63) | 128;
  const x = [...b].map((v) => v.toString(16).padStart(2, '0')).join('');
  return `${x.slice(0, 8)}-${x.slice(8, 12)}-${x.slice(12, 16)}-${x.slice(16, 20)}-${x.slice(20)}`;
}

function visitorId() {
  let id = localStorage.getItem('cq-visitor');
  if (!id) {
    id = uuid();
    localStorage.setItem('cq-visitor', id);
  }
  return id;
}

function device() {
  const ua = navigator.userAgent;
  const ipad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const os = ipad ? 'iPad' : /iPhone/.test(ua) ? 'iPhone' : /Android/.test(ua) ? 'Android' : /Windows/.test(ua) ? 'Windows' : /Mac OS X/.test(ua) ? 'Mac' : /Linux/.test(ua) ? 'Linux' : 'Other';
  const br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) || /CriOS/.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  return `${os} · ${br} · ${screen.width}x${screen.height}`;
}

const enabled = () => !import.meta.env.DEV || localStorage.getItem('cq-track-dev') === '1';

let current = '';
let saveT = 0;

function snapshot() {
  try {
    return JSON.parse(localStorage.getItem('circuit-city-progress-v2')) || {};
  } catch {
    return {};
  }
}

function save() {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    if (!enabled() || !user.name) return;
    rpc('save_progress', { p_id: visitorId(), p_progress: snapshot(), p_current: current }).catch(() => {});
  }, 1500);
}

// Call once the student's name is known; counts one visit per browser session.
export function startTracking() {
  if (!enabled() || !user.name) return;
  const fresh = !sessionStorage.getItem('cq-session');
  sessionStorage.setItem('cq-session', '1');
  rpc('track_visit', { p_id: visitorId(), p_name: user.name, p_device: device(), p_new_visit: fresh })
    .then(save)
    .catch(() => {});
  progress.onChange(save);
}

// Where the student is right now, e.g. "2-2 practice" or "home"
export function trackStep(label) {
  if (label === current) return;
  current = label;
  save();
}
