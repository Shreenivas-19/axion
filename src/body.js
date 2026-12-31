import * as T from "three";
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
  ink,
  textMat,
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
  mesh,
} from "./parts.js";
const glass = mat(0x233945, 0.63, 0.18),
  seal = mat(0x111519, 0.1, 0.85);
const lens = mat(0xe4f3ff, 0.3, 0.15),
  stripe = mat(0xffcf49, 0.16, 0.53);
export function cab(root, c) {
  const p = group(root, 0, 0, c.front),
    coat = mat(c.paint, 0.27, 0.275);
  const line = c.id ? yellow : mat(0xffb841, 0.23, 0.31);
  // Rounded lower shell, folded waist, high roof and a sloped windscreen.
  box(p, coat, 0, 1.825, 0.18, 2.44, 0.975, 2.36, 0.126, 3);
  box(p, coat, 0, 2.808, 0.09, 2.414, 1.285, 2.165, 0.148, 3);
  box(p, coat, 0, 3.475, 0.075, 2.445, 0.285, 2.24, 0.128, 3);
  box(p, coat, 0, 3.613, -0.02, 2.19, 0.092, 1.88, 0.044, 2);
  for (let i = -3; i <= 3; i++)
    box(p, coat, i * 0.263, 3.665, -0.16, 0.046, 0.026, 1.26, 0.012);
  box(p, black, 0, 3.37, 0.181, 2.443, 0.034, 1.977, 0.015);
  box(p, black, 0, 2.204, 1.32, 2.36, 0.071, 0.115, 0.034);
  box(p, coat, 0, 2.72, 1.175, 2.393, 1.205, 0.245, 0.115, 3).rotation.x =
    -0.126;
  const face = group(p, 0, 2.783, 1.328);
  face.rotation.x = -0.126;
  box(face, seal, 0, 0, 0, 2.278, 1.115, 0.105, 0.052, 3);
  box(face, glass, 0, 0.016, 0.045, 2.19, 0.986, 0.072, 0.036, 3);
  box(face, black, 0, -0.534, 0.076, 2.19, 0.06, 0.098, 0.024);
  // Polarised reflection gradient and a subtle dotted ceramic border.
  const reflection = ink(
    "windscreen",
    (ctx, w, h) => {
      let g = ctx.createLinearGradient(0, 0, w * 0.18, h);
      [
        [0, "#19252f"],
        [0.18, "#263742"],
        [0.5, "#40596a"],
        [0.68, "#4d626f"],
        [0.7, "#344b57"],
        [0.93, "#172735"],
        [1, "#19242c"],
      ].forEach(([k, v]) => g.addColorStop(k, v));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.roundRect(0, 0, w, h, 20);
      ctx.fill();
      ctx.fillStyle = "rgba(182,206,222,.13)";
      ctx.beginPath();
      ctx.moveTo(w * 0.62, 0);
      ctx.lineTo(w * 0.94, 0);
      ctx.lineTo(w * 0.57, h);
      ctx.lineTo(w * 0.36, h);
      ctx.fill();
      for (let x = 0; x < w; x += 7) {
        ctx.fillStyle = "#090f16";
        ctx.fillRect(x, 5, 3, 8);
      }
    },
    768,
    336,
  );
  decal(face, reflection, 0, 0.016, 0.082, 2.138, 0.952);
  for (let s of [-1, 1]) {
    let x = s * 0.525;
    rod(
      face,
      black,
      [x - 0.33, -0.511, 0.13],
      [x + 0.03, -0.326, 0.111],
      0.015,
    );
    rod(
      face,
      seal,
      [x - 0.406, -0.365, 0.117],
      [x + 0.427, -0.293, 0.117],
      0.017,
    );
    cyl(face, black, x - 0.33, -0.511, 0.132, 0.035, 0.034, "z");
  }
  box(p, carbon, 0, 3.396, 1.314, 2.383, 0.169, 0.435, 0.059, 2).rotation.x =
    -0.08;
  box(p, coat, 0, 3.498, 1.284, 2.37, 0.081, 0.41, 0.031);
  for (let i = -2; i <= 2; i++) {
    box(p, black, i * 0.48, 3.415, 1.526, 0.169, 0.068, 0.037, 0.016);
    box(
      p,
      i ? orange : silver,
      i * 0.48,
      3.42,
      1.546,
      0.126,
      0.038,
      0.024,
      0.011,
    );
  }
  // Bonnet service flap and louvers
  box(p, coat, 0, 1.736, 1.352, 2.285, 0.83, 0.163, 0.075, 3);
  box(p, iron, 0, 2.114, 1.438, 1.889, 0.037, 0.025, 0.011);
  box(p, coat, 0, 1.974, 1.423, 2.18, 0.048, 0.042, 0.02);
  box(p, black, 0, 1.574, 1.426, 1.832, 0.454, 0.116, 0.057, 3);
  box(p, dark, 0, 1.575, 1.483, 1.698, 0.391, 0.031, 0.015);
  for (let i = -16; i <= 16; i++)
    box(p, carbon, i * 0.048, 1.57, 1.502, 0.01, 0.348, 0.012);
  for (let j = 0; j < 5; j++)
    box(
      p,
      j === 4 ? steel : iron,
      0,
      1.416 + j * 0.075,
      1.509,
      1.69,
      0.028,
      0.04,
      0.011,
    );
  box(p, bright, 0, 1.606, 1.529, 1.8, 0.038, 0.029, 0.011);
  box(p, black, 0, 1.619, 1.549, 0.35, 0.2, 0.032, 0.012);
  decal(p, textMat("A X I O N", "#1c2328"), 0, 1.894, 1.45, 0.83, 0.172);
  decal(
    p,
    ink("brand", (ctx) => {
      ctx.fillStyle = "#e7edf0";
      ctx.beginPath();
      ctx.moveTo(106, 115);
      ctx.lineTo(241, 9);
      ctx.lineTo(274, 9);
      ctx.lineTo(408, 115);
      ctx.lineTo(328, 115);
      ctx.lineTo(257, 53);
      ctx.lineTo(183, 115);
      ctx.fill();
      ctx.fillStyle = "#ffc437";
      ctx.fillRect(228, 93, 56, 22);
    }),
    0,
    1.62,
    1.569,
    0.391,
    0.157,
  );
  box(p, carbon, 0, 1.232, 1.181, 2.335, 0.268, 0.502, 0.071, 2);
  box(p, iron, 0, 0.949, 1.309, 2.472, 0.481, 0.466, 0.068, 2);
  box(p, carbon, 0, 0.619, 1.29, 2.456, 0.205, 0.464, 0.046);
  box(p, black, 0, 0.479, 1.355, 2.47, 0.123, 0.334, 0.026);
  box(p, dark, 0, 0.926, 1.54, 1.29, 0.365, 0.04, 0.02);
  for (let i = 0; i < 4; i++)
    box(p, iron, 0, 0.79 + i * 0.083, 1.561, 1.235, 0.037, 0.034, 0.012);
  box(p, bright, 0, 0.72, 1.536, 1.89, 0.033, 0.041, 0.01);
  box(p, black, 0, 0.623, 1.558, 0.62, 0.162, 0.035);
  decal(
    p,
    textMat("KA 06 AX " + c.n + "01", "#1e2428", "#ffb623", "900 99px Arial"),
    0,
    0.625,
    1.579,
    0.575,
    0.134,
  );
  for (let s of [-1, 1]) {
    const xs = s * 1.218;
    box(p, black, xs, 2.824, 0.492, 0.059, 1.084, 1.281, 0.029, 3);
    box(p, glass, xs + s * 0.026, 2.832, 0.494, 0.042, 0.995, 1.192, 0.021, 3);
    decal(p, reflection, s * 1.267, 2.832, 0.49, 1.146, 0.955, (s * pi) / 2);
    box(p, iron, s * 1.265, 2.831, 0.946, 0.031, 1.016, 0.038);
    box(p, black, xs, 2.874, -0.538, 0.054, 0.843, 0.478, 0.026, 3);
    box(p, glass, xs + s * 0.019, 2.874, -0.538, 0.044, 0.768, 0.419, 0.021, 3);
    box(p, seal, xs, 2.255, 0.48, 0.057, 0.065, 1.357, 0.022);
    box(p, coat, xs, 1.879, 0.477, 0.036, 0.606, 1.32, 0.016);
    box(p, iron, xs, 2.41, -0.206, 0.009, 1.784, 0.018);
    box(p, carbon, xs, 1.526, 0.442, 0.018, 0.014, 1.204);
    box(p, line, xs + s * 0.02, 2.067, 0.125, 0.021, 0.071, 2.131);
    box(p, c.id ? iron : line, xs + s * 0.016, 2.0, 0.125, 0.024, 0.019, 2.122);
    box(p, black, s * 1.254, 1.855, 0.009, 0.053, 0.124, 0.246, 0.021);
    box(p, steel, s * 1.283, 1.872, 0.009, 0.017, 0.035, 0.169, 0.006);
    decal(
      p,
      textMat(c.model, "#202932"),
      1.245 * s,
      1.819,
      0.833,
      0.422,
      0.114,
      (s * pi) / 2,
    );
    for (let j = 0; j < 3; j++)
      box(
        p,
        iron,
        s * 1.226,
        1.676 + j * 0.064,
        -0.628,
        0.027,
        0.032,
        0.362,
        0.01,
      );
    // Folded grab rail, mirror stays and two mirror housings
    tube(
      p,
      carbon,
      [
        [1.16 * s, 3.29, 1.116],
        [1.454 * s, 3.312, 1.161],
        [1.515 * s, 3.2, 1.184],
        [1.52 * s, 2.261, 1.242],
        [1.18 * s, 2.196, 1.216],
      ],
      0.026,
    );
    for (let [y, h] of [
      [2.931, 0.534],
      [2.494, 0.238],
    ]) {
      box(p, black, s * 1.475, y, 1.248, 0.294, h, 0.159, 0.062, 2);
      box(p, iron, s * 1.475, y, 1.32, 0.262, h - 0.046, 0.048, 0.024);
      box(p, glass, s * 1.475, y, 1.165, 0.247, h - 0.038, 0.025, 0.012);
    }
    box(p, coat, s * 1.046, 1.583, 1.344, 0.287, 0.603, 0.202, 0.091, 2);
    box(p, black, s * 0.951, 0.96, 1.521, 0.492, 0.396, 0.113, 0.043, 2);
    box(p, bright, s * 0.951, 0.983, 1.578, 0.432, 0.285, 0.055, 0.022);
    for (let i of [0, 1]) {
      cyl(
        p,
        carbon,
        s * (0.852 + i * 0.168),
        0.989,
        1.612,
        0.083,
        0.035,
        "z",
        20,
      );
      cyl(
        p,
        lens,
        s * (0.852 + i * 0.168),
        0.989,
        1.634,
        0.059,
        0.024,
        "z",
        20,
      );
      torus(
        p,
        silver,
        s * (0.852 + i * 0.168),
        0.989,
        1.654,
        0.065,
        0.011,
        "z",
        16,
      );
    }
    box(p, orange, 1.133 * s, 1.0, 1.611, 0.049, 0.218, 0.031, 0.014);
    box(p, lens, 0.931 * s, 0.85, 1.619, 0.363, 0.033, 0.02, 0.008);
    box(p, black, 1.023 * s, 0.619, 1.526, 0.305, 0.12, 0.033);
    box(p, lens, 1.023 * s, 0.619, 1.55, 0.199, 0.07, 0.02);
    box(p, carbon, s * 1.024, 0.939, 0.926, 0.379, 0.743, 0.26, 0.041);
    for (let j = 0; j < 3; j++) {
      box(
        p,
        iron,
        s * 1.102,
        0.609 + j * 0.228,
        0.914,
        0.296,
        0.073,
        0.385,
        0.028,
      );
      box(p, steel, s * 1.169, 0.643 + j * 0.228, 0.914, 0.214, 0.024, 0.36);
    }
    box(p, orange, s * 1.235, 1.443, 0.866, 0.056, 0.064, 0.156, 0.025);
    // Front fender is chassis mounted, clear at full jounce.
    const arch = new T.Shape();
    arch.absarc(0, 0, 0.875, 0.09 * pi, 0.91 * pi, false);
    arch.absarc(0, 0, 0.795, 0.91 * pi, 0.09 * pi, true);
    const guard = mesh(
      p,
      new T.ExtrudeGeometry(arch, {
        depth: 0.472,
        bevelThickness: 0.009,
        bevelSize: 0.009,
        bevelSegments: 2,
        curveSegments: 20,
      }),
      carbon,
      s > 0 ? 0.825 : -1.297,
      0.537,
      0,
    );
    guard.rotation.y = pi / 2;
    box(p, black, s * 1.083, 0.827, -0.84, 0.41, 0.568, 0.063, 0.023);
  }
  return batch(p);
}
export function frame(p, b, c) {
  let top = b.zmax - 0.23,
    back = b.zmin + 0.08;
  const rail = b.trailer ? 1.48 : 1.046;
  for (let s of [-1, 1]) {
    const x = 0.414 * s;
    if (b.trailer) {
      box(p, iron, x, 1.25, (-2.48 + back) / 2, 0.102, 0.419, -2.48 - back);
      box(p, iron, x, 1.53, -1.05, 0.124, 0.18, 3.2);
      box(p, carbon, x, 1.66, (back + 1.045) / 2, 0.18, 0.17, 1.045 - back);
      box(p, iron, x, 1.524, (-2.45 + back) / 2, 0.148, 0.152, -2.45 - back);
      box(p, iron, x, 1.36, -2.65, 0.127, 0.29, 0.92).rotation.x = -0.394;
    } else {
      box(p, iron, x, rail, (back + top) / 2, 0.099, 0.265, top - back, 0.016);
      for (let y of [0.926, 1.17])
        box(p, carbon, x, y, (back + top) / 2, 0.144, 0.028, top - back);
      for (let z = back + 0.23; z < top; z += 0.24)
        cyl(p, steel, x + s * 0.053, 1.063, z, 0.019, 0.018, "x", 6);
    }
  }
  for (let z = back + 0.17; z < top; z += 1.02)
    box(p, carbon, 0, rail + 0.042, z, 0.82, 0.102, 0.155);
  if (!b.trailer) {
    box(p, iron, 0, 1.13, c.front, 0.724, 0.695, 1.41, 0.109);
    box(p, steel, 0, 1.425, c.front, 0.726, 0.193, 1.246, 0.048);
    for (let i = -2; i <= 2; i++)
      box(p, steel, 0, 1.214, c.front + i * 0.206, 0.8, 0.165, 0.074);
    cyl(p, steel, 0, 0.887, c.front - 1.014, 0.26, 0.661, "z", 16, 1.28);
    for (let j = 0; j < 4; j++)
      cyl(p, iron, 0, 0.887, c.front - 0.76 - j * 0.156, 0.285, 0.049, "z");
    const pos = c.id === 2 ? 2.65 : (2.22 + c.front - 1.81) / 2,
      len = c.id === 0 ? 2.09 : c.id === 1 ? 1.16 : 1.49;
    for (let s of [-1, 1]) {
      if (s > 0) {
        box(p, steel, s * 0.874, 0.787, pos, 0.679, 0.683, len, 0.136, 3);
        for (let f of [-1, 1]) {
          box(
            p,
            carbon,
            s * 0.875,
            0.786,
            pos + f * len * 0.329,
            0.702,
            0.707,
            0.105,
            0.045,
          );
          box(
            p,
            bright,
            s * 1.227,
            0.79,
            pos + f * len * 0.329,
            0.021,
            0.53,
            0.04,
          );
        }
        cyl(p, iron, 0.997, 1.14, pos + 0.187, 0.09, 0.069);
        box(p, black, 1.219, 0.827, pos, 0.01, 0.136, 0.225);
      } else {
        box(p, carbon, -0.86, 0.931, pos, 0.626, 0.422, len * 0.79, 0.03);
        for (let i of [-1, 1]) {
          cyl(
            p,
            iron,
            -0.865 + 0.141 * i,
            0.548,
            pos,
            0.138,
            len * 0.87,
            "z",
            24,
          );
          for (let t of [-1, 1])
            cyl(
              p,
              steel,
              -0.865 + 0.141 * i,
              0.548,
              pos + t * len * 0.262,
              0.144,
              0.042,
              "z",
              24,
            );
        }
        for (let i = 0; i < 4; i++)
          box(p, iron, -1.181, 0.803 + i * 0.071, pos, 0.018, 0.029, 0.676);
      }
      box(p, orange, s * 1.226, 1.036, pos, 0.021, 0.061, 0.131);
    }
    let e = c.front - 1.282;
    cyl(p, steel, -0.702, 1.845, e, 0.115, 1.258, "y", 24);
    cyl(p, iron, -0.702, 2.65, e, 0.078, 1.564, "y", 24);
    for (let y of [1.36, 2.267]) cyl(p, carbon, -0.702, y, e, 0.131, 0.066);
    tube(
      p,
      iron,
      [
        [-0.702, 3.311, e],
        [-0.702, 3.457, e - 0.042],
        [-0.702, 3.502, e - 0.203],
      ],
      0.081,
    );
    cyl(p, black, -0.702, 3.502, e - 0.205, 0.07, 0.018, "z");
  }
  if (b.trailer || c.id !== 2) {
    let z = b.zmin;
    box(p, carbon, 0, 0.888, z, 2.468, 0.259, 0.167, 0.032);
    for (let s of [-1, 1]) {
      box(p, steel, s * 0.614, 0.64, z, 0.086, 0.48, 0.092);
      box(p, black, s * 0.937, 0.888, z - 0.086, 0.473, 0.183, 0.049);
      for (let j = 0; j < 3; j++)
        box(
          p,
          [orange, red, lens][j],
          s * (1.083 - j * 0.148),
          0.89,
          z - 0.114,
          0.131,
          0.143,
          0.021,
        );
    }
    box(p, steel, 0, 0.485, z, 2.342, 0.117, 0.144, 0.011);
    for (let i = -4; i <= 4; i++)
      box(
        p,
        i % 2 ? red : silver,
        i * 0.25,
        0.491,
        z - 0.077,
        0.232,
        0.065,
        0.009,
      );
    decal(
      p,
      textMat("KA 06 AX " + c.n + "01", "#121518", "#ffb22a"),
      0,
      0.899,
      z - 0.09,
      0.499,
      0.128,
      pi,
    );
  }
  if (c.id === 2 && !b.trailer) {
    box(p, black, 0, 1.256, 0, 1.09, 0.151, 1.231);
    for (let s of [-1, 1])
      box(p, iron, 0.349 * s, 1.405, 0, 0.165, 0.365, 0.534, 0.036);
    cyl(p, steel, 0, 1.511, 0, 0.105, 1.015, "x");
    cyl(p, carbon, 0, 1.595, 0, 0.55, 0.142, "y", 32);
    torus(p, steel, 0, 1.651, 0, 0.441, 0.033, "y");
  }
  if (b.trailer) {
    box(p, carbon, 0, 1.679, 0, 1.334, 0.071, 1.377);
    cyl(p, bright, 0, 1.549, 0, 0.093, 0.382);
    for (let s of [-1, 1]) {
      box(p, iron, 0.915 * s, 1.07, -3.02, 0.193, 1.011, 0.2);
      box(p, black, 0.915 * s, 0.57, -3.02, 0.341, 0.076, 0.409);
      rod(p, steel, [0.9 * s, 0.824, -3.02], [0.469 * s, 1.396, -3.982], 0.044);
      for (let z of [-3.32, -4.94])
        box(p, steel, s * 1.109, 1.039, z, 0.065, 0.813, 0.059);
      for (let y of [0.697, 0.979])
        box(p, iron, 1.144 * s, y, -4.13, 0.077, 0.136, 1.91);
    }
  }
  batch(p);
}
export function cargo(root, c) {
  const trailer = c.id === 2,
    z0 = trailer ? -10.39 : c.rear + 0.366,
    end = trailer ? 1.07 : c.front - 1.683;
  const len = end - z0,
    y = trailer ? 1.76 : 1.513,
    body = mat(trailer ? 0xf6ad19 : 0x47515a, 0.31, 0.393);
  const p = group(root, 0, y, z0);
  const ht = trailer ? 1.727 : 1.946;
  box(p, body, 0, 0.052, len / 2, 2.559, 0.14, len, 0.037);
  for (let s of [-1, 1]) {
    box(p, body, 1.211 * s, 0.5 * ht, len / 2, 0.087, ht, len);
    for (let i = 0; i <= (trailer ? 11 : 7); i++) {
      let z = (len * i) / (trailer ? 11 : 7);
      box(p, body, 1.281 * s, ht * 0.5, z, 0.088, ht, 0.123, 0.015);
    }
    for (let v of [0.135, ht - 0.058])
      box(p, body, s * 1.27, v, len / 2, 0.12, 0.136, len + 0.122, 0.01);
    if (trailer)
      for (let k = 1; k < 4; k++)
        box(p, body, 1.253 * s, k * 0.418, len / 2, 0.041, 0.051, len);
    box(
      p,
      trailer ? black : yellow,
      s * 1.337,
      0.171,
      len / 2,
      0.01,
      0.046,
      len,
    );
    for (let j = 0.37; j < len; j += 1.36)
      box(p, silver, 1.34 * s, 0.17, j, 0.012, 0.046, 0.208);
    decal(
      p,
      textMat("A X I O N", trailer ? "#23282e" : "#ebeff0"),
      1.33 * s,
      ht * 0.78,
      len * 0.5,
      0.85,
      0.17,
      (pi * s) / 2,
    );
  }
  for (let z of [0, len]) {
    box(p, body, 0, ht / 2, z, 2.49, ht, 0.109);
    for (let x of [-1.17, -0.57, 0, 0.57, 1.17])
      box(p, body, x, ht / 2, z, 0.106, ht, 0.209);
    box(p, body, 0, ht, z, 2.636, 0.115, 0.245);
  }
  for (let s of [-1, 1]) cyl(p, steel, s * 0.624, 0, 0, 0.125, 0.303, "x");
  if (!trailer) box(p, body, 0, ht + 0.061, len + 0.145, 2.6, 0.083, 0.439);
  return batch(p);
}
