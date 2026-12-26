import { Vector3, CatmullRomCurve3 } from "three";
export const clamp = (x, a, b) => Math.max(a, Math.min(x, b)),
  mix = (a, b, t) => a + (b - a) * t,
  wrap = (x, n) => ((x % n) + n) % n;
export const cars = [
  // name, type, top speed, launch, handling, color, width, body length, cabin height
  ["Kairo GT", "Street coupe", 248, 13.1, 78, "#13ebe6", 2.04, 4.64, 1.35],
  ["Volt RS", "Rally hatch", 237, 15.9, 96, "#ebff19", 1.94, 4.05, 1.51],
  ["Rogue V8", "Muscle", 282, 14.8, 67, "#ff5423", 2.14, 4.96, 1.38],
  ["Vesper X", "Track special", 291, 15, 90, "#fc2f91", 2.03, 4.48, 1.21],
  ["Spectre R", "Supercar", 315, 16.5, 86, "#a577ff", 2.17, 4.87, 1.16],
  ["Apex Zero", "Hypercar", 343, 18, 93, "#edf4ff", 2.23, 5.06, 1.09],
];
export const modes = [
  [
    "Street race",
    "flag",
    "Beat five rivals in a one-lap sprint. Win to level up and unlock a new car.",
  ],
  [
    "Drift attack",
    "drift",
    "Score 3,500 points in 75 seconds. Hold the handbrake while steering at speed to chain slides.",
  ],
  [
    "Checkpoint",
    "time",
    "Reach five gates before time runs out. Each gate adds time for the next sector.",
  ],
  [
    "Pursuit",
    "siren",
    "Pull 160 m ahead of the police or evade capture for 60 seconds. Stay out of their reach.",
  ],
  ["Free drive", "wheel", "Explore the circuit at your own pace. No rivals, timer or entry cost."],
];
export const maps = [
  // name, time, sky zenith/horizon/fog, rails, sun, lighting, layout
  [
    "Neon District",
    "Midnight",
    0x0a0938,
    0xf15cc9,
    0x59449b,
    0x22e7ff,
    0xff2693,
    0xffa7f5,
    0,
    [
      [0, 0],
      [0, -260],
      [90, -420],
      [330, -470],
      [550, -390],
      [630, -230],
      [540, -75],
      [620, 130],
      [490, 270],
      [240, 200],
      [45, 175],
    ],
  ],
  [
    "Solar Coast",
    "Sunset",
    0x312370,
    0xff885b,
    0xdb869b,
    0x0af9ff,
    0xff38ae,
    0xffd98c,
    1,
    [
      [0, 0],
      [0, -290],
      [150, -425],
      [340, -395],
      [610, -600],
      [830, -510],
      [885, -360],
      [740, -195],
      [470, -65],
      [320, 155],
      [110, 210],
    ],
  ],
  [
    "Abyss Link",
    "Subsea",
    0x001334,
    0x008bad,
    0x004267,
    0x4affff,
    0x227fff,
    0x90faff,
    0,
    [
      [0, 0],
      [0, -260],
      [-180, -470],
      [-130, -640],
      [40, -730],
      [260, -600],
      [275, -305],
      [415, -130],
      [370, 140],
      [175, 270],
      [25, 160],
    ],
  ],
  [
    "Redline Mesa",
    "Afternoon",
    0x144674,
    0xffcc83,
    0xf3ad7b,
    0xffbe09,
    0xff4400,
    0xffe5a9,
    1,
    [
      [0, 0],
      [0, -340],
      [120, -460],
      [390, -470],
      [550, -620],
      [830, -590],
      [910, -300],
      [675, -255],
      [505, -130],
      [540, 125],
      [410, 230],
      [180, 255],
      [40, 170],
    ],
  ],
  [
    "Sakura Pass",
    "Dawn",
    0x684bb4,
    0xffc8e1,
    0xc799c8,
    0xff4fbb,
    0x884aff,
    0xffecce,
    1,
    [
      [0, 0],
      [0, -240],
      [-180, -355],
      [-210, -540],
      [10, -650],
      [250, -625],
      [365, -435],
      [225, -260],
      [265, -120],
      [455, 40],
      [390, 215],
      [120, 220],
    ],
  ],
  [
    "Ironworks",
    "After dark",
    0x220e29,
    0xeb4612,
    0x923842,
    0xff640d,
    0xffca1a,
    0xff8449,
    0,
    [
      [0, 0],
      [0, -290],
      [80, -540],
      [310, -520],
      [510, -365],
      [690, -435],
      [820, -230],
      [725, 40],
      [520, 105],
      [365, 10],
      [225, 165],
      [60, 170],
    ],
  ],
  [
    "Skyway 09",
    "Midday",
    0x1477d4,
    0xd8efff,
    0xa7d7ff,
    0x127bff,
    0x00e5ff,
    0xfff8e0,
    1,
    [
      [0, 0],
      [0, -390],
      [-150, -630],
      [-65, -810],
      [175, -930],
      [350, -815],
      [340, -530],
      [510, -240],
      [635, 25],
      [550, 240],
      [320, 300],
      [95, 215],
    ],
  ],
  [
    "Aurora Ridge",
    "Polar night",
    0x0d092f,
    0x643dc3,
    0x373874,
    0x7cff30,
    0x16fada,
    0xbaf5ff,
    0,
    [
      [0, 0],
      [0, -250],
      [145, -430],
      [80, -610],
      [240, -790],
      [430, -730],
      [520, -520],
      [760, -360],
      [785, -130],
      [525, -95],
      [375, 10],
      [415, 220],
      [210, 340],
      [30, 205],
    ],
  ],
];
export const routes = maps.map((m) => {
  const curve = new CatmullRomCurve3(
    m[9].map(([x, z]) => new Vector3(x, 0, z)),
    true,
  );
  curve.arcLengthDivisions = 2500;
  const n = Math.round(curve.getLength()),
    ps = curve.getSpacedPoints(n);
  const path = ps.slice(0, n).map((p, i) => {
    let dir = ps[(i + 2) % n]
      .clone()
      .sub(ps[wrap(i - 2, n)])
      .normalize();
    return { x: p.x, z: p.z, dx: dir.x, dz: dir.z, h: Math.atan2(dir.x, -dir.z) };
  });
  const at = (s) => path[wrap(Math.floor(s), n)],
    pose = (s, l = 0) => {
      let a = at(s),
        b = at(s + 1),
        f = s - Math.floor(s),
        dx = mix(a.dx, b.dx, f),
        dz = mix(a.dz, b.dz, f);
      return {
        x: mix(a.x, b.x, f) - dz * l,
        z: mix(a.z, b.z, f) + dx * l,
        dx,
        dz,
        h: Math.atan2(dx, -dz),
      };
    };
  const bend = (s) => {
    let a = at(s - 7),
      b = at(s + 7);
    return (a.dx * b.dz - a.dz * b.dx) / 14;
  };
  const xs = path.map((p) => p.x),
    zs = path.map((p) => p.z),
    cx = (Math.max(...xs) + Math.min(...xs)) / 2,
    cz = (Math.max(...zs) + Math.min(...zs)) / 2;
  return {
    path,
    n,
    pose,
    at,
    bend,
    cx,
    cz,
    span: Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs)),
  };
});
export const colors = [
  "#0088ff",
  "#fc296a",
  "#f6ff30",
  "#9750ff",
  "#ff6420",
  "#eff6ff",
  "#202338",
  "#63ff54",
];
export const parts = [
  ["Paint", 350, ["Factory", "Ion", "Candy", "Acid", "Ultra", "Flare", "Frost", "Carbon", "Viper"]],
  ["Rims", 500, ["Alloy", "Black", "Gold", "Chrome"]],
  ["Neon", 400, ["Factory", "Rose", "Lime", "Violet", "Off"]],
  ["Livery", 600, ["Clean", "Twin stripes", "Racing slash"]],
  ["Wing", 750, ["Stock", "Delete", "Aero Pro"]],
];
export const newSave = () => ({
  wins: 0,
  credits: 1500,
  car: 0,
  garage: cars.map(() => ({ items: [0, 0, 0, 0, 0], owned: [] })),
  best: {},
  sound: true,
  music: true,
  quality: 1,
  blur: true,
});
export const signed = (x) => (x > 0 ? "+" : "") + x.toLocaleString("en-US");
export const level = (p) => 1 + p.wins;
export function purchase(p, car, slot, part) {
  if (car >= level(p)) return false;
  let g = p.garage[car],
    key = slot + "-" + part;
  if (part && !g.owned.includes(key)) {
    let cost = parts[slot][1];
    if (cost > p.credits) return false;
    p.credits -= cost;
    g.owned.push(key);
  }
  g.items[slot] = part;
  return true;
}
export const places = [1200, 700, 400, -150, -200, -250];
export function settle(p, g) {
  if (!g.over || g.paid) return null;
  g.paid = true;
  let earned = g.mode === 0 ? places[g.rank - 1] : g.won ? [0, 600, 600, 800, 0][g.mode] : 0;
  let delta = Math.max(earned, -p.credits);
  p.credits += delta;
  let unlock = null;
  if (!g.mode && g.won) {
    p.wins++;
    if (p.wins < cars.length) unlock = cars[p.wins][0];
  }
  const key = g.map + "-" + g.mode;
  let best = false;
  let record = g.mode === 1 ? Math.floor(g.score) : g.elapsed;
  if (
    (g.mode === 1 || g.mode === 0 || g.won) &&
    (!p.best[key] || (g.mode === 1 ? p.best[key] < record : p.best[key] > record))
  ) {
    p.best[key] = record;
    best = true;
  }
  return { delta, unlock, best, earned };
}
export function newRace(map, mode, car) {
  let track = routes[map],
    seg = track.n / 5;
  return {
    track,
    mode,
    map,
    car,
    s: mode ? 0 : -15,
    l: mode ? 0 : 2.7,
    v: 0,
    side: 0,
    yaw: 0,
    steer: 0,
    boost: 100,
    nitro: false,
    lights: !maps[map][8],
    drift: false,
    brake: false,
    elapsed: 0,
    count: mode === 4 ? 0 : 3.25,
    rank: 6,
    score: 0,
    combo: 1,
    chain: 0,
    timeout: mode === 1 ? 75 : mode === 3 ? 60 : seg / 43 + 5,
    gate: 1,
    heat: 0,
    gap: 24,
    event: "",
    eventT: 0,
    hit: 0,
    shake: 0,
    over: false,
    won: false,
    ai:
      mode === 0
        ? [0, 1, 2, 3, 4].map((i) => ({
            s: -Math.floor(i / 2) * 7.5,
            l: i % 2 ? 2.7 : -2.7,
            v: 0,
            car: [3, 1, 4, 2, 5][i],
            target: [57, 54, 52, 48, 46][i] + map * 0.32,
            i,
          }))
        : mode === 3
          ? [0, 1].map((i) => ({ s: -24 - i * 8, l: i ? 4 : -4, v: 0, car: 2, i, cop: true }))
          : [],
  };
}
export function note(g, text, t = 1.35) {
  g.event = text;
  g.eventT = t;
}
export function step(g, key, dt) {
  if (g.over) return;
  g.eventT -= dt;
  g.shake = Math.max(0, g.shake - dt * 2.8);
  g.hit -= dt;
  if (g.count > 0) {
    g.count -= dt;
    if (g.count <= 0) note(g, "GO!", 0.82);
    return;
  }
  const { track: r, mode: m } = g,
    car = cars[g.car],
    turn = Number(!!key.right) - Number(!!key.left),
    curve = r.bend(g.s),
    max = car[2] / 3.6;
  g.elapsed += dt;
  g.steer = mix(g.steer, turn, 1 - Math.exp(-dt * 9));
  g.brake = !!key.brake;
  g.drift = !!key.hand && Math.abs(g.steer) > 0.17 && g.v > 10;
  g.nitro = !!key.nos && g.boost > 0 && g.v >= 0 && !g.brake && !key.hand;
  if (g.nitro) g.boost = Math.max(0, g.boost - dt * 23);
  else if (!key.nos || g.drift) g.boost = Math.min(100, g.boost + dt * (g.drift ? 15 : 3.1));
  let v = g.v;
  if (g.brake) v -= dt * (v > 0 ? 27 : 6);
  else if (key.gas || g.nitro)
    v += dt * (car[3] * (1 - 0.52 * Math.max(v / max, 0) ** 2) + (g.nitro ? 22 : 0));
  else v = Math.sign(v) * Math.max(0, Math.abs(v) - dt * (3 + Math.abs(v) * 0.04));
  if (key.hand) v = Math.max(0, v - dt * (g.drift ? 10 : 35));
  const cap = max + (g.nitro ? 24 : 0);
  v = clamp(v, -12, Math.max(cap, g.v - 16 * dt));
  let response = car[4] / 85,
    slide = g.drift ? 1 : 0,
    force = curve * v * Math.abs(v) * (0.18 + slide * 0.09);
  let target = g.steer * (0.26 + 0.05 * response + 0.09 * slide) * v - force;
  g.side = mix(g.side, target, 1 - Math.exp(-dt * (slide ? 2.6 : 6.9) * response));
  g.yaw = mix(
    g.yaw,
    g.steer * (0.22 + slide * 0.48) * Math.min(1, Math.abs(v) / 18) + curve * v * 0.17,
    1 - Math.exp(-dt * 7),
  );
  g.l += g.side * dt;
  if (Math.abs(g.l) > 10.38) {
    g.l = Math.sign(g.l) * 10.35;
    g.side *= -0.25;
    if (g.hit <= 0 && Math.abs(v) > 7) {
      g.hit = 0.55;
      g.shake = 0.68;
      v *= 0.74;
      g.chain = 0;
    }
  }
  g.v = v;
  g.s += (dt * v * (1 - 0.065 * Math.abs(g.yaw))) / clamp(1 - g.l * curve, 0.89, 1.12);
  if (m !== 4) g.s = Math.max(-45, g.s);
  if (m === 3) g.s = Math.max(0, g.s);
  if (g.drift) {
    g.chain += dt;
    g.combo = Math.min(5, 1 + Math.floor(g.chain / 1.25));
    g.score += dt * Math.abs(g.steer) * v * 3.8 * g.combo;
    g.lastSlide = g.elapsed;
  } else if (g.elapsed - (g.lastSlide || 0) > 0.9) {
    g.chain = 0;
    g.combo = 1;
  }
  const end = (won) => {
    g.over = true;
    g.won = won;
  };
  for (let bot of g.ai) {
    let diff = g.s - bot.s;
    if (bot.cop && diff < 0) {
      bot.s = g.s - 4.48;
      bot.v = 0;
      diff = 4.48;
    }
    const surge = bot.cop && diff > 47 && g.elapsed < 14;
    const target = bot.cop
      ? clamp(
          max * (g.elapsed < 14 ? 1.016 : 0.914) - bot.i * 3 + 0.042 * diff + (surge ? 23 : 0),
          38,
          126,
        )
      : bot.target + Math.sin(g.elapsed * 1.1 + bot.i * 2) * 2;
    let limit = target / (1 + Math.abs(r.bend(bot.s + 21)) * (bot.cop ? 9 : 19));
    bot.v = bot.cop
      ? bot.v + clamp(limit - bot.v, -14 * dt, (surge ? 34 : 11.6) * dt)
      : mix(bot.v, limit, Math.min(1, dt * (bot.v < limit ? 0.23 + 0.007 * (5 - bot.i) : 1.6)));
    bot.s += bot.v * dt;
    let aim = bot.cop
      ? g.l + (bot.i ? 2 : -2) * Math.sin(g.elapsed)
      : Math.sin(bot.s * 0.008 + bot.i * 2.1) * 5 + (bot.i % 2 ? 2 : -2);
    for (let other of g.ai)
      if (
        other !== bot &&
        other.s > bot.s &&
        other.s - bot.s < 9 &&
        Math.abs(other.l - bot.l) < 2.2
      )
        aim += other.l > bot.l ? -4 : 4;
    bot.l += clamp(aim - bot.l, -4.8, 4.8) * dt;
    bot.l = clamp(bot.l, -9, 9);
    diff = g.s - bot.s;
    if (Math.abs(diff) < 4.5 && Math.abs(bot.l - g.l) < 2.02) {
      let side = Math.sign(g.l - bot.l) || 1;
      if (diff < 0 && g.v > bot.v + 2) {
        g.v = bot.v * 0.95;
        g.s = bot.s - 4.5;
      } else if (diff > 0 && bot.v > g.v) {
        bot.v = g.v * 0.8;
        bot.s = g.s - 4.5;
      }
      g.side += side * 6;
      bot.l -= side * 0.6;
      g.l = clamp(g.l + side * 0.3, -10.35, 10.35);
      g.shake = 0.46;
    }
  }
  if (!m) {
    g.rank = 1 + g.ai.filter((b) => b.s > g.s).length;
    if (g.s >= r.n) end(g.rank === 1);
  }
  if (m === 1 || m === 2 || m === 3) g.timeout = Math.max(0, g.timeout - dt);
  if (m === 1 && !g.timeout) end(g.score >= 3500);
  if (m === 2) {
    if (g.s >= (r.n * g.gate) / 5) {
      if (++g.gate === 6) end(true);
      else {
        let bonus = r.n / 5 / 44;
        g.timeout += bonus;
        note(g, "GATE  +" + bonus.toFixed(1) + " S");
      }
    } else if (!g.timeout) end(false);
  }
  if (m === 3) {
    g.gap = Math.min(...g.ai.map((b) => Math.hypot(g.s - b.s, g.l - b.l)));
    g.heat = clamp(g.heat + dt * (g.gap < 12 ? 0.25 : -0.12), 0, 1);
    if (g.heat >= 1) end(false);
    else if (g.ai.every((b) => g.s - b.s >= 160) || !g.timeout) end(true);
  }
}
