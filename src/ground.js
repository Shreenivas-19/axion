import * as T from "three";
import { height, surfaces, obstacle, lanes, rad, smooth } from "./config.js";
import {
  mat,
  group,
  mesh,
  cyl,
  box,
  batch,
  pi,
  V,
  black,
  carbon,
  steel,
  bright,
  orange,
  yellow,
  silver,
  dark,
  decal,
  textMat,
  canvasMap,
  dispose,
} from "./parts.js";
function noise(seed = 2217) {
  return () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
}
function asphalt() {
  let rand = noise();
  const tex = canvasMap(1024, 1024, (c, w, h) => {
    let img = c.createImageData(w, h);
    for (let i = 0; i < img.data.length; i += 4) {
      let col = 163 + 49 * (rand() + rand() - 1) + 6 * (rand() - 0.5);
      img.data.set([col, col, col, 255], i);
    }
    c.putImageData(img, 0, 0);
    for (let i = 0; i < 3400; i++) {
      c.globalAlpha = 0.012 + rand() * 0.054;
      c.fillStyle = rand() < 0.52 ? "#101721" : "#eeeeea";
      c.beginPath();
      c.ellipse(
        rand() * w,
        rand() * h,
        rand() * 32,
        rand() * 15,
        rand() * pi,
        0,
        pi * 2,
      );
      c.fill();
    }
    for (let i = 0; i < 12; i++) {
      c.globalAlpha = 0.13;
      c.lineWidth = 0.45 + rand() * 0.89;
      c.strokeStyle = "#1a1e1f";
      let x = rand() * w,
        y = rand() * h;
      c.beginPath();
      c.moveTo(x, y);
      for (let j = 0; j < 8; j++) {
        x += rand() * 24 - 4;
        y += rand() * 15 - 8;
        c.lineTo(x, y);
      }
      c.stroke();
    }
  });
  tex.wrapS = tex.wrapT = T.RepeatWrapping;
  return tex;
}
const asphaltMat = new Map();
function roadMat(color, rough = 0.89) {
  if (!asphaltMat.has("map")) asphaltMat.set("map", asphalt());
  if (!asphaltMat.has(color))
    asphaltMat.set(
      color,
      new T.MeshStandardMaterial({
        map: asphaltMat.get("map"),
        color,
        roughness: rough,
        metalness: 0.04,
      }),
    );
  return asphaltMat.get(color);
}
function patch(root, road, material, x0, z0, x1, z1, nx, nz) {
  let verts = [],
    uv = [],
    ind = [];
  for (let j = 0; j <= nz; j++)
    for (let i = 0; i <= nx; i++) {
      let x = x0 + ((x1 - x0) * i) / nx,
        z = z0 + ((z1 - z0) * j) / nz;
      verts.push(x, height(x, z, road), z);
      uv.push(x / 7, z / 7);
      let k = j * (nx + 1) + i;
      if (j < nz && i < nx)
        ind.push(k, k + nx + 1, k + 1, k + 1, k + nx + 1, k + nx + 2);
    }
  let g = new T.BufferGeometry();
  g.setAttribute("position", new T.Float32BufferAttribute(verts, 3));
  g.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  g.setIndex(ind);
  g.computeVertexNormals();
  let m = mesh(root, g, material);
  m.castShadow = false;
}
function ground(root, o) {
  const asphalt = roadMat(0x90959c);
  let edges = new Set([-115, 115]);
  for (let i = 0; i < 9; i++) {
    const x = lanes[i].x,
      d = i === 5 ? 15 : i === 6 || i === 7 ? 4.6 : 5.5;
    edges.add(x - d);
    edges.add(x + d);
    let left = x - d,
      right = x + d;
    if (i === 6 || i === 7) {
      let m = roadMat(surfaces[o.slippery][1], 0.24);
      patch(root, o, asphalt, left, -109, right, -72, 1, 1);
      patch(root, o, asphalt, left, 68, right, 110, 1, 1);
      patch(root, o, i === 6 || o.flip ? m : asphalt, left, -72, x, 68, 1, 1);
      patch(root, o, i === 6 || !o.flip ? m : asphalt, x, -72, right, 68, 1, 1);
    } else if (i === 8) patch(root, o, asphalt, left, -109, right, 110, 1, 1);
    else {
      let end = i === 5 ? 58 : 32;
      patch(root, o, asphalt, left, -109, right, -33, 1, 1);
      patch(root, o, asphalt, left, end, right, 110, 1, 1);
      patch(
        root,
        o,
        asphalt,
        left,
        -33,
        right,
        end,
        i === 5 ? 80 : i === 0 ? 12 : i === 3 ? 74 : 42,
        i === 5 ? 248 : i === 0 ? 560 : 314,
      );
    }
  }
  const limits = Array.from(edges).sort((a, b) => a - b);
  for (let i = 0; i < limits.length; i += 2)
    patch(root, o, asphalt, limits[i], -109, limits[i + 1], 110, 1, 1);
  // Painted strips conform to the same height profile as contacts.
  let bins = new Map();
  const line = (
    col,
    x0,
    z0,
    x1,
    z1,
    w = 0.114,
    step = 0.34,
    offset = 0.009,
  ) => {
    const n = Math.max(1, Math.ceil(Math.hypot(x1 - x0, z1 - z0) / step)),
      angle = Math.atan2(x1 - x0, z1 - z0);
    if (!bins.has(col)) bins.set(col, []);
    let data = bins.get(col);
    let last;
    for (let k = 0; k <= n; k++) {
      let x = x0 + ((x1 - x0) * k) / n,
        z = z0 + ((z1 - z0) * k) / n;
      let pts = [-1, 1].map((s) => {
        let a = x + s * w * 0.5 * Math.cos(angle),
          b = z - s * w * 0.5 * Math.sin(angle);
        return [a, height(a, b, o) + offset, b];
      });
      if (k)
        data.push(
          ...last[0],
          ...pts[0],
          ...last[1],
          ...last[1],
          ...pts[0],
          ...pts[1],
        );
      last = pts;
    }
  };
  let white = 0xe9e7d9,
    gold = 0xffb719,
    ink = 0x303238;
  for (let i = 0; i < 9; i++) {
    const x = lanes[i].x;
    for (let s of [-1, 1]) {
      let lane = x + 3.41 * s;
      line(white, lane, -72, lane, i === 5 ? 65 : 29, 0.129);
      line(gold, x + 3.73 * s, -72, x + 3.73 * s, i === 5 ? 65 : 29, 0.062);
      for (let j = -70; j < (i === 5 ? 64 : 28); j += 4.5)
        line(white, x + 2.92 * s, j, x + 2.92 * s, j + 1.41, 0.086);
      for (let j = -55; j < -35; j += 6)
        line(gold, x + 3.06 * s, j, x + 1.97 * s, j, 0.114);
      line(white, x + 1.03 * s, -35.74, x, -34.82, 0.181);
    }
    line(white, x - 3.4, -33.98, x + 3.4, -33.98, 0.25);
    line(gold, x - 3.4, -55, x + 3.4, -55, 0.101);
  }
  for (let i = 0; i < 4; i++) {
    let z = obstacle(0, i, o),
      d = [1.37, 1.22, 0.6, 2.63][i];
    for (let j = 0; j < 24; j++) {
      let x = -4.14 + j * 0.36;
      line(
        j % 2 ? gold : ink,
        x - 0.12,
        z - d,
        x + 0.12,
        z + d,
        0.394,
        0.048,
        0.017,
      );
    }
  }
  for (let l = 1; l <= 2; l++)
    for (let j = 0; j < (l === 1 ? 1 : 5); j++) {
      let s = l === 1 ? (o.side === "Left" ? 1 : -1) : j % 2 ? -1 : 1;
      for (let i = 0; i < 4; i++)
        line(
          i % 2 ? gold : ink,
          16 * l + s * 0.55,
          -29 + j * 6 + 0.16 * i,
          16 * l + s * 3.11,
          -29 + j * 6 + 0.16 * i,
          0.168,
        );
    }
  // Raised edges, direction chevrons and the limits of each depression.
  for (let l of [1, 2])
    for (let j = 0; j < (l === 1 ? 1 : 5); j++) {
      let start = -29 + j * 6,
        end = start + (l === 1 ? 2 * o.run + o.platform : 5.8),
        s = l === 1 ? (o.side === "Left" ? 1 : -1) : j % 2 ? -1 : 1;
      for (let dir of l === 1 && o.side === "Both" ? [1, -1] : [s]) {
        let xc = l * 16;
        for (let edge of [0.52, 2.69])
          line(
            gold,
            xc + edge * dir,
            start,
            xc + edge * dir,
            end,
            0.094,
            0.066,
            0.021,
          );
        for (let k = 0; k < (l === 1 ? 4 : 2); k++) {
          let z = start + 0.89 + ((end - start - 2) * k) / (l === 1 ? 3 : 1);
          for (let sign of [-1, 1])
            line(
              white,
              xc + (1.55 + 0.68 * sign) * dir,
              z,
              xc + 1.55 * dir,
              z + 0.46,
              0.073,
              0.06,
              0.027,
            );
        }
      }
    }
  for (let j = 0; j < 5; j++) {
    const x = 48 + (j % 2 ? -1 : 1),
      z = -27.2 + 5 * j;
    if (j === 2) {
      for (let s of [-1, 1])
        line(gold, 45.35, z + s * 2.12, 50.65, z + s * 2.12, 0.082);
      continue;
    }
    for (let i = 0; i < 36; i++) {
      const a = (i * pi) / 18,
        b = ((i + 1) * pi) / 18;
      if (i % 3 !== 2)
        line(
          gold,
          x + 1.098 * Math.cos(a),
          z + 1.4 * Math.sin(a),
          x + 1.098 * Math.cos(b),
          z + 1.4 * Math.sin(b),
          0.072,
        );
    }
  }
  // Circular pad, L-turns, slalom, reverse bay.
  for (let r of [8, 12, 16, 20, 24, 28]) {
    for (let i = 0; i < 144; i++) {
      if (r % 8 === 0 && i % 2 === 0) continue;
      const a = (i * 2 * pi) / 144,
        b = ((i + 1) * 2 * pi) / 144;
      line(
        r === 20 ? gold : white,
        r * Math.cos(a),
        63 + r * Math.sin(a),
        r * Math.cos(b),
        63 + r * Math.sin(b),
        0.124,
      );
    }
  }
  for (let s of [-1, 1]) {
    let last;
    for (let j = -43; j < 60; j++) {
      let x =
        65 + 4.25 * s + 7 * smooth((j + 37) / 13) * Math.sin((j + 37) * 0.089);
      if (last) line(white, last, j - 1, x, j, 0.137);
      last = x;
    }
    line(gold, 92 + s * 2.45, -89, 92 + s * 2.45, -51);
    line(white, 92 + s * 3.3, -42, 92 + s * 3.3, 42);
    for (let j = 0; j < 40; j++) {
      let a = ((pi / 2) * j) / 40,
        b = ((pi / 2) * (j + 1)) / 40,
        r = 14 + s * 3.3;
      line(
        white,
        92 - 14 + r * Math.cos(a),
        42 + r * Math.sin(a),
        92 - 14 + r * Math.cos(b),
        42 + r * Math.sin(b),
      );
      line(white, 78, 42 + r, 44, 42 + r);
    }
  }
  line(gold, 89.5, -89, 94.5, -89, 0.216);
  for (let [color, data] of bins) {
    let geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(data, 3));
    geo.computeVertexNormals();
    const m = mesh(root, geo, mat(color, 0, 0.95));
    m.castShadow = false;
  }
}
function fittings(p) {
  const frame = group(p);
  const cone = (x, z) => {
    box(frame, carbon, x, 0.033, z, 0.381, 0.063, 0.381);
    cyl(frame, orange, x, 0.201, z, 0.159, 0.312, "y", 10, 0.542);
    cyl(frame, silver, x, 0.408, z, 0.087, 0.126, "y", 10, 0.65);
    cyl(frame, orange, x, 0.518, z, 0.059, 0.113, "y", 10, 0.57);
  };
  for (let l of lanes.slice(0, 9)) {
    const x = l.x;
    for (let s of [-1, 1]) {
      for (let z of [-59, -50, -34, 31]) cone(x + s * 4.52, z);
    }
    let z = -64;
    const pole = x - 4.89;
    cyl(frame, steel, pole, 0.798, z, 0.048, 1.6);
    box(frame, carbon, pole, 1.649, z, 2.227, 0.663, 0.082);
    for (let s of [-1, 1]) {
      decal(
        frame,
        textMat(
          String(l.id + 1).padStart(2, "0") + "   " + l.name.toUpperCase(),
          "#f5f7f8",
          "#22282d",
          "bold 63px Arial",
        ),
        pole,
        1.672,
        z + s * 0.045,
        2.108,
        0.526,
        s < 0 ? pi : 0,
      );
    }
    box(frame, yellow, pole, 1.36, z, 2.231, 0.063, 0.091);
  }
  for (let i = 0; i < 24; i++) {
    let u = (i * pi) / 12;
    cone(29 * Math.cos(u), 63 + 29 * Math.sin(u));
  }
  // Perimeter parapets, delineators, test markings and double-headed light masts.
  for (let j = 0; j < 4; j++) {
    const side = group(frame);
    side.rotation.y = (j * pi) / 2;
    const z = j % 2 ? 108 : 102;
    box(side, mat(0xadb1ad), 0, 0.405, z, 226, 0.817, 0.751);
    box(side, steel, 0, 1.255, z, 226, 0.068, 0.081);
    for (let k = -110; k <= 110; k += 5) {
      box(side, steel, k, 0.791, z, 0.082, 1.5, 0.093);
      box(side, carbon, k, 0.451, z - 0.39, 2.486, 0.311, 0.042);
      box(side, yellow, k + 2.5, 0.451, z - 0.39, 2.486, 0.311, 0.042);
      if ((k + 10) % 30 === 0) {
        cyl(side, steel, k, 4.52, z, 0.101, 9, "y", 8, 0.65);
        box(side, steel, k, 9, z, 3, 0.095, 0.154);
        for (let s of [-1, 1])
          box(
            side,
            ironShade(),
            k + s * 1.32,
            9.037,
            z - 0.24,
            0.478,
            0.171,
            0.833,
          );
      }
    }
  }
  for (let x of [-68, -38.5, -8, 24, 55]) {
    for (let z of [-86, 80]) {
      const off = z === -66 ? 9.35 : 7.95;
      cyl(frame, steel, x, off * 0.5, z, 0.074, off, "y", 9, 0.68);
      box(frame, steel, x, off, z, 2.85, 0.078, 0.1);
      for (let s of [-1, 1])
        box(frame, carbon, x + s * 1.355, off, z, 0.53, 0.126, 0.58);
      box(frame, steel, x, 0.4, z, 0.294, 0.81, 0.29);
    }
  }
  batch(frame);
}
function ironShade() {
  return carbon;
}
export function backdrop(scene) {
  const sky = new T.Mesh(
    new T.SphereGeometry(700, 56, 28),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec3 v;
 float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float noise(vec2 p){vec2 a=floor(p),q=fract(p);q=q*q*(3.-2.*q);return mix(mix(hash(a),hash(a+vec2(1.,0.)),q.x),mix(hash(a+vec2(0.,1.)),hash(a+1.),q.x),q.y);}
 void main(){vec3 d=normalize(v);float h=max(.0,d.y);
 vec3 c=mix(vec3(.83,.894,.93),vec3(.097,.34,.67),smoothstep(0.,.337,pow(h,.75)));
 vec2 uv=d.xz*2.35/(h+.035);float f=0.;float a=.48;
 for(int i=0;i<5;i++){f+=noise(uv)*a;uv*=2.13;a*=.53;}
 c=mix(c,vec3(1.,.997,.979),smoothstep(.5,.8,f)*.75*smoothstep(.015,.19,h));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  scene.add(sky);
  const rand = noise(733);
  for (let j = 0; j < 3; j++) {
    let pos = [],
      idx = [],
      colors = [];
    const count = 640;
    for (let i = 0; i <= count; i++) {
      let a = (i * 2 * pi) / count,
        dist = 351 - j * 80;
      let y =
        6.4 +
        (2 - j) * 10 +
        Math.sin(a * 6 + j) * 4 +
        Math.cos(a * 18 - j) * 2.8 +
        Math.sin(a * 45 - 2 * j) * 1.3 +
        (rand() - 0.4) * 3.95;
      for (let k = 0; k < 4; k++) {
        let r = dist - (3 - k) * 13 + rand() * 3;
        pos.push(r * Math.cos(a), k ? (y * k) / 3 : -33, r * Math.sin(a));
        let col = new T.Color([0x91a6b8, 0x708794, 0x64786e][j]).multiplyScalar(
          0.68 + k * 0.115 + rand() * 0.148,
        );
        colors.push(col.r, col.g, col.b);
        let v = i * 4 + k;
        if (i < count && k < 3) idx.push(v, v + 4, v + 1, v + 4, v + 5, v + 1);
      }
    }
    let g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    g.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
    g.setIndex(idx);
    scene.add(
      new T.Mesh(
        g,
        new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }),
      ),
    );
  }
  const base = mesh(
    scene,
    new T.PlaneGeometry(1200, 1200),
    mat(0xb1ad99),
    0,
    -0.165,
    0,
  );
  base.rotation.x = -pi / 2;
  base.castShadow = false;
  scene.fog = new T.FogExp2(0xd8e5f0, 0.0053);
  return sky;
}
export class Ground {
  constructor(scene, o) {
    this.group = group(scene);
    fittings(this.group);
    this.set(o);
  }
  set(o) {
    if (this.terrain) dispose(this.terrain);
    this.terrain = group(this.group);
    ground(this.terrain, o);
  }
}
