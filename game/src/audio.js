// Procedural WebAudio sound effects for Inkbound Atlas: no audio files,
// every sound is synthesized in code and can be muted with M.
let ctx = null;
let muted = false;

export function isMuted() {
  return muted;
}

export function toggleMute() {
  muted = !muted;
  return muted;
}

function audioContext() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  return ctx;
}

function tone(freq, duration, type = 'sine', gain = 0.12, when = 0) {
  const ac = audioContext();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  const t = ac.currentTime + when;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(gain, t + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(g).connect(ac.destination);
  osc.start(t);
  osc.stop(t + duration + 0.05);
}

function noise(duration, gain = 0.15, when = 0) {
  const ac = audioContext();
  if (!ac || muted) return;
  const len = Math.floor(ac.sampleRate * duration);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  const g = ac.createGain();
  src.buffer = buffer;
  g.gain.value = gain;
  src.connect(g).connect(ac.destination);
  src.start(ac.currentTime + when);
}

/** Play a named effect: card, hit, block, coin, heal, victory, defeat, click. */
export function playSound(name) {
  if (muted) return;
  switch (name) {
    case 'card': tone(520, 0.09, 'triangle', 0.1); tone(780, 0.07, 'triangle', 0.07, 0.03); break;
    case 'hit': noise(0.12, 0.2); tone(140, 0.12, 'sawtooth', 0.08); break;
    case 'block': tone(320, 0.1, 'square', 0.05); tone(240, 0.12, 'square', 0.05, 0.04); break;
    case 'coin': tone(880, 0.1, 'sine', 0.1); tone(1320, 0.14, 'sine', 0.08, 0.07); break;
    case 'heal': tone(440, 0.16, 'sine', 0.09); tone(660, 0.2, 'sine', 0.08, 0.1); break;
    case 'power': tone(330, 0.14, 'triangle', 0.1); tone(495, 0.14, 'triangle', 0.1, 0.08); tone(660, 0.2, 'triangle', 0.1, 0.16); break;
    case 'click': tone(700, 0.05, 'triangle', 0.06); break;
    case 'victory': [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.25, 'triangle', 0.1, i * 0.12)); break;
    case 'defeat': [392, 330, 262, 196].forEach((f, i) => tone(f, 0.3, 'sine', 0.09, i * 0.15)); break;
    default: break;
  }
}
