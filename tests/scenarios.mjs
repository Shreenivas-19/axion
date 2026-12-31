import { Simulation } from "../src/dynamics.js";
import { R, dt, rad, clamp, lanes } from "../src/config.js";
import { writeFileSync, mkdirSync } from "node:fs";
import assert from "node:assert/strict";
const results = [];
let ticks = 0,
  scenario = "";
function record(s, label, data = {}) {
  assert.equal(s.stop, "", label);
  results.push({
    tyres: s.c.n,
    run: label,
    t_s: s.time,
    kmh: s.speed * 3.6,
    ...data,
  });
}
function advance(s, n, work) {
  for (let k = 0; k < n; k++) {
    work?.(k);
    s.step();
    ticks++;
    assert.ok(!s.stop, scenario + " " + s.stop);
    for (let b of s.bodies) {
      assert.ok(
        Number.isFinite(b.p.lengthSq() + b.w.lengthSq() + b.v.lengthSq()) &&
          Math.abs(b.q.length() - 1) < 1e-7,
      );
    }
    if (s.c.id === 2) {
      let [a, b] = s.bodies.map((x) => x.point(0, s.c.hitch, 0));
      assert.ok(a.distanceTo(b) < 0.00001 && Math.abs(s.turn) < 1.25);
    }
    for (let t of s.tyres) {
      assert.ok(
        Number.isFinite(
          t.F + t.fx + t.fy + t.slip + t.w.omega + t.w.spin + t.w.travel,
        ),
      );
      assert.ok(t.F >= 0 && t.F <= 280000 && Math.abs(t.w.omega) <= 115);
      if (!t.F) assert.ok(!t.fx && !t.fy);
    }
  }
}
function lane(id, n, right = false, heavy = false) {
  let s = new Simulation(id, n);
  scenario =
    lanes[n].name +
    " " +
    s.c.n +
    (right ? " right" : "") +
    (heavy ? " 80% load" : "");
  if (right) s.road.side = "Right";
  if (heavy) {
    Object.assign(s.road, {
      rise: 0.48,
      run: 2,
      bump: 0.3,
      bank: 18,
      depth: 0.32,
    });
    s.payload = 0.8;
    s.reset();
  }
  const target = n === 5 ? 6 : heavy ? 5.55 : 2.85;
  let directed = 0,
    roll = 0,
    min = 0,
    max = 0,
    up = 0,
    down = 0,
    excess = 0,
    highest = 0,
    contactOrder = [],
    hitch = 0,
    crest = 0,
    airs = 0;
  const end = n === 5 ? 62 : 21;
  for (let j = 0; j < 5700 && s.main.p.z < end; j++) {
    s.throttle = clamp(
      (target - s.speed) * 0.4 + (n === 5 ? 0.27 : 0.04),
      0,
      1,
    );
    advance(s, 1);
    for (let a of s.axles) {
      if (
        n === 0 &&
        a.hubs[0].tyres[0].p.y > 0.018 &&
        !contactOrder.includes(a.num)
      )
        contactOrder.push(a.num);
      if (Math.abs(a.roll) > Math.abs(roll)) roll = a.roll;
      directed = Math.max(directed, a.roll * (right ? -1 : 1));
      for (let w of a.hubs) {
        min = Math.min(min, w.travel);
        max = Math.max(max, w.travel);
        excess = Math.max(excess, w.required - w.travel);
      }
    }
    highest = Math.max(highest, s.main.p.y);
    up = Math.max(up, -s.main.rot.x);
    down = Math.min(down, -s.main.rot.x);
    airs = Math.max(airs, s.tyres.filter((t) => !t.F).length);
    if (s.bodies[1]) {
      hitch = Math.max(hitch, Math.abs(s.turn));
      crest = Math.max(crest, Math.abs(s.main.rot.x - s.bodies[1].rot.x));
    }
  }
  assert.ok(s.main.p.z >= end, scenario + " stopped at " + s.main.p.z);
  if (n === 0)
    assert.deepEqual(
      contactOrder,
      s.axles.map((a) => a.num),
    );
  if (n === 1) assert.ok(directed > 0.045);
  if (n === 2 || n === 4) assert.ok(Math.abs(roll) > 0.032);
  if (n === 3) assert.ok(min < -0.005);
  if (n === 5) assert.ok(up > 0.145 && down < -0.14 && highest > 6);
  assert.ok(excess < 0.005, "stroke residual " + excess);
  record(s, scenario, {
    maxBump_mm: max * 1000,
    minTravel_mm: min * 1000,
    beam_deg: roll / rad,
    up_deg: up / rad,
    down_deg: down / rad,
    peakY_m: highest,
    maxUnloaded: airs,
    pinYaw_deg: hitch / rad,
    pitchDelta_deg: crest / rad,
    stopResidual_mm: excess * 1000,
    axleOrder: contactOrder.join("-"),
  });
}
for (let i = 0; i < 3; i++) {
  let s;
  for (let n = 0; n <= 5; n++) {
    lane(i, n);
    if (n === 1) lane(i, n, true);
    if (n !== 5) lane(i, n, false, true);
  }
  for (let load of [0, 1]) {
    s = new Simulation(i, 8);
    s.payload = load;
    s.reset();
    advance(s, 300);
    assert.ok(Math.abs(s.speed) < 0.001);
    record(s, "Equilibrium " + 100 * load + "%", {
      mass: s.massKg,
      weight_kN: s.tyres.reduce((a, t) => a + t.F, 0) / 1000,
    });
    s.throttle = 0.63;
    advance(s, 480);
    assert.ok(s.speed > 2);
    record(s, "Launch " + 100 * load + "%", { mass: s.massKg });
    s.throttle = 0;
    s.brake = 0.68;
    advance(s, 370);
    assert.ok(Math.abs(s.speed) < 0.15);
    record(s, "Service brake " + 100 * load + "%");
    s.brake = 0;
    s.changeGear(-1);
    s.throttle = 0.27;
    advance(s, 280);
    assert.ok(s.speed < -1);
    record(s, "Reverse " + 100 * load + "%");
  }
  for (let dir of [-1, 1]) {
    s = new Simulation(i, 9);
    s.steer = dir;
    let heading = 0,
      peak = 0,
      delta = 0;
    for (let k = 0; k < 4500 && Math.abs(heading) < Math.PI; k++) {
      s.throttle = clamp(0.42 * (2.8 - s.speed) + 0.045, 0, 0.36);
      advance(s, 1);
      heading += s.main.w.y * dt;
      peak = Math.max(peak, Math.abs(s.turn));
      delta = Math.max(
        delta,
        Math.abs(s.powered[0].omega - s.powered[1].omega),
      );
    }
    assert.ok(heading * dir < -3.1 && delta > 0.12);
    if (i === 2) assert.ok(peak > 0.45);
    record(s, "Full lock U-turn " + (dir === 1 ? "right" : "left"), {
      yaw_deg: heading / rad,
      pinYaw_deg: peak / rad,
      driveDifference: delta,
    });
    s.throttle = 0;
    s.brake = 0.8;
    advance(s, 200);
    assert.ok(Math.abs(s.speed) < 0.12);
    record(s, "Brake in turn");
  }
  for (let enabled of [false, true]) {
    s = new Simulation(i, 6);
    s.throttle = 1;
    s.tcs = enabled;
    let slip = 0;
    advance(s, 480, (k) => {
      if (k >= 180) slip += s.maxSlip / 300;
    });
    assert.ok(enabled ? slip < 0.4 : slip > 0.45);
    record(s, "Ice TCS " + enabled, { avgSlip: slip });
    s = new Simulation(i, 7);
    s.throttle = 1;
    s.tcs = false;
    s.lock = enabled;
    s.inter = enabled;
    advance(s, 260);
    let difference = Math.abs(s.powered[0].omega - s.powered[1].omega);
    record(s, "Split grip locks " + enabled, { driveDifference: difference });
    assert.ok(enabled ? difference < 4 : difference > 5);
    s = new Simulation(i, 6);
    s.road.slippery = "Wet";
    s.abs = enabled;
    s.throttle = 0.63;
    advance(s, 600);
    s.throttle = 0;
    s.brake = 1;
    let at = s.main.p.z,
      intervention = 0,
      locked = 0;
    advance(s, 280, () => {
      if (s.powered[0].abs < 0.95) intervention++;
      if (s.speed > 1 && Math.abs(s.powered[0].omega) < 0.27) locked++;
    });
    assert.ok(
      Math.abs(s.speed) < 0.06 && (enabled ? intervention > 0 : locked > 0),
    );
    record(s, "Wet ABS " + enabled, {
      brakeDistance_m: s.main.p.z - at,
      intervention_s: intervention / 120,
      locked_s: locked / 120,
    });
  }
  s = new Simulation(i, 9);
  s.steer = -1;
  // Continuous multi-lap soak, no resets. Periodically cycle the lift circuits.
  let raised = 0;
  advance(s, 120 * 240, (k) => {
    s.throttle = clamp(0.44 * (2.32 - s.speed) + 0.06, 0, 0.32);
    s.steer = -0.96 - 0.04 * Math.cos(k * dt * 1.2);
    for (let a of s.axles.filter((a) => a.liftable))
      a.target = Number(Math.floor(k / 660) % 2);
    if (s.axles.some((a) => a.lift > 0.99)) raised++;
  });
  record(s, "240 s continuous steering", { lifted_s: raised / 120 });
  console.log(s.c.name, "complete");
}
const names = Array.from(new Set(results.flatMap((r) => Object.keys(r))));
mkdirSync("results", { recursive: true });
writeFileSync(
  "results/scenarios.csv",
  [
    names,
    ...results.map((r) =>
      names.map((k) =>
        typeof r[k] === "number" ? Number(r[k].toFixed(5)) : (r[k] ?? ""),
      ),
    ),
  ]
    .map((a) => a.join(","))
    .join("\n") + "\n",
);
console.log(
  results.length,
  "records,",
  ticks,
  "fixed steps,",
  (ticks * dt).toFixed(1),
  "s simulated",
);
