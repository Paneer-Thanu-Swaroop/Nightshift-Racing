import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { cars, colors } from "./drive.js";
export const PI = Math.PI,
  V = T.Vector3,
  Color = T.Color;
export function mesh(parent, geo, mat, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, mat);
  o.position.set(x, y, z);
  parent.add(o);
  return o;
}
export const flat = (color) => new T.MeshBasicMaterial({ color }),
  std = (color, metalness = 0.25, roughness = 0.45) =>
    new T.MeshStandardMaterial({ color, metalness, roughness });
export function box(p, m, x, y, z, w, h, d, r = 0) {
  return mesh(
    p,
    r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
    m,
    x,
    y,
    z,
  );
}
export function canvasTex(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export function sign(text, fg, bg, w = 512, h = 128) {
  let t = canvasTex(w, h, (c, w, h) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.font = "italic 900 " + Math.floor(h * 0.77) + "px Arial, sans-serif";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillStyle = fg;
    c.fillText(text, w / 2, h * 0.53, w * 0.91);
  });
  return new T.MeshBasicMaterial({ map: t, side: T.DoubleSide });
}
export function soft(color, opacity = 0.7, add = true) {
  let map = canvasTex(96, 96, (c) => {
    let a = c.createRadialGradient(48, 48, 0, 48, 48, 48);
    a.addColorStop(0, "white");
    a.addColorStop(0.36, "#ffffff92");
    a.addColorStop(1, "#ffffff00");
    c.fillStyle = a;
    c.fillRect(0, 0, 96, 96);
  });
  return new T.MeshBasicMaterial({
    color,
    map,
    transparent: true,
    opacity,
    depthWrite: false,
    blending: add ? T.AdditiveBlending : T.NormalBlending,
    side: T.DoubleSide,
  });
}
export function merge(p) {
  const by = new Map();
  for (let o of [...p.children])
    if (o.isMesh && !o.userData.keep && !o.material.transparent) {
      let a = by.get(o.material) || [];
      by.set(o.material, a);
      a.push(o);
    }
  for (let [m, list] of by) {
    if (list.length < 2) continue;
    let all = list.map((o) => {
      o.updateMatrix();
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
      g.applyMatrix4(o.matrix);
      p.remove(o);
      return g;
    });
    let geo = mergeGeometries(all);
    if (geo) mesh(p, geo, m);
    all.forEach((a) => a.dispose());
  }
}
// Joined, bevelled cross sections for the fenders, sills and cabin.
function loft(group, material, rings) {
  let pos = [],
    uv = [],
    idx = [],
    len = rings[0].length;
  for (let j = 0; j < rings.length; j++)
    for (let i = 0; i < len; i++) {
      pos.push(...rings[j][i]);
      uv.push(i / len, j / rings.length);
      let a = j * len + i,
        b = j * len + ((i + 1) % len);
      if (j) idx.push(a - len, b - len, b, a - len, b, a);
    }
  for (let i = 1; i < len - 1; i++) {
    let b = (rings.length - 1) * len;
    idx.push(0, i + 1, i, b, b + i, b + i + 1);
  }
  let geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return mesh(group, geo, material);
}
export function makeCar(id, items, reflection, player = true, cop = false) {
  const spec = cars[id],
    w = spec[6] / 2,
    l = spec[7] / 2,
    H = spec[8],
    paint = items[0] ? colors[items[0] - 1] : spec[5],
    tint = cop ? "#e5ebff" : paint;
  let root = new T.Group(),
    shell = new T.Group();
  root.add(shell);
  const black = std(0x090d19, 0.43, 0.31),
    rubber = std(0x111321, 0.1, 0.8),
    silver = std(0xa9bacc, 0.8, 0.2),
    rim = std([0x8092ac, 0x161724, 0xffb244, 0xe8f8ff][items[1]], 0.7, 0.26);
  const coat = new T.MeshPhysicalMaterial({
    color: tint,
    metalness: 0.38,
    roughness: 0.22,
    clearcoat: 1,
    clearcoatRoughness: 0.12,
    side: T.DoubleSide,
  });
  const glass = new T.MeshPhysicalMaterial({
    color: 0x0b1830,
    metalness: 0.42,
    roughness: 0.13,
    clearcoat: 1,
    side: T.DoubleSide,
  });
  const light = flat(0xe6fdff),
    tail = flat(0xff062a),
    core = flat(0xffc6c2),
    neon = [tint, "#ff187c", "#c0ff14", "#a979ff", "#000"][items[2]];
  if (player)
    for (let m of [coat, glass, silver]) m.userData.mirror = { reflection, flake: m === coat };
  const hatch = id === 1,
    muscle = id === 2,
    low = id >= 3;
  const base = low ? 0.69 : hatch ? 0.86 : 0.81,
    hood = muscle ? 0.82 : low ? 0.56 : 0.7,
    rear = low ? 0.82 : muscle ? 0.95 : 0.92;
  let ax = l * 0.62;
  let cuts = [
    [-1, 0.76, hood - 0.13],
    [-0.966, 0.92, hood],
    [-0.86, 0.98, hood + 0.06],
    [-0.7, 1, Math.max(0.81, hood + 0.1)],
    [-0.57, 1, Math.max(0.82, hood + 0.09)],
    [-0.4, 0.964, base],
    [-0.16, 0.94, base],
    [0.18, 0.95, base + 0.01],
    [0.42, 0.994, rear - 0.05],
    [0.62, 1.026, rear],
    [0.83, 1.015, rear],
    [0.963, 0.975, rear - 0.03],
    [1, 0.88, rear - 0.1],
  ];
  let rings = cuts.map(([z, s, h]) => {
    const a = s * w,
      edge = low ? 0.12 : 0.15;
    let edgeTop = Math.max(0.64, h - 0.065);
    return [
      [-0.8 * a, edge],
      [0.8 * a, edge],
      [a * 0.954, 0.25],
      [a, 0.49],
      [a, edgeTop],
      [0.935 * a, h],
      [0.65 * a, h + 0.024],
      [0, h + 0.035],
      [-0.65 * a, h + 0.024],
      [-0.935 * a, h],
      [-a, edgeTop],
      [-a, 0.49],
      [-a * 0.954, 0.25],
    ].map(([x, y]) => [x, y, z * l]);
  });
  loft(shell, coat, rings);
  // Windows and pillars
  const c0 = low ? -0.61 : -0.46,
    c1 = low ? -0.17 : -0.066,
    c2 = hatch ? 0.63 : low ? 0.21 : 0.345,
    c3 = hatch ? 0.84 : low ? 0.69 : 0.73;
  function cabin(z, h, b, a) {
    return [
      [-b, base - 0.095],
      [b, base - 0.095],
      [a, h - 0.04],
      [a * 0.86, h],
      [0, h + 0.023],
      [-a * 0.86, h],
      [-a, h - 0.04],
    ].map(([x, y]) => [x * w, y, z * l]);
  }
  loft(shell, glass, [
    cabin(c0, base + 0.022, 0.82, 0.8),
    cabin(c1, H, 0.87, 0.675),
    cabin(c2, H - 0.01, 0.87, 0.68),
    cabin(c3, rear + 0.025, 0.84, 0.8),
  ]);
  box(shell, coat, 0, H + 0.005, ((c1 + c2) * l) / 2, 1.36 * w, 0.075, (c2 - c1) * l + 0.07, 0.032);
  function strut(a, b, mat, size = 0.055) {
    let from = new V(...a),
      to = new V(...b),
      mid = from.clone().lerp(to, 0.5);
    let o = box(shell, mat, ...mid.toArray(), size, size, from.distanceTo(to));
    o.lookAt(to);
    return o;
  }
  for (let s of [-1, 1]) {
    strut([s * 0.81 * w, base, c0 * l], [s * 0.67 * w, H, c1 * l], coat, 0.068);
    strut([s * 0.69 * w, H, c2 * l], [s * 0.84 * w, rear, c3 * l], coat, 0.106);
    strut([s * 0.67 * w, H, c1 * l], [s * 0.69 * w, H, c2 * l], coat, 0.078);
    strut([s * 0.86 * w, base, 0.24 * l], [s * 0.68 * w, H, 0.21 * l], black, 0.064);
    box(shell, black, s * 0.975 * w, 0.18, 0, 0.13, 0.12, ax * 1.55, 0.03);
    box(shell, flat(neon), s * 1.04 * w, 0.179, 0, 0.012, 0.024, ax * 1.4);
    box(shell, black, s * 0.98 * w, base + 0.018, -0.66, 0.3, 0.05, 0.055);
    box(shell, coat, s * 1.12 * w, base + 0.052, -0.66, 0.2, 0.115, 0.23, 0.047);
    box(shell, glass, s * 1.118 * w, base + 0.057, -0.547, 0.152, 0.075, 0.01);
    box(shell, black, s * 0.976 * w, 0.69, 0.52, 0.025, 0.036, 0.2, 0.009);
    for (let j = 0; j < 3; j++)
      box(shell, black, s * 0.994 * w, 0.505, 0.61 + j * 0.095, 0.035, 0.33, 0.046).rotation.x =
        0.38;
    if (items[3] === 2 || cop)
      for (let j = 0; j < 3; j++)
        box(
          shell,
          cop ? black : flat(0xf2f6fb),
          s * 0.964 * w,
          0.47,
          -0.29 + j * 0.26,
          0.025,
          0.51,
          0.14,
        ).rotation.x = 0.5;
  }
  if (items[3] === 1)
    for (let s of [-1, 1]) {
      for (let j = 0; j < cuts.length - 1; j++) {
        let [z, , h] = cuts[j],
          [z1, , h1] = cuts[j + 1];
        if (z > c0 && z1 < c3) continue;
        let a = box(
          shell,
          black,
          s * 0.16,
          (h + h1) / 2 + 0.038,
          ((z + z1) * l) / 2,
          0.19,
          0.009,
          Math.hypot((z1 - z) * l, h1 - h),
        );
        a.rotation.x = -Math.atan2(h1 - h, (z1 - z) * l);
      }
      box(shell, black, s * 0.16, H + 0.044, ((c1 + c2) * l) / 2, 0.19, 0.006, (c2 - c1) * l);
    }
  const rotors = [];
  for (let s of [-1, 1])
    for (let z of [-ax, ax]) {
      let R = low ? 0.387 : 0.396,
        xc = s * w * (z > 0 ? 1.02 : 0.996),
        y = R;
      let tire = mesh(
        shell,
        new T.CylinderGeometry(R, R, 0.28, player ? 40 : 16),
        rubber,
        xc - s * 0.078,
        y,
        z,
      );
      tire.rotation.z = PI / 2;
      const face = xc + s * 0.065;
      const ring = (r, t, m, x) => {
        let a = mesh(shell, new T.TorusGeometry(r, t, 6, player ? 40 : 18), m, x, y, z);
        a.rotation.y = PI / 2;
      };
      ring(R * 0.84, 0.018, silver, face);
      ring(R * 0.93, 0.016, rubber, face);
      let b = mesh(shell, new T.CylinderGeometry(R * 0.8, R * 0.8, 0.035, 24), black, face, y, z);
      b.rotation.z = PI / 2;
      let ch = new T.Group();
      ch.position.set(face + s * 0.026, y, z);
      shell.add(ch);
      rotors.push(ch);
      let count = player ? [10, 6, 8, 12][items[1]] : 5;
      for (let j = 0; j < count; j++) {
        let a = (j * 2 * PI) / count;
        box(ch, rim, 0, Math.sin(a) * 0.17, Math.cos(a) * 0.17, 0.036, 0.036, 0.3).rotation.x =
          -a + 0.13;
      }
      let hub = mesh(ch, new T.CylinderGeometry(0.082, 0.082, 0.06, 12), silver);
      hub.rotation.z = PI / 2;
      if (player) box(ch, black, 0.036 * s, 0, 0, 0.015, 0.07, 0.07);
      merge(ch);
    }
  // Splitters, lamps, brake strips, diffuser, vents and exhaust finishers
  box(shell, black, 0, 0.17, -l + 0.09, 1.91 * w, 0.102, 0.42, 0.04);
  box(shell, black, 0, 0.365, -l, 0.92 * w, 0.21, 0.066, 0.026);
  box(shell, black, 0, 0.305, l - 0.09, 1.92 * w, 0.32, 0.29, 0.074);
  box(shell, black, 0, rear - 0.174, l - 0.027, 1.849 * w, 0.193, 0.13, 0.04);
  if (!muscle) box(shell, tail, 0, rear - 0.139, l + 0.043, 1.77 * w, 0.038, 0.016);
  for (let s of [-1, 1]) {
    box(shell, black, 0.659 * s * w, hood - 0.116, -l + 0.025, 0.48, 0.153, 0.13, 0.04);
    box(shell, light, 0.659 * s * w, hood - 0.094, -l - 0.041, 0.434, 0.058, 0.018);
    box(shell, black, 0.712 * s * w, 0.355, -l + 0.011, 0.353, 0.19, 0.09, 0.024);
    if (muscle || id === 4) {
      for (let j = 0; j < 2; j++)
        mesh(
          shell,
          new T.TorusGeometry(0.081, 0.02, 8, 22),
          tail,
          s * (0.57 + j * 0.219),
          rear - 0.18,
          l + 0.05,
        );
    } else {
      for (let j = 0; j < (id === 5 ? 6 : 3); j++) {
        let a = s * (0.83 - j * (id === 5 ? 0.071 : 0.137)) * w;
        box(
          shell,
          tail,
          a,
          rear - 0.192,
          l + 0.052,
          id === 5 ? 0.041 : 0.11,
          0.085,
          0.031,
        ).rotation.z = -0.4 * s;
        box(
          shell,
          core,
          a,
          rear - 0.197,
          l + 0.069,
          id === 5 ? 0.02 : 0.07,
          0.036,
          0.006,
        ).rotation.z = -0.4 * s;
      }
    }
    for (let j = 0; j < 2; j++) {
      let x = s * (0.59 + j * 0.199) * w;
      mesh(shell, new T.TorusGeometry(0.088, 0.014, 8, 24), silver, x, 0.287, l + 0.133);
      mesh(shell, new T.CircleGeometry(0.08, 18), flat(0x070716), x, 0.287, l + 0.127);
    }
    for (let j = 0; j < 3; j++)
      box(shell, black, s * (0.08 + j * 0.15), 0.205, l + 0.044, 0.04, 0.245, 0.19).rotation.x =
        -0.22;
  }
  box(shell, black, 0, 0.506, l + 0.012, 0.579, 0.207, 0.065, 0.02);
  mesh(
    shell,
    new T.PlaneGeometry(0.5, 0.154),
    sign(cop ? "POLICE" : "NS-0" + (id + 1), "#ffffff", "#0b1022", 256, 78),
    0,
    0.507,
    l + 0.047,
  );
  if (((items[4] === 0 && !muscle) || items[4] === 2) && !cop) {
    let high = items[4] === 2,
      y = rear + (high ? 0.48 : hatch ? 0.55 : 0.298);
    for (let s of [-1, 1]) {
      strut([s * 0.57, rear - 0.046, l * 0.837], [s * 0.61, y, l * 0.936], black, 0.066);
      if (!hatch || high)
        box(shell, black, s * w * 1.04, y, l * 0.94, 0.037, 0.185, 0.405, 0.013).rotation.x = -0.15;
    }
    box(
      shell,
      high ? coat : black,
      0,
      y,
      l * 0.94,
      2.1 * w,
      0.068,
      high ? 0.35 : 0.267,
      0.029,
    ).rotation.x = -0.12;
  }
  const red = flat(0xff1348),
    blue = flat(0x236aff);
  if (cop) {
    box(shell, black, 0, H + 0.092, 0, 1.42, 0.119, 0.31);
    for (let s of [-1, 1])
      box(shell, s === 1 ? red : blue, 0.368 * s, H + 0.165, 0, 0.707, 0.119, 0.287);
  }
  merge(shell);
  shell.traverse((o) => {
    if (o.isMesh && !o.material.transparent) {
      o.castShadow = o.receiveShadow = true;
    }
  });
  let glow = soft(neon, 0.78),
    flare = soft(0xff1234, 0.76);
  function floor(m, y, z, w, d) {
    let a = mesh(root, new T.PlaneGeometry(w, d), m, 0, y, z);
    a.rotation.x = -PI / 2;
    return a;
  }
  floor(soft(0x000000, 0.98, false), 0.019, 0, 3.87, 6.7);
  floor(glow, 0.025, 0, 4.25, 5.8);
  floor(soft(0xff143e, 0.61), 0.026, l + 0.22, 2.66, 1.68);
  const jets = [];
  for (let s of [-1, 1]) {
    mesh(shell, new T.PlaneGeometry(1.21, 0.41), flare, 0.66 * s, rear - 0.17, l + 0.099);
    let a = mesh(
      shell,
      new T.ConeGeometry(0.157, 0.94, 9),
      flat(0x55faff),
      s * 0.704,
      0.287,
      l + 0.59,
    );
    a.rotation.x = PI / 2;
    jets.push(a);
  }
  const headlights = soft(0xbff9ff, 0.5);
  for (let s of [-1, 1]) {
    let a = floor(headlights, 0.027, -l - 6, 4.8, 15);
    a.position.x = s * 1.1;
  }
  return {
    root,
    update(v, dt, steer, brake, nitro, lights, t) {
      rotors.forEach((a) => {
        a.rotation.x -= v * dt * 2.55;
        if (a.position.z < 0) a.rotation.y = -steer * 0.22;
      });
      shell.rotation.z = steer * Math.min(0.04, Math.abs(v) * 0.001);
      shell.rotation.x = brake ? -0.023 : nitro ? 0.012 : 0;
      light.color.set(lights ? 0xebffff : 0x5c7394);
      headlights.opacity = lights ? 0.58 : 0;
      tail.color.set(brake ? 0xff6258 : 0xff072c);
      flare.opacity = brake ? 1 : 0.53;
      if (cop) {
        red.color.set(Math.sin(t * 16) > 0 ? 0xff2020 : 0x61051a);
        blue.color.set(Math.sin(t * 16) < 0 ? 0x148aff : 0x0b174d);
      }
      jets.forEach((a) => {
        a.visible = !!nitro;
        a.scale.y = 0.8 + Math.random() * 0.7;
      });
    },
  };
}
