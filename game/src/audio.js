// Tiny WebAudio synth for duel sounds: no samples, no network, just
// oscillators shaped into card flicks, flame whooshes and a victory chime.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function audio() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  const ac = audio();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

function noiseBurst(dur, gain, filterFreq) {
  const ac = audio();
  if (!ac || muted) return;
  const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * dur), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'bandpass';
  filter.frequency.value = filterFreq;
  const amp = ac.createGain();
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start();
}

export function playCardSound() {
  noiseBurst(0.09, 0.16, 2400);
  tone(620, 0.08, 'triangle', 0.06, 880);
}

export function attackSound() {
  noiseBurst(0.16, 0.22, 900);
  tone(180, 0.16, 'sawtooth', 0.08, 70);
}

export function igniteSound() {
  noiseBurst(0.22, 0.2, 1600);
  tone(320, 0.2, 'sine', 0.1, 720);
}

export function shieldSound() {
  tone(980, 0.14, 'sine', 0.09, 1240);
}

export function turnSound() {
  tone(440, 0.1, 'triangle', 0.07, 560);
}

export function victorySound() {
  [523, 659, 784, 1047].forEach((f, i) => {
    setTimeout(() => tone(f, 0.32, 'triangle', 0.11), i * 120);
  });
}

export function defeatSound() {
  [392, 330, 262, 196].forEach((f, i) => {
    setTimeout(() => tone(f, 0.3, 'sine', 0.09), i * 140);
  });
}
