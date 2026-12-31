import test from "node:test";
import assert from "node:assert/strict";
import {
  configs,
  validate,
  R,
  rad,
  width,
  twinDistance,
  height,
  dt,
  defaults,
} from "../src/config.js";
import { Simulation } from "../src/dynamics.js";
const near = (a, b, t = 1e-7) => assert.ok(Math.abs(a - b) < t, a + " ≠ " + b);
const run = (s, n, fn) => {
  for (let i = 0; i < n; i++) {
    fn?.(s, i);
    s.step();
    assert.equal(s.stop, "");
  }
};
const weight = (s) => s.tyres.reduce((v, t) => v + t.F, 0);
test("52 unique tyre identifiers and rejection of corrupted data", () => {
  const t = configs.flatMap((c) =>
    c.axles.flatMap((a) => a.hubs.flatMap((w) => w.tyres.map((x) => x.key))),
  );
  assert.equal(t.length, 52);
  assert.equal(new Set(t).size, 52);
  const corrupt = structuredClone(configs[0]);
  corrupt.axles[0].hubs[0].tyres[0].key = corrupt.axles[1].key;
  assert.throws(() => validate(corrupt));
});
for (let id of [0, 1, 2]) {
  const c = configs[id];
  test(c.name + " • data and attachment roles", () => {
    validate(c);
    const sim = new Simulation(id);
    assert.deepEqual(
      sim.axles.map((a) => a.hubs[0].tyres.length),
      [
        [1, 1, 1, 2, 2, 1],
        [1, 1, 1, 2, 2],
        [1, 2, 2, 2, 2, 2],
      ][id],
    );
    for (let s of [-1, 1])
      assert.equal(sim.tyres.filter((t) => t.w.s === s).length, c.n / 2);
    assert.equal(sim.powered.length, 4);
    assert.deepEqual(
      sim.axles.filter((a) => a.limit).map((a) => a.num),
      [[1, 2, 3, 6], [1, 2, 3], [1]][id],
    );
    assert.deepEqual(
      sim.axles.filter((a) => a.liftable).map((a) => a.num),
      [[3, 6], [3], []][id],
    );
    assert.ok(
      sim.axles
        .filter((a) => a.trailer)
        .every((a) => !a.drive && !a.limit && !a.liftable),
    );
  });
  test(c.name + " • equilibrium and loaded sag", () => {
    const s = new Simulation(id);
    run(s, 350);
    near(s.speed, 0, 0.0001);
    near(weight(s), s.massKg * 9.81, 5);
    let mass = s.massKg,
      pin = s.pinForce;
    s.payload = 1;
    s.mass();
    run(s, 520);
    near(weight(s), s.massKg * 9.81, 20);
    assert.ok(s.massKg > mass && s.hubs.some((w) => w.travel > 0.075));
    if (id === 2) assert.ok(s.pinForce > pin + 10000);
  });
  test(c.name + " • steering centres, opposite turn, different radii", () => {
    let s = new Simulation(id);
    for (let w of s.hubs) near(w.delta, 0);
    for (let direction of [-1, 1]) {
      s.steer = direction;
      run(s, 220);
      const [l, r] = s.hubs;
      assert.ok(-direction * l.delta > 0 && -direction * r.delta > 0);
      assert.equal(Math.abs(l.delta) > Math.abs(r.delta), direction < 0);
      for (let w of s.hubs) {
        let a = w.a;
        assert.ok(Math.abs(w.delta) <= a.limit + 0.00001);
        if (!a.limit) near(w.delta, 0);
        else
          near(
            Math.tan(w.delta),
            (s.curvature * a.z) / (1 - s.curvature * w.x),
            0.001,
          );
      }
      if (id === 0) assert.ok(s.hubs.at(-1).delta * l.delta < 0);
    }
  });
  test(
    c.name + " • swept tyre envelopes at combined stroke and steer limits",
    () => {
      for (let a of c.axles) {
        for (let w of a.hubs) {
          if (a.dual)
            near(
              Math.abs(w.tyres[0].offset - w.tyres[1].offset) - width,
              0.046,
            );
          for (let steer of [-a.limit, 0, a.limit])
            for (let left of [-a.down, 0, a.up])
              for (let right of [-a.down, 0, a.up]) {
                const roll = Math.asin((left - right) / a.track);
                near(
                  Math.hypot(a.track * Math.cos(roll), left - right),
                  a.track,
                );
                for (let t of w.tyres) {
                  const extent =
                    R * Math.abs(Math.sin(steer)) +
                    (width / 2) * Math.cos(steer);
                  const clear = Math.abs(w.x + t.offset) - extent;
                  assert.ok(clear > 0.474, "rail envelope");
                  const vertical = R + Math.max(left, right) + R;
                  if (a.kind === "front" && a.num === 1)
                    assert.ok(vertical < 0.537 + 0.795);
                  if (a.liftable) assert.ok(vertical < 1.48);
                }
              }
        }
      }
      for (let j = 1; j < c.axles.length; j++) {
        const a = c.axles[j - 1],
          b = c.axles[j];
        if (a.trailer !== b.trailer) continue;
        const arc = 0.58 - Math.sqrt(0.58 ** 2 - b.up ** 2);
        assert.ok(a.z - b.z - arc > 2 * Math.hypot(R, width / 2));
      }
    },
  );
  test(
    c.name + " • powered acceleration, road rolling, brake, reverse, reset",
    () => {
      let s = new Simulation(id, 8);
      s.throttle = 0.45;
      run(s, 480);
      assert.ok(s.speed > 3 && s.gear > 1);
      assert.ok(!s.changeGear(-1));
      for (let w of s.hubs.filter((w) => !w.a.drive)) {
        near(w.omega * R, w.vx, 0.087);
        assert.ok(!w.drive);
      }
      s.throttle = 0;
      s.brake = 0.7;
      run(s, 320);
      assert.ok(Math.abs(s.speed) < 0.14);
      s.brake = 0;
      assert.ok(s.changeGear(-1));
      s.throttle = 0.34;
      run(s, 300);
      assert.ok(s.speed < -1.2 && s.hubs.every((w) => w.omega < 0));
      s.reset();
      near(s.speed, 0, 0.003);
      assert.equal(s.throttle, 0);
      near(s.turn, 0);
    },
  );
  test(c.name + " • split traction and locking", () => {
    function compare(lock) {
      let s = new Simulation(id, 7);
      s.tcs = false;
      s.lock = lock;
      s.inter = lock;
      s.throttle = 1;
      run(s, 260);
      let [l, r, d, e] = s.powered;
      assert.ok(l.tyres[0].mu > r.tyres[0].mu);
      return [
        Math.abs(l.omega - r.omega),
        Math.abs(l.omega + r.omega - d.omega - e.omega),
        s.speed,
      ];
    }
    let open = compare(false),
      locked = compare(true);
    assert.ok(
      locked[0] < open[0] * 0.35 &&
        locked[1] < open[1] + 0.3 &&
        locked[2] > open[2],
    );
    let s = new Simulation(id, 7);
    s.main.p.x = -61 - 0.945;
    if (id === 2) s.bodies[1].p.x = s.main.p.x;
    s.step();
    let [a, b] = s.powered[0].tyres;
    assert.notEqual(a.material, b.material);
    assert.equal(a.w, b.w);
  });
  test(c.name + " • flat ice, TCS and friction circles", () => {
    const result = [false, true].map((tcs) => {
      const s = new Simulation(id, 6);
      s.throttle = 1;
      s.tcs = tcs;
      let slip = 0;
      run(s, 530, (_, i) => {
        if (i > 230) slip += s.maxSlip;
        for (let t of s.tyres)
          assert.ok(Math.hypot(t.fx, t.fy) <= t.mu * t.F + 0.0001);
      });
      return slip / 299;
    });
    assert.ok(result[1] < result[0] * 0.45);
  });
  test(c.name + " • anti-lock modulation on wet pavement", () => {
    let duration = [false, true].map((abs) => {
      let s = new Simulation(id, 6);
      s.road.slippery = "Wet";
      s.abs = abs;
      s.throttle = 0.63;
      run(s, 600);
      s.brake = 1;
      s.throttle = 0;
      let lock = 0,
        active = 0;
      run(s, 80, () => {
        if (Math.abs(s.powered[0].omega) < 0.5) lock++;
        if (s.powered[0].abs < 0.9) active++;
      });
      assert.equal(active > 0, abs);
      return lock;
    });
    assert.ok(duration[1] < duration[0]);
  });
  test(c.name + " • different path speeds during a bend", () => {
    const s = new Simulation(id, 9);
    s.throttle = 0.14;
    s.steer = 1;
    run(s, 470);
    assert.ok(s.powered[0].omega > s.powered[1].omega + 0.23);
  });
  for (let nums of id === 0 ? [[3], [6], [3, 6]] : id === 1 ? [[3]] : []) {
    test(c.name + " • lift " + nums.join(" and "), () => {
      const s = new Simulation(id);
      const group = s.axles.filter((a) => nums.includes(a.num));
      const base = s.powered.reduce((sum, w) => sum + w.F, 0);
      s.steer = 0.51;
      for (let v of [0, 0.25, 0.5, 0.75, 1]) {
        for (let a of group) a.target = v;
        run(s, 200);
        for (let a of group) {
          near(a.lift, v);
          assert.ok(a.y >= -a.down && a.y <= a.up);
        }
      }
      for (let a of group)
        for (let w of a.hubs) {
          near(w.delta, 0);
          near(w.F, 0);
          assert.ok(w.travel > w.required + 0.12);
          for (let t of w.tyres) near(t.F + Math.abs(t.fx) + Math.abs(t.fy), 0);
        }
      assert.ok(s.powered.reduce((sum, w) => sum + w.F, 0) > base);
      near(weight(s), s.massKg * 9.81, 80);
      group.forEach((a) => (a.target = 0));
      run(s, 430);
      for (let a of group)
        assert.ok(a.hubs.every((w) => w.F > 0 && Math.abs(w.delta) > 0));
    });
  }
}
test("fifth-wheel position and articulation under reverse steering", () => {
  const s = new Simulation(2, 9);
  s.gear = -1;
  s.throttle = 0.22;
  s.steer = 0.7;
  let turn = 0;
  run(s, 820, () => {
    let p = s.bodies.map((b) => b.point(0, s.c.hitch, 0));
    near(p[0].distanceTo(p[1]), 0, 1e-6);
    turn = Math.max(turn, Math.abs(s.turn));
    assert.ok(Math.abs(s.turn) < 1.24);
  });
  assert.ok(turn > 0.42);
});
test("fixed timestep and obstacle definitions", () => {
  near(dt, 1 / 120);
  assert.ok(height(1, -24, defaults) === 0);
  near(height(0, -29, defaults), defaults.bump);
  near(height(17, -24, defaults), defaults.rise);
  near(height(15, -24, defaults), 0);
  assert.ok(height(49, -27.2, defaults) < -0.14);
});
