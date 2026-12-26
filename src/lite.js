import { asset } from "./media.js";
import { maps, cars, colors, wrap, clamp } from "./drive.js";
import { rasterModel } from "./raster.js";
const hex = (n) => "#" + n.toString(16).padStart(6, "0");
function image(src) {
  let a = new Image();
  a.src = asset(src);
  return a;
}
const city = image("maps.png"),
  asphalt = image("asphalt.jpg");
function glow(c, x, y, rx, ry, color, a) {
  c.save();
  c.translate(x, y);
  c.scale(rx, ry);
  c.globalCompositeOperation = "lighter";
  c.globalAlpha = a;
  let g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, color);
  g.addColorStop(1, color + "00");
  c.fillStyle = g;
  c.fillRect(-1, -1, 2, 2);
  c.restore();
}
function quad(c, color, x, y, a, b, d, e, f, g) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(a, b);
  c.lineTo(d, e);
  c.lineTo(f, g);
  c.closePath();
  c.fillStyle = color;
  c.fill();
}
const rect = (c, color, x, y, w, h) => {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
};
function label(c, name, col, x, y, size, w) {
  c.textAlign = "center";
  c.fillStyle = col;
  c.font = size + "px Racer, sans-serif";
  c.fillText(name, x, y, w);
}
function palm() {
  let el = document.createElement("canvas");
  el.width = 420;
  el.height = 285;
  let c = el.getContext("2d");
  for (let i = 0; i < 12; i++) {
    let s = i % 2 ? -1 : 1,
      r = 64 + Math.abs(Math.sin(3.79 * i)) * 135,
      h = 52 + Math.sin(i * 12.7) * 40;
    let x = 210,
      y = 124;
    c.strokeStyle = i % 2 ? "#13132c" : "#191630";
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(x, y);
    for (let j = 0; j <= 40; j++) {
      let t = j / 40,
        u = 210 + t * r * s,
        v = 124 - 4 * h * t * (1 - t) + t * (i - 5) * 9;
      if (j % 2) {
        let size = Math.sin(Math.PI * t) * 26 + 5;
        c.lineTo(u, v);
        c.lineTo(u + s * 13, v + size);
        c.moveTo(u, v);
        c.lineTo(u + s * 4, v - size * 0.38);
        c.moveTo(u, v);
      } else c.lineTo(u, v);
    }
    c.stroke();
  }
  return el;
}
function skyline(id, sign) {
  let m = maps[id],
    cv = document.createElement("canvas");
  cv.width = 384;
  cv.height = 768;
  let c = cv.getContext("2d"),
    tone = hex(m[sign ? 5 : 6]),
    day = m[8];
  let grad = c.createLinearGradient(0, 0, 384, 0);
  grad.addColorStop(0, day ? "#43547a" : "#090e23");
  grad.addColorStop(0.65, day ? "#65729a" : "#171839");
  grad.addColorStop(0.66, day ? "#304362" : "#050b1f");
  grad.addColorStop(1, day ? "#6677a1" : "#161329");
  c.fillStyle = grad;
  c.fillRect(0, 0, 384, 768);
  for (let i = 0; i < 38; i++)
    for (let j = 0; j < 16; j++) {
      let color = Math.random() > 0.51 ? (Math.random() > 0.48 ? tone : "#bbe2ff") : "#1d2355";
      c.globalAlpha = Math.random() * 0.6 + 0.17;
      rect(c, color, 4 + j * 24, 5 + i * 20, 17, 9);
    }
  c.globalAlpha = 1;
  for (let j = 0; j < 4; j++) {
    rect(c, "#0a0c29", 0, j * 203, 384, 12);
    rect(c, tone, 0, j * 203 + 8, 384, 3);
  }
  rect(c, tone, 248, 0, 4, 768);
  rect(c, "#0d0e28", 55, 233, 109, 385);
  c.strokeStyle = tone;
  c.lineWidth = 5;
  c.shadowColor = tone;
  c.shadowBlur = 18;
  c.strokeRect(59, 237, 101, 377);
  for (let i = 0; i < 3; i++)
    label(
      c,
      (sign ? "N S" : "GTX")[i] === " " ? "//" : (sign ? "N S" : "GTX")[i],
      tone,
      109,
      342 + i * 118,
      105,
      88,
    );
  return cv;
}
export class Lite {
  constructor(canvas) {
    this.lite = true;
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d", { alpha: false });
    this.angle = -0.93;
    this.resize();
  }
  resize() {
    let r = Math.min(devicePixelRatio, 1.45, 1600 / innerWidth);
    if (this.shop === false)
      r = Math.min(r, (this.quality === 0 ? 930 : this.quality === 2 ? 1520 : 1180) / innerWidth);
    this.w = this.canvas.width = Math.round(innerWidth * r);
    this.h = this.canvas.height = Math.round(innerHeight * r);
    this.dirty = true;
  }
  clear() {
    this.cars = null;
    this.sprites = null;
  }
  showCar(id, items) {
    if (!this.shop) {
      this.shop = true;
      this.resize();
    }
    this.model = rasterModel(id, items);
    this.neon = [
      items[0] ? colors[items[0] - 1] : cars[id][5],
      "#ff147f",
      "#bdff14",
      "#8f61ff",
      "#000000",
    ][items[2]];
    this.dirty = true;
    this.clock = 0;
    this.garage(0, false);
  }
  garage(dt, drag) {
    this.clock += dt;
    if (!this.dirty && !drag && this.clock < 0.1) return;
    if (!drag) this.angle += this.clock * 0.083;
    this.clock = 0;
    this.dirty = false;
    let c = this.ctx,
      W = this.w,
      H = this.h,
      small = W / H <= 11 / 9,
      x = small ? W * 0.5 : W * 0.66,
      y = small ? H * 0.285 : H * 0.49,
      w = Math.min(W * (small ? 0.96 : 0.64), H * (small ? 0.61 : 1.1)),
      h = w * 0.44;
    let g = c.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, "#04081a");
    g.addColorStop(0.53, "#222b57");
    g.addColorStop(0.54, "#283556");
    g.addColorStop(1, "#030618");
    c.fillStyle = g;
    c.fillRect(0, 0, W, H);
    for (let i = -8; i <= 8; i++) {
      let center = x + i * W * 0.131;
      rect(c, "#0a0f29", center, 0, W * 0.112, H * 0.54);
      rect(c, i % 3 ? "#384982" : "#8f226d", center, 0, 3, H * 0.54);
      quad(
        c,
        "#182344",
        x + i * W * 0.27,
        0,
        x + (i + 0.97) * W * 0.27,
        0,
        center + W * 0.117,
        H * 0.21,
        center,
        H * 0.21,
      );
      rect(c, "#8ba5ed", center, H * 0.21, W * 0.112, 4);
      rect(c, "#0d1833", center, H * 0.28, W * 0.111, H * 0.2);
    }
    glow(c, x, y, w, 0.44 * H, "#357fc7", 0.46);
    for (let i = 0; i < 3; i++)
      rect(c, i === 1 ? "#ff33af" : "#3cdbff", 0, y + h * 0.07 + 6 * i, W, 2);
    for (let i = 0; i < 4; i++) {
      c.beginPath();
      c.ellipse(x, y + 0.36 * h, w * (0.57 - 0.013 * i), h * (0.44 - 0.015 * i), 0, 0, 7);
      c.fillStyle = "#111930";
      c.fill();
      c.strokeStyle = ["#082752", "#4dfafa", "#23628a", "#27335a"][i];
      c.lineWidth = i === 1 ? 3 : 1;
      c.stroke();
    }
    glow(c, x, y + h * 0.34, w * 0.45, h * 0.31, this.neon, 0.56);
    let ang = wrap(this.angle + Math.PI, Math.PI * 2) - Math.PI;
    let pic = this.model(ang, 0.235, 850, 374);
    c.save();
    c.globalAlpha = 0.155;
    c.translate(x, y + h * 0.705);
    c.scale(1, -0.67);
    c.drawImage(pic, -w * 0.5, -h * 0.5, w, h);
    c.restore();
    c.drawImage(pic, x - w * 0.5, y - h * 0.5, w, h);
  }
  start(g, p) {
    this.shop = false;
    this.quality = p.quality;
    this.resize();
    this.clock = 0;
    this.sprites = new Map();
    this.blur = p.blur;
    this.fx = [];
    this.cars = [g, ...g.ai].map((a, i) =>
      rasterModel(a.car, i ? [0, 0, 0, 0, 0] : p.garage[g.car].items, !!a.cop),
    );
    this.towers = [skyline(g.map, 0), skyline(g.map, 1)];
    this.palm = palm();
    let items = p.garage[g.car].items;
    this.neon = [
      items[0] ? colors[items[0] - 1] : cars[g.car][5],
      "#ff147f",
      "#c6ff17",
      "#914dff",
      "#000000",
    ][items[2]];
    this.render(g, 0, 0);
  }
  sprite(i, angle) {
    let key = i + ":" + Math.round(angle * 18);
    if (!this.sprites.has(key)) {
      const v = document.createElement("canvas");
      v.width = i ? 280 : 732;
      v.height = i ? 148 : 354;
      v.getContext("2d").drawImage(
        this.cars[i](Math.round(angle * 18) / 18, 0.218, v.width, v.height),
        0,
        0,
      );
      this.sprites.set(key, v);
    }
    return this.sprites.get(key);
  }
  render(g, dt, mode) {
    this.clock += dt;
    const c = this.ctx,
      W = this.w,
      H = this.h,
      id = g.map,
      m = maps[id],
      day = m[8],
      a = hex(m[5]),
      b = hex(m[6]),
      r = g.track;
    let horizon = H * (mode === 2 ? 0.48 : 0.393),
      f = Math.min(W * 1.06, H * (g.nitro ? 0.75 : 0.92)),
      base = mode === 2 ? 1 : mode === 1 ? 11 : 7.8,
      height = mode === 2 ? 1.45 : mode === 1 ? 4.34 : 2.85;
    const cam = r.pose(g.s - base, g.l),
      ahead = r.pose(g.s + 5, g.l);
    let dx = ahead.dx,
      dz = ahead.dz;
    function point(d) {
      let p = r.pose(d),
        rx = p.x - cam.x,
        rz = p.z - cam.z,
        z = rx * dx + rz * dz,
        scale = f / Math.max(1, z);
      return {
        s: d,
        x: W * 0.5 + scale * (rz * dx - rx * dz),
        y: horizon + height * scale,
        k: scale,
        z,
      };
    }
    let grad = c.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, hex(m[2]));
    grad.addColorStop(0.39, hex(m[3]));
    grad.addColorStop(0.42, hex(m[4]));
    grad.addColorStop(1, day ? "#735663" : "#171933");
    c.fillStyle = grad;
    c.fillRect(0, 0, W, H);
    if (city.naturalWidth) {
      let tw = city.naturalWidth / 2,
        th = city.naturalHeight / 4,
        skyW = Math.max(W * 1.14, H * 1.3);
      c.drawImage(
        city,
        (id % 2) * tw + 2,
        Math.floor(id / 2) * th + 2,
        tw - 4,
        th * 0.612,
        (W - skyW) * 0.5 + Math.sin(ahead.h) * W * 0.06,
        0,
        skyW,
        horizon + H * 0.047,
      );
    }
    let rows = [],
      start = Math.floor((g.s - base) / 2) * 2;
    for (let i = 0; i <= 93; i++) {
      let p = point(start + i * 2);
      if (i > 17 && p.z < rows[i - 1].z) break;
      rows.push(p);
    }

    function band(p, v, left, right, col) {
      quad(
        c,
        col,
        p.x + left * p.k,
        p.y + 0.85,
        p.x + right * p.k,
        p.y + 0.85,
        v.x + right * v.k,
        v.y,
        v.x + left * v.k,
        v.y,
      );
    }
    c.save();
    c.translate((Math.random() - 0.5) * g.shake * 12, Math.random() * g.shake * 5);
    for (let i = rows.length - 2; i >= 0; i--) {
      let p = rows[i],
        v = rows[i + 1];
      if (p.y > H + 2 && v.y > H + 2) continue;
      let y = p.y - v.y;
      const d = wrap(p.s, r.n);
      band(p, v, -12, 12, day ? "#424354" : i % 2 ? "#1e2137" : "#1d2036");
      if (asphalt.naturalWidth && y > 3 && this.quality !== 0) {
        c.globalAlpha = day ? 0.235 : 0.082;
        c.drawImage(
          asphalt,
          0,
          wrap(128 - Math.floor(p.s / 2), 8) * 128,
          1024,
          128,
          p.x - 12 * p.k,
          v.y,
          24 * p.k,
          y + 1,
        );
        c.globalAlpha = 1;
      }
      if (wrap(p.s, 10) < 4)
        for (let j = -6; j <= 6; j += 6) band(p, v, j - 0.073, j + 0.073, "#c7ddff");
      if (d < 2)
        for (let j = -15; j < 15; j++)
          band(p, v, j * 0.72, (j + 1) * 0.72, j % 2 ? "#f0ffff" : "#10162b");
      if ([0, 2, 4, 7].includes(id) && Math.sin(p.s * 0.18) > 0.37) {
        let l = 4.56 * Math.sin(p.s * 0.14) + 1.44 * Math.cos(p.s * 0.127);
        band(p, v, l - 1, l + 1, "#688cbb6c");
      }
      for (let side of [-1, 1]) {
        let color = side < 0 ? a : b,
          k = side * 11;
        band(p, v, k, k + side * 0.13, wrap(p.s, 6) < 3 ? "#e9fcff" : color);
        band(p, v, k + side * 0.17, k + side * 0.96, wrap(p.s, 6) < 3 ? color : "#16152a");
        band(p, v, k - side * 0.1, k - side * 2.5, color + "24");
        if (wrap(p.s, 12) < 3) band(p, v, k - side * 2.8, k - side * 5.9, color + "12");
      }
    }
    if (g.lights) {
      glow(c, W * 0.5, H * 0.57, W * 0.34, H * 0.17, "#bcefff", 0.19);
    }
    let bots = g.ai
      .map((o, i) => ({ o, i: i + 1 }))
      .filter(({ o }) => o.s > g.s - base + 2)
      .sort((a, b) => b.o.s - a.o.s);
    for (let i = rows.length - 2; i >= 0; i--) {
      let p = rows[i],
        v = rows[i + 1],
        d = p.s,
        k = p.k,
        x = p.x,
        y = p.y,
        sec = Math.round(d / 2);
      if (p.z < 1) continue;
      let fog = clamp(1 - p.z / 230, 0, 1);
      c.globalAlpha = Math.min(1, fog * 1.6);
      for (let side of [-1, 1]) {
        let color = side > 0 ? b : a,
          x1 = x + side * 11.55 * k,
          x2 = v.x + side * 11.55 * v.k;
        if (sec % 12 === 0 && p.z > 7) {
          let h = (24 + Math.abs(Math.sin(sec * 3 + side)) * 58) * k,
            xx = x + side * 17 * k;
          if (id === 0 || id === 5 || id === 6) {
            let tw = 19 * k;
            c.drawImage(this.towers[side > 0 ? 0 : 1], side === 1 ? xx : xx - tw, y - h, tw, h);
            if (id === 5)
              for (let j = 0; j < 4; j++)
                rect(c, b, side === 1 ? xx : xx - tw, y - h * 0.85 + j * h * 0.14, tw, k * 0.14);
          } else if (id === 4 || id === 1) {
            rect(c, "#281c36", xx - 0.21 * k, y - 11 * k, 0.42 * k, 12 * k);
            if (id === 1) c.drawImage(this.palm, xx - 5 * k, y - 13.7 * k, 10 * k, 6.8 * k);
            else
              for (let j = 0; j < 12; j++) {
                c.fillStyle = j % 2 ? "#ff78ad" : "#fa9fd3";
                c.beginPath();
                c.ellipse(
                  xx + Math.sin(j * 3) * k * 2.4,
                  y - 10 * k + Math.sin(j * 2) * k * 1.6,
                  3 * k,
                  (id === 4 ? 2.1 : 0.38) * k,
                  j * 0.48,
                  0,
                  7,
                );
                c.fill();
              }
          } else if (id === 3 || id === 7) {
            let tw = 22 * k;
            quad(
              c,
              id === 7 ? "#443b74" : "#b75f3f",
              xx,
              y,
              xx + side * tw * 0.5,
              y - h * 0.41,
              xx + side * tw,
              y - h * 0.45,
              xx + side * tw * 3,
              y,
            );
          }
        }
        if (sec % 6 === 0 && (id === 2 || id === 7)) {
          c.beginPath();
          c.arc(x, y, 12.8 * k, Math.PI, 2 * Math.PI);
          c.strokeStyle = "#101836";
          c.lineWidth = 0.8 * k;
          c.stroke();
          c.strokeStyle = color;
          c.lineWidth = k * 0.18;
          c.stroke();
        }
        if (sec % 16 === 0) {
          let pole = x + side * 12.12 * k;
          rect(c, "#19223f", pole - 0.09 * k, y - 8 * k, 0.18 * k, 8 * k);
          rect(c, "#27365b", pole - (side > 0 ? 3.3 * k : 0), y - 8 * k, 3.3 * k, 0.31 * k);
          rect(c, "#edfdff", pole - (side > 0 ? 3.3 * k : 0), y - 7.74 * k, 3.3 * k, 0.09 * k);
          glow(c, pole - side * 1.5 * k, y - 7.7 * k, k * 2.8, k * 0.81, color, 0.5);
        }
        quad(c, "#14192b", x1, y + 1, x1, y - k, v.x + side * 11.55 * v.k, v.y - v.k, x2, v.y + 1);
        for (let level of [0.24, 0.89]) {
          let z = y - level * k,
            zz = v.y - level * v.k;
          quad(c, color, x1, z, x1, z - 0.135 * k, x2, zz - 0.135 * v.k, x2, zz);
        }
        if (sec % 3 === 0) rect(c, "#e6faff", x1 - k * 0.087, y - 0.76 * k, 0.175 * k, 0.47 * k);
      }
      let gate = g.mode === 2 ? r.n / 5 : r.n,
        s0 = Math.round(d / gate);
      if (
        Math.abs(d - s0 * gate) < 1 ||
        (sec % 128 === 0 && sec !== 0 && Math.abs(d - s0 * gate) > 65 && g.mode !== 2)
      ) {
        let text =
          Math.abs(d - s0 * gate) < 1
            ? g.mode === 2
              ? "GATE  0" + (wrap(s0 - 1, 5) + 1)
              : g.mode === 0
                ? "START    //    FINISH"
                : "NIGHTSHIFT"
            : maps[id][0].toUpperCase();
        for (let h of [-1, 1]) rect(c, a, x + (h * 11 - 0.19) * k, y - 7 * k, 0.38 * k, 7 * k);
        rect(c, "#0b1021", x - 11.5 * k, y - 8 * k, 23 * k, 2.25 * k);
        rect(c, a, x - 11.5 * k, y - 5.75 * k, 23 * k, 0.13 * k);
        label(c, text, "#e4ff2a", x, y - 6.29 * k, 1.74 * k, 19 * k);
      }
      while (bots.length && bots[0].o.s >= p.s) {
        const { o, i: n } = bots.shift(),
          q = point(o.s);
        if (q.z > 4.6 && q.z < 220) {
          let pic = this.sprite(n, 0),
            cx = q.x + q.k * o.l,
            sw = q.k * 6.55,
            sh = (sw * pic.height) / pic.width;
          c.drawImage(pic, cx - sw / 2, q.y - sh * 0.83, sw, sh);
          glow(c, cx, q.y - 0.62 * q.k, 1.47 * q.k, 0.35 * q.k, "#ff0c20", 0.48);
          if (o.cop)
            glow(
              c,
              cx,
              q.y - 1.55 * q.k,
              2 * q.k,
              0.86 * q.k,
              Math.sin(g.elapsed * 18) > 0 ? "#ff0032" : "#0055ff",
              0.9,
            );
        }
      }
    }
    c.globalAlpha = 1;
    c.restore();
    if (mode !== 2) {
      let pic = this.sprite(0, -g.yaw),
        w = Math.min(H * (mode === 1 ? 0.57 : 0.818), W * 0.91),
        h = (w * pic.height) / pic.width,
        x = W / 2,
        y = H * (mode === 1 ? 0.669 : 0.735);
      glow(c, x, y + h * 0.31, w * 0.38, h * 0.32, this.neon, 0.55);
      c.fillStyle = "#030715ca";
      c.beginPath();
      c.ellipse(x, y + h * 0.309, w * 0.232, h * 0.124, 0, 0, 7);
      c.fill();
      c.save();
      c.globalAlpha = 0.16;
      c.translate(x, y + 0.59 * h);
      c.scale(1, -0.62);
      c.drawImage(pic, -w * 0.5, -h * 0.5, w, h);
      c.restore();
      c.drawImage(pic, x - w * 0.5, y - h * 0.5, w, h);
      for (let j of [-1, 1]) {
        let xx = x + w * (0.14 * j - g.yaw * 0.415);
        glow(c, xx, y + 0.078 * h, w * 0.106, h * 0.067, "#ff082b", g.brake ? 0.98 : 0.58);
        if (g.nitro) glow(c, xx, y + 0.367 * h, w * 0.055, h * 0.259, "#3cddff", 1);
        const wet =
          [0, 2, 4, 7].includes(id) &&
          Math.sin(g.s * 0.18) > 0.37 &&
          Math.abs(g.l / 8 - 0.57 * Math.sin(g.s * 0.14) - 0.18 * Math.cos(g.s * 0.127)) < 0.2 &&
          g.v > 4;
        if (g.drift || g.shake > 0.45 || wet)
          this.fx.push({ x: x + w * j * 0.167, y: y + h * 0.28, age: 0, side: j, wet });
      }
      this.fx = this.fx.filter((o) => o.age < 0.59);
      for (let o of this.fx) {
        o.age += dt;
        o.x += dt * w * o.side * 0.24;
        o.y -= dt * H * 0.2;
        if (o.wet) {
          c.beginPath();
          c.ellipse(
            o.x,
            o.y + o.age * H * 0.65,
            1 + o.age * H * 0.21,
            1 + o.age * H * 0.085,
            0,
            0,
            7,
          );
          c.lineWidth = 1.8;
          c.strokeStyle = "#a9e8ffbb";
          c.stroke();
          for (let j = 0; j < 10; j++)
            rect(
              c,
              "#baf2ff",
              o.x + Math.random() * h * 0.14,
              o.y + Math.random() * h * 0.09,
              3,
              5,
            );
        } else
          glow(
            c,
            o.x,
            o.y,
            10 + o.age * h,
            12 + o.age * h,
            "#e9dcff",
            Math.max(0.01, 0.37 - o.age * 0.6),
          );
      }
    }
    if (g.mode === 3 && g.gap < 58)
      for (let j of [-1, 1])
        glow(
          c,
          ((1 + j) * W) / 2,
          H * 0.73,
          W * 0.37,
          H * 0.45,
          j === 1 ? "#ff0020" : "#147cff",
          (0.23 + Math.sin(g.elapsed * 15) * j * 0.19) * (1 - g.gap / 58),
        );
    if (g.v > 49 && this.blur)
      for (let i = 0; i < 34; i++) {
        let x = Math.random() * W,
          y = Math.random() * H;
        if (Math.abs(x - W / 2) < W * 0.29) continue;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + (x - W / 2) * 0.24, y + (y - horizon) * 0.24);
        c.strokeStyle = g.nitro ? "#8cffff68" : "#dbffff1b";
        c.lineWidth = 1.5;
        c.stroke();
      }
  }
}
