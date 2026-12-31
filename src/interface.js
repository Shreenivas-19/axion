import {
  Camera,
  ChevronDown,
  Pause,
  Play,
  StepForward,
  RotateCcw,
  Maximize,
  Minimize,
  Settings,
  FlaskConical,
  MapPin,
  Layers,
  SlidersHorizontal,
  PanelRightClose,
  PanelRightOpen,
  Keyboard,
  CircleHelp,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Truck,
  ChevronsUp,
  ChartNoAxesCombined,
  ScanLine,
  Cog,
  Activity,
  Timer,
  Route,
  Wind,
  Disc3,
  Octagon,
  Mouse,
  Move3d,
  TriangleAlert,
  Download,
  X,
  Check,
  ChevronRight,
  ChevronLeft,
  ArrowUpDown,
  Focus,
  Volume2,
  VolumeX,
  Eye,
  Gauge,
  CircleParking,
  Box,
  Map,
  Clock3,
  ChartSpline,
  ChevronsDown,
  Navigation,
  Weight,
  GripVertical,
} from "lucide";
import { views, modes } from "./world.js";
import { lanes, surfaces, configs, rad } from "./config.js";
const paths = {
  Camera,
  ChevronDown,
  Pause,
  Play,
  StepForward,
  RotateCcw,
  Maximize,
  Minimize,
  Settings,
  FlaskConical,
  MapPin,
  Layers,
  SlidersHorizontal,
  PanelRightClose,
  PanelRightOpen,
  Keyboard,
  CircleHelp,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Truck,
  ChevronsUp,
  ChartNoAxesCombined,
  ScanLine,
  Cog,
  Activity,
  Timer,
  Route,
  Wind,
  Disc3,
  Octagon,
  Mouse,
  Move3d,
  TriangleAlert,
  Download,
  X,
  Check,
  ChevronRight,
  ChevronLeft,
  ArrowUpDown,
  Focus,
  Volume2,
  VolumeX,
  Eye,
  Gauge,
  CircleParking,
  Box,
  Map,
  Clock3,
  ChartSpline,
  ChevronsDown,
  Navigation,
  Weight,
  GripVertical,
};
export const $ = (id) => document.getElementById(id);
export function icon(name, size = 17) {
  let svg = paths[name];
  if (!svg) throw new Error(name);
  return (
    '<svg aria-hidden="true" width="' +
    size +
    '" height="' +
    size +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
    svg[2]
      .map(
        ([n, attr]) =>
          "<" +
          n +
          " " +
          Object.keys(attr)
            .map((k) => k + '="' + attr[k] + '"')
            .join(" ") +
          "/>",
      )
      .join("") +
    "</svg>"
  );
}
export function btn(id, ic, title, cl = "icon") {
  return (
    '<button id="' +
    id +
    '" class="' +
    cl +
    '" aria-label="' +
    title +
    '" title="' +
    title +
    '">' +
    icon(ic, 18) +
    "</button>"
  );
}
export function truckSvg(i) {
  let pos = [
    [5, 11.5, 23, 29.5, 36, 42.5],
    [5, 11.5, 28, 34.5, 41],
    [5, 14, 20.5, 31, 37.5, 44],
  ][i];
  return (
    '<svg class="truck-svg" viewBox="0 0 49 24" width="49" height="24" fill="currentColor"><path d="M1 16v-6l2-5h9v11H1zm2-6h5V7H4z" fill-rule="evenodd"/><path d="M0 15h47v2H0z"/>' +
    [
      '<path d="M14 13h7v2h-7zm1-8h1v8h-1z"/>',
      '<path d="M12 4h35l-3 10H15zM17 6l1 6h1l-1-6zm6 0v6h1V6zm7 0v6h1V6zm7 0v6h1V6z" fill-rule="evenodd"/>',
      '<path d="M16 3h32v11H16zM19 6v6h1V6zm7 0v6h1V6zm7 0v6h1V6zm7 0v6h1V6z" fill-rule="evenodd"/>',
    ][i] +
    pos
      .map(
        (v) =>
          '<circle cx="' +
          v +
          '" cy="19" r="3.12" stroke="var(--base)" stroke-width=".91"/>',
      )
      .join("") +
    "</svg>"
  );
}
const logo =
  '<svg class="logo" width="39" viewBox="0 0 44 36" fill="currentColor"><path d="M1 33 19 2h10L11 33zm15 0 12-21 5 9-7 12zm18 0-4-7 5-9 9 16z"/></svg>';
export function dropdown(id, ic, title, options, value) {
  return (
    '<label class="drop" title="' +
    title +
    '">' +
    icon(ic, 17) +
    '<span id="' +
    id +
    'Text">' +
    options[value] +
    "</span>" +
    icon("ChevronDown", 14) +
    '<select id="' +
    id +
    '" aria-label="' +
    title +
    '">' +
    options
      .map(
        (v, i) =>
          '<option value="' +
          i +
          '" ' +
          (i === value ? "selected" : "") +
          ">" +
          v +
          "</option>",
      )
      .join("") +
    "</select></label>"
  );
}
export const lab = [
  [
    "Speed breaker inspection",
    0,
    "Side",
    "Standard",
    "Ease forward and watch each axle cross the four profiles. Try ¼ speed.",
  ],
  [
    "One-sided ramp",
    1,
    "Side",
    "Suspension",
    "Watch the axle beam roll as only one side climbs. Change sides in Track.",
  ],
  [
    "Ice acceleration",
    6,
    "Wheel",
    "Standard",
    "Apply throttle with traction control off. Reset and enable TCS to compare wheel spin.",
  ],
  [
    "Split traction",
    7,
    "Rear",
    "Drivetrain",
    "Accelerate with the right tyres on ice. Compare open and locked differentials.",
  ],
  [
    "Hill climb",
    5,
    "Chase",
    "Standard",
    "Apply throttle before the incline. Compare engine torque and slip at different payloads.",
  ],
  [
    "Emergency braking",
    8,
    "Side",
    "Standard",
    "Reach 30 km/h, then hold S. Repeat with ABS disabled or use the wet lane.",
  ],
  [
    "Lift and load",
    8,
    "Side",
    "Standard",
    "Raise A3 gradually. Watch the remaining axle loads increase.",
  ],
  [
    "Trailer turning",
    9,
    "Top",
    "Standard",
    "Steer at low speed. Follow the yellow tyre paths to see how the trailer cuts inside.",
  ],
  [
    "Side slope",
    4,
    "Rear",
    "Physics",
    "Drive slowly onto the bank. Compare the left and right load totals.",
  ],
  [
    "Tandem suspension",
    2,
    "Underbody",
    "Suspension",
    "Creep over the staggered ramps to see the tandem axle movement.",
  ],
];
export function shell() {
  $("app").innerHTML = `<header>
 <div class="brand" title="AXION · Heavy Vehicle Dynamics Laboratory">${logo}<em>AXION</em></div>
 <nav id="trucks">${configs.map((c, i) => '<button data-truck="' + i + '" aria-pressed="' + (i === 0) + '" title="' + c.n + "-tyre " + c.name + '">' + truckSvg(i) + "<span>" + c.n + '<span class="unit">-tyre</span> ' + c.name + "</span></button>").join("")}</nav>
 <div class="utilities"><button id="experiments">${icon("FlaskConical", 17)}<span>Experiments</span></button><div class="vert"></div>${btn("help", "CircleHelp", "Controls and guide")}${btn("settings", "Settings", "Settings")}</div></header>
 <main><section id="stage">
 <div id="view">
 <div class="toolrow">
 <div class="location">${dropdown(
   "site",
   "MapPin",
   "Starting location",
   lanes.map((l) => l.name),
   0,
 )}</div>
 <div class="cameras">${dropdown("camera", "Camera", "Camera", views, 0)}${dropdown("mode", "Layers", "Visualisation", modes, 0)}${btn("full", "Maximize", "Full screen")}${btn("open", "PanelRightOpen", "Show controls")}</div>
 </div>
 <div id="toast" role="status" hidden></div>
 <div id="hint" hidden></div>
 <div id="focus" hidden></div>
 <div id="halt" hidden></div>
 <div id="mobilePedals"><button aria-label="Left" data-key="a">${icon("ArrowLeft", 22)}</button><button aria-label="Right" data-key="d">${icon("ArrowRight", 22)}</button><b></b><button aria-label="Brake" data-key="s">${icon("ArrowDown", 22)}</button><button aria-label="Throttle" data-key="w">${icon("ArrowUp", 22)}</button></div>
 <div class="bar">
 <div id="timer">${btn("play", "Pause", "Pause  (P)")}${btn("step", "StepForward", "Advance one 1/120 s step")}<div class="vert"></div>
 <div id="rates">${[0.1, 0.25, 0.5, 1].map((r) => '<button data-rate="' + r + '" aria-pressed="' + (r === 1) + '">' + r + "×</button>").join("")}</div><div class="vert"></div>${btn("reset", "RotateCcw", "Reset vehicle  (X)")}</div>
 <div class="status"><i></i><span id="state">Live</span></div>
 </div></div>
 <div id="telemetry">
 <div class="speed"><div><strong id="speed">0</strong><span>km/h</span></div><b id="gearNum">D1</b></div>
 <div class="rev"><div class="spaced"><label>Engine</label><span><b id="rpm">640</b> RPM</span></div><div class="meter">${"<i></i>".repeat(28)}</div>
 <div id="aids"><span id="tcsLamp">TCS</span><span id="absLamp">ABS</span><span id="diffLamp">DIFF</span><span id="parkLamp">P</span></div></div>
 <div id="diagram"></div>
 <div id="angles"><div>Pitch <b id="pitch">0.0°</b></div><div>Roll <b id="roll">0.0°</b></div><div>Slope <b id="slope">0.0°</b></div></div>
 <button id="data" aria-label="Open telemetry">${icon("ChartSpline", 21)}<span>Telemetry</span></button>
 </div>
 </section>
 <aside>
 <div id="panelHead"><h2>${icon("SlidersHorizontal", 18)}Control panel</h2>${btn("collapse", "PanelRightClose", "Hide control panel")}</div>
 <nav id="tabs">${["Drive", "Systems", "Track"].map((name, i) => '<button data-tab="' + i + '" aria-pressed="' + !i + '">' + name + "</button>").join("")}</nav>
 <div id="controls"></div>
 </aside></main>
 <footer><div class="tips"><kbd>W</kbd><kbd>S</kbd> Pedals <i></i><kbd>A</kbd><kbd>D</kbd> Steer <i></i>${icon("Move3d", 15)} Drag to orbit<i></i>${icon("Mouse", 14)} Scroll to zoom<i></i>${icon("Focus", 14)} Click to inspect</div><button id="keyInfo">${icon("Keyboard")} Controls</button><span><strong>AXION</strong> &nbsp;·&nbsp; Shreenivas Honnalli</span></footer>
 <dialog id="popup"><div class="modal-head"><h2 id="modalTitle"></h2>${btn("close", "X", "Close")}</div><div id="modalContent"></div></dialog>`;
}
export function range(id, label, min, max, inc, val, unit = "", key = "") {
  return (
    '<div class="range" data-param="' +
    id +
    '"><div class="spaced"><label for="' +
    id +
    '">' +
    label +
    "</label>" +
    key +
    '<output id="' +
    id +
    'Out" for="' +
    id +
    '">' +
    val +
    unit +
    '</output></div><input id="' +
    id +
    '" type="range" min="' +
    min +
    '" max="' +
    max +
    '" value="' +
    val +
    '" step="' +
    inc +
    '" data-unit="' +
    unit +
    '"></div>'
  );
}
export const toggle = (id, label, value, small = "") =>
  '<div class="toggle"><label for="' +
  id +
  '">' +
  label +
  "<small>" +
  small +
  '</small></label><button id="' +
  id +
  '" role="switch" aria-label="' +
  label +
  '" aria-checked="' +
  value +
  '"></button></div>';
export const select = (id, label, list, value) =>
  '<div class="sel"><label for="' +
  id +
  '">' +
  label +
  '</label><select id="' +
  id +
  '">' +
  list
    .map(
      (x) =>
        "<option " + (x === value ? "selected" : "") + ">" + x + "</option>",
    )
    .join("") +
  "</select></div>";
const title = (t, extra = "") => "<h3>" + t + extra + "</h3>";
const badge = (i) => '<b class="badge">A' + i + "</b>";
const keys = (...list) =>
  '<span class="keys">' +
  list.map((x) => "<kbd>" + x + "</kbd>").join("") +
  "</span>";
export function panel(sim, n, world) {
  const o = sim.road,
    section = (...a) => "<section>" + a.join("") + "</section>";
  let s = "";
  if (!n) {
    s = section(
      title("Transmission", '<span id="automatic"></span>'),
      '<div id="gears">' +
        ["Drive", "Neutral", "Reverse"]
          .map(
            (v, i) =>
              '<button data-gear="' +
              (1 - i) +
              '"><b>' +
              v[0] +
              "</b><span>" +
              v +
              "</span></button>",
          )
          .join("") +
        btn("park", "CircleParking", "Parking brake · Space") +
        '</div><div id="manual" hidden><button id="minus">−</button><span id="gearText"></span><button id="plus">+</button></div>',
    );
    s += section(
      title("Driving inputs"),
      range(
        "throttle",
        "Accelerator",
        0,
        100,
        1,
        sim.throttle * 100,
        "%",
        keys("W"),
      ),
      range("brake", "Brake", 0, 100, 1, sim.brake * 100, "%", keys("S")),
      range(
        "steer",
        "Steering",
        -100,
        100,
        1,
        sim.steer * 100,
        "%",
        keys("A", "D"),
      ),
      '<div class="ends"><span>Left</span><button id="center">Center</button><span>Right</span></div>',
    );
    const lifts = sim.axles.filter((a) => a.liftable);
    if (lifts.length)
      s += section(
        title("Lift axles", "<span>0 – 10</span>"),
        ...lifts.map((a) =>
          range(
            "lift" + a.num,
            badge(a.num) + (a.kind === "tag" ? "Tag axle" : "Pusher axle"),
            0,
            10,
            0.1,
            a.target * 10,
          ),
        ),
        '<div class="ends"><span>Lowered</span><span>Raised</span></div>',
      );
    else
      s += section(
        title("Fifth wheel"),
        '<div class="spaced">Articulation <b id="joint"></b></div><div class="spaced">Trailer pitch <b id="trPitch"></b></div><button class="wide" id="coupling">Inspect coupling ' +
          icon("ChevronRight") +
          "</button>",
      );
    s += section(
      title("Vehicle", '<span id="tonnes"></span>'),
      range("load", "Cargo load", 0, 100, 1, sim.payload * 100, "%"),
      range("ride", "Ride height", 0, 10, 0.1, sim.ride),
      sim.c.id === 1
        ? range("tip", "Tipper bed", 0, 10, 0.1, sim.tipTarget * 10)
        : "",
    );
  } else if (n === 1) {
    s = section(
      title("Driver assistance"),
      toggle("tcs", "Traction control", sim.tcs),
      toggle("abs", "Anti-lock braking", sim.abs),
      toggle("engine", "Engine braking", sim.engine),
      sim.c.id === 2 ? "" : toggle("aux", "Auxiliary steering", sim.aux),
    );
    s += section(
      title("Drivetrain"),
      toggle(
        "lock",
        "Cross-axle lock",
        sim.lock,
        "Couple left and right wheels",
      ),
      toggle("inter", "Inter-axle lock", sim.inter, "Couple the driven tandem"),
      toggle("auto", "Automatic transmission", sim.auto),
      toggle("park", "Parking brake", sim.park),
    );
    s += section(
      title("Inspection"),
      toggle("contact", "Wheel status labels", world.contact),
      toggle("path", "Tyre paths", world.path),
      toggle("collision", "Collision samples", world.collision),
      '<button id="inspect" class="wide">Select a component ' +
        icon("Focus") +
        "</button>",
    );
  } else {
    s = section(
      title("Testing ground"),
      "<p>Changes rebuild the track and return the truck to the start. Stop before editing.</p>",
      select("surface", "Low-grip lane", Object.keys(surfaces), o.slippery),
      toggle("flip", "Reverse split grip", o.flip),
      range(
        "friction",
        "Grip multiplier",
        25,
        150,
        1,
        Math.round(o.friction * 100),
        "%",
      ),
    );
    s += section(
      title("Speed breakers"),
      range("bump", "Height", 5, 30, 1, Math.round(o.bump * 100), " cm"),
      range("spacing", "Spacing", 6, 12, 0.1, o.spacing, " m"),
    );
    s += section(
      title("One-sided ramp"),
      select("side", "Raised side", ["Left", "Right", "Both"], o.side),
      range("rise", "Height", 10, 48, 1, Math.round(o.rise * 100), " cm"),
      range("run", "Approach length", 2, 9, 0.1, o.run, " m"),
      range(
        "angle",
        "Inclination",
        1,
        14,
        0.1,
        +(Math.atan(o.rise / o.run) / rad).toFixed(1),
        "°",
      ),
      range("platform", "Platform length", 2, 10, 0.1, o.platform, " m"),
    );
    s += section(
      title("Other obstacles"),
      range("grade", "Hill incline", 0, 30, 1, o.grade, "°"),
      range("bank", "Side slope", -18, 18, 1, o.bank, "°"),
      range(
        "depth",
        "Pothole depth",
        3,
        32,
        1,
        Math.round(o.depth * 100),
        " cm",
      ),
      '<button id="defaults" class="wide">' +
        icon("RotateCcw") +
        " Restore track defaults</button>",
    );
  }
  $("controls").innerHTML = s;
}
export const help = `<p>Explore the mechanics behind every mile.</p><div class="guide">
 ${[
   ["W / ↑", "Accelerate"],
   ["S / ↓", "Service brake"],
   ["A / D", "Steer left / right"],
   ["R · N · F", "Reverse · Neutral · Drive"],
   ["Space", "Parking brake"],
   ["C", "Next camera"],
   ["P", "Pause or resume"],
   ["X", "Reset vehicle"],
   [".", "Single physics step"],
   ["Drag / scroll", "Orbit / zoom"],
   ["Right drag", "Pan in Orbit or Free"],
   ["Tap a tyre", "Inspect a component"],
 ]
   .map(([a, b]) => "<div><b>" + a + "</b><span>" + b + "</span></div>")
   .join("")}
 </div><h3>Try a slow crossing</h3><p>Select Speed breakers, choose Side and set the accelerator slider to 10%. Sliders hold their values until a key or touch pedal takes over. Tap the brake to cancel a held accelerator. Pause and step through contact one tick at a time.</p>
 <h3>Read the axle strip</h3><p>The front is on the left. Each symbol is one tyre. Select an axle or an individual tyre to inspect loads. Lifted tyres show a dash. Under Systems, turn on status labels for slip, lock, air, lift and assist events. Amber indicates slip, cyan indicates intervention.</p>
 <h3>Engineering view</h3><p>Physics shows green normal reactions and centre of gravity, gold longitudinal forces, red lateral forces and cyan travel lines. The collision overlay shows chassis sample locations. Acceleration depends on the driven axle loads. Try the split-grip experiment with both locks open.</p>
 <h3>Controls and limits</h3><p>Change payload and track settings at rest. Lift is available below 12 km/h with up to 35% cargo. Tip on level ground with an empty truck. On touch screens use two fingers to pan or pinch. Use X to return to the current test lane.</p>
 <p>AXION uses generic dimensions and an educational force model. It has no certification for driving instruction or safety analysis.</p>`;
