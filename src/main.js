import "./style.css";
import { Simulation } from "./dynamics.js";
import { World, views, modes } from "./world.js";
import { lanes, defaults, clamp, rad, dt } from "./config.js";
import { shell, panel, lab, $, btn, icon, help, select } from "./interface.js";
import { History, diagram, display, name } from "./telemetry.js";
const loading = (t) => (document.querySelector("#loading p").textContent = t);
const waitFrame = () =>
  new Promise((resolve) => requestAnimationFrame(resolve));
function prefs(name, value) {
  try {
    if (value !== undefined) localStorage.setItem("axion-" + name, value);
    return localStorage.getItem("axion-" + name);
  } catch {
    return null;
  }
}
shell();
let sim = new Simulation(),
  rate = 1,
  paused = false,
  tab = 0,
  world,
  dirty = true,
  keys = new Set(),
  history = new History();
const small = matchMedia(
  "(max-width:800px), (pointer:coarse) and (max-width:1050px)",
);
let quality = prefs("quality") || (small.matches ? "Medium" : "High");
if (!["Low", "Medium", "High"].includes(quality)) quality = "High";
let last = 0,
  uiTime = 0,
  cameraId = 0,
  timeout = 0,
  acc = 0;
const pressed = (el, y) => el.setAttribute("aria-pressed", !!y);
const each = (q, fn) => document.querySelectorAll(q).forEach(fn);
const on = (id, fn) => {
  if ($(id)) $(id).onclick = fn;
};
const road = sim.road;
function notice(msg) {
  $("toast").hidden = false;
  $("toast").textContent = msg;
  clearTimeout(timeout);
  timeout = setTimeout(() => ($("toast").hidden = true), 3000);
}
function pause(v) {
  paused = v;
  document.body.classList.toggle("paused", paused);
  $("play").innerHTML = icon(paused ? "Play" : "Pause");
  $("play").title = paused ? "Resume  (P)" : "Pause  (P)";
  $("play").setAttribute("aria-label", $("play").title);
  $("state").textContent = paused ? "Paused" : "Live";
  acc = 0;
  dirty = true;
}
function single() {
  pause(true);
  if (!sim.stop) {
    sim.step();
    history.sample(sim, true);
    world.record();
    world.invalid = true;
  }
}
function slow(n) {
  rate = n;
  each("[data-rate]", (b) => pressed(b, +b.dataset.rate === rate));
}
function option(id, i) {
  let el = $(id);
  el.value = String(i);
  $(id + "Text").textContent = el.selectedOptions[0].textContent;
}
function camera(n, instant = false) {
  if (views[n] === "Coupling" && sim.c.id !== 2) n = views.indexOf("Free");
  cameraId = n;
  option("camera", n);
  world.setCamera(views[n], instant);
  dirty = true;
}
function mode(n) {
  option("mode", n);
  world.setMode(modes[n]);
  dirty = true;
}
function refs() {
  return [...sim.axles, ...sim.tyres];
}
function inspect(o) {
  world.selected = o || null;
  dirty = true;
  $("focus").hidden = !o;
  if (!o) {
    $("focus").innerHTML = "";
    return;
  }
  const objects = refs();
  $("focus").innerHTML =
    '<div class="spaced"><h2>' +
    icon("Focus") +
    " Inspector</h2>" +
    btn("unfocus", "X", "Close inspector") +
    '</div><select id="part" aria-label="Component">' +
    objects
      .map(
        (t) =>
          "<option " +
          (t === o ? "selected" : "") +
          ' value="' +
          t.key +
          '">' +
          name(t) +
          "</option>",
      )
      .join("") +
    '</select><div id="details"></div><button class="wide" id="zoom">' +
    icon("Camera") +
    "Focus camera</button>";
  on("unfocus", () => inspect(null));
  $("part").onchange = (e) =>
    inspect(objects.find((t) => t.key === e.target.value));
  on("zoom", () => camera(o.w ? 7 : 8));
  if (world.camera === "Wheel" || world.camera === "Axle") camera(o.w ? 7 : 8);
}
function popup(title, body) {
  $("modalContent").innerHTML = body;
  $("modalTitle").textContent = title;
  for (let k of [...keys]) pedal(k, false);
  if (!$("popup").open) $("popup").showModal();
}
function showGuide() {
  popup("Driving guide", help);
}
function labs() {
  popup(
    "Mechanical experiments",
    lab
      .map(
        ([title, l, v], i) =>
          '<button data-lab="' +
          i +
          '" class="preset"><b>' +
          String(i + 1).padStart(2, "0") +
          "</b><span>" +
          title +
          "<small>" +
          lanes[l].name +
          " · " +
          v +
          " camera</small></span>" +
          icon("ChevronRight") +
          "</button>",
      )
      .join(""),
  );
  each(
    "[data-lab]",
    (b) =>
      (b.onclick = () => {
        let i = +b.dataset.lab,
          [title, l, v, m, tip] = lab[i];
        $("popup").close();
        let id = i === 7 ? 2 : i === 6 && sim.c.id === 2 ? 0 : sim.c.id;
        if (i === 2 || i === 3) {
          road.slippery = "Ice";
          road.flip = false;
          road.friction = 1;
          world.ground.set(road);
        }
        reset(id, l, true);
        sim.tcs = !(i === 2 || i === 3);
        sim.abs = true;
        sim.auto = true;
        sim.park = false;
        sim.lock = false;
        sim.inter = false;
        world.contact = i === 1;
        world.path = i === 7;
        mode(modes.indexOf(m));
        camera(views.indexOf(v), true);
        slow([0, 1, 9].includes(i) ? 0.5 : 1);
        pause(false);
        $("hint").hidden = false;
        $("hint").innerHTML =
          "<span>" +
          tip +
          "</span>" +
          btn("hideHint", "X", "Hide experiment tip");
        on("hideHint", () => ($("hint").hidden = true));
        makePanel(0);
        if (small.matches) collapse(true);
      }),
  );
}
function settings() {
  popup(
    "Simulation settings",
    select("quality", "Graphics quality", ["Low", "Medium", "High"], quality) +
      '<p>Low reduces tread detail, pixel density and shadow resolution. Physics stays at 120 Hz on every setting.</p><button class="wide" id="homeView">' +
      icon("Focus") +
      ' Centre orbit camera</button><button class="wide" id="settingsHelp">' +
      icon("Keyboard") +
      " Driving controls</button><h3>AXION · Shreenivas Honnalli</h3><p>Heavy Vehicle Dynamics Laboratory<br>Explore the mechanics behind every mile.</p>",
  );
  $("quality").onchange = (e) => {
    quality = e.target.value;
    prefs("quality", quality);
    inspect(null);
    world.setQuality(quality);
    dirty = true;
  };
  on("homeView", () => {
    camera(0, true);
    $("popup").close();
  });
  on("settingsHelp", showGuide);
}
function fill(input, val) {
  if (!input) return;
  if (val !== undefined && document.activeElement !== input) input.value = val;
  const num = +input.value,
    min = +input.min,
    max = +input.max;
  const p = ((num - min) * 100) / (max - min),
    center = min < 0 ? 50 : 0,
    lo = Math.min(p, center),
    hi = Math.max(p, center);
  const stops = [
    ["#414750", lo],
    ["#ffc32b", lo],
    ["#ffc32b", hi],
    ["#414750", hi],
  ];
  input.style.setProperty(
    "--fill",
    "linear-gradient(90deg," +
      stops.map(([col, x]) => col + " " + x + "%").join(",") +
      ")",
  );
  let value = num.toFixed(+input.step < 1 ? 1 : 0);
  $(input.id + "Out").textContent = value + input.dataset.unit;
}
function rangeBind(id, fn, onchange = false) {
  const el = $(id);
  if (!el) return;
  fill(el);
  el.oninput = () => {
    fill(el);
    if (!onchange) fn(+el.value);
  };
  el.onchange = () => {
    if (onchange) fn(+el.value);
    if (el.matches(":not(:focus-visible)")) el.blur();
  };
  el.addEventListener("pointerup", () => setTimeout(() => el.blur(), 0));
}
function isMoving() {
  return Math.abs(sim.speed) > 0.15 || Math.abs(sim.main.v.x) > 0.31;
}
function editTrack(k, v) {
  if (isMoving() || sim.tip > 0.001) {
    notice("Stop the truck and lower the bed to edit the track.");
    makePanel(2);
    return;
  }
  const pos = $("controls").scrollTop;
  if (k === "defaults") Object.assign(road, defaults);
  else if (k === "angle") {
    road.run = clamp(road.rise / Math.tan(v * rad), 2, 9);
    road.rise = clamp(road.run * Math.tan(v * rad), 0.1, 0.48);
  } else road[k] = v;
  world.ground.set(road);
  reset(sim.c.id, sim.lane);
  $("controls").scrollTop = pos;
}
function parking() {
  if (sim.tip || sim.tipTarget)
    return notice("Lower the bed to release the parking brake.");
  sim.park = !sim.park;
  refresh();
}
function gear(n) {
  if (!sim.changeGear(n))
    notice("Brake to a stop and lower the bed before changing direction.");
  refresh();
}
function refresh() {
  if (!world) return;
  if ($("park")) {
    if (tab === 0) pressed($("park"), sim.park);
    else $("park").setAttribute("aria-checked", sim.park);
  }
  if (tab === 0) {
    each("[data-gear]", (b) =>
      pressed(b, +b.dataset.gear === Math.sign(sim.gear)),
    );
    $("manual").hidden = sim.auto;
    for (let id of ["throttle", "brake", "steer"])
      fill($(id), Math.round(sim[id] * 100));
  } else if (tab === 1) {
    for (let [id, val] of [
      ["lock", sim.cross],
      ["inter", sim.long],
    ]) {
      let el = $(id);
      el.setAttribute("aria-checked", val === 1);
      el.previousElementSibling.querySelector("small").textContent =
        val > 0 && val < 1
          ? "Synchronising · " + Math.round(val * 100) + "%"
          : val === 1
            ? "Locked"
            : id === "lock"
              ? "Couple left and right wheels"
              : "Couple the driven tandem";
    }
  }
}
function makePanel(n) {
  tab = n;
  panel(sim, n, world);
  each("[data-tab]", (b) => pressed(b, +b.dataset.tab === n));
  if (n === 0) {
    each("[data-gear]", (b) => (b.onclick = () => gear(+b.dataset.gear)));
    on("minus", () => gear(Math.max(1, sim.gear - 1)));
    on("plus", () => gear(clamp(sim.gear + 1, 1, 8)));
    on("park", parking);
    on("center", () => {
      sim.steer = 0;
      refresh();
    });
    for (let id of ["throttle", "brake", "steer"])
      rangeBind(id, (v) => {
        if (id === "throttle" && (sim.tip || sim.tipTarget)) {
          notice("Lower the tipper bed before driving.");
          return;
        }
        if (id === "brake" && v) sim.throttle = 0;
        sim[id] = v / 100;
      });
    for (let a of sim.axles.filter((a) => a.liftable))
      rangeBind("lift" + a.num, (v) => {
        if (
          v > a.target * 10 &&
          (Math.abs(sim.speed) * 3.6 > 12 || sim.payload > 0.35)
        ) {
          notice("Raise axles below 12 km/h and at 35% payload or less.");
          $("lift" + a.num).value = a.target * 10;
          fill($("lift" + a.num));
          return;
        }
        a.target = v / 10;
      });
    rangeBind(
      "load",
      (v) => {
        if (
          isMoving() ||
          sim.tip ||
          sim.tipTarget ||
          (v > 35 && sim.axles.some((a) => a.lift + a.target > 0.001))
        ) {
          notice("Stop, lower the bed and lower all axles for heavy loads.");
          $("load").value = sim.payload * 100;
          fill($("load"));
          return;
        }
        sim.payload = v / 100;
        sim.mass();
        sim.bodies.forEach((b) => b.oldP.copy(b.p));
        dirty = true;
      },
      true,
    );
    rangeBind("ride", (v) => {
      sim.ride = v;
      world.invalid = true;
    });
    rangeBind("tip", (v) => {
      if (
        v > 0 &&
        (isMoving() ||
          sim.payload > 0 ||
          Math.abs(sim.main.rot.x) > 0.03 ||
          Math.abs(sim.main.rot.z) > 0.03)
      ) {
        notice("Tip only on level ground with an empty, stationary truck.");
        $("tip").value = sim.tipTarget * 10;
        fill($("tip"));
        return;
      }
      sim.tipTarget = v / 10;
      if (v) {
        sim.park = true;
        sim.gear = 0;
        sim.throttle = 0;
      }
    });
    on("coupling", () => camera(9));
  } else if (n === 1) {
    for (let id of [
      "tcs",
      "abs",
      "engine",
      "aux",
      "lock",
      "inter",
      "auto",
      "park",
      "contact",
      "path",
      "collision",
    ])
      on(id, () => {
        if (id === "park") return parking();
        const obj = ["contact", "path", "collision"].includes(id) ? world : sim;
        obj[id] = !obj[id];
        if (id === "path") world.trail = [];
        if (id === "tcs" && !sim.tcs) sim.cut = 0;
        if (id === "abs" && !sim.abs) for (let w of sim.hubs) w.abs = 1;
        $(id).setAttribute("aria-checked", obj[id]);
        if (paused && ["inter", "lock"].includes(id))
          notice("Resume or step to synchronise the shafts.");
        dirty = true;
      });
    on("inspect", () => {
      inspect(sim.axles[0]);
      if (small.matches) collapse(true);
    });
  } else {
    for (let id of [
      "bump",
      "spacing",
      "rise",
      "run",
      "platform",
      "angle",
      "depth",
      "bank",
      "grade",
      "friction",
    ])
      rangeBind(
        id,
        (v) =>
          editTrack(
            id,
            ["bump", "rise", "depth", "friction"].includes(id) ? v / 100 : v,
          ),
        true,
      );
    $("surface").onchange = (e) => editTrack("slippery", e.target.value);
    $("side").onchange = (e) => editTrack("side", e.target.value);
    on("flip", () => editTrack("flip", !road.flip));
    on("defaults", () => editTrack("defaults"));
  }
  refresh();
}
function reset(id = sim.c.id, lane = sim.lane, fresh = false) {
  release();
  inspect(null);
  if (fresh || id !== sim.c.id) sim = new Simulation(id, lane, road);
  else {
    sim.lane = lane;
    sim.reset();
  }
  world.load(sim);
  history.clear();
  history.sample(sim);
  $("camera").options[9].disabled = id !== 2;
  if (id !== 2 && cameraId === 9) cameraId = 0;
  camera(cameraId, true);
  option("site", lane);
  each("[data-truck]", (b) => pressed(b, id === +b.dataset.truck));
  diagram(sim);
  makePanel(tab);
  $("halt").hidden = true;
  $("hint").hidden = true;
  acc = 0;
  dirty = true;
  last = performance.now();
}
function collapse(v) {
  document.body.classList.toggle("collapsed", v);
}
function release() {
  keys.clear();
  sim.throttle = 0;
  sim.brake = 0;
  sim.steer = 0;
  refresh();
}
function pedal(code, down) {
  if (down) keys.add(code);
  else keys.delete(code);
  if (code === "w") sim.throttle = down && !sim.tip && !sim.tipTarget ? 1 : 0;
  if (code === "s") {
    sim.brake = down ? 1 : 0;
    if (down) sim.throttle = 0;
  }
  if (code === "a" || code === "d")
    sim.steer = Number(keys.has("d")) - Number(keys.has("a"));
}
const normKey = (e) =>
  ({ arrowleft: "a", arrowright: "d", arrowup: "w", arrowdown: "s" })[
    e.key.toLowerCase()
  ] || e.key.toLowerCase();
function bind() {
  on("settings", settings);
  on("help", showGuide);
  on("keyInfo", showGuide);
  on("experiments", labs);
  on("close", () => $("popup").close());
  on("data", () => {
    popup("Live telemetry", "");
    history.show(sim);
    $("modalContent").insertAdjacentHTML(
      "beforeend",
      "<p>* Relative left and right support only. A light side carries less than 16% of total support.</p>",
    );
  });
  $("popup").onclose = () => $("modalContent").replaceChildren();
  $("diagram").onclick = (e) => {
    let v = e.target.closest("[data-wheel]");
    if (v) inspect(refs().find((o) => o.key === v.dataset.wheel));
  };
  on("play", () => pause(!paused));
  on("step", single);
  on("reset", () => {
    reset();
    pause(false);
  });
  on("collapse", () => collapse(true));
  on("open", () => collapse(false));
  on("full", async () => {
    try {
      if (!document.fullscreenElement)
        await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch {
      notice("Full screen is unavailable in this browser view.");
    }
  });
  document.onfullscreenchange = () =>
    ($("full").innerHTML = icon(
      document.fullscreenElement ? "Minimize" : "Maximize",
    ));
  each(
    "[data-tab]",
    (b) =>
      (b.onclick = () => {
        makePanel(+b.dataset.tab);
        $("controls").scrollTop = 0;
      }),
  );
  each("[data-truck]", (b) => {
    b.querySelector("span").dataset.count =
      [16, 14, 22][+b.dataset.truck] + " tyres";
    b.onclick = () => {
      reset(+b.dataset.truck);
      if (small.matches) collapse(true);
    };
  });
  each("[data-rate]", (b) => (b.onclick = () => slow(+b.dataset.rate)));
  $("site").onchange = (e) => {
    reset(sim.c.id, +e.target.value);
    e.target.blur();
  };
  $("camera").onchange = (e) => {
    camera(+e.target.value);
    e.target.blur();
  };
  $("mode").onchange = (e) => {
    mode(+e.target.value);
    e.target.blur();
  };
  each("[data-key]", (b) => {
    b.onpointerdown = (e) => {
      e.preventDefault();
      b.setPointerCapture(e.pointerId);
      pedal(b.dataset.key, true);
    };
    b.onlostpointercapture =
      b.onpointercancel =
      b.onpointerup =
        () => pedal(b.dataset.key, false);
    b.oncontextmenu = (e) => e.preventDefault();
  });
  document.addEventListener("keydown", (e) => {
    if (
      $("popup").open ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey ||
      ["SELECT", "INPUT", "TEXTAREA"].includes(e.target.tagName)
    )
      return;
    let k = normKey(e);
    if (
      k === " " &&
      e.target.tagName === "BUTTON" &&
      e.target.matches(":focus-visible")
    )
      return;
    const commands = {
      r: () => gear(-1),
      n: () => gear(0),
      f: () => gear(1),
      " ": parking,
      p: () => pause(!paused),
      c: () => camera((cameraId + 1) % views.length),
      x: () => {
        reset();
        pause(false);
      },
      ".": single,
      Escape: () => inspect(null),
    };
    if (["w", "a", "s", "d"].includes(k)) {
      e.preventDefault();
      pedal(k, true);
    } else if (commands[k]) {
      e.preventDefault();
      if (!e.repeat) commands[k]();
    }
  });
  document.addEventListener("keyup", (e) => {
    const k = normKey(e);
    if (keys.has(k)) pedal(k, false);
  });
  window.addEventListener("blur", release);
  document.addEventListener("visibilitychange", () => {
    release();
    last = performance.now();
  });
  small.addEventListener("change", () => collapse(small.matches));
  collapse(small.matches);
}
function loop(now) {
  const elapsed = clamp((now - last) / 1000, 0, 0.126);
  last = now;
  if (!paused && !sim.stop) {
    if (sim.steer !== sim.steering) world.invalid = true;
    acc += rate * elapsed;
    let steps = 0;
    while (acc >= dt && steps++ < 16 && !sim.stop) {
      sim.step();
      history.sample(sim);
      world.record();
      acc -= dt;
    }
    if (sim.stop) {
      pause(true);
      $("halt").hidden = false;
      $("halt").innerHTML =
        sim.stop +
        '<button id="restart" class="wide">Reset vehicle ' +
        icon("RotateCcw") +
        "</button>";
      on("restart", () => {
        reset();
        pause(false);
      });
    }
  }
  if (dirty) world.invalid = true;
  if (now > uiTime || dirty) {
    refresh();
    display(sim, world);
    if ($("chart")) history.refresh(sim);
    uiTime = now + 88;
    dirty = false;
  }
  if (!sim.stop.startsWith("Invalid"))
    world.draw(paused ? 1 : acc / dt, elapsed);
  requestAnimationFrame(loop);
}
async function start() {
  loading("Initialising suspension and driveline · 30%");
  await waitFrame();
  if (!document.createElement("canvas").getContext("webgl2"))
    throw Error("WebGL 2 is unavailable");
  loading("Assembling the test track and vehicle · 55%");
  await waitFrame();
  world = new World($("view"), sim, quality, inspect);
  $("camera").options[9].disabled = true;
  loading("Preparing the first frame · 90%");
  bind();
  makePanel(0);
  diagram(sim);
  history.sample(sim);
  await document.fonts.ready;
  world.draw(1, 0);
  display(sim, world);
  document.body.dataset.ready = "1";
  $("loading").remove();
  if (new URLSearchParams(location.search).has("debug"))
    window.axion = {
      get sim() {
        return sim;
      },
      world,
      history,
      pause,
      single,
      mode,
      camera,
      reset,
      rate: () => rate,
      paused: () => paused,
      step(n) {
        for (let i = 0; i < n; i++) {
          sim.step();
          history.sample(sim);
          world.record();
        }
        world.invalid = true;
        world.draw(1, 0.016);
      },
    };
  last = performance.now();
  requestAnimationFrame(loop);
}
start().catch((e) => {
  console.error(e);
  window.fail(e.message);
});
