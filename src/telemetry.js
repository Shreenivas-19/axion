import { icon, btn, $, select } from "./interface.js";
import { rad } from "./config.js";
import { contactState } from "./world.js";
const f = (x, d = 1) => (Math.abs(x) < 0.5 * 10 ** -d ? 0 : x).toFixed(d),
  angle = (x) => f(x / rad) + "°",
  rpm = (w) => (w.omega * 30) / Math.PI;
const force = (n) => f(n / 1000) + " kN",
  torque = (n) => f(n, 0) + " Nm";
export const sum = (a) => a.hubs.reduce((v, w) => v + w.F, 0);
export const gear = (s) =>
  s.gear < 0 ? "R" : !s.gear ? "N" : (s.auto ? "D" : "M") + s.gear;
export function name(o) {
  if (o.w)
    return (
      "A" +
      o.w.a.num +
      " · " +
      (o.w.s > 0 ? "Left" : "Right") +
      " · " +
      (o.offset ? (o.offset * o.w.s > 0 ? "Outer" : "Inner") : "Single")
    );
  return (
    "A" +
    o.num +
    " · " +
    {
      tag: "Tag axle",
      front: "Steering axle",
      drive: "Driven axle",
      pusher: "Pusher axle",
      trailer: "Trailer axle",
    }[o.kind]
  );
}
export function list(obj) {
  return Object.entries(obj)
    .map(
      ([k, v]) =>
        '<div class="spaced"><span>' + k + "</span><b>" + v + "</b></div>",
    )
    .join("");
}
export function inspector(o, s) {
  let a = o.w ? o.w.a : o,
    w = o.w;
  const type = a.drive
    ? "Driven"
    : a.trailer
      ? "Trailer"
      : a.liftable
        ? "Aux. steer"
        : "Primary steer";
  const common = {
    Truck: s.c.model,
    Mechanism: type,
    Lift: a.liftable ? f(a.lift * 10) + " / 10" : "Fixed",
  };
  return w
    ? list({
        ...common,
        Contact: o.F ? contactState(w, s) : "Airborne",
        "Wheel speed": f(rpm(w)) + " rpm",
        Steering: angle(w.delta),
        Travel: f(w.travel * 1000, 0) + " mm",
        "Normal load": force(o.F),
        "Hub drive": torque(w.drive),
        "Hub brake": torque(w.braking),
        Slip: f(o.slip * 100) + "%",
        "Slip angle": angle(o.lat),
        Surface: o.material + " · μ " + f(o.mu, 2),
        Traction: force(o.fx),
        Lateral: force(o.fy),
      })
    : list({
        ...common,
        Load: force(sum(a)),
        "Left / right":
          a.hubs.map((w) => f(w.travel * 1000, 0)).join(" / ") + " mm",
        "Beam roll": angle(a.roll),
        Steering: a.hubs.map((w) => angle(w.delta)).join(" / "),
        Differential: a.drive
          ? s.cross > 0.99
            ? "Locked"
            : s.cross
              ? "Syncing"
              : "Open"
          : "—",
        Grounded:
          a.hubs.flatMap((w) => w.tyres).filter((t) => t.F > 0).length +
          " / " +
          (a.dual ? 4 : 2),
      });
}
export function diagram(s) {
  $("diagram").innerHTML =
    '<div class="spaced"><label>Axle loads</label><small>kN</small></div><div class="drawing">' +
    s.axles
      .map((a) => {
        let row = (i) =>
          '<div class="tires" style="min-height:15px;align-content:center">' +
          a.hubs[i].tyres
            .map(
              (t) =>
                '<button aria-label="' +
                name(t) +
                '" id="' +
                t.key +
                '" data-wheel="' +
                t.key +
                '" class="tire"></button>',
            )
            .join("") +
          "</div>";
        return (
          '<div class="ax" ' +
          (a.num === (s.c.id === 2 ? 4 : 3) ? 'style="margin-left:6%"' : "") +
          ">" +
          row(0) +
          row(1) +
          '<button data-wheel="' +
          a.key +
          '" id="' +
          a.key +
          '" class="axle" aria-label="Inspect axle ' +
          a.num +
          '"></button></div>'
        );
      })
      .join("") +
    "</div>";
}
const show = (id, value) => {
  let o = $(id);
  if (o && o.textContent !== String(value)) o.textContent = value;
};
function lamp(id, on, active) {
  $(id).className = active ? "active" : on ? "on" : "";
  $(id).title = active ? "Intervening" : on ? "On" : "Off";
}
export function display(sim, world) {
  show("speed", Math.round(Math.abs(sim.speed) * 3.6));
  show("rpm", Math.round(sim.rpm).toLocaleString("en-US"));
  show("gearNum", gear(sim));
  show("automatic", sim.auto ? "Automatic" : "Manual");
  show("tonnes", f(sim.massKg / 1000, 2) + " t");
  show("pitch", angle(-sim.main.rot.x));
  show("roll", angle(sim.main.rot.z));
  show("slope", angle(slope(sim)));
  show("gearText", "Gear " + gear(sim));
  show("joint", angle(sim.turn));
  if (sim.bodies[1]) show("trPitch", angle(-sim.bodies[1].rot.x));
  for (let [i, bar] of document.querySelectorAll(".meter i").entries())
    bar.classList.toggle("on", sim.rpm > i * 86);
  lamp("tcsLamp", sim.tcs, sim.tcs && sim.cut > 0.03);
  lamp("absLamp", sim.abs, sim.abs && sim.hubs.some((w) => w.abs < 0.95));
  lamp(
    "diffLamp",
    sim.cross + sim.long > 0,
    (sim.cross > 0 && sim.cross < 1) || (sim.long > 0 && sim.long < 1),
  );
  lamp("parkLamp", sim.park, sim.park);
  for (let a of sim.axles) {
    show(a.key, f(sum(a) / 1000));
    $(a.key).title = name(a) + " · " + force(sum(a));
    for (let w of a.hubs)
      for (let t of w.tyres) {
        const button = $(t.key),
          type = t.F ? contactState(w, sim) : a.lift > 0.01 ? "Lift" : "Air";
        button.style.transform = "rotate(" + -w.delta / rad + "deg)";
        button.dataset.status = type;
        button.title = name(t) + " · " + type + " · " + force(t.F);
        show(
          t.key,
          type === "OK"
            ? ""
            : type === "Air" || type === "Lift"
              ? "−"
              : type === "Slip" || type === "Lock"
                ? "!"
                : "•",
        );
      }
  }
  if ($("details") && world.selected)
    $("details").innerHTML = inspector(world.selected, sim);
}
function slope(sim) {
  let n = sim.tyres.filter((t) => t.F > 0);
  return (
    n.reduce(
      (tot, t) =>
        tot +
        Math.atan2(-t.n.x * sim.main.u[2].x - t.n.z * sim.main.u[2].z, t.n.y),
      0,
    ) / Math.max(n.length, 1)
  );
}
export class History {
  constructor() {
    this.clear();
    this.channel = "Speed (km/h)";
  }
  clear() {
    this.last = -1;
    this.rows = [];
  }
  sample(s, force = false) {
    if (!force && s.time - this.last < 0.09) return;
    this.last = s.time;
    let row = {
      "Time (s)": s.time,
      "Speed (km/h)": s.speed * 3.6,
      "Engine (rpm)": s.rpm,
      "Torque (Nm)": s.torque,
      "Pitch (deg)": -s.main.rot.x / rad,
      "Roll (deg)": s.main.rot.z / rad,
      "Articulation (deg)": s.turn / rad,
      "Drive slip (%)": s.maxSlip * 100,
    };
    for (let a of s.axles) {
      let label = "A" + a.num;
      row[label + " load (kN)"] = sum(a) / 1000;
      for (let w of a.hubs) {
        const k = label + (w.s > 0 ? " L" : " R");
        row[k + " wheel rpm"] = rpm(w);
        row[k + " travel (mm)"] = w.travel * 1000;
        row[k + " slip (%)"] = w.slip * 100;
        row[k + " drift (deg)"] = w.side / rad;
      }
    }
    this.rows.push(row);
    if (this.rows.length > 640) this.rows.shift();
  }
  show(s) {
    if (!this.rows.length) this.sample(s);
    const names = Object.keys(this.rows.at(-1)).slice(1);
    if (!names.includes(this.channel)) this.channel = names[0];
    $("modalContent").innerHTML =
      '<div id="stats"></div>' +
      select("channel", "History", names, this.channel) +
      '<canvas class="chart" id="chart" width="970" height="300"></canvas><div class="actions"><button class="wide" id="clear">Clear history</button><button class="wide" id="export">Export CSV ' +
      icon("Download") +
      "</button></div>";
    $("channel").onchange = () => {
      this.channel = $("channel").value;
      this.refresh(s);
    };
    $("clear").onclick = () => {
      this.clear();
      this.sample(s);
      this.refresh(s);
    };
    $("export").onclick = () => {
      const text = [
        Object.keys(this.rows[0]).join(","),
        ...this.rows.map((r) =>
          Object.values(r)
            .map((v) => f(v, 5))
            .join(","),
        ),
      ].join("\n");
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([text], { type: "text/csv" }));
      a.download = "AXION-" + s.c.n + "-tyres.csv";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    };
    this.refresh(s);
  }
  refresh(s) {
    let l = 0,
      r = 0;
    for (let w of s.hubs)
      if (w.s > 0) l += w.F;
      else r += w.F;
    let a = s.hubs.filter((w) => w.abs < 0.95),
      b = s.bodies[1];
    $("stats").innerHTML = list({
      Speed: f(s.speed * 3.6) + " km/h",
      Gear: gear(s),
      Mass: f(s.massKg / 1000, 2) + " t",
      Torque: torque(s.torque),
      Left: force(l),
      Right: force(r),
      "Stability*": Math.min(l, r) / (l + r) < 0.16 ? "Light side" : "Balanced",
      Grounded: s.tyres.filter((t) => t.F > 0).length + " / " + s.c.n,
      Pitch: angle(-s.main.rot.x),
      Roll: angle(s.main.rot.z),
      Slope: angle(slope(s)),
      "Drive slip": f(s.maxSlip * 100) + "%",
      "TCS cut": s.tcs
        ? f(s.cut * 100, 0) + "%" + (s.cut ? " · " + s.worst?.key.slice(3) : "")
        : "Off",
      ABS: s.abs ? (a.length ? a.length + " hubs" : "Ready") : "Off",
      "Brake sum": torque(s.hubs.reduce((v, w) => v + w.braking, 0)),
      "Lock X / I": f(s.cross * 100, 0) + " / " + f(s.long * 100, 0) + "%",
      ...(b
        ? {
            Hitch: angle(s.turn),
            "Pin load": force(s.pinForce),
            "Trailer pitch": angle(-b.rot.x),
            "Trailer mass": f(b.m / 1000, 2) + " t",
          }
        : {}),
    });
    let ctx = $("chart").getContext("2d"),
      v = this.rows.map((r) => r[this.channel]),
      max = Math.max(...v),
      min = Math.min(...v),
      range = Math.max(1, max - min);
    ctx.clearRect(0, 0, 970, 300);
    ctx.lineWidth = 1;
    ctx.strokeStyle = "#333941";
    ctx.font = "20px Mono,monospace";
    ctx.fillStyle = "#c0c6ce";
    for (let j = 0; j <= 4; j++) {
      let y = 27 + j * 55;
      ctx.fillText(f(min + range * (1 - j / 4)), 13, y + 5);
      ctx.beginPath();
      ctx.moveTo(118, y);
      ctx.lineTo(952, y);
      ctx.stroke();
    }
    ctx.fillText(f(this.rows[0]["Time (s)"]) + " s", 117, 284);
    ctx.fillText(f(this.last) + " s", 835, 284);
    ctx.beginPath();
    ctx.lineWidth = 4;
    ctx.strokeStyle = "#ffc32b";
    v.forEach((n, i) =>
      ctx.lineTo(
        118 + (834 * i) / Math.max(1, v.length - 1),
        247 - (220 * (n - min)) / range,
      ),
    );
    ctx.stroke();
  }
}
