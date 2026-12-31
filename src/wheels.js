import * as T from "three";
import { R, width } from "./config.js";
import {
  group,
  cached,
  mat,
  mesh,
  box,
  ball,
  cyl,
  torus,
  rod,
  decal,
  batch,
  ink,
  black,
  bright,
  steel,
  iron,
  silver,
  dark,
  carbon,
  pi,
} from "./parts.js";
const rubber = mat(0x1b1c1e, 0.025, 0.88),
  tread = mat(0x202124, 0.01, 0.91),
  bead = mat(0x303134, 0.06, 0.7);
const templates = new Map();
const radial = (p, m, profile) =>
  mesh(
    p,
    new T.LatheGeometry(
      profile.map(([r, x]) => new T.Vector2(r, x)),
      52,
    ),
    m,
  ).rotateZ(-pi / 2);
function prototype(s, inner, drive, cheap) {
  const key = [s, inner, drive, cheap].join("|");
  if (templates.has(key)) return templates.get(key);
  const p = group(),
    edge = width / 2;
  radial(p, rubber, [
    [0.282, -0.119],
    [0.314, -0.134],
    [0.379, -edge],
    [0.435, -0.146],
    [0.495, -0.132],
    [0.519, -0.114],
    [0.526, -0.093],
    [0.526, 0.093],
    [0.519, 0.114],
    [0.495, 0.132],
    [0.435, 0.146],
    [0.379, edge],
    [0.314, 0.134],
    [0.282, 0.119],
    [0.282, -0.119],
  ]);
  if (!cheap) {
    // Chevron lugs on drives. Ribbed blocks with continuous water grooves on steers.
    let positions = [],
      uv = [];
    for (let i = 0; i < 52; i++)
      for (let j = 0; j < 4; j++) {
        let angle = ((2 * pi) / 52) * (i + (j === 1 || j === 2 ? 0.2 : 0)),
          x = (j - 1.5) * 0.061;
        const v = [];
        for (let k = 0; k < 8; k++) {
          let dx = k & 1 ? 0.026 : -0.026,
            u =
              angle +
              (k & 2 ? 0.054 : -0.054) +
              dx * (j < 2 ? 1 : -1) * (drive ? 0.85 : 0.43),
            r = k & 4 ? R : 0.517;
          v.push([x + dx, r * Math.cos(u), r * Math.sin(u)]);
        }
        for (let k of [
          4, 6, 5, 5, 6, 7, 0, 4, 1, 1, 4, 5, 2, 3, 6, 6, 3, 7, 0, 2, 4, 4, 2,
          6, 1, 5, 3, 3, 5, 7,
        ]) {
          positions.push(...v[k]);
          uv.push(0, 0);
        }
      }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    mesh(p, geo, tread);
  } else cyl(p, tread, 0, 0, 0, R, 0.221, "x", 32);
  for (let side of [-1, 1]) {
    torus(p, bead, 0.145 * side, 0, 0, 0.433, 0.0036);
    torus(p, black, 0.145 * side, 0, 0, 0.367, 0.004);
    torus(p, bright, 0.132 * side, 0, 0, 0.295, 0.014);
  }
  cyl(p, carbon, 0, 0, 0, 0.291, 0.241, "x", 44);
  const rim = mat(0xa5acb0, 0.71, 0.35);
  radial(p, rim, [
    [0.289, -0.137],
    [0.274, -0.142],
    [0.258, -0.106],
    [0.248, -0.07],
    [0.248, 0.07],
    [0.258, 0.107],
    [0.274, 0.142],
    [0.289, 0.137],
    [0.289, -0.137],
  ]);
  cyl(p, rim, s * 0.095, 0, 0, 0.257, 0.059, "x", 40);
  torus(p, bright, s * 0.126, 0, 0, 0.247, 0.006);
  cyl(p, steel, s * 0.127, 0, 0, 0.168, 0.024, "x", 30);
  cyl(p, iron, s * 0.141, 0, 0, 0.115, 0.055, "x", 24);
  cyl(p, drive ? steel : bright, s * 0.175, 0, 0, 0.092, 0.019, "x", 24);
  cyl(p, carbon, s * 0.186, 0, 0, 0.056, 0.008, "x", 24);
  for (let i = 0; i < 10; i++) {
    let y = Math.cos((pi * i) / 5),
      z = Math.sin((pi * i) / 5);
    cyl(p, dark, s * 0.125, y * 0.213, z * 0.213, 0.031, 0.004, "x", 12);
    cyl(p, black, s * 0.142, y * 0.139, z * 0.139, 0.019, 0.021, "x", 8);
    cyl(p, silver, s * 0.151, y * 0.139, z * 0.139, 0.014, 0.025, "x", 6);
  }
  if (!cheap) {
    let sidewall = ink(
      "tyre",
      (ctx, w) => {
        ctx.translate(w / 2, w / 2);
        for (let i = 0; i < 2; i++) {
          ctx.save();
          let name = i
            ? "315 / 80   R 22.5    •    RADIAL"
            : "A X I O N    //    H D   7 0 0";
          ctx.fillStyle = "#5a5c5e";
          ctx.font = "bold 23px Arial";
          ctx.rotate(-0.022 * name.length);
          for (let c of name) {
            ctx.fillText(c, -6, -189);
            ctx.rotate(0.044);
          }
          ctx.restore();
          ctx.rotate(pi);
        }
        ctx.fillStyle = "#dcb864";
        ctx.fillRect(-208, -7, 19, 10);
      },
      512,
      512,
    );
    decal(p, sidewall, s * 0.15, 0, 0, 1.04, 1.04, (s * pi) / 2);
  }
  // Outer / inner discs face away from their shared mating flange.
  if (inner) p.rotation.y = pi;
  batch(p);
  p.traverse((o) => {
    if (o.geometry) o.geometry.userData.reuse = true;
  });
  templates.set(key, p);
  return p;
}
export function makeTyre(root, t, cheap) {
  const w = t.w;
  const p = prototype(w.s, w.s * t.offset < 0, w.a.drive, cheap).clone();
  p.position.x = t.offset;
  root.add(p);
  p.traverse((o) => {
    o.userData.component = t;
    o.userData.system = w.a.drive
      ? "drivetrain"
      : w.a.limit
        ? "steering"
        : "rolling";
  });
  return p;
}
