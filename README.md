# AXION — Heavy Vehicle Dynamics Laboratory

**Shreenivas Honnalli** · Explore the mechanics behind every mile.

AXION is a browser-based engineering sandbox for three multi-axle trucks. All three use the same compact proving ground. Drive slowly, lift an axle, pause at a speed breaker and click a tyre to see the forces and motion at that hub.

![The 16-tyre rigid truck on the proving ground](images/truck-1.webp)

## Play immediately

Extract the ZIP. Open the **top-level index.html** in a desktop browser with WebGL 2 enabled. The page contains the compiled application, fonts, icons and 3D runtime. It needs no network connection, API key or local server. The separate downloadable standalone edition contains the same bytes.

### Publish on GitHub Pages

1. Create or open the repository **axion** under the intended GitHub account.
2. Extract the archive locally. Upload its contents so the repository contains README.md, index.html and the docs directory directly at its top level. Commit to main.
3. Under **Settings → Pages → Build and deployment**, select **Deploy from a branch**, then **main** and **/docs**. Save.
4. Wait for GitHub's Pages deployment to finish. The intended address for this account is [shreenivas-19.github.io/axion/](https://shreenivas-19.github.io/axion/). It becomes available after the repository owner publishes it.

The **main / (root)** setting also works. Both copies of index.html are generated from the same build. For the smallest upload you can publish just the top-level index.html at the repository root. Keep its filename lowercase. The file in app/ is a development entry that relies on Vite.

If you see a loading error, check that WebGL 2 and hardware acceleration are available. If you see repository text, an empty view or a 404, check the Pages source folder, file name, most recent deployment and project URL. Open the Pages address in a browser tab. A file preview inside another app can restrict JavaScript or WebGL.

## First experiments

- **Axle movement** — The opening truck is aligned with the speed breakers. Select Side, choose 0.5× and set Accelerator to 10%. Watch A1 through A6 cross the same hump in sequence. Press P near the crest and use the step control to advance 1/120 second.
- **A raised wheel** — Reset the rigid truck with X. Drag A3 from 0 through 5 to 10. At full lift, inspect its normal load and the increase at the drive axles. Try A6 alone, then both. The lift command and the measured position differ while the system is moving.
- **Axle roll** — Open Experiments and select One-sided ramp. Drive slowly. In Track, set the raised side to Right and repeat at the same throttle. Compare the sign of the beam roll and the left and right loads.
- **Loss of grip** — Select Ice acceleration. Run a launch with traction control off. Reset, enable it in Systems and use the same accelerator position. Open Telemetry to compare drive slip with road speed. On Split grip, try the differential locks.
- **Trailer off-tracking** — Select Trailer turning. Use a low accelerator setting and gradually steer. The yellow lines are recorded wheel paths. Stop, engage Reverse and make small steering adjustments. The hitch is constrained in reverse as well as forward.

Each of the 10 experiment presets configures a real vehicle and course. The driver supplies the inputs. The other trials cover hill climbing, emergency braking, lift load distribution, side slope and tandem suspension.

## Vehicles

The layout reads from front to rear. Each number is the physical tyre count **on each side** of that axle. Extra spaces between groups denote chassis spacing. Every dual pair has two separate meshes and separate ground samples on a common hub.

| Truck | Tyres by axle per side | Steering | Driven | Lift | Empty mass | Payload limit |
|---|---|---|---|---|---:|---:|
| Rigid, 16 tyres | 1, 1 · 1, 2, 2, 1 | A1, A2, A3, A6 | A4, A5 | A3, A6 | 12,362 kg | 22,000 kg |
| Tipper, 14 tyres | 1, 1 · 1, 2, 2 | A1, A2, A3 | A4, A5 | A3 | 15,122 kg | 19,600 kg |
| Semi, 22 tyres | 1 · 2, 2 · 2, 2, 2 | A1 | A2, A3 | None | 17,300 kg | 28,000 kg |

Only the selected vehicle is active. The catalogue defines **52 tyres** in total. The rigid has a long exposed frame. The tipper uses a rear hinge and telescoping hoist. The semi has 10 tractor tyres and 12 unpowered trailer tyres.

![The 14-tyre tipper](images/truck-2.webp)

![The 22-tyre tractor and semi-trailer](images/truck-3.webp)

## Controls

| Action | Keyboard or pointer |
|---|---|
| Accelerator | W or Up |
| Service brake | S or Down |
| Steering | A / D or Left / Right |
| Forward, neutral, reverse | F, N, R |
| Parking brake | Space or the P symbol in Transmission |
| Pause or resume | P |
| Advance one tick and pause | Period or the step icon |
| Cycle camera | C |
| Reset at this lane | X |
| Orbit and zoom | Drag and scroll, or drag and pinch |
| Pan | Right drag in Orbit or Free |
| Inspect | Select a tyre, axle or its symbol in the lower diagram |
| Close the inspector | Escape or the inspector's close icon |

The driving sliders hold a value. Keyboard or touch input takes over the corresponding channel. The service brake clears a latched accelerator. Release a driving key to zero its channel. Click outside a focused slider to use driving shortcuts. Losing window focus releases all driving inputs.

On narrow screens, the controls open from the panel icon. Hold the large arrow controls to steer and use the pedals. Multiple fingers are supported. Landscape gives more room for inspection. If rendering is slow, select Low in Settings. This changes graphics quality while keeping the solver timestep.

**Drive** has D, N, R, parking brake, accelerator, service brake, steering, applicable lift controls, cargo and ride height. Tipper bed appears on the second truck. Scroll within the panel when needed. The lift and ride-height controls use 0–10. Ride height 5 is neutral. Raising a lift axle requires at most 35% payload and a speed below about 12 km/h. Stop to edit mass or change direction. Tipping requires an empty truck at rest on level ground. Lower the bed to zero, wait until it settles, select D and release the parking brake before moving.

**Systems** has traction control, anti-lock braking, engine braking, auxiliary steering where available, cross-axle and inter-axle locks, automatic transmission and parking brake. Turn automatic off for manual forward gear selection on Drive. A differential synchronises progressively. The numeric status shows engagement during the transition. The two locks can be used separately.

**Track** adjusts breaker height and spacing, ramp height, approach length, inclination, platform length, raised side, hill grade, side slope, pothole depth, low-grip surface and grip multiplier. Approach length, height and inclination are geometrically linked, so the other values update within their supported ranges. Track changes require a stopped vehicle and return it to the selected start. The grip multiplier scales every surface. The low-grip material also applies to the slippery half of the split lane.

**Time** offers 0.1×, 0.25×, 0.5× and 1×. Slow motion changes the number of simulated ticks per real second. Pausing preserves the physical state and allows camera, mode and component changes. Use reset if the attitude or course boundary safeguard stops the run.

## Proving ground and telemetry

There are 12 starting points. The acceleration straight, four full-width breaker profiles, one-sided plateau, alternating ramps, potholes, banked road, hill with both transitions and crest, two grip lanes, circular pad, S-bends and reverse bay share one surface. Painted 90° approaches and switchbacks mark manoeuvring paths. The pad allows tight left and right turns. The usable course is approximately 214 by 200 m.

The camera selector offers Orbit, Chase, Side, Front, Rear, Top, Underbody, Wheel, Axle, Coupling and Free. Coupling applies to the semi. Free allows panning and rotation without following the vehicle. Zoom and orbit for unusual vehicle poses. The panels support eight views.

| View | What to inspect |
|---|---|
| Standard | The complete vehicle |
| Chassis | Exposed rails, suspension and powertrain |
| Transparent | Translucent bodywork |
| Suspension | Gold springs, axle hardware and dampers |
| Steering | Steerable rubber, knuckles and steering rods |
| Drivetrain | Gearbox, powered hubs, prop shafts and differentials |
| Physics | Green normal reactions and centre of mass, gold longitudinal forces, red lateral forces and cyan travel lines |
| Wireframe | The triangulated model |

The axle strip reads from front to rear, with left tyres on top. Numbers are kilonewtons. Each tyre has a separate target. A dash means unloaded or raised, an exclamation mark flags lock or slip, and a dot indicates assist intervention. Systems can show text labels at the hubs, chassis contact samples and recent tyre paths. The wheel inspector reports tyre-specific contact and friction with common hub RPM, drive and brake torque. Axle travel is signed relative to the chassis. Load plots and wheel histories are stored in a bounded 640-sample buffer. Telemetry can clear the history or export a CSV to your device.

## Engineering model

All dimensions, inertias, friction values, drivetrain parameters and interlocks are assumptions for this educational simulation. No manufacturer specification or engineering certification is implied.

- **Coordinates** — Local +X points left, +Y up, +Z forward. The reference station is the drive tandem midpoint. Position uses metres, mass kilograms, time seconds, force newtons, torque newton-metres and internal angles radians. The displays convert to km/h, rpm, millimetres and degrees.
- **Body motion** — A custom rigid-body solver accumulates forces and their moments about each centre of mass. Inverse principal inertia is applied in the body frame. Linear and angular velocities advance at 120 Hz. Unit quaternions and interpolated poses carry the meshes. Payload changes inertia, mass and the centre of gravity. Static preloads balance the empty vehicle. Pitch and roll emerge from contact forces. Long browser stalls are capped so the solver cannot build an unbounded backlog.
- **Wheels** — Nominal radius is 537 mm and section width 296 mm. The twin centres are 342 mm apart, leaving 46 mm nominal sidewall clearance. Single track is 2.105 m. Dual hub track is 1.89 m. Each hub has its own angular velocity and rotational inertia. Tyres on a given hub roll together. Each tyre uses nine longitudinal rolling-envelope samples, its own material, surface normal, velocities, friction and normal load. The renderer and contact solver use the same road functions.
- **Suspension** — A rigid beam connects the ends of each axle. The beam heaves and rolls under spring, damping and travel limits. Constrained radius links, telescoping dampers and bellows use the beam pose. Tandem air springs exchange a fraction of the left and right load differences. Lift progressively unloads the axle, centres the steering and raises the beam. Airborne wheels cannot exert road friction. A shared hard-stop projection handles excessive jounce and preserves the fifth-wheel joint.
- **Steering** — Each single wheel uses its own position and instantaneous turning curvature. Steering response is rate limited and softened at speed. The pusher steers with the front wheels and the rear tag counter-steers. The driven tandem remains fixed and can scrub. Auxiliary response is reduced in reverse.
- **Powertrain** — A piecewise diesel torque curve, launch coupling, idle and speed limits feed eight forward ratios, neutral and reverse through a 4.56 final drive. The open differential gives both sides equal input torque. Progressive speed couplings oppose side-to-side and inter-axle differences. Shafts rotate from the driven hubs. Brake torque acts on wheel inertia even in the air.
- **Slip** — A low-speed regularised backward wheel solve relates drive torque, brake torque and contact traction. Combined longitudinal and lateral patch forces are limited by friction times load. Rolling drag is modelled separately. TCS reduces engine torque and selectively brakes excessive side-to-side spin. ABS modulates braking per hub. Neither system creates grip. The surface coefficients at 100% are dry asphalt 0.85, wet asphalt 0.55, concrete 0.80, gravel 0.45, mud 0.25, snow 0.20 and ice 0.08.
- **Articulation** — The tractor and trailer integrate separately. A six-iteration point-velocity constraint, angular stops and small position correction keep the kingpin seated. The model limits relative yaw to about 69°, pitch to about 10° and roll to about 5°. Reverse motion and off-tracking emerge from tyre forces and hitch reaction.

## Source and rebuild

The runtime is JavaScript, Three.js, WebGL 2, HTML and CSS. Local Canvas textures, procedural geometry, vector icons and embedded fonts eliminate remote dependencies. Vite is used only for development and packaging. Dependency notices are in docs/NOTICE.txt and embedded in the portable file.

| Area | Files |
|---|---|
| Axles, tyre identities, course and surfaces | src/config.js |
| Rigid bodies, wheel contact, drivetrain and hitch | src/dynamics.js |
| Mesh helpers and component geometry | src/parts.js, wheels.js, body.js and vehicle.js |
| Shared track, cameras, lighting and overlays | src/ground.js and world.js |
| Controls and telemetry | src/main.js, interface.js, telemetry.js and style.css |
| Development entry | app/index.html and app/entry.js |
| Production output | docs/ and the root index.html |
| Packaging and checks | scripts/pack.mjs, tests/ and results/ |

The release was built with Node.js 24 and npm. From the extracted project directory run the following commands as needed.

```sh
npm ci
npm run dev
```

Stop the development server before continuing, or open another terminal for tests.

```sh
npm test
npm run scenarios
npm run build
npm run preview
```

For optional browser automation install a compatible Playwright Chromium or set BROWSER_PATH to an installed Chromium executable.

```sh
npx playwright-core install chromium
npm run test:browser
```

Use the development entry for edits. The build regenerates the complete docs folder and the root index.html. The verification harness adds a debug query parameter to expose a test API in that session.

## Release verification

- All **34 automated physics and geometry tests** passed. The results include configuration rejection, weight balance, steer signs, swept clearances, wheel speeds, twin surface separation, every allowed lift combination, split grip, TCS, ABS and reversing with the trailer.
- The scenario suite recorded **93 observations over 195,989 solver steps**, about 27.2 simulated minutes. It includes both directions of U-turn, loaded and empty starts, climb, crest, descent, asymmetric ramps, maximum-height obstacles and a four-minute continuous turning test for each truck. The CSV in results/scenarios.csv includes distances, angles, axle order, slip and suspension travel. Metrics are populated only for the relevant trial.
- In the standard speed breaker runs, every axle reached the first obstacle in order. The 16-tyre truck reached about +5.97° of relative beam roll on the left ramp and −5.97° on the mirrored ramp. The semi reached about 52.9° of articulation in the low-speed U-turn. On flat ice the 16-tyre truck's mean maximum driven-hub slip fell from about 87.5% to 18.0% with TCS in the measured launch window.
- Chromium 141 with software WebGL 2 loaded the production build under /axion/ with every other server path returning 404. The same page opened over file protocol with networking disabled. The automated checks exercised keyboard driving, hold and release, pause and stepping, rates, sliders, steering, model and view changes, camera drag, inspector, all ten presets, CSV export, touch emulation, resizing and the WebGL diagnostic. Repeated resets and vehicle swaps preserved the expected scene node counts. Development-server and production-preview routes were also checked.
- Rendered frames were inspected for steering in both directions, lifted wheels, one-sided ramps, suspension compression and rebound, the tipper hoist, underbody shafts, steering overlays, trailer articulation and tyre paths. The images above come from the simulator.
- The available headless Firefox 142 environment had no WebGL 2 context. It showed the intended diagnostic. Full Firefox rendering, Microsoft Edge, real mobile hardware and a live deployment on the owner's account remain unverified.

## Limits

AXION is an educational simulator. Its values should never be used to certify a real vehicle, predict safe loading or train drivers for hazardous conditions. It uses a reduced-order suspension and tyre model, rigid tread profiles, approximate air-spring and drivetrain dynamics, chassis contact samples and a constrained fifth wheel. It does not model tyre carcass deformation, full hydraulic flow, individual fastener collisions, crashes or rollover beyond the safety envelope. The stability indicator is a simple load balance check.

The rigid truck carries virtual ballast in its exposed-frame view. Tipper motion is for stationary inspection, with no loose-material discharge. Signs, cones and light masts are visual markers. Keep to the painted test lanes. With extreme combinations of slope, load and speed, small visual gaps, local clipping or brief corrective body motion may occur. The tests cover specified poses and runs, without an exhaustive mesh-intersection guarantee. Target frame rate depends on hardware. The simulator reduces rendering work while stationary and provides three quality levels.

**AXION · Shreenivas Honnalli**
