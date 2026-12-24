// Soft clicks, like a good mouse button. On the covered page the receipt prints, tears and lands,
// and one short chime plays.
// Made with the Web Audio API, so there are no files to load. Browsers only allow sound
// after the first tap or key press. Reviewers can turn it off in Demo tools.

const KEY = 'kept.sound';
let on = (() => { try { return localStorage.getItem(KEY) !== 'off'; } catch { return true; } })();
const subs = new Set<() => void>();

export const soundOn = () => on;
export function setSound(next: boolean) {
  on = next;
  try { localStorage.setItem(KEY, next ? 'on' : 'off'); } catch { /* private mode */ }
  subs.forEach((f) => f());
}
export function onSoundChange(f: () => void) { subs.add(f); return () => { subs.delete(f); }; }

let ctx: AudioContext | null = null;
let out: GainNode | null = null;

function audio(): AudioContext | null {
  if (!on || typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    out = ctx.createGain();
    out.gain.value = 0.3;
    const soft = ctx.createBiquadFilter();
    soft.type = 'lowpass';
    soft.frequency.value = 5200;
    out.connect(soft).connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

/** A very short, band-limited noise tick with a hint of body underneath. */
function tick(at = 0, level = 0.1, pitch = 1) {
  const a = audio();
  if (!a || !out) return;
  const t = a.currentTime + at;
  const len = Math.floor(a.sampleRate * 0.006);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 4);
  const src = a.createBufferSource();
  src.buffer = buf;
  const band = a.createBiquadFilter();
  band.type = 'bandpass';
  band.frequency.value = 2600 * pitch;
  band.Q.value = 0.9;
  const g = a.createGain();
  g.gain.value = level;
  src.connect(band).connect(g).connect(out);
  src.start(t);
  const o = a.createOscillator();
  const og = a.createGain();
  o.frequency.setValueAtTime(190 * pitch, t);
  o.frequency.exponentialRampToValueAtTime(120 * pitch, t + 0.03);
  og.gain.setValueAtTime(0.0001, t);
  og.gain.exponentialRampToValueAtTime(level * 0.55, t + 0.002);
  og.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
  o.connect(og).connect(out);
  o.start(t);
  o.stop(t + 0.05);
}

/** A short burst of crackly noise swept through a band-pass filter: paper tearing. */
function rip(at: number, dur: number, level: number, from: number, to: number) {
  const a = audio();
  if (!a || !out) return;
  const t = a.currentTime + at;
  const len = Math.floor(a.sampleRate * dur);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) {
    const k = i / len;
    const grain = Math.random() < 0.3 ? 1 : 0.3;
    d[i] = (Math.random() * 2 - 1) * grain * Math.min(1, k * 8) * Math.pow(1 - k, 1.6);
  }
  const src = a.createBufferSource();
  src.buffer = buf;
  const band = a.createBiquadFilter();
  band.type = 'bandpass';
  band.Q.value = 0.8;
  band.frequency.setValueAtTime(from, t);
  band.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = a.createGain();
  g.gain.value = level;
  src.connect(band).connect(g).connect(out);
  src.start(t);
}

/** A soft bell: a sine with one quiet overtone, fading over about a second. */
function bell(at: number, freq: number, level: number, dur = 1.2) {
  const a = audio();
  if (!a || !out) return;
  const t = a.currentTime + at;
  [[freq, level], [freq * 2.01, level * 0.18]].forEach(([f, l]) => {
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = 'sine';
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(l, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out!);
    o.start(t);
    o.stop(t + dur + 0.05);
  });
}

export const sfx = {
  /** Buttons and links. */
  tap() { tick(0, 0.07, 1.1); },
  /** Picking a choice or ticking a box. */
  select() { tick(0, 0.09, 0.95); },
  /** A quote step finishing while the quote bakes. */
  step() { tick(0, 0.05, 1.35); },
  /** The new price has landed. */
  update() { tick(0, 0.08, 1); tick(0.1, 0.09, 1.2); },
  /** The receipt printing: a quick run of very soft ticks. */
  print(dur: number) { for (let i = 0, n = Math.floor(dur / 0.055); i < n; i++) tick(i * 0.055 + Math.random() * 0.008, 0.026, 1.45 + (i % 3) * 0.07); },
  /** The receipt tearing off. */
  tear() { rip(0, 0.2, 0.2, 1500, 4200); },
  /** The receipt landing on the page. */
  land() { tick(0, 0.06, 0.62); },
  /** The PAID stamp. */
  stamp() { tick(0, 0.11, 0.5); tick(0.014, 0.04, 0.95); },
  /** You're covered. */
  covered() { tick(0, 0.08, 1.1); bell(0.04, 1318.5, 0.045); bell(0.2, 1975.5, 0.035, 1.5); },
};

/** One listener for the whole app: buttons and links tap, choices and checkboxes select. */
export function wireSounds() {
  const click = (e: MouseEvent) => {
    const el = (e.target as HTMLElement).closest('button, a[href]');
    if (el && !(el as HTMLButtonElement).disabled) sfx.tap();
  };
  const change = (e: Event) => {
    const el = e.target as HTMLInputElement;
    if (el.type === 'radio' || el.type === 'checkbox') sfx.select();
  };
  document.addEventListener('click', click, true);
  document.addEventListener('change', change, true);
  return () => { document.removeEventListener('click', click, true); document.removeEventListener('change', change, true); };
}
