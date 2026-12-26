// Depth-buffered triangle renderer for browsers without hardware acceleration.
import * as T from "three";
import { makeCar, V } from "./car.js";
import { cars, clamp } from "./drive.js";
const tmp = new V(),
  normal = new V(),
  sun = new V(-0.44, 0.87, 0.43).normalize();
const css = "rgb";
function sample(x) {
  return Math.round(Math.min(255, 255 * Math.sqrt(Math.max(0, x))));
}
export function rasterModel(id, items, cop = false) {
  let car = makeCar(id, items, null, true, cop);
  car.update(0, 0, 0, false, false, true, 0);
  car.root.updateMatrixWorld(true);
  let list = [];
  car.root.traverseVisible((o) => {
    if (!o.isMesh || o.material.transparent) return;
    let geo = o.geometry,
      mat = o.material,
      p = geo.attributes.position,
      n = geo.attributes.normal,
      coords = new Float32Array(p.count * 6),
      buf = new Float32Array(p.count * 6),
      index = geo.index?.array;
    for (let i = 0; i < p.count; i++) {
      tmp.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld);
      tmp.y -= 0.66;
      tmp.toArray(coords, i * 6);
      normal.fromBufferAttribute(n, i).transformDirection(o.matrixWorld);
      normal.toArray(coords, i * 6 + 3);
    }
    list.push({ coords, buf, index, mat });
  });
  let cv = document.createElement("canvas"),
    c = cv.getContext("2d"),
    depth,
    image;
  return (angle, elev, W, H, scale = 1) => {
    if (cv.width !== W || cv.height !== H || !depth) {
      cv.width = W;
      cv.height = H;
      depth = new Float32Array(W * H);
      image = c.createImageData(W, H);
    }
    depth.fill(1e5);
    let data = image.data;
    data.fill(0);
    let co = Math.cos(angle),
      si = Math.sin(angle),
      ch = Math.cos(elev),
      sh = Math.sin(elev),
      unit = (W / 5.95) * scale;
    for (let { coords: a, buf: v, index, mat } of list) {
      let color = mat.color,
        unlit = mat.isMeshBasicMaterial,
        spec = mat.userData.mirror,
        flake = spec?.flake;
      for (let i = 0; i < a.length; i += 6) {
        let x = co * a[i] + si * a[i + 2],
          z = -si * a[i] + co * a[i + 2],
          y = ch * a[i + 1] - sh * z,
          d = sh * a[i + 1] + ch * z;
        let k = unit * (11 / (11 - d));
        v[i] = W * 0.5 + k * x;
        v[i + 1] = H * 0.51 - k * y;
        v[i + 2] = -d;
        let nx = co * a[i + 3] + si * a[i + 5],
          nz = -si * a[i + 3] + co * a[i + 5],
          ny = ch * a[i + 4] - sh * nz,
          nn = sh * a[i + 4] + ch * nz;
        if (nn < 0) {
          nx = -nx;
          ny = -ny;
          nn = -nn;
        }
        let reflectionX = 2 * nn * nx + x * 0.075,
          reflectionY = 2 * nn * ny - y * 0.09;
        let band = Math.pow(Math.max(0, Math.sin(reflectionY * 11 + reflectionX * 3)), 11);
        let flare = Math.pow(Math.max(0, nn * 0.8 - ny * 0.47 + nx * 0.37), 18);
        let edge = 1 - nn,
          lighting = unlit
            ? 1
            : 0.19 +
              Math.max(0, nx * sun.x + ny * sun.y + nn * sun.z) * 1.13 +
              (ny > 0.55 ? 0.24 : 0);
        let lum = spec ? 0.32 * band + 0.21 * edge ** 3 + 0.43 * flare : 0.04 * edge;
        if (mat.map) {
          lighting = 0.018;
          lum = 0.008;
        }
        if (flake) lighting += 0.28;
        let blue = Math.pow(Math.max(0, -nx), 3),
          pink = Math.pow(Math.max(0, nx), 3);
        v[i + 3] = sample(color.r * lighting + lum + pink * 0.55);
        v[i + 4] = sample(color.g * lighting + lum * 0.86 + blue * 0.33);
        v[i + 5] = sample(color.b * lighting + lum + blue * 0.71 + pink * 0.42);
      }
      for (let i = 0; i < (index ? index.length : a.length / 6); i += 3) {
        let j = (index ? index[i] : i) * 6,
          k = (index ? index[i + 1] : i + 1) * 6,
          l = (index ? index[i + 2] : i + 2) * 6;
        let x = v[j],
          y = v[j + 1],
          x1 = v[k],
          y1 = v[k + 1],
          x2 = v[l],
          y2 = v[l + 1],
          ax = x1 - x,
          ay = y1 - y,
          bx = x2 - x,
          by = y2 - y,
          den = ax * by - ay * bx;
        if (Math.abs(den) < 0.025) continue;
        let x0 = Math.max(0, Math.ceil(Math.min(x, x1, x2))),
          x3 = Math.min(W - 1, Math.floor(Math.max(x, x1, x2))),
          y0 = Math.max(0, Math.ceil(Math.min(y, y1, y2))),
          y3 = Math.min(H - 1, Math.floor(Math.max(y, y1, y2)));
        let du = by / den,
          dv = -ay / den;
        for (let r = y0; r <= y3; r++) {
          let u = (x0 - x) * du - ((r - y) * bx) / den,
            t = (x0 - x) * dv + ((r - y) * ax) / den;
          for (let col = x0; col <= x3; col++, u += du, t += dv) {
            let f = 1 - u - t;
            if (u < -0.0001 || t < -0.0001 || f < -0.0001) continue;
            let pos = r * W + col,
              z = f * v[j + 2] + u * v[k + 2] + t * v[l + 2];
            if (depth[pos] <= z) continue;
            depth[pos] = z;
            let b = pos * 4,
              grain = flake ? (((col * 193) ^ (r * 349)) % 79 === 0 ? 46 : ((col + r) % 3) - 1) : 0;
            data[b] = f * v[j + 3] + u * v[k + 3] + t * v[l + 3] + grain;
            data[b + 1] = f * v[j + 4] + u * v[k + 4] + t * v[l + 4] + grain;
            data[b + 2] = f * v[j + 5] + u * v[k + 5] + t * v[l + 5] + grain;
            data[b + 3] = 255;
          }
        }
      }
    }
    c.putImageData(image, 0, 0);
    if (Math.abs(angle) < 0.62) {
      let z = cars[id][7] * 0.5 + 0.071,
        x = si * z,
        k = (unit * 11) / (11 - sh * -0.15 - ch * co * z),
        y = H * 0.51 + (0.15 * ch + sh * co * z) * k;
      c.save();
      c.translate(W / 2 + x * k, y);
      c.rotate(-si * sh);
      c.scale(co, 1);
      c.fillStyle = "#d8e9ff";
      c.font = "bold " + Math.floor(k * 0.105) + "px Arial";
      c.textAlign = "center";
      c.fillText(cop ? "POLICE" : "NS-0" + (id + 1), 0, 0.035 * k, 0.47 * k);
      c.restore();
    }
    return cv;
  };
}
