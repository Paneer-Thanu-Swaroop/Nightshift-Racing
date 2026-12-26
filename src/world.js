import { asset, treeBuffer } from "./media.js";
import * as T from "three";
import { Color, V, box, mesh, sign, std, flat, canvasTex, PI } from "./car.js";
import { maps, wrap, mix } from "./drive.js";
import { roadShader, shade, uniform } from "./effects.js";
const textures = {};
export function tex(name, linear = false) {
  if (textures[name]) return textures[name];
  const tx = new T.TextureLoader().load(asset(name + ".jpg"));
  if (!linear) tx.colorSpace = T.SRGBColorSpace;
  tx.wrapS = tx.wrapT = T.RepeatWrapping;
  tx.anisotropy = 4;
  tx.userData.global = true;
  return (textures[name] = tx);
}
let trees;
function treeGeometry() {
  return (trees ??= Promise.resolve(treeBuffer).then((b) => {
    let o = 0,
      gs = [];
    for (let i = 0; i < 3; i++) {
      let [vn, inLen] = new Uint32Array(b, o, 2);
      o += 8;
      let vs = new Float32Array(b, o, vn);
      o += vn * 4;
      let idx = new Uint32Array(b, o, inLen);
      o += inLen * 4;
      let geo = new T.BufferGeometry(),
        p = [],
        u = [];
      for (let j = 0; j < vn; j += 5) {
        p.push(vs[j], vs[j + 1], vs[j + 2]);
        u.push(vs[j + 3], vs[j + 4]);
      }
      geo.setAttribute("position", new T.Float32BufferAttribute(p, 3));
      geo.setAttribute("uv", new T.Float32BufferAttribute(u, 2));
      geo.setIndex(new T.BufferAttribute(idx, 1));
      geo.computeVertexNormals();
      geo.userData.global = true;
      gs.push(geo);
    }
    return gs;
  }));
}
function facade(m, day) {
  let t = tex("tile");
  let mat = new T.MeshStandardMaterial({
    color: 0x9fa2c1,
    map: t,
    roughness: 0.42,
    metalness: 0.44,
  });
  mat.userData.effect = (material) =>
    shade(material, "facade", (sh) => {
      sh.uniforms.neon = uniform(new Color(m[5]));
      sh.uniforms.accent = uniform(new Color(m[6]));
      sh.vertexShader =
        "varying vec3 facadePos;varying vec3 facadeNormal;\n" +
        sh.vertexShader.replace(
          "#include <begin_vertex>",
          "#include <begin_vertex>\nfacadePos=(instanceMatrix*vec4(position,1.)).xyz;facadeNormal=normal;",
        );
      sh.fragmentShader =
        "varying vec3 facadePos;varying vec3 facadeNormal;uniform vec3 neon,accent;\n" +
        sh.fragmentShader.replace(
          "#include <map_fragment>",
          `
 vec2 st=vec2(abs(facadeNormal.x)>.5?facadePos.z:facadePos.x,facadePos.y);
 vec2 windows=st*vec2(.5,.32),f=fract(windows);
 vec2 cell=floor(windows);
 float ho=fract(sin(dot(cell,vec2(19.378,93.372)))*42762.17);
 float win=step(.12,f.x)*step(f.x,.86)*step(.31,f.y)*step(f.y,.89);
 float trim=step(.94,fract(st.y*.068));
 diffuseColor.rgb*=texture2D(map,st*.1).rgb*(.33+.67*trim)*${day ? "2.6" : ".7"};
 diffuseColor.rgb*=1.-win*.56;
 totalEmissiveRadiance+=win*smoothstep(.53,.64,ho)*mix(mix(neon,accent,step(.83,ho)),vec3(.69,.92,1.),step(.68,ho)*step(ho,.82))*(ho-.42)*${day ? ".62" : "1.35"};
 totalEmissiveRadiance+=trim*neon*.075;`,
        );
    });
  return mat;
}
function strip(scene, route, mat, offset, w, y, road = false) {
  let pos = [],
    uv = [],
    idx = [],
    tang = [],
    n = Math.ceil(route.n / 3);
  for (let j = 0; j <= n; j++) {
    let d = (route.n * j) / n;
    for (let i = 0; i < 2; i++) {
      let pt = route.pose(d, offset + (i - 0.5) * w);
      pos.push(pt.x, y, pt.z);
      uv.push(i * 3, d / 8);
      tang.push(-pt.dz, 0, pt.dx);
    }
    let k = j * 2;
    if (j) idx.push(k - 2, k - 1, k, k, k - 1, k + 1);
  }
  let geo = new T.BufferGeometry();
  geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  geo.setAttribute("tangentX", new T.Float32BufferAttribute(tang, 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const surface = mesh(scene, geo, mat);
  surface.receiveShadow = true;
  return surface;
}
function iconBoard(fg, bg, txt) {
  const t = canvasTex(256, 512, (c, w, h) => {
    c.fillStyle = bg;
    c.fillRect(0, 0, w, h);
    c.strokeStyle = fg;
    c.lineWidth = 6;
    c.strokeRect(10, 10, 236, 492);
    c.textAlign = "center";
    c.fillStyle = fg;
    c.shadowBlur = 20;
    c.shadowColor = fg;
    c.font = "900 124px sans-serif";
    for (let i = 0; i < 3; i++) c.fillText(txt[i], 128, 155 + i * 144);
  });
  return new T.MeshBasicMaterial({ map: t, side: T.DoubleSide });
}
export function world(view, g) {
  const { scene, sun, time, probe, q } = view,
    id = g.map,
    m = maps[id],
    route = g.track,
    day = m[8];
  let seed = id + 372;
  function random() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  const road = new T.MeshStandardMaterial({
    color: day ? 0x868aa0 : 0x787b94,
    map: tex("asphalt"),
    normalMap: tex("normal", true),
    normalScale: new T.Vector2(0.28, 0.28),
    roughness: 0.33,
    metalness: 0.2,
  });
  roadShader(road, id, tex("height", true), probe.texture, q, time, view.impacts);
  view.road = strip(scene, route, road, 0, 24, 0, true);
  const city = facade(m, day),
    steel = std(0x263450, 0.5, 0.39),
    concrete = std(day ? 0xbfcce2 : 0x373859),
    a = flat(m[5]),
    b = flat(m[6]),
    white = flat(0xf1ffff),
    night = std(0x0d162f),
    amber = flat(0xff7b25),
    rock = std(id === 3 ? 0xb75933 : id === 4 ? 0x675d92 : 0x31345e),
    snow = std(0xeaf2ff);
  const land = std(
    [0x181834, 0x064b78, 0x014055, 0x994726, 0x5a376d, 0x2d1a2d, 0xa8cff9, 0x414780][id],
  );
  const base = mesh(
    scene,
    new T.PlaneGeometry(2600, 2600),
    land,
    route.cx,
    id === 6 ? -65 : -1.7,
    route.cz,
  );
  base.rotation.x = -PI / 2;
  base.receiveShadow = true;
  const cube = new T.BoxGeometry(),
    cyl = new T.CylinderGeometry(0.5, 0.5, 1, 14),
    cone = new T.CylinderGeometry(0.07, 0.52, 1, 8),
    ring = new T.TorusGeometry(1, 0.028, 6, 40),
    sphere = new T.SphereGeometry(0.5, 10, 8);
  const batches = new Map(),
    ob = new T.Object3D();
  function add(geo, mat, x, y, z, w, h, d, yaw = 0, roll = 0, pitch = 0) {
    ob.position.set(x, y, z);
    ob.scale.set(w, h, d);
    ob.rotation.set(pitch, yaw, roll, "YXZ");
    ob.updateMatrix();
    if (!batches.has(geo)) batches.set(geo, new Map());
    let groups = batches.get(geo);
    if (!groups.has(mat)) groups.set(mat, []);
    groups.get(mat).push(ob.matrix.clone());
  }
  function at(s, l, y, w, h, d, mat, geo = cube, yaw = 0, roll = 0, pitch = 0) {
    let pos = route.pose(s, l);
    add(geo, mat, pos.x, y, pos.z, w, h, d, -pos.h + yaw, roll, pitch);
  }
  // Keep towers and roadside props outside switchbacks.
  function clear(x, z, r) {
    for (let i = 0; i < route.n; i += 9)
      if ((route.path[i].x - x) ** 2 + (route.path[i].z - z) ** 2 < r * r) return false;
    return true;
  }
  const signs = [
    iconBoard("#ff74c8", "#460b43", "夜都市"),
    iconBoard("#69ffff", "#081f46", "N/S"),
    iconBoard("#ffd0eb", "#9c0e4f", "電気街"),
    iconBoard("#ffcb40", "#561828", "GTX"),
  ];
  const ads = [
    sign("NIGHTSHIFT", "#071019", "#dafe25"),
    sign("NOVA  //  77", "#f7fbff", "#b51d7d"),
    sign("KAIRO", "#091340", "#57f3ff"),
    sign("APEX ZERO", "#f0f3ff", "#3412a9"),
  ];
  if ([0, 1, 4, 6].includes(id)) {
    let N = id === 0 ? 295 : id === 6 ? 128 : 65;
    for (let j = 0; j < N; j++) {
      let pos = route.pose(random() * route.n, (random() < 0.5 ? -1 : 1) * (48 + random() * 235));
      let w = 16 + random() * 23,
        d = w * (0.62 + random() * 0.52),
        h = 26 + random() ** 1.8 * (id === 6 ? 210 : 145);
      if (!clear(pos.x, pos.z, w * 0.8 + (id === 0 ? 16 : 90))) continue;
      add(cube, city, pos.x, h * 0.5 - 8, pos.z, w, h + 16, d);
      add(cube, steel, pos.x, h, pos.z, w * 1.02, 1.6, d * 1.02);
      add(cube, random() > 0.48 ? a : b, pos.x, h - 2, pos.z, w * 1.02, 0.41, d * 1.02);
      if (j % 3 === 0) {
        add(cube, steel, pos.x, h + 7, pos.z, w * 0.53, 14, d * 0.58);
        add(cyl, steel, pos.x, h + 18, pos.z, 0.75, 21, 0.75);
        add(sphere, b, pos.x, h + 29, pos.z, 1.5, 1.5, 1.5);
      }
      if (j % 2)
        add(
          cube,
          j % 3 ? b : a,
          pos.x + w * 0.45,
          h * 0.55,
          pos.z + d * 0.505,
          0.6,
          h * 0.88,
          0.35,
        );
    }
  }
  const treesAt = [];
  for (let side of [-1, 1]) {
    strip(scene, route, side < 0 ? a : b, side * 10.99, 0.11, 0.014);
    for (let j = 0, N = Math.ceil(route.n / 5); j < N; j++) {
      let s = (route.n * j) / N;
      at(s, side * 11.88, 0.33, 0.53, 1.1, 5.18, steel);
      at(s, side * 11.65, 0.85, 0.22, 0.13, 5.15, side < 0 ? a : b);
      at(s, side * 11.59, 0.21, 0.08, 0.1, 5, side < 0 ? a : b);
      if (j % 4 === 0) at(s, side * 11.59, 0.58, 0.12, 0.16, 1.3, white);
      if (j % 8 === 0) {
        at(s, side * 12.2, 4.2, 0.22, 8.7, 0.27, steel);
        at(s, side * 10.48, 8.45, 3.7, 0.22, 0.45, steel);
        at(s, side * 10.33, 8.32, 3.27, 0.067, 0.38, white);
        at(s, side * 12.09, 5, 0.09, 3.8, 0.38, side < 0 ? a : b);
      }
      let k = route.bend(s);
      if (k * side < -0.0045 && j % 2 === 0) {
        for (let a1 of [-1, 1])
          at(
            s,
            side * 11.56,
            1.75 + 0.239 * a1,
            0.22,
            0.64,
            0.17,
            a,
            cube,
            0,
            0,
            Math.sign(k) * a1 * 0.76,
          );
      }
      if (id === 0 && j % 5 === 0) {
        let p = route.pose(s, side * 31),
          h = 16 + random() * 74;
        if (!clear(p.x, p.z, 27)) continue;
        at(s, side * 31, h / 2 - 1, 20, h + 3, 20, city);
        at(s, side * 20.87, h * 0.62, 0.37, h * 0.7, 0.37, side > 0 ? b : a);
        at(s, side * 20.4, 5, 0.45, 0.55, 20, side > 0 ? a : b);
        if (random() > 0.35)
          at(
            s,
            side * 17.9,
            13,
            5.6,
            11.2,
            0.34,
            signs[Math.floor(random() * 4)],
            cube,
            side * -0.38,
          );
        else at(s, side * 20.1, 9, 18, 4.5, 0.25, ads[j % 4], cube, PI / 2);
      }
      if ((id === 4 && j % 3 === 0) || (id === 1 && j % 10 === 0) || (id === 0 && j % 15 === 2)) {
        let p = route.pose(s, side * (id === 4 ? 17 + random() * 6 : 15.9));
        if (clear(p.x, p.z, 14.5))
          treesAt.push([p.x, -1.04, p.z, 1.5 + random() * 0.86, random() * 6.28]);
      }
      if (id === 1 && j % 5 === 0) {
        let h = 8 + random() * 6;
        at(s, side * 15, h * 0.5 - 1, 0.48, h + 2, 0.48, night, cyl);
        const center = route.pose(s, side * 15);
        for (let k = 0; k < 10; k++) {
          let angle = k * 2.4,
            reach = 3.2 + Math.sin(k * 12),
            rise = 1.9 + Math.sin(k);
          for (let n = 0; n < 5; n++) {
            let t = (n + 0.5) / 5,
              y = h + t * rise * 2 - 4 * t * t,
              dist = reach * t;
            add(
              sphere,
              night,
              center.x + Math.cos(angle) * dist,
              y,
              center.z - Math.sin(angle) * dist,
              1.48,
              0.13,
              0.18 + Math.sin(t * 3.14) * 0.78,
              angle,
              Math.atan2(rise * 2 - 8 * t, reach),
            );
          }
        }
      }
      if (id === 2 && j % 3 === 0 && side === 1) {
        at(s, 0, 0.3, 12.9, 12.9, 14, steel, ring);
        at(s + 0.151, 0, 0.3, 12.65, 12.65, 6, j % 9 === 0 ? white : a, ring);
        for (let i = 0; i < 5; i++)
          at(
            s,
            side * (26 + random() * 40),
            random() * 36,
            random() * 3,
            0.95,
            4,
            j % 9 ? b : a,
            sphere,
          );
      }
      if (id === 3 || id === 4 || id === 7) {
        if (j % 6 === 0) {
          let h = 25 + random() * 95,
            w = 46 + random() * 69,
            p = route.pose(s, side * (76 + random() * 110));
          if (clear(p.x, p.z, w * 0.59 + 18)) {
            add(id === 3 ? cyl : cone, rock, p.x, h * 0.45 - 5, p.z, w, h, w, random() * 6);
            if (id === 7 || id === 4)
              add(cone, snow, p.x, h * 0.816 - 5, p.z, w * 0.42, h * 0.31, w * 0.42);
            if (id === 3)
              for (let k = 1; k < 5; k++)
                add(cyl, k % 2 ? rock : land, p.x, h * 0.146 * k, p.z, w * 1.035, 1.6, w * 1.035);
          }
        }
        if (id === 7 && j % 10 === 0 && side === 1) {
          at(s, 0, 1, 13, 13, 18, steel, ring);
          at(s, 0, 1, 12.55, 12.55, 9, a, ring);
        }
        if (id === 4 && j % 15 === 0) {
          at(s, side * 11.35, 5, 0.65, 10, 0.65, night, cyl);
          if (side === 1) {
            at(s, 0, 9, 27, 0.85, 0.83, night);
            at(s, 0, 8.57, 26, 0.11, 0.7, a);
            at(s, 0, 7.05, 24, 0.36, 0.46, b);
          }
        }
        if (id === 3 && j % 21 === 0) {
          at(s, side * 36, 16, 1.5, 36, 1.5, concrete, cyl);
          at(s, side * 36, 34, 12, 12, 12, a, ring);
          for (let k = 0; k < 3; k++)
            at(s, side * 36, 34, 1, 22, 0.51, concrete, cube, 0, (k * PI) / 3 + 0.3);
        }
      }
      if (id === 5 && j % 5 === 0) {
        let h = 21 + random() * 52;
        at(s, side * 26, h / 2 - 1, 11, h + 2, 11, steel, cyl);
        for (let i = 0; i < 4; i++)
          at(s, side * 26, h * (0.46 + i * 0.16), 11.2, 0.63, 11.2, i % 2 ? a : b, cyl);
        if (j % 10 === 0) at(s, 0, 9, 1.4, 50, 1.4, steel, cyl, 0, PI / 2);
        at(s, side * 18, 4.5, 0.46, 12, 0.46, amber, cyl);
      }
      if (id === 6 && j % 9 === 0) {
        at(s, side * 20, 6, 2, 52, 2, concrete, cyl);
        at(s, side * 20, 27, 4, 4, 4, a, ring, 0, 0, PI / 2);
      }
    }
  }
  // Race line, scoring gates and sponsor bridges
  let gates = g.mode === 2 ? 5 : 1;
  for (let j = 0; j < gates; j++) {
    let s = (j * route.n) / gates;
    for (let side of [-1, 1]) {
      at(s, side * 11.36, 3.8, 0.86, 7.6, 0.94, night);
      at(s, side * 10.85, 3.4, 0.14, 6.8, 0.83, j ? b : a);
    }
    at(s, 0, 7.25, 23.6, 2.24, 0.95, night);
    at(
      s,
      0,
      7.25,
      13,
      1.88,
      1,
      sign(
        j ? "GATE  0" + j : g.mode === 0 ? "START   /   FINISH" : "NIGHTSHIFT",
        "#dfff24",
        "#0a0d1e",
      ),
    );
    at(s, 0, 6.18, 23.7, 0.14, 1.1, j ? b : a);
    for (let k = -16; k < 16; k++)
      at(s - (k % 2) * 0.65, (k + 0.5) * 0.66, 0.016, 0.66, 0.02, 0.65, white);
  }
  for (let j = 1; j < 7; j++) {
    let s = (route.n * (j - 0.42)) / 7;
    if (g.mode === 2 && Math.abs(s - (Math.round(s / (route.n / 5)) * route.n) / 5) < 60) continue;
    at(s, 0, 7.1, 24, 1.8, 0.63, steel);
    at(s, 0, 7.1, 10.7, 1.74, 0.7, ads[j % 4]);
    at(s, 0, 6.2, 24, 0.1, 0.69, a);
    for (let side of [-1, 1]) at(s, side * 11.62, 3.55, 0.41, 7.1, 0.49, steel);
  }
  for (let [geo, gg] of batches)
    for (let [mat, matrices] of gg) {
      let obj = new T.InstancedMesh(geo, mat, matrices.length);
      matrices.forEach((x, i) => obj.setMatrixAt(i, x));
      obj.castShadow = !!mat.isMeshStandardMaterial;
      obj.receiveShadow = obj.castShadow;
      scene.add(obj);
    }
  if (treesAt.length) {
    const leaf = new T.MeshStandardMaterial({
      map: tex("leaves"),
      alphaMap: tex("leafmask", true),
      alphaTest: 0.36,
      side: T.DoubleSide,
      color: id === 4 ? 0xffaabc : 0xb7ffc0,
    });
    leaf.userData.effect = (mat) =>
      shade(mat, "leaf" + id, (sh) => {
        sh.uniforms.sunlight = uniform(sun);
        sh.fragmentShader =
          "uniform vec3 sunlight;\n" +
          sh.fragmentShader.replace(
            "#include <opaque_fragment>",
            `
 float backlight=pow(max(dot(-normalize(vViewPosition),normalize(mat3(viewMatrix)*sunlight)),0.),3.);
 ${id === 4 ? "outgoingLight=vec3(1.,.18,.46)*(.4+outgoingLight.g*5.);" : ""}
 outgoingLight+=vec3(1.,.67,.29)*(.08+backlight*.81);
 #include <opaque_fragment>`,
          );
      });
    let mats = [
      new T.MeshStandardMaterial({ map: tex("bark") }),
      leaf,
      new T.MeshStandardMaterial({ map: tex("branches") }),
    ];
    treeGeometry()
      .then((geos) => {
        if (view.scene !== scene) return;
        for (let k = 0; k < 3; k++) {
          let obj = new T.InstancedMesh(geos[k], mats[k], q === 2 ? 23 : 12);
          obj.frustumCulled = false;
          obj.castShadow = k !== 2;
          obj.receiveShadow = true;
          scene.add(obj);
          view.bind(obj);
          view.nearTrees.push({ obj, treesAt });
        }
      })
      .catch(() => {});
  }
}
