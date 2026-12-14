const KEY = 'circuit-city-progress-v2';
const NAME = 'circuit-city-name';

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}

let data = load();
const subs = new Set();

export const progress = {
  get(id) {
    return data[id] || {};
  },
  mark(id, key) {
    const cur = this.get(id);
    if (cur[key]) return;
    data[id] = { ...cur, [key]: true };
    localStorage.setItem(KEY, JSON.stringify(data));
    subs.forEach((f) => f());
  },
  // Lab tasks: build the circuit, build the code, pass the practice test
  stars(id) {
    const p = this.get(id);
    return [!!p.build, !!p.code, !!p.test];
  },
  done(id) {
    const p = this.get(id);
    return !!(p.done || (p.build && p.code));
  },
  saveAttempt(id, json) {
    try {
      localStorage.setItem('cc-attempt-' + id, JSON.stringify(json));
    } catch {}
  },
  attempt(id) {
    try {
      return JSON.parse(localStorage.getItem('cc-attempt-' + id));
    } catch {
      return null;
    }
  },
  onChange(f) {
    subs.add(f);
    return () => subs.delete(f);
  },
};

export const user = {
  get name() {
    return localStorage.getItem(NAME) || '';
  },
  set name(v) {
    localStorage.setItem(NAME, v);
  },
};
