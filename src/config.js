// Local axes are left (+X), up (+Y) and forward (+Z). Lengths in metres.
export const dt = 1 / 120,
  rad = Math.PI / 180,
  R = 0.537,
  width = 0.296,
  twinDistance = 0.342;
export const clamp = (x, l, h) => Math.min(h, Math.max(l, x));
export const ramp = (x, to, d) => x + clamp(to - x, -d, d);
export const smooth = (x) => ((x = clamp(x, 0, 1)), x * x * (3 - 2 * x));
const axle = (z, kind) => ({
  z,
  kind,
  dual: ["drive", "trailer"].includes(kind),
  drive: kind === "drive",
  liftable: ["tag", "pusher"].includes(kind),
  trailer: kind === "trailer",
});
const rigid = (z) => [
  axle(z, "front"),
  axle(z - 1.81, "front"),
  axle(2.22, "pusher"),
  axle(0.73, "drive"),
  axle(-0.73, "drive"),
];
export const configs = [
  {
    name: "Rigid",
    model: "AX 160",
    n: 16,
    axles: [...rigid(7.89), axle(-2.22, "tag")],
    rear: -3.04,
    masses: [4050, 2270, 2010, 0],
    capacity: 22000,
    cargoZ: 1.46,
    paint: 0xff650c,
    torque: 1950,
  },
  {
    name: "Tipper",
    model: "AX 140",
    n: 14,
    axles: rigid(6.89),
    rear: -1.78,
    masses: [3700, 2280, 2010, 3620],
    capacity: 19600,
    cargoZ: 1.65,
    paint: 0xf1f5fa,
    torque: 2020,
  },
  {
    name: "Semi",
    model: "AX 220",
    n: 22,
    axles: [
      axle(4.64, "front"),
      axle(0.73, "drive"),
      axle(-0.73, "drive"),
      axle(-5.98, "trailer"),
      axle(-7.44, "trailer"),
      axle(-8.9, "trailer"),
    ],
    rear: -1.49,
    masses: [2410, 2300, 2130, 0],
    trailerBody: 5810,
    capacity: 28000,
    cargoZ: -4.9,
    paint: 0xe5ecf3,
    torque: 2320,
    hitch: 1.68,
  },
].map((c, i) => {
  c.id = i;
  c.front = c.axles[0].z;
  c.nose = c.front + 1.56;
  c.tail = i === 2 ? -10.55 : c.rear;
  c.length = c.nose - c.tail;
  c.ratios = [9.3, 6.1, 4.15, 2.95, 2.1, 1.51, 1.08, 0.81];
  c.final = 4.56;
  c.reverse = -10.1;
  c.idle = 640;
  c.maxrpm = 2320;
  c.curve = [
    [0, 0.54],
    [700, 0.72],
    [1050, 0.98],
    [1420, 1],
    [1750, 0.94],
    [2070, 0.8],
    [2320, 0],
  ];
  c.axles.forEach((a, j) => {
    Object.assign(a, {
      num: j + 1,
      key: "T" + (i + 1) + "_A" + (j + 1),
      track: a.dual ? 1.89 : 2.105,
      limit: a.dual ? 0 : (a.liftable ? 18 : 36) * rad,
      k: a.dual ? 218000 : 161000,
      damping: a.dual ? 17300 : 12800,
      up: a.liftable ? 0.265 : 0.205,
      down: 0.195,
      brake: a.dual ? 15500 : 9900,
      mass: a.drive ? 692 : a.trailer ? 442 : 378,
    });
    a.hubs = [1, -1].map((s) => {
      let key = a.key + (s > 0 ? "_L" : "_R");
      return {
        key,
        s,
        x: (s * a.track) / 2,
        tyres: (a.dual ? [-1, 1] : [0]).map((w) => ({
          key: key + "_" + (w < 0 ? "INNER" : w ? "OUTER" : "SINGLE"),
          offset: (s * w * twinDistance) / 2,
        })),
      };
    });
  });
  return c;
});
export function validate(c) {
  const ids = new Set(),
    check = (s) => {
      if (!s || ids.has(s)) throw Error("Invalid component ID " + s);
      ids.add(s);
    };
  let n = 0;
  for (const a of c.axles) {
    check(a.key);
    if (a.hubs.length !== 2 || (a.trailer && a.drive) || (a.dual && a.limit))
      throw Error(a.key + " geometry");
    for (const h of a.hubs) {
      check(h.key);
      if (h.tyres.length !== 1 + Number(a.dual))
        throw Error("Tyre arrangement");
      for (const t of h.tyres) {
        check(t.key);
        n++;
      }
      if (a.dual && Math.abs(h.tyres[1].offset - h.tyres[0].offset) <= width)
        throw Error("Insufficient twin clearance");
    }
  }
  if (
    n !== c.n ||
    n !== [16, 14, 22][c.id] ||
    c.axles.map((a) => (a.dual ? "2" : "1")).join("") !==
      ["111221", "11122", "122222"][c.id]
  )
    throw Error("Axle count");
}
configs.forEach(validate);
export const surfaces = {
  Dry: [0.85, 0x646970],
  Wet: [0.55, 0x3b4754],
  Concrete: [0.8, 0xafafa9],
  Gravel: [0.45, 0xa99681],
  Mud: [0.25, 0x77604b],
  Snow: [0.2, 0xe6eef4],
  Ice: [0.08, 0x96c3d8],
};
export const defaults = {
  bump: 0.147,
  spacing: 7.5,
  side: "Left",
  rise: 0.305,
  run: 4.3,
  platform: 5,
  grade: 10,
  bank: 10,
  depth: 0.17,
  slippery: "Ice",
  flip: false,
  friction: 1,
};
export const lanes = [
  ["Speed breakers", 0],
  ["One-sided ramp", 16],
  ["Staggered ramps", 32],
  ["Potholes", 48],
  ["Side slope", -16],
  ["Hill climb", -83],
  ["Low grip", -46],
  ["Split grip", -61],
  ["Straight", -31],
  ["Turning pad", 0],
  ["S-bends", 65],
  ["Reverse bay", 92],
].map(([name, x], id) => ({
  name,
  id,
  x,
  start: id === 9 ? 65 : id === 11 ? -58 : -37,
}));
export const gate = (t, start, end, l) =>
  smooth((t - start) / l) * smooth((end - t) / l);
export function obstacle(z, i, p) {
  return -29 + i * p.spacing;
}
export function height(x, z, o) {
  if (z < -34 || z > 65) return 0;
  // A rounded constant grade with parabolic vertical transitions and a rounded crest.
  if (x < -67) {
    let m = Math.min(z + 31, 56 - z),
      e = clamp(m, 0, 43.5);
    let f =
      e < 10 ? (e * e) / 20 : e > 33.5 ? 33.5 - (43.5 - e) ** 2 / 20 : e - 5;
    return f * Math.tan(o.grade * rad) * smooth((15 - Math.abs(x + 83)) / 10);
  }
  if (z > 32) return 0;
  let l = Math.round(x / 16),
    d = x - l * 16,
    u = Math.abs(d);
  if (l < -1 || l > 3 || u > 5.5) return 0;
  let edge = smooth((5.5 - u) / 1.5),
    t = z + 29;
  if (l === 0) {
    for (let i = 0; i < 4; i++) {
      const k = Math.abs(z - obstacle(z, i, o));
      if (k < 3)
        return (
          edge *
          o.bump *
          [
            smooth(1 - k / 1.48),
            clamp((1.26 - k) / 0.75, 0, 1) * 0.9,
            smooth(1 - k / 0.63) * 0.58,
            smooth((2.78 - k) / 1.38) * 1.15,
          ][i]
        );
    }
  } else if (l === 1) {
    return (
      gate(t, 0, 2 * o.run + o.platform, o.run) *
      o.rise *
      (o.side === "Both" ? 1 : smooth(0.5 + (o.side === "Left" ? d : -d))) *
      edge
    );
  } else if (l === 2) {
    for (let i = 0; i < 5; i++)
      if (t >= i * 6 && t < 6 + i * 6)
        return (
          gate(t - 6 * i, 0, 5.8, 2) *
          o.rise *
          0.76 *
          smooth(0.5 + (i % 2 ? -d : d)) *
          edge
        );
  } else if (l === 3) {
    let sum = 0;
    for (let i = 0; i < 5; i++) {
      let a = (t - 1.8 - 5 * i) / (i === 2 ? 2.1 : 1.32),
        b = (d - (i % 2 ? -1 : 1)) / 1.06;
      sum += smooth(1 - a * a - (i === 2 ? 0 : b * b));
    }
    return (
      edge *
      o.depth *
      (-sum + 0.19 * gate(t, 26, 42, 2) * Math.sin(d * 1.3 + t * 2.7))
    );
  } else if (l === -1)
    return (
      edge *
      gate(t, 0, 49, 12) *
      (2.4 * Math.abs(Math.tan(o.bank * rad)) +
        clamp(d, -2.4, 2.4) * Math.tan(o.bank * rad))
    );
  return 0;
}
export function surface(x, z, o) {
  if (z > 68 || z < -72) return "Dry";
  if (Math.abs(x + 46) < 4.6) return o.slippery;
  if (Math.abs(x + 61) < 4.6 && x < -61 !== o.flip) return o.slippery;
  return "Dry";
}
