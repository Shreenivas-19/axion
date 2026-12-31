import { Vector3 as V, Quaternion, Euler } from "three";
import {
  dt,
  configs,
  R,
  rad,
  surfaces,
  defaults,
  lanes,
  ramp,
  smooth,
  clamp,
  height,
  surface,
} from "./config.js";
const { abs, min, max, sign, sin, cos, atan2, asin } = Math;
const unit = [new V(1, 0, 0), new V(0, 1, 0), new V(0, 0, 1)],
  g = 9.81;
const zero = () => new V();
const angle = (a) => atan2(sin(a), cos(a));
function torqueCurve(c, rpm) {
  for (let i = 1; i < c.curve.length; i++) {
    const [a, t] = c.curve[i - 1],
      [b, u] = c.curve[i];
    if (rpm <= b) return c.torque * (t + ((u - t) * (rpm - a)) / (b - a));
  }
  return 0;
}
function makeAxle(spec, b) {
  const a = {
    ...spec,
    b,
    lift: 0,
    target: 0,
    roll: 0,
    y: 0,
    z0: spec.z,
    prevY: 0,
    prevRoll: 0,
    prevZ: spec.z,
  };
  a.hubs = spec.hubs.map((h) => {
    let w = {
      ...h,
      a,
      omega: 0,
      spin: 0,
      delta: 0,
      prevDelta: 0,
      abs: 1,
      slip: 0,
      vx: 0,
      side: 0,
      F: 0,
      braking: 0,
      drive: 0,
      j: spec.dual ? 43 : 21,
      travel: 0,
      compression: 0,
      last: null,
    };
    w.tyres = h.tyres.map((t) => ({
      ...t,
      w,
      p: zero(),
      n: zero(),
      F: 0,
      slip: 0,
      lat: 0,
      mu: 0.85,
      material: "Dry",
      fx: 0,
      fy: 0,
      tx: zero(),
      ty: zero(),
      vx: 0,
      vy: 0,
    }));
    return w;
  });
  return a;
}
// World angular velocities, diagonal principal inertia in body coordinates.
class Body {
  constructor(sim, trailer = false) {
    const c = sim.c;
    this.trailer = trailer;
    this.axles = c.axles
      .filter((a) => a.trailer === trailer)
      .map((a) => makeAxle(a, this));
    this.zmax = trailer ? 1.13 : c.nose;
    this.zmin = trailer ? c.tail : c.rear;
    this.length = this.zmax - this.zmin;
    this.empty =
      (trailer ? c.trailerBody : c.masses.reduce((a, b) => a + b, 0)) +
      this.axles.reduce((n, a) => n + a.mass + a.hubs[0].tyres.length * 142, 0);
    this.q = new Quaternion();
    this.oldQ = new Quaternion();
    this.v = zero();
    this.p = zero();
    this.oldP = zero();
    this.w = zero();
    this.acc = zero();
    this.moment = zero();
    this.inertia = zero();
    this.u = unit.map((e) => e.clone());
    this.rot = new Euler(0, 0, 0, "YXZ");
    this.hull = [];
    for (let z = this.zmin; z < this.zmax; z += 0.48)
      for (let s of [-1, 1]) {
        let tractor = trailer && z > -2.45;
        this.hull.push([s * 0.42, tractor ? 1.67 : 0.91, z]);
      }
    for (let s of [-1, 1]) {
      if (!trailer) {
        this.hull.push(
          [s * 1.05, 0.43, c.nose],
          [s * 1.12, 0.48, c.front + 0.94],
        );
        this.hull.push([s * 0.95, 0.48, c.front - (c.id === 2 ? 1.24 : 2.97)]);
      }
      if (trailer) this.hull.push([s * 0.89, 0.53, -3.02]);
      if (trailer || c.id !== 2) this.hull.push([s * 1.02, 0.48, this.zmin]);
    }
  }
  mass(sim) {
    const c = sim.c,
      isTractor = c.id === 2 && !this.trailer;
    const cargo = isTractor ? 0 : sim.payload * c.capacity;
    let mean = this.axles.reduce((v, a) => v + a.z0, 0) / this.axles.length;
    const z0 = this.trailer ? -4.7 : mean + (isTractor ? 0.33 : 0.45);
    this.m = this.empty + cargo;
    let z = (this.empty * z0 + cargo * c.cargoZ) / this.m;
    let y =
      (this.empty * (this.trailer ? 1.67 : 1.23) +
        cargo * (c.id === 0 ? 1.8 : 2.44)) /
      this.m;
    if (this.cg)
      this.p
        .addScaledVector(this.u[1], y - this.cg.y)
        .addScaledVector(this.u[2], z - this.cg.z);
    this.cg = new V(0, y, z);
    this.inertia
      .set(
        0.094 * this.length ** 2 + 0.4,
        0.094 * this.length ** 2 + 0.56,
        1.19 + 0.21 * y,
      )
      .multiplyScalar(this.m);
    this.inertia.set(
      1 / this.inertia.x,
      1 / this.inertia.y,
      1 / this.inertia.z,
    );
    const hitchLoad =
      c.id === 2
        ? (this.trailer ? -1 : 1) * sim.bodies[1].empty * (1 - 4.7 / 7.44)
        : 0;
    const total = this.empty + hitchLoad,
      eq = (this.empty * z0) / total;
    const moment = this.axles.reduce((sum, a) => sum + (a.z0 - mean) ** 2, 0);
    for (let a of this.axles)
      a.base =
        total *
        g *
        0.5 *
        (1 / this.axles.length + ((a.z0 - mean) * (eq - mean)) / moment);
  }
  transform() {
    this.rot.setFromQuaternion(this.q);
    for (let i = 0; i < 3; i++) this.u[i].copy(unit[i]).applyQuaternion(this.q);
  }
  point(x, y, z) {
    return new V(x, y - this.cg.y, z - this.cg.z)
      .applyQuaternion(this.q)
      .add(this.p);
  }
  velocity(p) {
    return p.clone().sub(this.p).cross(this.w).negate().add(this.v);
  }
  inverse(v) {
    const r = zero();
    for (let i = 0; i < 3; i++)
      r.addScaledVector(
        this.u[i],
        this.u[i].dot(v) * this.inertia.getComponent(i),
      );
    return r;
  }
  force(p, f) {
    this.acc.add(f);
    this.moment.add(p.clone().sub(this.p).cross(f));
  }
  impulse(r, j) {
    this.v.addScaledVector(j, 1 / this.m);
    this.w.add(this.inverse(r.clone().cross(j)));
  }
  mobility(r, n) {
    const arm = r.clone().cross(n);
    return 1 / this.m + this.inverse(arm).dot(arm);
  }
  updateVelocity() {
    this.v.addScaledVector(this.acc, dt / this.m);
    this.v.y -= g * dt;
    this.w.addScaledVector(this.inverse(this.moment), dt);
    this.w.multiplyScalar(0.9993).clampLength(0, 2.8);
    this.v.clampLength(0, 44);
    this.acc.set(0, 0, 0);
    this.moment.set(0, 0, 0);
  }
  integrate() {
    this.p.addScaledVector(this.v, dt);
    const w = this.w.length();
    if (w > 1e-9)
      this.q
        .premultiply(
          new Quaternion().setFromAxisAngle(
            this.w.clone().divideScalar(w),
            w * dt,
          ),
        )
        .normalize();
    this.transform();
  }
}
// The coupling solves equal point velocities, including each attachment's lever arm.
// Joint stops use angular impulses. A small residual position projection removes creep.
function hitch(sim) {
  const [a, b] = sim.bodies,
    h = sim.c.hitch;
  const x = a.point(0, h, 0),
    y = b.point(0, h, 0),
    e = x.clone().sub(y);
  const r = x.clone().sub(a.p),
    s = y.clone().sub(b.p);
  const mass = unit.map((n) => 1 / (a.mobility(r, n) + b.mobility(s, n)));
  const angles = [
    [-a.rot.x + b.rot.x, 0.17],
    [angle(a.rot.y - b.rot.y), 1.21],
    [angle(a.rot.z - b.rot.z), 0.083],
  ];
  let vertical = 0;
  for (let j = 0; j < 6; j++) {
    for (let k of [1, 0, 2]) {
      const n = unit[k],
        error =
          a.velocity(x).sub(b.velocity(y)).dot(n) + (e.dot(n) * 0.23) / dt;
      const f = clamp(-error * mass[k], -15000, 15000);
      a.impulse(r, n.clone().multiplyScalar(f));
      b.impulse(s, n.clone().multiplyScalar(-f));
      if (k === 1) vertical -= f;
    }
    for (let k = 0; k < 3; k++) {
      const n = k === 1 ? unit[1] : b.u[k];
      let [value, limit] = angles[k];
      if (!k) value *= -1;
      let v = a.w.dot(n) - b.w.dot(n),
        d = value + v * dt,
        over = d - clamp(d, -limit, limit);
      if (!over) continue;
      const jn =
        -((over * 0.62) / dt) / (a.inverse(n).dot(n) + b.inverse(n).dot(n));
      a.w.addScaledVector(a.inverse(n), jn);
      b.w.addScaledVector(b.inverse(n), -jn);
    }
  }
  sim.pinForce = vertical / dt;
}
const contactOffsets = [
  0, 0.116, -0.116, 0.226, -0.226, 0.335, -0.335, 0.436, -0.436,
].map((x) => [x, Math.sqrt(R * R - x * x)]);
function footprint(t, p, forward, o) {
  // Lower envelope of the rolling circumference against the shared road profile.
  let top = -1,
    x = p.x,
    z = p.z;
  for (const [off, y] of contactOffsets) {
    let xx = p.x + forward.x * off,
      zz = p.z + forward.z * off;
    let val = height(xx, zz, o) + y;
    if (val > top) {
      top = val;
      x = xx;
      z = zz;
    }
  }
  t.p.set(x, height(x, z, o), z);
  let d = 0.045;
  t.n
    .set(
      height(x - d, z, o) - height(x + d, z, o),
      2 * d,
      height(x, z - d, o) - height(x, z + d, o),
    )
    .normalize();
  t.material = surface(x, z, o);
  t.mu = surfaces[t.material][0] * o.friction;
  t.top = top;
  return top;
}
function solveBeam(a, sim, project = false) {
  const b = a.b,
    o = sim.road,
    [X, U, Z] = b.u;
  const neutral = b.point(0, R, a.z0);
  const rise = U.y;
  const ride = (sim.ride - 5) * 0.011;
  const low = -a.down,
    high = a.up,
    lift = smooth(a.lift),
    lock = lift * 0.239;
  if (!project) {
    a.prevY = a.y;
    a.prevRoll = a.roll;
    a.prevZ = a.z;
  }
  let def = [];
  for (let w of a.hubs) {
    if (!project) w.prevDelta = w.delta;
    // Individual Ackermann angles around the midpoint of the drive tandem.
    const assist = a.liftable
      ? sim.aux
        ? (1 - smooth(a.lift * 1.45)) *
          (1 - 0.38 * smooth(abs(sim.speed) / 14)) *
          (sim.gear < 0 ? 0.88 : 1)
        : 0
      : 1;
    if (!project)
      w.delta = ramp(
        w.delta,
        clamp(
          atan2(a.z * sim.curvature, 1 - w.x * sim.curvature) * assist,
          -a.limit,
          a.limit,
        ),
        dt * 1.45,
      );
    const dir = Z.clone()
      .multiplyScalar(cos(w.delta))
      .addScaledVector(X, sin(w.delta));
    dir.y = 0;
    dir.normalize();
    let required = -Infinity;
    for (let t of w.tyres) {
      const off = w.x + t.offset;
      const p = neutral
        .clone()
        .addScaledVector(X, off * cos(a.roll))
        .addScaledVector(Z, a.z - a.z0);
      const need =
        (footprint(t, p, dir, o) - p.y) / max(0.6, rise) -
        t.offset * sin(a.roll);
      t.need = need;
      required = max(required, need);
    }
    w.required = required;
    const rest = max(low, -a.base / a.k - ride) * (1 - lift) + lock;
    if (!project) w.before = w.travel;
    const free = ramp(w.before, rest, dt * (a.lift > 0.02 ? 0.58 : 1.7));
    // Unilateral contact. Droop follows a damped return, upward contact has priority.
    const q = clamp(max(required, free), low, high);
    def.push(q);
  }
  a.y = (def[0] + def[1]) / 2;
  a.roll = asin(clamp((def[0] - def[1]) / a.track, -0.31, 0.31));
  // Trailing link arc, guided at its centre with a spherical truck-side joint.
  a.z = a.z0 + 0.58 - Math.sqrt(0.58 ** 2 - a.y * a.y);
  for (let i = 0; i < 2; i++) {
    const w = a.hubs[i];
    w.travel = def[i];
    w.compression = w.travel + ride;
    const speed = w.last === null ? 0 : (w.travel - w.before) / dt;
    w.last = w.travel;
    const over = max(w.required - high, 0);
    const touching = w.required >= w.travel - 0.0001;
    const bump = max(0, w.travel - (high - 0.052));
    const preload = a.base + a.k * w.compression;
    const support =
      preload * (1 - lift) ** 3 +
      a.damping * clamp(speed, -1.6, 2.9) * (1 - lift) +
      bump * bump * 8500000;
    w.F = touching ? clamp(support + over * 1750000, 0, 280000) : 0;
    w.touch = touching;
  }
}
function applyTyres(sim, w) {
  const a = w.a,
    b = a.b,
    [X, U, Z] = b.u,
    d = w.delta;
  const F = w.F;
  const brake = max(
    sim.brake * w.abs,
    sim.park && (a.drive || a.trailer) ? 1 : 0,
  );
  let brakeTorque = a.brake * brake + (w.selective || 0);
  const drive = w.drive;
  const inertia = w.j;
  const free = w.omega + ((drive - 0.42 * w.omega) * dt) / inertia;
  let total = 0,
    slip = 0,
    lat = 0,
    vx = 0,
    traction = 0,
    stiff = 0,
    target = 0;
  for (let t of w.tyres) {
    t.share = max(0, 1 - (w.required - t.need) / 0.036);
    total += t.share;
  }
  for (let t of w.tyres) {
    t.F = F * (t.share / total);
    const vel = b.velocity(t.p);
    t.tx
      .copy(Z)
      .multiplyScalar(cos(d))
      .addScaledVector(X, sin(d))
      .addScaledVector(U, sin(a.roll) * sin(d));
    t.tx.addScaledVector(t.n, -t.tx.dot(t.n)).normalize();
    t.ty.crossVectors(t.n, t.tx).normalize();
    t.vx = vel.dot(t.tx);
    t.vy = vel.dot(t.ty);
    const C = (t.F * 9) / max(abs(t.vx), 1.15);
    stiff += C;
    target += C * t.vx;
    vx += (t.vx * t.share) / total;
  }
  // Backward slip solve for one shared hub. Saturate each patch separately.
  const den = inertia / dt + R * R * stiff;
  const trial = (free * inertia) / dt + target * R;
  const implicit = (sign(trial) * max(0, abs(trial) - brakeTorque)) / den;
  for (let t of w.tyres) {
    const K = t.F / max(abs(t.vx), 1.15),
      limit = t.mu * t.F;
    t.fx = K * 9 * (R * implicit - t.vx);
    t.fy = -K * 5.6 * t.vy;
    const scale = min(1, limit / max(0.00001, Math.hypot(t.fx, t.fy)));
    t.fx *= scale;
    t.fy *= scale;
    traction += t.fx;
    const resistance = -t.F * 0.011 * clamp(t.vx / 0.28, -1, 1);
    if (t.F)
      b.force(
        t.p,
        t.n
          .clone()
          .multiplyScalar(t.F)
          .addScaledVector(t.tx, t.fx + resistance)
          .addScaledVector(t.ty, t.fy),
      );
  }
  const before = free - (traction * R * dt) / inertia;
  w.braking = min(brakeTorque, (abs(before) * inertia) / dt);
  w.omega = clamp(
    sign(before) * max(0, abs(before) - (brakeTorque * dt) / inertia),
    -115,
    115,
  );
  w.vx = vx;
  for (let t of w.tyres) {
    t.slip = (w.omega * R - t.vx) / max(1.15, abs(t.vx), abs(w.omega * R));
    t.lat = atan2(t.vy, max(0.45, abs(t.vx)));
    slip += (t.slip * t.share) / total;
    lat += (t.lat * t.share) / total;
  }
  w.slip = slip;
  w.side = lat;
  w.abs =
    sim.abs && abs(vx) > 1 && sim.brake > 0.01
      ? ramp(
          w.abs,
          slip * sign(vx) < -0.16 ? 0.025 : 1,
          dt * (slip * sign(vx) < -0.16 ? 32 : 3.5),
        )
      : 1;
  w.spin = (w.spin + w.omega * dt) % (2 * Math.PI);
}
function powertrain(sim) {
  let { powered, c, gear, throttle } = sim;
  let avg = powered.reduce((v, w) => v + w.omega, 0) / 4;
  let ratio =
    (gear > 0 ? c.ratios[gear - 1] : gear < 0 ? c.reverse : 0) * c.final;
  let engine = (abs(avg * ratio) * 30) / Math.PI;
  sim.rpm = ramp(
    sim.rpm,
    clamp(
      max(engine, c.idle + (ratio ? 410 : 1680) * throttle),
      c.idle,
      c.maxrpm + 100,
    ),
    dt * 4800,
  );
  sim.shift = max(0, sim.shift - dt);
  if (sim.auto && gear > 0 && !sim.shift) {
    if (engine > 1940 && gear < c.ratios.length && sim.maxSlip < 0.22) {
      sim.gear++;
      sim.shift = 0.53;
    } else if (engine < 930 && gear > 1) {
      sim.gear--;
      sim.shift = 0.53;
    }
  }
  let worst = 0;
  sim.worst = null;
  sim.maxSlip = 0;
  for (let w of powered) {
    if (abs(w.slip) > sim.maxSlip) {
      sim.maxSlip = abs(w.slip);
      sim.worst = w;
    }
    worst += max(0, w.slip * sign(ratio)) * 0.25;
  }
  sim.cut = ramp(
    sim.cut,
    sim.tcs && throttle > 0.02 && worst > 0.108 ? 0.995 : 0,
    dt * (worst > 0.108 ? 9.2 : 1.05),
  );
  let coupled = ratio && abs(engine) > 640;
  let drag =
    sim.engine && throttle < 0.03 && coupled ? 310 * sign(avg * ratio) : 0;
  sim.torque =
    torqueCurve(c, Math.max(sim.rpm, engine)) *
      throttle *
      (1 - sim.cut) *
      (sim.shift > 0.26 ? 0.12 : 1) -
    drag;
  const out = (sim.torque * ratio * 0.91) / 4;
  sim.cross = ramp(sim.cross, Number(sim.lock), dt * 2.25);
  sim.long = ramp(sim.long, Number(sim.inter), dt * 2.25);
  const [a, b, d, e] = powered;
  let bias =
    clamp(
      (d.omega + e.omega - a.omega - b.omega) * 0.25 * 2010,
      -23000,
      23000,
    ) * sim.long;
  for (let i = 0; i < 4; i++) {
    const w = powered[i],
      pair = powered[i ^ 1];
    let cross = clamp((pair.omega - w.omega) * 1910, -23000, 23000) * sim.cross;
    w.drive = out + cross + (i < 2 ? bias : -bias);
    // Individual brake intervention unloads the differential on a spinning side.
    let excess = max(0, (w.omega - pair.omega) * sign(ratio) - 0.32);
    w.selective =
      sim.tcs && throttle > 0.03 && w.slip * sign(ratio) > 0.07
        ? min(8400, 1550 * excess)
        : 0;
  }
  sim.shaft = (sim.shaft + avg * dt * c.final) % (2 * Math.PI);
}
function bodyContact(b, sim) {
  for (const [x, y, z] of b.hull) {
    const pt = b.point(x, y, z),
      h = height(pt.x, pt.z, sim.road);
    if (pt.y < h) {
      const vel = b.velocity(pt);
      const normal = clamp(
        (h - pt.y) * b.m * 160 - vel.y * b.m * 3,
        0,
        b.m * 16,
      );
      b.force(
        pt,
        new V(
          -clamp(vel.x, -0.4, 0.4),
          1,
          -clamp(vel.z, -0.4, 0.4),
        ).multiplyScalar(normal),
      );
      sim.scrape = true;
    }
  }
}
export class Simulation {
  constructor(id = 0, lane = 0, road = { ...defaults }) {
    this.c = configs[id];
    this.lane = lane;
    this.road = road;
    Object.assign(this, {
      payload: 0,
      ride: 5,
      tcs: true,
      abs: true,
      park: false,
      aux: true,
      engine: true,
      auto: true,
      lock: false,
      inter: false,
    });
    this.reset();
  }
  mass() {
    for (const b of this.bodies) b.mass(this);
    this.massKg = this.bodies.reduce((n, b) => n + b.m, 0);
  }
  reset() {
    Object.assign(this, {
      time: 0,
      gear: 1,
      rpm: this.c.idle,
      shaft: 0,
      tip: 0,
      tipTarget: 0,
      shift: 0,
      cut: 0,
      torque: 0,
      long: 0,
      cross: 0,
      throttle: 0,
      brake: 0,
      steer: 0,
      steering: 0,
      speed: 0,
      curvature: 0,
      maxSlip: 0,
      park: false,
      stop: "",
      pinForce: 0,
      turn: 0,
      scrape: false,
    });
    this.bodies = [new Body(this)];
    if (this.c.id === 2) this.bodies.push(new Body(this, true));
    this.main = this.bodies[0];
    this.mass();
    this.axles = this.bodies.flatMap((b) => b.axles);
    this.hubs = this.axles.flatMap((a) => a.hubs);
    this.tyres = this.hubs.flatMap((w) => w.tyres);
    this.powered = this.hubs.filter((w) => w.a.drive);
    const site = lanes[this.lane];
    for (let b of this.bodies) {
      b.p.set(site.x, b.cg.y, site.start - this.c.front + b.cg.z);
      b.oldP.copy(b.p);
    }
    for (let i = 0; i < (this.payload || this.ride !== 5 ? 270 : 30); i++)
      this.step();
    for (let b of this.bodies) {
      b.v.set(0, 0, 0);
      b.w.set(0, 0, 0);
      b.oldP.copy(b.p);
      b.oldQ.copy(b.q);
    }
    for (let w of this.hubs) {
      w.spin = w.omega = w.vx = w.slip = 0;
    }
    this.time = this.shaft = this.speed = this.turn = 0;
  }
  changeGear(n) {
    if (this.tip > 0.001 || this.tipTarget) return false;
    if (n * this.speed < -0.34 || (n * this.gear < 0 && abs(this.speed) > 0.34))
      return false;
    this.gear = n;
    this.shift = 0.2;
    return true;
  }
  step() {
    if (this.stop) return;
    let b = this.main;
    this.speed = b.v.dot(b.u[2]);
    this.steering = ramp(this.steering, this.steer, dt * 1.6);
    const speed = abs(this.speed);
    this.curvature =
      (-this.steering * Math.tan(31 * rad)) /
      (this.c.front * (1 + 0.005 * speed * speed));
    this.tip = ramp(this.tip, this.tipTarget, dt * 0.128);
    if (this.tip || this.tipTarget) {
      this.park = true;
      this.throttle = 0;
      this.gear = 0;
    }
    for (let body of this.bodies) {
      body.oldP.copy(body.p);
      body.oldQ.copy(body.q);
    }
    powertrain(this);
    for (let a of this.axles) {
      if (a.liftable) a.lift = ramp(a.lift, a.target, 0.51 * dt);
      solveBeam(a, this);
    }
    // Limit unilateral jounce at hard stops. Re-evaluate affected contacts rather
    // than deforming the tyre or passing the wheel through the road. Apply a common
    // translation at the hitch to preserve the closed kinematic chain.
    this.correction = 0;
    for (let pass = 0; pass < 3; pass++) {
      let excess = 0;
      for (let w of this.hubs)
        excess = max(excess, (w.required - w.travel) * w.a.b.u[1].y);
      if (excess < 0.0008) break;
      for (let body of this.bodies) body.p.y += excess;
      this.correction += excess;
      for (let a of this.axles) solveBeam(a, this, true);
    }
    // Cross-connected tandem air springs share a fraction of the support difference.
    for (let i = 0; i < 2; i++) {
      let w = this.powered[i],
        v = this.powered[i + 2];
      if (w.F > 0 && v.F > 0) {
        let f = (v.F - w.F) * 0.115;
        w.F += f;
        v.F -= f;
      }
    }
    for (let w of this.hubs) applyTyres(this, w);
    this.scrape = false;
    for (let body of this.bodies) {
      bodyContact(body, this);
      body.updateVelocity();
    }
    if (this.c.id === 2) hitch(this);
    for (let body of this.bodies) body.integrate();
    if (this.c.id === 2) {
      const h = this.c.hitch,
        t = this.bodies[1],
        diff = b.point(0, h, 0).sub(t.point(0, h, 0));
      b.p.addScaledVector(diff, -t.m / this.massKg);
      t.p.addScaledVector(diff, b.m / this.massKg);
      this.turn = angle(b.rot.y - t.rot.y);
    }
    this.speed = b.v.dot(b.u[2]);
    this.time += dt;
    for (let body of this.bodies) {
      if (!Number.isFinite(body.p.lengthSq() + body.q.w + this.rpm))
        this.stop = "Invalid dynamics state";
      else if (
        abs(body.rot.z) > 0.64 ||
        abs(body.rot.x) > 0.73 ||
        body.p.y < -0.2
      )
        this.stop = "Safety limit · body attitude";
      else if (
        body.hull.some(([x, y, z]) => {
          const p = body.point(x, y, z);
          return abs(p.x) > 107 || abs(p.z) > 100;
        })
      )
        this.stop = "End of test area";
    }
  }
}
