// Wooden knocks made on the spot, so there are no audio files to load.
let context = null;
let noise = null;
let on = true;

export const setSound = (value) => {
  on = value;
};

/** Browsers only allow sound after a click or key press. */
export function wake() {
  if (!on) return;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return;
  if (!context) {
    context = new Audio();
    noise = context.createBuffer(1, context.sampleRate * 0.1, context.sampleRate);
    const data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (context.state === "suspended") context.resume();
}

/** `force` is how hard it was hit, `heft` (0 to 1) makes it lower. */
export function knock(force, heft, delay = 0) {
  if (!on || !context || context.state !== "running") return;
  const now = context.currentTime + delay;
  const loud = Math.min(1, force / 16) ** 1.4 * 0.4;
  if (loud < 0.006) return;
  const pitch = (620 - heft * 420) * (0.9 + Math.random() * 0.2);

  const out = context.createGain();
  out.gain.setValueAtTime(loud, now);
  out.gain.exponentialRampToValueAtTime(0.0001, now + 0.09 + heft * 0.12);
  out.connect(context.destination);

  const tone = context.createOscillator();
  tone.type = "triangle";
  tone.frequency.setValueAtTime(pitch * 1.5, now);
  tone.frequency.exponentialRampToValueAtTime(pitch, now + 0.02);
  tone.connect(out);
  tone.start(now);
  tone.stop(now + 0.24);

  const click = context.createBufferSource();
  click.buffer = noise;
  const band = context.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = pitch * 3;
  const tap = context.createGain();
  tap.gain.setValueAtTime(0.8, now);
  tap.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
  click.connect(band).connect(tap).connect(out);
  click.start(now);
  click.stop(now + 0.05);
}

/** A picture going to pieces: a clatter of small, high knocks. */
export function smash() {
  for (let i = 0; i < 9; i++) knock(13 - i, Math.random() * 0.15 - 0.45, i * 0.022 + Math.random() * 0.02);
}
