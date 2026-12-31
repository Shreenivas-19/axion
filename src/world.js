import * as T from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { Model } from "./vehicle.js";
import { Ground, backdrop } from "./ground.js";
import { group, V, canvasMap, dispose } from "./parts.js";
import { height, rad, clamp } from "./config.js";
export const views = [
  "Orbit",
  "Chase",
  "Side",
  "Front",
  "Rear",
  "Top",
  "Underbody",
  "Wheel",
  "Axle",
  "Coupling",
  "Free",
];
export const modes = [
  "Standard",
  "Chassis",
  "Transparent",
  "Suspension",
  "Steering",
  "Drivetrain",
  "Physics",
  "Wireframe",
];
const az = [0.74, 0.68],
  Y = new V(0, 1, 0);
function spot() {
  return canvasMap(128, 128, (c, w) => {
    let g = c.createRadialGradient(64, 64, 5, 64, 64, 64);
    g.addColorStop(0, "#000");
    g.addColorStop(0.46, "#0009");
    g.addColorStop(1, "#0000");
    c.fillStyle = g;
    c.fillRect(0, 0, w, w);
  });
}
function segments(parent, size, color, depthTest = false) {
  let geom = new T.BufferGeometry(),
    pos = new T.BufferAttribute(new Float32Array(size * 6), 3);
  pos.setUsage(T.DynamicDrawUsage);
  geom.setAttribute("position", pos);
  let o = new T.LineSegments(
    geom,
    new T.LineBasicMaterial({
      color,
      depthTest,
      transparent: true,
      opacity: 0.95,
    }),
  );
  o.frustumCulled = false;
  o.renderOrder = 8;
  parent.add(o);
  return {
    o,
    i: 0,
    add(u, v) {
      pos.setXYZ(this.i++, u.x, u.y, u.z);
      pos.setXYZ(this.i++, v.x, v.y, v.z);
    },
    draw() {
      geom.setDrawRange(0, this.i);
      pos.needsUpdate = true;
      this.i = 0;
    },
  };
}
export class World {
  constructor(view, sim, quality, select) {
    this.view = view;
    this.quality = quality;
    let render = (this.render = new T.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
      preserveDrawingBuffer: false,
    }));
    render.shadowMap.enabled = true;
    render.shadowMap.type = T.PCFSoftShadowMap;
    const canvas = render.domElement;
    canvas.className = "viewport";
    view.prepend(canvas);
    let scene = (this.scene = new T.Scene()),
      cam = (this.cam = new T.PerspectiveCamera(33, 1, 0.045, 1150));
    const ctrl = (this.ctrl = new OrbitControls(cam, canvas));
    ctrl.enableDamping = true;
    ctrl.dampingFactor = 0.14;
    ctrl.minDistance = 0.79;
    ctrl.maxDistance = 123;
    ctrl.maxPolarAngle = Math.PI * 0.5 + 0.29;
    ctrl.zoomSpeed = 1.1;
    ctrl.addEventListener("start", () => {
      this.transition = 0;
      this.invalid = true;
    });
    ctrl.addEventListener("change", () => (this.invalid = true));
    this.ground = new Ground(scene, sim.road);
    this.sky = backdrop(scene);
    const generator = new T.PMREMGenerator(render),
      env = new RoomEnvironment();
    scene.environment = generator.fromScene(env, 0.028).texture;
    scene.environmentIntensity = 0.45;
    env.dispose();
    generator.dispose();
    this.sun = new T.DirectionalLight(0xfff3e0, 2.69);
    this.sun.castShadow = true;
    Object.assign(this.sun.shadow.camera, {
      left: -13,
      right: 13,
      bottom: -13,
      top: 13,
      near: 0.2,
      far: 84,
    });
    this.sun.shadow.camera.updateProjectionMatrix();
    this.sun.shadow.normalBias = 0.017;
    this.sun.shadow.bias = -0.00021;
    scene.add(this.sun, this.sun.target);
    scene.add(new T.HemisphereLight(0xe1efff, 0x878683, 1.13));
    this.ambient = new T.MeshBasicMaterial({
      map: spot(),
      transparent: true,
      opacity: 0.76,
      depthWrite: false,
    });
    this.camera = "Orbit";
    this.mode = "Standard";
    this.last = new V();
    this.lastYaw = 0;
    this.norm = segments(scene, 128, 0x03e494);
    this.long = segments(scene, 128, 0xffbd00);
    this.lat = segments(scene, 128, 0xff4258);
    this.past = segments(scene, 8000, 0xffc027, true);
    this.hull = segments(scene, 400, 0x36cbff);
    this.selection = new T.Box3Helper(new T.Box3(), 0xffba00);
    this.selection.material.depthTest = false;
    scene.add(this.selection);
    this.shadowPlane = new T.PlaneGeometry(1, 1);
    this.shade = new T.MeshBasicMaterial({
      map: spot(),
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    });
    this.ao = [];
    this.path = false;
    this.contact = false;
    this.collision = false;
    this.overlay = document.createElement("div");
    this.overlay.className = "wheel-status";
    view.append(this.overlay);
    this.resize();
    this.setQuality(quality);
    this.load(sim);
    this.observer = new ResizeObserver(() => {
      this.resize();
      this.setCamera(this.camera, true);
    });
    this.observer.observe(view);
    let start = null;
    canvas.addEventListener("pointerdown", (e) => {
      start = e.button === 0 ? [e.clientX, e.clientY] : null;
    });
    canvas.addEventListener("pointerup", (e) => {
      if (!start || Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 5)
        return;
      let b = canvas.getBoundingClientRect(),
        ray = new T.Raycaster();
      ray.layers.enable(1);
      ray.setFromCamera(
        {
          x: (2 * (e.clientX - b.left)) / b.width - 1,
          y: 1 - (2 * (e.clientY - b.top)) / b.height,
        },
        cam,
      );
      let hit = ray.intersectObjects(
        this.model.list.filter((o) => o.visible && o.userData.component),
        false,
      )[0];
      select(hit?.object.userData.component);
    });
  }
  setQuality(q) {
    this.invalid = true;
    let change = this.quality !== q;
    this.quality = q;
    let res = { Low: 512, Medium: 1024, High: 2048 }[q];
    this.sun.shadow.mapSize.set(res, res);
    if (this.sun.shadow.map) {
      this.sun.shadow.map.dispose();
      this.sun.shadow.map = null;
    }
    this.render.setPixelRatio(
      Math.min(devicePixelRatio, { Low: 0.8, Medium: 1.22, High: 1.8 }[q]),
    );
    if (change && this.sim) this.load(this.sim);
  }
  resize() {
    this.width = Math.max(1, this.view.clientWidth);
    this.height = Math.max(1, this.view.clientHeight);
    this.cam.aspect = this.width / this.height;
    this.cam.updateProjectionMatrix();
    this.render.setSize(this.width, this.height, false);
  }
  load(sim) {
    this.invalid = true;
    this.sim = sim;
    this.model?.destroy();
    this.model = new Model(this.scene, sim, this.quality === "Low");
    this.model.mode(this.mode.toLowerCase());
    this.trail = [];
    this.recorded = -1;
    this.selected = null;
    if (this.spots) this.spots.forEach((o) => o.removeFromParent());
    this.spots = sim.tyres.map((t) => {
      let o = new T.Mesh(this.shadowPlane, this.ambient);
      o.scale.set(0.66, 1.2, 1);
      this.scene.add(o);
      return o;
    });
    this.ao.forEach((m) => m.removeFromParent());
    this.ao = [];
    for (let b of sim.bodies)
      for (let z = b.zmin + 0.8; z < b.zmax; z += 1.6) {
        let o = new T.Mesh(this.shadowPlane, this.shade);
        o.scale.set(3.91, 4.3, 1);
        o.userData = { b, z };
        this.scene.add(o);
        this.ao.push(o);
      }
    this.overlay.replaceChildren();
    this.tags = sim.hubs.map(() => {
      const tag = document.createElement("span");
      this.overlay.append(tag);
      return tag;
    });
    this.setCamera(this.camera, true);
  }
  setMode(mode) {
    this.invalid = true;
    this.mode = mode;
    this.model.mode(mode.toLowerCase());
  }
  aim(initial = false) {
    let sim = this.sim,
      b = sim.main,
      c = sim.c;
    let a = this.selected?.w?.a || this.selected || sim.axles[0];
    let t = this.selected?.w ? this.selected : a.hubs[0].tyres.at(-1);
    const point = (x, y, z) => b.model.localToWorld(new V(x, y, z));
    const joint = point(0, 1.68, 0),
      front = point(0, 0, c.nose);
    let tail = sim.bodies.at(-1).model.localToWorld(new V(0, 0, c.tail));
    let centre = front.clone().lerp(tail, 0.49);
    centre.y += c.id === 0 ? 1.24 : 1.63;
    let rot = b.rot.y,
      wide = Math.min(1, this.cam.aspect / 1.81);
    const len = c.length;
    let v = new V(az[0], 0.219, az[1])
      .normalize()
      .multiplyScalar((len * 0.941 + 1.568) / wide);
    if (this.camera === "Orbit" || this.camera === "Free") {
      let forward = front.clone().sub(tail);
      let alignment = initial
        ? 0.61
        : forward
            .clone()
            .normalize()
            .dot(this.cam.position.clone().sub(this.ctrl.target).normalize());
      let focus = forward.multiplyScalar(0.173 * wide * alignment);
      centre.add(focus);
      v.z -= len * 0.112 * wide;
      centre.y += 0.14;
    }
    switch (this.camera) {
      case "Side":
        v.set((len * 0.99 + 1.22) / wide, 0.98, 0);
        break;
      case "Chase":
        centre = point(0, 1.5, 0);
        v.set(0.02, 4.89, -(c.id === 2 ? 19 : 11));
        break;
      case "Front":
        centre = point(0, 1.58, c.front);
        v.set(0.01, 1.02, 8.4 / Math.min(1, wide * 1.8));
        break;
      case "Rear":
        centre = tail.clone().add(new V(0, 1.39, 0));
        rot = sim.bodies.at(-1).rot.y;
        v.set(0.01, 1.7, -9 / Math.min(1, wide * 1.7));
        break;
      case "Top":
        v.set(
          0.001,
          (len * 2.24) / Math.min(1, this.cam.aspect * 1.25),
          -0.001,
        );
        break;
      case "Underbody":
        centre = point(0, 0.696, 1.035);
        v.set(0.098, -0.465, 2.672);
        break;
      case "Wheel":
        centre = t.model.getWorldPosition(new V());
        rot = t.w.a.b.rot.y;
        v.set(2.18 * t.w.s, 0.365, 1.022).multiplyScalar(
          1 / Math.min(1, this.cam.aspect * 1.24),
        );
        break;
      case "Axle":
        centre = a.model.getWorldPosition(new V());
        rot = a.b.rot.y;
        v.set(2.918, 2.211, 2.667).multiplyScalar(
          1 / Math.min(1, this.cam.aspect),
        );
        break;
      case "Coupling":
        centre = joint;
        v.set(3.2, 0.08, 0.963);
        break;
    }
    if (this.camera === "Side" || this.camera === "Orbit")
      centre.y += 1.98 * sim.tip;
    v.applyAxisAngle(Y, rot);
    return { centre, v, rot };
  }
  setCamera(name, snap = false) {
    if (!this.model) return;
    if (name === "Coupling" && this.sim.c.id !== 2) name = "Orbit";
    this.invalid = true;
    this.camera = name;
    this.ctrl.enablePan = ["Orbit", "Free"].includes(name);
    this.ctrl.minDistance = name === "Free" ? 0.1 : 0.66;
    this.ctrl.maxDistance = name === "Free" ? 244 : 115;
    let { centre, v, rot } = this.aim(true);
    this.last.copy(centre);
    this.lastYaw = rot;
    this.zoomScale = 1;
    this.cam.zoom = 1;
    this.cam.updateProjectionMatrix();
    if (snap || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      this.cam.position.copy(v).add(centre);
      this.ctrl.target.copy(centre);
      this.transition = 0;
      this.ctrl.update();
    } else this.transition = 1;
  }
  record() {
    const sim = this.sim;
    if (!this.path || sim.time - this.recorded < 0.08) return;
    const p = sim.tyres.map((t) => t.p.clone().add(new V(0, 0.035, 0)));
    if (!this.trail.length || p[0].distanceTo(this.trail.at(-1)[0]) > 0.155) {
      this.trail.push(p);
      if (this.trail.length > 320) this.trail.shift();
    }
    this.recorded = sim.time;
  }
  overlays() {
    const sim = this.sim;
    for (let m of this.ao) {
      let { b, z } = m.userData,
        pt = b.point(0, 0.02, z);
      pt.y = height(pt.x, pt.z, sim.road) + 0.013;
      m.position.copy(pt);
      m.rotation.set(-Math.PI / 2, b.rot.y, 0, "YXZ");
    }
    let physics = this.mode === "Physics";
    for (let [i, t] of sim.tyres.entries()) {
      const o = this.spots[i];
      o.visible = t.F > 0;
      if (o.visible) {
        o.position.copy(t.p).addScaledVector(t.n, 0.018);
        o.quaternion.setFromRotationMatrix(
          new T.Matrix4().makeBasis(t.ty, t.tx.clone().negate(), t.n),
        );
      }
      if (physics) {
        let v = t.p;
        this.norm.add(v, v.clone().addScaledVector(t.n, 0.14 + t.F / 14800));
        this.long.add(v, v.clone().addScaledVector(t.tx, t.fx / 4490));
        this.lat.add(v, v.clone().addScaledVector(t.ty, t.fy / 4490));
        this.hull.add(
          t.w.model.getWorldPosition(new V()),
          t.w.a.b.point(t.w.x, 1.119, t.w.a.z),
        );
      }
    }
    if (physics || this.collision) {
      for (let b of sim.bodies) {
        for (let u of b.u)
          this.norm.add(
            b.p.clone().addScaledVector(u, -0.34),
            b.p.clone().addScaledVector(u, 0.34),
          );
        if (this.collision)
          for (let a of b.hull) {
            let u = b.point(...a);
            this.hull.add(u, u.clone().addScaledVector(Y, 0.138));
          }
      }
    }
    if (this.path)
      for (let i = 1; i < this.trail.length; i++)
        for (let j = 0; j < sim.c.n; j++)
          this.past.add(this.trail[i - 1][j], this.trail[i][j]);
    for (let c of [this.norm, this.lat, this.long, this.past, this.hull])
      c.draw();
    this.selection.visible = !!this.selected;
    if (this.selected) this.selection.box.setFromObject(this.selected.model);
    this.overlay.hidden = !this.contact;
    if (this.contact) {
      const shown = [];
      for (let [i, w] of sim.hubs.entries()) {
        let p = w.model.getWorldPosition(new V());
        p.y += 0.62;
        p.project(this.cam);
        let tag = this.tags[i],
          x = (p.x + 1) * 0.5 * this.width,
          y = (1 - p.y) * 0.5 * this.height;

        while (
          shown.some((r) => Math.abs(r.x - x) < 49 && Math.abs(r.y - y) < 19)
        )
          y -= 23;
        shown.push({ x, y });
        tag.hidden = p.z > 1 || p.z < 0;
        tag.style.transform =
          "translate(" +
          Math.round(x - 27) +
          "px," +
          Math.round(y - 12) +
          "px)";
        let status = contactState(w, sim);
        tag.textContent = w.a.num + (w.s > 0 ? "L" : "R") + " " + status;
        tag.dataset.type = status;
      }
    }
  }
  draw(f, elapsed) {
    const s = this.sim;
    const lampState = (s.park || s.brake > 0.03 ? 1 : 0) + (s.gear < 0 ? 2 : 0);
    if (this.lastLamp !== lampState) {
      this.invalid = true;
      this.lastLamp = lampState;
    }
    const active =
      !document.body.classList.contains("paused") &&
      (Math.abs(s.speed) > 0.003 ||
        s.main.w.length() > 0.004 ||
        s.main.v.length() > 0.003 ||
        s.throttle ||
        s.hubs.some((w) => Math.abs(w.omega) > 0.01) ||
        s.axles.some((a) => a.target !== a.lift) ||
        s.tip !== s.tipTarget ||
        s.steering !== s.steer);
    if (active || this.transition > 0 || this.invalid) this.tail = 2;
    if (!this.tail) {
      this.ctrl.update();
      return;
    }
    this.tail--;
    this.invalid = false;
    this.model.update(f);
    let cam = this.cam,
      ctrl = this.ctrl,
      { centre, rot, v } = this.aim();
    if (this.transition > 0) {
      let k = 1 - Math.exp(-elapsed * 14);
      this.transition -= elapsed * 2;
      ctrl.target.lerp(centre, k);
      cam.position.lerp(v.add(centre), k);
      if (this.transition <= 0) {
        ctrl.target.copy(centre);
        cam.position.copy(v);
      }
    } else if (this.camera !== "Free") {
      let move = centre.clone().sub(this.last);
      cam.position.add(move);
      ctrl.target.add(move);
      if (this.camera !== "Orbit" && this.camera !== "Top")
        cam.position
          .sub(ctrl.target)
          .applyAxisAngle(Y, rot - this.lastYaw)
          .add(ctrl.target);
    }
    this.last.copy(centre);
    this.lastYaw = rot;
    let scale = 1;
    if (this.camera === "Orbit" || this.camera === "Side") {
      const t = s.tip;

      scale += t * (this.camera === "Side" ? 0.48 : 0.35);
    }

    if (this.cam.zoom !== 1 / scale) {
      this.cam.zoom = 1 / scale;
      this.cam.updateProjectionMatrix();
    }
    ctrl.update();
    cam.position.y = Math.max(
      cam.position.y,
      height(cam.position.x, cam.position.z, this.sim.road) + 0.133,
    );
    cam.updateMatrixWorld();
    this.sky.position.copy(cam.position);
    this.sun.target.position.copy(this.sim.main.p);
    this.sun.position.set(6, 15, 11).add(this.sun.target.position);
    this.overlays();
    this.render.render(this.scene, cam);
  }
}
export function contactState(w, sim) {
  return w.F < 1
    ? w.a.lift > 0.05
      ? "Lift"
      : "Air"
    : w.abs < 0.93
      ? "ABS"
      : sim.cut > 0.04 && w.a.drive && Math.abs(w.slip) > 0.11
        ? "TCS"
        : Math.abs(w.vx) > 1 && Math.abs(w.omega) < 0.4
          ? "Lock"
          : Math.abs(w.slip) > 0.17
            ? "Slip"
            : "OK";
}
