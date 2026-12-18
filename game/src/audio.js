// Original synthesized sound: soft card snaps, lane chimes and a small
// win arpeggio, all from WebAudio oscillators. No audio files, no network.
let ctx = null;
let muted = false;

function ensureContext() {
  if (!ctx) {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (AudioCtor) ctx = new AudioCtor();
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, length, type = 'sine', gain = 0.08) {
  if (muted || !ensureContext()) return;
  const t = ctx.currentTime + start;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  amp.gain.setValueAtTime(0.0001, t);
  amp.gain.exponentialRampToValueAtTime(gain, t + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + length);
  osc.connect(amp).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + length + 0.05);
}

export function soundSelect() { tone(660, 0, 0.12, 'triangle', 0.05); }
export function soundPlay() { tone(220, 0, 0.16, 'triangle', 0.09); tone(440, 0.05, 0.14, 'sine', 0.06); }
export function soundFoePlay() { tone(196, 0, 0.18, 'triangle', 0.08); tone(294, 0.06, 0.14, 'sine', 0.05); }
export function soundLaneWon() { tone(784, 0, 0.22, 'sine', 0.08); tone(1047, 0.09, 0.26, 'sine', 0.07); }
export function soundLaneLost() { tone(330, 0, 0.24, 'sine', 0.07); tone(247, 0.1, 0.3, 'sine', 0.06); }
export function soundWin() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.13, 0.42, 'triangle', 0.09)); }
export function soundLoss() { [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.17, 0.44, 'sine', 0.08)); }

export function toggleMute() {
  muted = !muted;
  return muted;
}
