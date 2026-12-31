import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
export const pi = Math.PI,
  V = T.Vector3,
  axis = new V(0, 1, 0),
  axisX = new V(1, 0, 0),
  axisZ = new V(0, 0, 1);
const materials = new Map(),
  geometries = new Map();
export function cached(key, fn) {
  if (!geometries.has(key)) {
    let g = fn();
    g.userData.reuse = true;
    geometries.set(key, g);
  }
  return geometries.get(key);
}
export function mat(c, m = 0.18, r = 0.55) {
  if (c?.isMaterial) return c;
  let key = [c, m, r].join("_");
  if (!materials.has(key))
    materials.set(
      key,
      new T.MeshStandardMaterial({ color: c, metalness: m, roughness: r }),
    );
  return materials.get(key);
}
export const iron = mat(0x333c46, 0.55, 0.44),
  black = mat(0x14191e, 0.23, 0.57),
  carbon = mat(0x252b30, 0.4, 0.52),
  steel = mat(0x818a90, 0.68, 0.4),
  bright = mat(0xc6cbd0, 0.72, 0.28),
  silver = mat(0xe5e8e9, 0.58, 0.31),
  dark = mat(0x090e13, 0.08, 0.62),
  yellow = mat(0xffbb12, 0.32, 0.35),
  red = mat(0xa7120b, 0.3, 0.38),
  orange = mat(0xf47815, 0.33, 0.26);
export function group(parent, x = 0, y = 0, z = 0) {
  let obj = new T.Group();
  obj.position.set(x, y, z);
  parent?.add(obj);
  return obj;
}
export function mesh(p, geo, color, x = 0, y = 0, z = 0) {
  let m = new T.Mesh(geo, mat(color));
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  p.add(m);
  return m;
}
export function box(p, m, x, y, z, sx, sy, sz, r = 0, n = 1) {
  let geo = r
    ? cached(
        [sx, sy, sz, r, n].join(":"),
        () => new RoundedBoxGeometry(sx, sy, sz, n, r),
      )
    : cached("box", () => new T.BoxGeometry());
  let b = mesh(p, geo, m, x, y, z);
  if (!r) b.scale.set(sx, sy, sz);
  return b;
}
export function cyl(p, m, x, y, z, r, len, ax = "y", n = 16, ratio = 1) {
  let o = mesh(
    p,
    cached("c" + n + "-" + ratio, () => new T.CylinderGeometry(ratio, 1, 1, n)),
    m,
    x,
    y,
    z,
  );
  o.scale.set(r, len, r);
  if (ax === "x") o.rotation.z = -pi / 2;
  if (ax === "z") o.rotation.x = pi / 2;
  return o;
}
export function ball(p, m, x, y, z, r) {
  let o = mesh(
    p,
    cached("ball", () => new T.SphereGeometry(1, 12, 8)),
    m,
    x,
    y,
    z,
  );
  o.scale.setScalar(r);
  return o;
}
export function torus(p, m, x, y, z, r, b, ax = "x", n = 36, k = 6) {
  let o = mesh(
    p,
    cached(
      "tor" + [r, b, n, k].join(":"),
      () => new T.TorusGeometry(r, b, k, n),
    ),
    m,
    x,
    y,
    z,
  );
  if (ax === "x") o.rotation.y = pi / 2;
  else if (ax === "y") o.rotation.x = pi / 2;
  return o;
}
export function point(o, a, b) {
  o.position.lerpVectors(a, b, 0.5);
  let d = b.clone().sub(a);
  o.scale.y = d.length();
  o.quaternion.setFromUnitVectors(axis, d.normalize());
  return o;
}
export function rod(p, m, a, b, r, n = 10) {
  return point(cyl(p, m, 0, 0, 0, r, 1, "y", n), new V(...a), new V(...b));
}
export function tube(p, m, points, r, n = 10) {
  return mesh(
    p,
    new T.TubeGeometry(
      new T.CatmullRomCurve3(points.map((a) => new V(...a))),
      n,
      r,
      7,
    ),
    m,
  );
}
export function decal(p, m, x, y, z, w, h, ry = 0) {
  const o = mesh(
    p,
    cached("plane", () => new T.PlaneGeometry()),
    m,
    x,
    y,
    z,
  );
  o.castShadow = false;
  o.scale.set(w, h, 1);
  o.rotation.y = ry;
  return o;
}
export function canvasMap(w, h, paint) {
  let c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  paint(c.getContext("2d"), w, h);
  let t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}
export function ink(key, draw, w = 512, h = 128) {
  if (!materials.has(key))
    materials.set(
      key,
      new T.MeshStandardMaterial({
        map: canvasMap(w, h, draw),
        alphaTest: 0.31,
        roughness: 0.48,
        metalness: 0.14,
      }),
    );
  return materials.get(key);
}
export function textMat(
  text,
  fill = "#eef3f4",
  bg = "",
  font = "bold 80px Arial",
) {
  return ink("label" + [text, fill, bg, font], (c, w, h) => {
    if (bg) {
      c.fillStyle = bg;
      c.fillRect(0, 0, w, h);
    }
    c.fillStyle = fill;
    c.font = font;
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(text, w / 2, h * 0.54, w * 0.94);
  });
}
// Consolidate rigid clusters only. Joints keep their own transforms.
export function batch(root) {
  let packs = new Map();
  root.updateWorldMatrix(true, true);
  let inv = root.matrixWorld.clone().invert();
  root.traverse((o) => {
    if (!o.isMesh) return;
    if (!packs.has(o.material)) packs.set(o.material, []);
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(new T.Matrix4().multiplyMatrices(inv, o.matrixWorld));
    for (let k in g.attributes)
      if (!["position", "normal", "uv"].includes(k)) g.deleteAttribute(k);
    packs.get(o.material).push(g);
    if (!o.geometry.userData.reuse) o.geometry.dispose();
  });
  root.clear();
  for (let [m, gs] of packs) {
    const dest = gs.length === 1 ? gs[0] : mergeGeometries(gs);
    mesh(root, dest, m);
    if (gs.length > 1) gs.forEach((g) => g.dispose());
  }
  return root;
}
export function dispose(root) {
  root.traverse((o) => {
    if (o.geometry && !o.geometry.userData.reuse) o.geometry.dispose();
    if (o.material?.userData.temp) {
      o.material.map?.dispose();
      o.material.dispose();
    }
  });
  root.removeFromParent();
}
