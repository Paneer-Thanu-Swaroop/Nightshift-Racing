import { asset } from "./media.js";
const music = new Audio(asset("signal.mp3"));
music.loop = true;
music.volume = 0.28;
let ctx,
  motor,
  revs,
  filter,
  skid,
  wail,
  officer,
  enabled = true;
export const playing = () => !music.paused;
export function initAudio(p) {
  enabled = p.sound;
  if (!ctx && window.AudioContext) {
    ctx = new AudioContext();
    motor = ctx.createGain();
    motor.gain.value = 0;
    motor.connect(ctx.destination);
    filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 340;
    filter.connect(motor);
    revs = [1, 1.014, 2, 0.5].map((r, i) => {
      let o = ctx.createOscillator();
      o.type = i === 2 ? "triangle" : "sawtooth";
      o.connect(filter);
      o.start();
      return o;
    });
    wail = ctx.createOscillator();
    officer = ctx.createGain();
    officer.gain.value = 0;
    wail.connect(officer).connect(ctx.destination);
    wail.start();
    let noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate),
      data = noise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    let s = ctx.createBufferSource(),
      f = ctx.createBiquadFilter();
    s.buffer = noise;
    s.loop = true;
    f.type = "bandpass";
    f.frequency.value = 1900;
    f.Q.value = 3;
    skid = ctx.createGain();
    skid.gain.value = 0;
    s.connect(f).connect(skid).connect(ctx.destination);
    s.start();
  }
  if (ctx?.state === "suspended") ctx.resume().catch(() => {});
  if (enabled && p.music) {
    if (music.paused) music.play().catch(() => {});
  } else music.pause();
}
export function beep(freq = 440, dur = 0.08, vol = 0.035) {
  if (!enabled || !ctx) return;
  let o = ctx.createOscillator(),
    g = ctx.createGain();
  o.type = "sine";
  o.frequency.value = freq;
  g.gain.value = vol;
  g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
  o.connect(g).connect(ctx.destination);
  o.start();
  o.stop(ctx.currentTime + dur);
}
export function engine(g, gas) {
  if (!ctx) return;
  const t = ctx.currentTime;
  motor.gain.setTargetAtTime(enabled && g ? (gas ? 0.048 : 0.021) : 0, t, 0.05);
  skid.gain.setTargetAtTime(
    !g || !enabled ? 0 : g.drift ? 0.21 : g.nitro ? 0.13 : g.shake > 0.38 ? 0.16 : 0,
    t,
    0.05,
  );
  officer.gain.setTargetAtTime(
    enabled && g?.mode === 3 ? 0.048 * Math.max(0, 1 - g.gap / 93) : 0,
    t,
    0.055,
  );
  if (!g) return;
  if (g.mode === 3) wail.frequency.setTargetAtTime(710 + Math.sin(g.elapsed * 5.6) * 260, t, 0.035);
  let v = Math.abs(g.v),
    gear = Math.min(6, 1 + Math.floor(v / 13)),
    f = 37 + v * 1.1 + (v - (gear - 1) * 13) * 4;
  filter.frequency.setTargetAtTime(f * (g.nitro ? 5 : 3), t, 0.06);
  revs.forEach((o, i) => o.frequency.setTargetAtTime(f * [1, 1.014, 2, 0.5][i], t, 0.07));
}
