// audio.js — every sound is synthesised with WebAudio at click time.
// No audio files: a lock clunk, a keypad beep and rain-soft ticks are
// a few oscillators and one filtered noise buffer.

let ctx = null;
let rainGain = null;

function ensureContext() {
  if (ctx) {
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  startRain();
  return ctx;
}

// A loop of brown-ish noise through a lowpass reads as rain on glass.
function startRain() {
  const seconds = 2;
  const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i++) {
    const white = Math.random() * 2 - 1;
    last = (last + 0.02 * white) / 1.02;
    data[i] = last * 3.2;
  }
  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 900;
  rainGain = ctx.createGain();
  rainGain.gain.value = 0.035;
  source.connect(filter).connect(rainGain).connect(ctx.destination);
  source.start();
}

function tone(freq, dur, type = "sine", gain = 0.12, when = 0, slideTo = null) {
  const ac = ensureContext();
  if (!ac) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  amp.gain.setValueAtTime(gain, t);
  amp.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

function clunk(freq = 140, gain = 0.22) {
  tone(freq, 0.16, "triangle", gain, 0, freq * 0.55);
  tone(freq * 2.7, 0.07, "square", gain * 0.25);
}

export const sfx = {
  click() { tone(660, 0.05, "triangle", 0.06); },
  examine() { tone(440, 0.09, "sine", 0.05); tone(554, 0.12, "sine", 0.04, 0.05); },
  pickup() { tone(784, 0.1, "triangle", 0.1); tone(1175, 0.16, "triangle", 0.09, 0.07); },
  locked() { clunk(110, 0.2); tone(196, 0.14, "square", 0.05, 0.04); },
  unlock() { clunk(180, 0.24); tone(880, 0.2, "triangle", 0.1, 0.09); tone(1318, 0.28, "triangle", 0.08, 0.16); },
  keypadBeep(digit) { tone(520 + Number(digit) * 40, 0.09, "square", 0.045); },
  keypadOk() { [659, 880, 1175].forEach((f, i) => tone(f, 0.18, "triangle", 0.1, i * 0.09)); },
  keypadBad() { tone(220, 0.22, "sawtooth", 0.07, 0, 165); },
  dialTick() { tone(980, 0.045, "square", 0.05); clunk(240, 0.08); },
  crank() { [0, 0.14, 0.28, 0.42].forEach((w) => clunk(150, 0.14)); tone(392, 0.5, "triangle", 0.06, 0.1, 523); },
  chainFall() { [0, 0.08, 0.17, 0.27].forEach((w, i) => tone(1500 - i * 220, 0.12, "square", 0.05, w)); clunk(90, 0.3); },
  dawn() { [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.7, "sine", 0.09, i * 0.16)); },
};
