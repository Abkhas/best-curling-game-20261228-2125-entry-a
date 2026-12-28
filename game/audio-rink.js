// Generated rink audio: stone rumble, broom strokes, crowd, measure tick.
let ac = null, master = null, muted = false;
export function ensureAudio() {
  if (ac) { if (ac.state === "suspended") ac.resume(); return ac; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)();
    master = ac.createGain(); master.gain.value = muted ? 0 : 0.5; master.connect(ac.destination);
  } catch { ac = null; }
  return ac;
}
export function toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.5; return muted; }
function noise(dur, filterFreq, gain, type = "lowpass") {
  if (!ensureAudio()) return;
  const len = Math.floor(ac.sampleRate * dur), buf = ac.createBuffer(1, len, ac.sampleRate);
  const d = buf.getChannelData(0); for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource(); src.buffer = buf;
  const f = ac.createBiquadFilter(); f.type = type; f.frequency.value = filterFreq;
  const g = ac.createGain(); g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  src.connect(f); f.connect(g); g.connect(master); src.start();
}
function tone(freq, dur, gain, type = "sine", slideTo = null) {
  if (!ensureAudio()) return;
  const o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  o.connect(g); g.connect(master); o.start(); o.stop(ac.currentTime + dur);
}
export const sfx = {
  release() { noise(0.5, 420, 0.25); },
  rumble(speed) { noise(0.28, 180 + speed * 90, Math.min(0.3, speed * 0.05)); },
  sweep() { noise(0.16, 2600, 0.12, "bandpass"); },
  clack(strength = 1) { tone(1900, 0.09, Math.min(0.4, 0.12 * strength), "triangle", 900); noise(0.06, 3800, 0.15, "highpass"); },
  cheer() { noise(1.4, 900, 0.22, "bandpass"); tone(523, 0.5, 0.08); tone(659, 0.6, 0.08); tone(784, 0.9, 0.1); },
  groan() { noise(0.9, 500, 0.14, "bandpass"); tone(196, 0.8, 0.09, "sine", 147); },
  tick() { tone(2400, 0.05, 0.12, "square"); },
  call() { tone(880, 0.12, 0.1, "triangle"); },
};
