// Original WebAudio synth: bell tolls, blade clinks, ember crackle. No files.
let ctx = null, muted = false;
export function setMuted(m) { muted = m; }
export function isMuted() { return muted; }
function ac() { if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)(); return ctx; }
function tone(freq, dur, type = 'sine', gain = 0.12, slide = 0) {
  if (muted) return;
  try {
    const a = ac(), o = a.createOscillator(), g = a.createGain(), t = a.currentTime;
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(gain, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination); o.start(t); o.stop(t + dur);
  } catch (e) { /* audio is optional */ }
}
export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.06),
  move: () => tone(330, 0.09, 'triangle', 0.05, 120),
  hit: () => { tone(180, 0.16, 'square', 0.09, -90); tone(920, 0.08, 'triangle', 0.05, -400); },
  crit: () => { tone(1200, 0.22, 'sawtooth', 0.08, -700); tone(90, 0.3, 'sine', 0.16, -30); },
  heal: () => { tone(523, 0.18, 'sine', 0.07); setTimeout(() => tone(784, 0.24, 'sine', 0.07), 90); },
  nova: () => tone(70, 0.55, 'sawtooth', 0.14, 160),
  bell: () => { tone(392, 1.1, 'sine', 0.16); tone(587, 0.9, 'sine', 0.07); tone(1175, 0.5, 'sine', 0.04); },
  win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.4, 'triangle', 0.1), i * 140)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.45, 'triangle', 0.1), i * 170)),
};
