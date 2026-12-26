import * as T from "three";
import { CSM } from "three/examples/jsm/csm/CSM.js";
import { makeCar, V, Color, box, mesh, flat, std, soft, sign, PI } from "./car.js";
import { maps, mix, clamp, wrap } from "./drive.js";
import { world, tex } from "./world.js";
import { Post, bindMaterials, sky, smokeMaterial, uniform } from "./effects.js";
import { Lite } from "./lite.js";

const up = new V(0, 1, 0);
function dispose(root) {
  let seen = new Set();
  function free(x) {
    if (x && !seen.has(x) && !x.userData?.global) {
      seen.add(x);
      x.dispose?.();
    }
  }
  root.traverse((o) => {
    if (o.isLight) free(o.shadow);
    if (o.isInstancedMesh) free(o);
    free(o.geometry);
    let m = o.material;
    if (m) {
      free(m.map);
      free(m);
    }
  });
}
export class Renderer {
  constructor(canvas) {
    const ctx = canvas.getContext("webgl2", {
      alpha: false,
      antialias: true,
      powerPreference: "high-performance",
    });
    if (!ctx) return new Lite(canvas);
    this.r = new T.WebGLRenderer({ canvas, context: ctx, antialias: true, alpha: false });
    this.r.shadowMap.type = T.PCFShadowMap;
    this.r.shadowMap.autoUpdate = false;
    this.r.setClearColor(0x090d23);
    this.angle = -0.95;
    this.lowGPU = /swiftshader|llvmpipe/i.test(
      ctx.getExtension("WEBGL_debug_renderer_info") ? ctx.getParameter(37446) : "",
    );
  }
  resize() {
    if (!this.cam) return;
    const w = innerWidth,
      h = innerHeight,
      aspect = w / h;
    let factor = [0.75, 1, 1.45][this.q];
    this.r.setPixelRatio(
      Math.min(
        devicePixelRatio,
        factor,
        Math.sqrt((this.lowGPU ? 400000 : [790000, 1750000, 3100000][this.q]) / (w * h)),
      ),
    );
    this.r.setSize(w, h, false);
    this.cam.aspect = aspect;
    this.cam.clearViewOffset();
    if (this.shop) {
      this.cam.fov = 32;
      const portrait = aspect <= 11 / 9;
      this.cam.setViewOffset(
        w,
        h,
        -w * (portrait ? 0 : 0.155),
        h * (portrait ? 0.206 : 0.02),
        w,
        h,
      );
      this.cam.position.set(
        0,
        portrait ? 2.8 : 2.05,
        portrait ? Math.max(9, 10.4 / aspect) : Math.max(8, 16.7 / aspect),
      );
      this.cam.lookAt(0, 0.7, 0);
    }
    this.cam.updateProjectionMatrix();
    this.csm?.updateFrustums();
  }
  clear() {
    if (this.scene) {
      this.csm?.dispose();
      this.csm = null;
      dispose(this.scene);
      this.post?.dispose();
      this.post = null;
      this.probe?.dispose();
      this.scene = this.cam = null;
      this.r.renderLists.dispose();
    }
  }
  setup(q, shop = false) {
    this.clear();
    this.q = q;
    this.shop = shop;
    this.r.shadowMap.enabled = !!q && !shop;
    this.cam = new T.PerspectiveCamera(62, 1, 0.14, 820);
    this.scene = new T.Scene();
    this.time = uniform(0);
    this.nearTrees = [];
    this.probe = new T.WebGLCubeRenderTarget(shop ? 256 : [64, 96, 192][q], {
      generateMipmaps: false,
      minFilter: T.LinearFilter,
    });
    this.mirror = new T.CubeCamera(0.25, 800, this.probe);
    this.frame = 0;
    this.resize();
  }
  bind(root) {
    bindMaterials(root, this.csm);
  }
  fill(color, intensity, x, y, z) {
    let l = new T.DirectionalLight(color, intensity);
    l.position.set(x, y, z);
    this.scene.add(l);
  }
  showCar(id, items) {
    this.setup(1, true);
    const scene = this.scene;
    scene.background = new Color(0x090d20);
    scene.fog = new T.FogExp2(0x101a37, 0.038);
    scene.add(new T.HemisphereLight(0xe4e9ff, 0x869ac9, 1.75));
    this.fill(0xffffff, 2.3, -3, 5, 4);
    this.fill(0x4cdfff, 3, 4, 2, -3);
    this.fill(0xff3c90, 1.6, -3, 2, -3);
    const pink = flat(0xff2481),
      cyan = flat(0x13faff),
      white = flat(0xffffff),
      metal = std(0x141c39, 0.47, 0.34);
    let floor = std(0x242b42, 0.5, 0.24);
    floor.map = tex("tile");
    mesh(scene, new T.CylinderGeometry(4.2, 4.5, 0.33, 96), floor, 0, -0.17, 0);
    for (let radius of [3.64, 4.13, 5.6]) {
      let a = mesh(
        scene,
        new T.TorusGeometry(radius, 0.018, 8, 120),
        radius < 4 ? cyan : pink,
        0,
        0,
        0,
      );
      a.rotation.x = PI / 2;
    }
    box(scene, metal, 0, -0.39, 0, 100, 0.2, 100);
    for (let j = 0; j < 26; j++) {
      let ang = (PI * j) / 13,
        x = 13 * Math.sin(ang),
        z = 13 * Math.cos(ang);
      box(scene, metal, x, 3.8, z, 3.03, 10, 0.4).rotation.y = ang;
      box(
        scene,
        j % 3 === 0 ? pink : cyan,
        x * 0.965,
        2.8,
        z * 0.965,
        0.064,
        8.8,
        0.07,
      ).rotation.y = ang;
      box(scene, white, x * 0.96, 5.6, z * 0.96, 2.7, 0.18, 0.26).rotation.y = ang;
      box(scene, white, x * 0.54, 5, z * 0.54, 0.7, 0.06, 6).rotation.y = ang;
    }
    for (let j = 0; j < 8; j++) box(scene, white, j * 1.8 - 6, 6, 0, 0.88, 0.18, 22);
    for (let i = 0; i < 3; i++)
      box(scene, i === 2 ? pink : cyan, 0, 1.1 + i * 0.18, -11, 18, 0.04, 0.04);
    this.mirror.position.set(0, 1, 0);
    this.mirror.update(this.r, scene);
    this.car = makeCar(id, items, this.probe.texture);
    scene.add(this.car.root);
    this.bind(scene);
    this.garage(0, false);
  }
  garage(dt, drag) {
    if (!this.shop) return;
    if (!drag) this.angle += dt * 0.074;
    this.car.root.rotation.y = this.angle;
    this.car.update(0, dt, 0, false, false, true, 0);
    this.r.render(this.scene, this.cam);
  }
  start(g, p) {
    const q = this.lowGPU && p.quality === 1 ? 0 : p.quality;
    this.setup(q);
    this.blur = p.blur;
    this.map = g.map;
    let scene = this.scene,
      m = maps[g.map],
      day = m[8];
    scene.fog = new T.FogExp2(m[4], g.map === 2 ? 0.009 : day ? 0.0036 : 0.0049);
    this.sun = new V(g.map % 2 ? -0.42 : 0.25, day ? 0.33 : 0.24, -1).normalize();
    this.sky = sky(scene, m, g.map, this.sun, this.time);
    scene.add(
      new T.HemisphereLight(
        day ? 0xfff6f5 : 0xbacaff,
        day ? 0x9da9bd : 0x7465ac,
        day ? 1.89 : 1.67,
      ),
    );
    if (q) {
      this.csm = new CSM({
        camera: this.cam,
        parent: scene,
        cascades: q === 2 ? 3 : 2,
        maxFar: q === 2 ? 280 : 185,
        shadowMapSize: q === 2 ? 1536 : 768,
        lightDirection: this.sun.clone().negate(),
        lightIntensity: day ? 2.15 : 1.48,
        shadowBias: -0.00012,
        lightMargin: 230,
        lightFar: 840,
      });
      for (let l of this.csm.lights) {
        l.shadow.normalBias = 0.034;
        l.color.set(day ? 0xffebce : 0xffb3da);
      }
    } else this.fill(day ? 0xffebce : 0xffb3da, day ? 2.15 : 1.48, ...this.sun.toArray());
    this.fill(day ? 0xdcecff : 0x70caff, day ? 0.61 : 1.3, -0.5, 0.45, 1);
    this.impacts = Array.from({ length: 6 }, () => new V(0, 0, -10));
    this.drop = 0;
    world(this, g);
    this.cars = [g, ...g.ai].map((a, i) => {
      let car = makeCar(
        a.car,
        i ? [0, 0, 0, 0, 0] : p.garage[p.car].items,
        this.probe.texture,
        !i,
        a.cop,
      );
      scene.add(car.root);
      return car;
    });
    this.beam = new T.SpotLight(0xd7f4ff, 240, 50, 0.5, 0.69, 1.2);
    scene.add(this.beam, this.beam.target);
    if (g.mode === 3) {
      this.police = new T.PointLight(0xff0044, 48, 22);
      scene.add(this.police);
    }
    this.bind(scene);
    this.smoke = [];
    this.spray = [];
    this.smokeT = this.waterT = 0;
    for (let j = 0; j < 14; j++) {
      let puff = mesh(scene, new T.SphereGeometry(1, 10, 8), smokeMaterial(this.sun, this.time));
      puff.visible = false;
      this.smoke.push(puff);
    }
    let dropsMat = flat(0xaffaff);
    for (let j = 0; j < 54; j++) {
      let a = mesh(scene, new T.SphereGeometry(0.035, 5, 4), dropsMat);
      a.visible = false;
      this.spray.push(a);
    }
    if (q) this.post = new Post();
    this.render(g, 0, 0);
  }
  particles(g, dt, car, dir) {
    let n = this.time.value;
    this.smokeT -= dt;
    this.waterT -= dt;
    let wet =
      [0, 2, 4, 7].includes(g.map) &&
      Math.sin(g.s * 0.18) > 0.37 &&
      Math.abs(g.l / 8 - 0.57 * Math.sin(g.s * 0.14) - 0.18 * Math.cos(g.s * 0.127)) < 0.2;
    if (this.smokeT < 0 && (g.drift || (g.brake && g.v > 25) || g.shake > 0.45)) {
      this.smokeT = 0.046;
      for (let side of [-1, 1]) {
        let a = this.smoke.find((a) => !a.visible);
        if (!a) break;
        a.visible = true;
        a.position.copy(car.position).addScaledVector(dir, -1.63);
        a.position.x -= dir.z * 0.84 * side;
        a.position.z += dir.x * 0.84 * side;
        a.position.y = 0.24;
        a.life = 0.74;
      }
    }
    for (let a of this.smoke)
      if (a.visible) {
        a.life -= dt;
        a.position.y += dt * 0.82;
        a.scale.setScalar(0.29 + (0.74 - a.life) * 1.8);
        a.material.uniforms.fade.value = a.life * 0.93;
        a.visible = a.life > 0;
      }
    if (wet && this.waterT < 0 && g.v > 4) {
      this.waterT = 0.058;
      let pt = car.position;
      this.impacts[this.drop++ % 6].set(pt.x, pt.z, n);
      for (let i = 0; i < 7; i++) {
        let a = this.spray.find((o) => !o.visible);
        if (!a) break;
        a.visible = true;
        a.position.copy(pt).addScaledVector(dir, -1.52);
        let s = i % 2 ? 1 : -1;
        a.position.x -= dir.z * s * 0.76;
        a.position.z += dir.x * s * 0.76;
        a.velocity = new V(-dir.z * 3 * s, 1 + Math.random() * 3, dir.x * 3 * s);
      }
    }
    for (let a of this.spray)
      if (a.visible) {
        a.position.addScaledVector(a.velocity, dt);
        a.velocity.y -= 10 * dt;
        a.visible = a.position.y > 0.014 || dt === 0;
      }
  }
  render(g, dt, mode) {
    const { cam, scene, r, q, cars } = this;
    this.frame++;
    this.time.value += dt;
    let pt = g.track.pose(g.s, g.l),
      dir = new V(pt.dx, 0, pt.dz);
    const player = cars[0].root,
      now = this.time.value;
    [g, ...g.ai].forEach((obj, i) => {
      let car = cars[i],
        a = i ? g.track.pose(obj.s, obj.l) : pt;
      car.root.position.set(a.x, 0.03, a.z);
      car.root.rotation.y = -a.h - (obj.yaw || 0);
      car.root.visible = i ? Math.abs(obj.s - g.s) < 310 : mode !== 2;
      car.update(obj.v, dt, obj.steer || 0, obj.brake, obj.nitro, i || g.lights, now);
    });
    if (g.mode === 3) {
      this.police.position.copy(player.position).addScaledVector(dir, -clamp(g.gap * 0.28, 3, 22));
      this.police.position.y = 2;
      this.police.color.set(Math.sin(now * 15) > 0 ? 0xff0044 : 0x004aff);
    }
    if (this.nearTrees.length) {
      const ob = new T.Object3D(),
        dist = ([x, y, z]) => (pt.x - x) ** 2 + (pt.z - z) ** 2;
      for (let { obj, treesAt } of this.nearTrees) {
        if (this.frame % 14 === 0 || !obj.userData.sorted) {
          obj.userData.sorted = true;
          let list = treesAt
            .filter((a) => dist(a) < 180 * 180)
            .sort((a, b) => dist(a) - dist(b))
            .slice(0, q === 2 ? 23 : 12);
          obj.count = list.length;
          list.forEach(([x, y, z, h, yaw], i) => {
            ob.position.set(x, y, z);
            ob.scale.setScalar(h);
            ob.rotation.y = yaw;
            ob.updateMatrix();
            obj.setMatrixAt(i, ob.matrix);
          });
          obj.instanceMatrix.needsUpdate = true;
        }
      }
    }
    let target = player.position.clone().addScaledVector(dir, mode === 2 ? 18 : 6.3);
    let dist = mode === 2 ? -0.46 : mode === 1 ? 10.9 : 7.55;
    let height = mode === 2 ? 1.49 : mode === 1 ? 4.49 : 2.8;
    cam.position.copy(player.position).addScaledVector(dir, -dist);
    cam.position.y = height + (Math.random() - 0.5) * g.shake * 0.22;
    target.y = mode === 2 ? 0.76 : mode === 1 ? 0.54 : 0.61;
    cam.lookAt(target);
    cam.rotateZ(-g.steer * 0.018);
    let fov =
      (mode === 2 ? 72 : mode === 1 ? 59 : 58) +
      clamp(g.v / 9, 0, 9) +
      (g.nitro ? 8 : 0) +
      Math.max(0, 1.22 - cam.aspect) * 16;
    cam.fov = mix(cam.fov, fov, dt ? Math.min(1, dt * 5) : 1);
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    this.sky.position.copy(cam.position);
    this.beam.intensity = g.lights ? 235 : 0;
    this.beam.position.copy(player.position).addScaledVector(dir, 2.5);
    this.beam.position.y = 1.06;
    this.beam.target.position.copy(player.position).addScaledVector(dir, 15);
    this.particles(g, dt, player, dir);
    if (this.csm) {
      this.csm.update();
      if (this.frame % 50 === 0) this.csm.updateFrustums();
    }
    if (this.frame === 1 || (q && this.frame % (q === 2 ? 5 : 10) === 0)) {
      let vis = player.visible;
      player.visible = this.road.visible = false;
      this.mirror.position.copy(player.position);
      this.mirror.position.y = 1.18;
      this.mirror.update(r, scene);
      player.visible = vis;
      this.road.visible = true;
    }
    if (q) r.shadowMap.needsUpdate = true;
    if (this.post) this.post.render(r, scene, cam, cars, this.sun, dt, this.blur && g.v > 13);
    else r.render(scene, cam);
  }
}
