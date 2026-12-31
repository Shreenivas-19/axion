import * as T from "three";
import { R, dt, rad, clamp } from "./config.js";
import {
  group,
  mat,
  box,
  ball,
  cyl,
  torus,
  rod,
  tube,
  decal,
  batch,
  black,
  bright,
  steel,
  iron,
  silver,
  dark,
  carbon,
  yellow,
  red,
  orange,
  pi,
  V,
  axis,
  mesh,
  point,
  dispose,
} from "./parts.js";
import { makeTyre } from "./wheels.js";
import { cab, frame, cargo } from "./body.js";
const mix = T.MathUtils.lerp;
const mark = (o, system, component) =>
  o.traverse((m) => {
    if (m.isMesh) {
      m.userData.system = system;
      if (component) m.userData.component = component;
    }
  });
function link(parent, m, r, n = 10) {
  return cyl(parent, m, 0, 0, 0, r, 1, "y", n);
}
function shock(root, color, r, l, stages = 1) {
  const p = group(root),
    rods = [];
  for (let i = 0; i <= stages; i++)
    rods.push(
      cyl(
        p,
        i ? (i % 2 ? bright : steel) : color,
        0,
        0,
        0,
        r * (1 - (0.54 * i) / stages),
        l,
        "y",
        14,
      ),
    );
  cyl(p, iron, 0, l * 0.918, 0, r * 1.086, 0.035);
  const ends = [
    ball(p, carbon, 0, 0, 0, r * 1.21),
    ball(p, carbon, 0, 0, 0, r),
  ];
  return (u, v) => {
    const len = u.distanceTo(v);
    p.position.copy(u);
    p.quaternion.setFromUnitVectors(axis, v.clone().sub(u).normalize());
    ends[1].position.y = len;
    rods.forEach((m, i) => (m.position.y = l * 0.5 + (i * (len - l)) / stages));
  };
}
function driveline(root, a, b, sim) {
  const obj = group(root),
    spin = group(obj);
  let len = a().distanceTo(b());
  cyl(spin, steel, 0, len * 0.324, 0, 0.066, len * 0.59);
  cyl(spin, iron, 0, len * 0.586, 0, 0.076, 0.151);
  cyl(spin, yellow, 0, len * 0.248, 0, 0.068, 0.047);
  const slip = cyl(spin, bright, 0, 0, 0, 0.047, len * 0.564);
  const ends = [];
  for (let i of [0, 1]) {
    let knot = group(spin);
    cyl(knot, iron, 0, 0, 0, 0.102, 0.164, "z");
    cyl(knot, steel, 0, 0, 0, 0.067, 0.195, "x");
    ends.push(knot);
  }
  mark(obj, "drivetrain");
  return () => {
    let u = a(),
      v = b(),
      size = u.distanceTo(v);
    obj.position.copy(u);
    obj.quaternion.setFromUnitVectors(axis, v.clone().sub(u).normalize());
    spin.rotation.y = sim.shaft;
    slip.position.y = size - 0.283 * len;
    ends[1].position.y = size;
  };
}
function beam(root, a, small) {
  const g = group(root, 0, R, a.z),
    base = group(g),
    parts = [];
  a.model = g;
  if (a.kind === "pusher") {
    for (let s of [-1, 1]) {
      cyl(base, iron, 0.599 * s, 0, 0, 0.076, 0.721, "x");
      rod(base, iron, [0.271 * s, 0, 0], [0.138 * s, -0.232, 0], 0.065);
    }
    cyl(base, iron, 0, -0.232, 0, 0.062, 0.323, "x");
  } else
    cyl(base, iron, 0, 0, 0, a.drive ? 0.115 : 0.079, a.track - 0.21, "x", 16);
  if (a.drive) {
    ball(base, iron, 0, 0, 0, 0.239).scale.set(0.309, 0.236, 0.23);
    cyl(base, carbon, 0, 0, -0.131, 0.208, 0.142, "z", 20);
    cyl(base, steel, 0, 0.039, 0.185, 0.123, 0.208, "z", 20);
    for (let k = 0; k < 10; k++)
      cyl(
        base,
        steel,
        Math.cos((pi * k) / 5) * 0.18,
        Math.sin((pi * k) / 5) * 0.18,
        -0.214,
        0.016,
        0.031,
        "z",
        6,
      );
  }
  for (let s of [-1, 1]) {
    box(base, iron, s * 0.43, 0.021, 0, 0.193, 0.152, 0.271, 0.015);
    cyl(base, steel, s * 0.448, 0, 0.104, 0.041, 0.156, "x");
    if (a.limit) {
      cyl(base, iron, s * 0.711, -0.067, -0.246, 0.059, 0.135, "x");
    }
  }
  batch(base);
  mark(base, a.drive ? "drivetrain" : "suspension", a);
  let hardware = group(root),
    steering = group(root);
  if (a.limit) {
    const rack = group(g);
    cyl(rack, carbon, 0, -0.061, -0.287, 0.048, 0.238, "x");
    for (let s of [-1, 1])
      rod(rack, iron, [s * 0.509, 0, 0], [s * 0.509, -0.061, -0.286], 0.029);
    batch(rack);
    mark(rack, "steering", a);
  }
  for (let w of a.hubs) {
    const s = w.s;
    const knuckle = group(g, w.x, 0, 0),
      rotor = group(knuckle);
    w.model = knuckle;
    let casting = group(knuckle);
    cyl(casting, iron, -s * 0.241, 0, 0, 0.152, 0.149, "x", 16);
    cyl(casting, steel, -s * 0.235, 0, 0, 0.217, 0.061, "x", 24);
    box(casting, carbon, -s * 0.248, 0.039, -0.159, 0.114, 0.204, 0.094, 0.022);
    if (a.limit) {
      cyl(casting, steel, -s * 0.262, 0, 0, 0.064, 0.292, "y");
      rod(
        casting,
        iron,
        [-s * 0.253, 0, 0],
        [-s * 0.343, -0.061, -0.228],
        0.039,
      );
      ball(casting, steel, -s * 0.343, -0.061, -0.228, 0.047);
      let linkRod = link(steering, steel, 0.023),
        slave = link(steering, iron, 0.04);
      const pivot = new V(-s * 0.343, -0.061, -0.228);
      parts.push(() => {
        const end = pivot
          .clone()
          .applyQuaternion(knuckle.quaternion)
          .add(knuckle.position);
        const z = -0.287,
          dx = Math.sqrt(0.45 ** 2 - (end.z - z) ** 2);
        let mid = new V(end.x - s * dx, end.y, z);
        for (let k of [end, mid])
          k.applyQuaternion(g.quaternion).add(g.position);
        point(linkRod, mid, end);
        point(
          slave,
          mid,
          new V(0.062 * s, -0.061, z)
            .applyQuaternion(g.quaternion)
            .add(g.position),
        );
      });
    }
    batch(casting);
    mark(casting, a.limit ? "steering" : "rolling", a);
    for (let t of w.tyres) t.model = makeTyre(rotor, t, small);
    const x = s * 0.436,
      z = a.z0;
    const bracket = group(hardware);
    box(bracket, carbon, x, 0.783, z + 0.58, 0.128, 0.508, 0.179, 0.018);
    box(bracket, black, x, 0.55, z + 0.58, 0.141, 0.08, 0.157, 0.02);
    const pivot = cyl(hardware, bright, x, R, z + 0.58, 0.047, 0.165, "x");
    box(bracket, steel, x, 0.966, z - 0.146, 0.269, 0.05, 0.36);
    batch(bracket);
    let pivotArm = link(hardware, iron, 0.062);
    const spring = group(hardware);
    for (let j = 0; j < 3; j++)
      cyl(spring, black, 0, (j + 0.5) / 3, 0, 0.125, 0.323, "y", 16, 1.022);
    for (let j = 0; j < 4; j++)
      cyl(
        spring,
        j === 0 || j === 3 ? steel : carbon,
        0,
        j / 3,
        0,
        0.116,
        0.068,
      );
    batch(spring);
    const piston = shock(
      hardware,
      a.liftable ? orange : yellow,
      0.046,
      0.291,
      2,
    );
    const lift = a.liftable
      ? shock(hardware, mat(0x16768b), 0.058, 0.247, 2)
      : null;
    const pipe = link(hardware, black, 0.012);
    parts.push((f) => {
      knuckle.rotation.y = mix(w.prevDelta, w.delta, f);
      rotor.rotation.x = w.spin - (1 - f) * dt * w.omega;
      const at = (x, y, z) =>
        new V(x, y, z).applyQuaternion(g.quaternion).add(g.position);
      const bottom = at(x, 0, 0);
      // Each rigid radius link terminates in a pin constrained to the upper guide.
      pivot.position.z =
        bottom.z +
        Math.sqrt(0.58 ** 2 - (bottom.y - R) ** 2 - (bottom.x - x) ** 2);
      point(pivotArm, pivot.position, bottom);
      const lo = at(x, 0.079, -0.111),
        hi = new V(x, 0.954, z - 0.111);
      spring.position.copy(lo);
      spring.quaternion.setFromUnitVectors(
        axis,
        hi.clone().sub(lo).normalize(),
      );
      spring.scale.y = maxLen(lo.distanceTo(hi));
      piston(new V(s * 0.533, 1.044, z - 0.416), at(s * 0.542, 0, -0.06));
      if (lift)
        lift(new V(s * 0.385, 0.963, z + 0.434), at(s * 0.372, 0.014, 0.064));
      point(
        pipe,
        new V(s * 0.313, 0.929, z + 0.13),
        at(s * 0.45, 0.094, 0.193),
      );
    });
  }
  mark(hardware, "suspension", a);
  mark(steering, "steering", a);
  return (f) => {
    g.position.set(0, R + mix(a.prevY, a.y, f), mix(a.prevZ, a.z, f));
    g.rotation.z = mix(a.prevRoll, a.roll, f);
    for (const func of parts) func(f);
  };
}
const maxLen = (n) => Math.max(0.035, n);
const wire = new T.MeshBasicMaterial({ color: 0xafe6ed, wireframe: true });
const focus = {
  steering: mat(0xffbd16, 0.39, 0.4),
  suspension: mat(0xffb311, 0.35, 0.42),
  drivetrain: mat(0xff9718, 0.42, 0.38),
};
const ghost = new Map();
function translucent(m) {
  if (!ghost.has(m)) {
    let semi = m.clone();
    semi.transparent = true;
    semi.opacity = 0.152;
    semi.depthWrite = false;
    ghost.set(m, semi);
  }
  return ghost.get(m);
}
export class Model {
  constructor(scene, sim, low) {
    this.root = group(scene);
    this.list = [];
    this.ticks = [];
    const c = sim.c;
    for (let b of sim.bodies) {
      const root = (b.model = group(this.root));
      const ladder = group(root);
      frame(ladder, b, c);
      mark(ladder, "frame");
      if (!b.trailer) {
        mark(cab(root, c), "body");
      }
      if (b.trailer || c.id !== 2) {
        const lamps = group(root);
        for (let side of [-1, 1]) {
          const stop = new T.MeshStandardMaterial({
            color: 0x991909,
            emissive: 0xff2100,
            emissiveIntensity: 0,
          });
          const reverse = new T.MeshStandardMaterial({
            color: 0xb9bfc7,
            emissive: 0xffffff,
            emissiveIntensity: 0,
          });
          stop.userData.temp = reverse.userData.temp = true;
          box(
            lamps,
            stop,
            side * 0.935,
            0.89,
            b.zmin - 0.131,
            0.129,
            0.14,
            0.018,
            0.008,
          );
          box(
            lamps,
            reverse,
            side * 0.786,
            0.89,
            b.zmin - 0.131,
            0.129,
            0.138,
            0.018,
            0.008,
          );
          this.ticks.push(() => {
            stop.emissiveIntensity = sim.brake > 0.03 || sim.park ? 1.38 : 0.06;
            reverse.emissiveIntensity = sim.gear < 0 ? 1.4 : 0;
          });
        }
        mark(lamps, "frame");
      }
      if (c.id === 1 || b.trailer) {
        const body = cargo(root, c);
        mark(body, "body");
        if (!b.trailer) {
          const cradle = group(root);
          for (let s of [-1, 1]) {
            const z = c.rear + 0.366;
            box(
              cradle,
              s > 0 ? iron : carbon,
              s * 0.43,
              1.315,
              z + 3.26,
              0.176,
              0.238,
              6.63,
              0.025,
            );
            box(cradle, iron, s * 0.586, 1.356, z, 0.164, 0.327, 0.263, 0.035);
            cyl(cradle, carbon, s * 0.592, 1.492, z, 0.145, 0.207, "x");
            cyl(cradle, bright, s * 0.741, 1.492, z, 0.065, 0.056, "x");
          }
          box(
            cradle,
            iron,
            0,
            1.107,
            c.rear + 0.366 + 4.6,
            0.852,
            0.136,
            0.202,
          );
          batch(cradle);
          mark(cradle, "frame");
          const hoist = group(root);
          const ram = shock(hoist, yellow, 0.109, 0.534, 5);
          const z = c.rear + 0.366;
          // Trunnion under the front third of the bed and concentric telescopic stages.
          this.ticks.push(() => {
            body.rotation.x = -sim.tip * 36 * rad;
            ram(
              new V(0, 1.105, z + 4.6),
              new V(0, -0.038, 4.18)
                .applyQuaternion(body.quaternion)
                .add(body.position),
            );
          });
          mark(hoist, "suspension");
        }
      }
      for (let a of b.axles) this.ticks.push(beam(root, a, low));
      if (!b.trailer) {
        const [a, d] = b.axles.filter((a) => a.drive);
        const shaftEnd = (a, offset) => () =>
          a.model.position.clone().add(new V(0, 0.047, offset));
        const diff = shaftEnd(a, 0.27);
        if (c.id === 2)
          this.ticks.push(
            driveline(root, () => new V(0, 0.887, c.front - 1.22), diff, sim),
          );
        else {
          let hanger = () => new V(0, 0.886, 3.087);
          box(root, carbon, 0, 0.962, 3.087, 0.28, 0.174, 0.185);
          this.ticks.push(
            driveline(root, () => new V(0, 0.887, c.front - 1.22), hanger, sim),
            driveline(root, hanger, diff, sim),
          );
        }
        this.ticks.push(
          driveline(root, shaftEnd(a, -0.196), shaftEnd(d, 0.27), sim),
        );
      }
    }
    if (c.id === 2) {
      const [b, t] = sim.bodies;
      // Rigid service connectors remain in place when the cab and bed are hidden.
      for (let [body, z] of [
        [b, c.front - 1.045],
        [t, 1.13],
      ]) {
        let junction = group(body.model);
        box(
          junction,
          iron,
          0,
          body === b ? 1.54 : 1.849,
          z,
          0.055,
          body === b ? 0.906 : 0.44,
          0.068,
        );
        box(
          junction,
          black,
          0,
          body === b ? 1.94 : 2.04,
          z,
          0.436,
          0.156,
          0.093,
          0.02,
        );
        for (let s of [-1, 0, 1])
          cyl(
            junction,
            bright,
            s * 0.146,
            body === b ? 1.94 : 2.04,
            z,
            0.044,
            0.138,
            "z",
          );
        batch(junction);
        mark(junction, "frame");
      }
      for (let i = 0; i < 3; i++) {
        const segments = Array.from({ length: 12 }, () =>
          link(this.root, [red, yellow, black][i], 0.017),
        );
        this.ticks.push(() => {
          const x = (i - 1) * 0.146,
            p = b.model.localToWorld(new V(x, 1.94, c.front - 1.02)),
            q = t.model.localToWorld(new V(x, 2.04, 1.141));
          const mid = p.clone().lerp(q, 0.5);
          mid.y -= 0.4;
          const path = new T.QuadraticBezierCurve3(p, mid, q);
          segments.forEach((o, j) =>
            point(o, path.getPoint(j / 12), path.getPoint((j + 1) / 12)),
          );
        });
      }
    }
    this.root.traverse((o) => {
      if (o.isMesh) {
        o.userData.base = o.material;
        this.list.push(o);
      }
    });
    // Submit shared mesh geometry once per material and mechanism. The source
    // objects remain as individual picking targets in their own collision layer.
    this.instances = [];
    const clusters = new Map();
    for (let o of this.list) {
      if (!o.geometry.userData.reuse) continue;
      let key = [o.geometry.uuid, o.material.uuid, o.userData.system].join("/");
      if (!clusters.has(key)) clusters.set(key, []);
      clusters.get(key).push(o);
    }
    for (let meshes of clusters.values()) {
      if (meshes.length < 3) continue;
      const head = meshes[0];
      let batch = new T.InstancedMesh(
        head.geometry,
        head.material,
        meshes.length,
      );
      batch.frustumCulled = false;
      batch.receiveShadow = true;
      batch.castShadow = true;
      batch.instanceMatrix.setUsage(T.DynamicDrawUsage);
      for (let o of meshes) o.layers.set(1);
      this.root.add(batch);
      this.instances.push({ batch, meshes });
    }
    this.sim = sim;
    this.update(1);
  }
  update(f) {
    for (let b of this.sim.bodies) {
      let o = b.model;
      o.quaternion.slerpQuaternions(b.oldQ, b.q, f);
      o.position
        .lerpVectors(b.oldP, b.p, f)
        .sub(b.cg.clone().applyQuaternion(o.quaternion));
    }
    this.ticks.forEach((func) => func(f));
    this.root.updateMatrixWorld(true);
    for (let { batch, meshes } of this.instances) {
      for (let i = 0; i < meshes.length; i++)
        batch.setMatrixAt(i, meshes[i].matrixWorld);
      batch.instanceMatrix.needsUpdate = true;
      batch.material = meshes[0].material;
      batch.visible = meshes[0].visible;
      batch.castShadow = meshes[0].castShadow;
    }
  }
  mode(which) {
    for (let m of this.list) {
      const { base, system } = m.userData;
      const body = system === "body",
        hide = [
          "chassis",
          "suspension",
          "drivetrain",
          "steering",
          "physics",
        ].includes(which);
      m.visible = !(body && hide) && !(base.map && which === "wireframe");
      m.material =
        which === "wireframe"
          ? wire
          : which === "transparent" && body
            ? translucent(base)
            : which === system &&
                focus[which] &&
                !base.map &&
                (!m.userData.component?.w || base.color.getHex() === 0x1b1c1e)
              ? focus[which]
              : base;
      m.castShadow = !m.material.transparent && which !== "wireframe";
    }
  }
  destroy() {
    for (let o of this.instances) o.batch.dispose();
    dispose(this.root);
  }
}
