import { chromium, firefox } from "playwright-core";
import { createServer } from "node:http";
import { resolve } from "node:path";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import assert from "node:assert/strict";
const html = await readFile("docs/index.html");
assert.ok(html.equals(await readFile("index.html")));
const server = createServer((req, res) => {
  if (!["/axion/", "/axion/index.html"].includes(req.url.split("?")[0])) {
    res.writeHead(404);
    res.end();
    return;
  }
  res.setHeader("Content-Type", "text/html");
  res.end(html);
});
await new Promise((ok) => server.listen(0, "127.0.0.1", ok));
const url = "http://127.0.0.1:" + server.address().port + "/axion/?debug";
const ff = process.env.BROWSER === "firefox";
let browser;
const errors = [],
  traces = [];
async function load(file = false, touch = false, fallback = false) {
  const p = await browser.newPage({
    viewport: touch
      ? { width: 390, height: 844 }
      : { width: 1152, height: 704 },
    hasTouch: touch,
    reducedMotion: "reduce",
    offline: file,
  });
  p.setDefaultTimeout(45000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.status() + " " + r.url());
  });
  p.on("request", (r) => {
    if (r.url().startsWith("http") && !r.url().startsWith(url))
      errors.push("Unexpected request " + r.url());
  });
  if (fallback)
    await p.addInitScript(() => {
      HTMLCanvasElement.prototype.getContext = () => null;
    });
  await p.goto(
    file ? pathToFileURL(resolve("index.html")).href + "?debug" : url,
  );
  if (fallback) {
    await p.waitForFunction(() =>
      document
        .querySelector("#loading p")
        ?.innerText.includes("WebGL 2 is unavailable"),
    );
    return p;
  }
  await p.waitForFunction(() => window.axion && document.body.dataset.ready);
  return p;
}
try {
  browser = await (ff ? firefox : chromium).launch({
    headless: !process.env.HEADED,
    executablePath: process.env.BROWSER_PATH || undefined,
    firefoxUserPrefs: { "webgl.force-enabled": true },
    args: ff
      ? []
      : [
          "--use-gl=angle",
          "--use-angle=swiftshader",
          "--enable-unsafe-swiftshader",
          "--disable-dev-shm-usage",
        ],
  });
  console.log("Browser", browser.version());
  const page = await load();
  console.log("Ready under /axion/ with only the HTML served");
  const ev = (fn) => page.evaluate(fn);
  await page.keyboard.down("w");
  await page.waitForFunction(() => axion.sim.speed > 0.16);
  await page.keyboard.up("w");
  await page.keyboard.press("p");
  assert.ok(await ev(() => axion.paused() && axion.sim.throttle === 0));
  const before = await ev(() => axion.sim.time);
  await page.waitForTimeout(180);
  assert.equal(await ev(() => axion.sim.time), before);
  await page.keyboard.press("Period");
  assert.ok(
    Math.abs((await ev(() => axion.sim.time)) - before - 1 / 120) < 1e-7,
  );
  console.log("Keyboard, pause and fixed step OK");
  let rows = await ev(() => {
    let { world, reset, pause, mode, camera, step } = axion,
      checks = [];
    let click = (q) => document.querySelector(q).click(),
      input = (q, val) => {
        let t = document.querySelector(q);
        t.value = val;
        t.dispatchEvent(new Event("input"));
        t.dispatchEvent(new Event("change"));
      };
    const verify = (p, l) => {
      if (!p) throw Error(l);
    };
    for (let id = 0; id < 3; id++) {
      click('[data-truck="' + id + '"]');
      let s = axion.sim;
      verify(
        s.c.id === id &&
          s.tyres.length === document.querySelectorAll(".tire").length,
        "configuration",
      );
      let sceneCount = world.scene.children.length;
      input("#steer", -91);
      input("#throttle", 24);
      verify(s.steer === -0.91 && s.throttle === 0.24, "inputs");
      click('[data-rate="0.1"]');
      verify(axion.rate() === 0.1, "slow rate");
      click('[data-rate="1"]');
      verify(axion.rate() === 1, "normal rate");
      for (let i = 0; i < 70; i++) s.step();
      let stamp = s.time,
        original = s.main.p.clone();
      for (let j = 0; j < 11; j++) {
        if (j === 9 && id !== 2) continue;
        input("#camera", j);
        verify(
          document.getElementById("cameraText").innerText === world.camera,
          "camera",
        );
        verify(
          world.cam.position.toArray().every(Number.isFinite),
          "camera transform",
        );
      }
      for (let j = 0; j < 8; j++) {
        input("#mode", j);
        verify(
          world.mode === document.getElementById("modeText").innerText,
          "mode",
        );
      }
      verify(
        stamp === s.time && !s.main.p.distanceTo(original),
        "visualisation changed vehicle",
      );
      mode(0);
      camera(0, true);
      world.model.update(1);
      for (let a of s.axles) {
        const [l, r] = a.hubs.map((w) =>
          w.model.getWorldPosition(w.model.position.clone()),
        );
        verify(Math.abs(l.distanceTo(r) - a.track) < 1e-5, "beam length");
        for (let h of a.hubs)
          if (h.tyres.length === 2) {
            let [inner, outer] = h.tyres.map((t) =>
              t.model.getWorldPosition(h.model.position.clone()),
            );
            verify(
              Math.abs(inner.distanceTo(outer) - 0.342) < 0.00001,
              "twin gap",
            );
          }
      }
      click(".tire");
      verify(world.selected === s.tyres[0], "inspector");
      click("#unfocus");
      click('[data-tab="1"]');
      click("#tcs");
      verify(!s.tcs, "tcs");
      click("#lock");
      click("#path");
      click("#contact");
      for (let k = 0; k < 90; k++) s.step();
      verify(s.cross === 1, "coupling");
      click("#path");
      click("#contact");
      click('[data-tab="0"]');
      click("#reset");
      pause(true);
      verify(
        s.speed === 0 && !s.stop && s.hubs.every((w) => w.spin === 0),
        "reset",
      );
      if (id < 2) {
        input("#lift3", 10);
        for (let i = 0; i < 350; i++) s.step();
        verify(!s.axles[2].hubs[0].F, "lift");
      }
      if (id === 1) {
        input("#tip", 10);
        for (let i = 0; i < 1000; i++) s.step();
        verify(s.tip === 1 && s.park && s.gear === 0, "tipper interlock");
      }
      reset();
      pause(true);
      checks.push([s.c.n, sceneCount]);
    }
    click('[data-tab="2"]');
    input("#bump", 27);
    verify(axion.sim.road.bump === 0.27, "track");
    click('[data-tab="0"]');
    for (let n = 0; n < 12; n++) {
      let id = n % 3;
      reset(id);
      verify(
        world.scene.children.length === checks[id][1],
        "unreleased scene nodes",
      );
      verify(axion.sim.road.bump === 0.27, "obstacle persistence");
      pause(false);
      pause(true);
      camera(n % 8, true);
      mode(n % 8);
    }
    mode(0);
    camera(0, true);
    reset(0);
    return checks;
  });
  console.log("Per-truck render and UI checks, switch cycles", rows);
  const check = await ev(() => {
    document.querySelector("#experiments").click();
    return [...document.querySelectorAll("[data-lab]")].map(
      (btn) => btn.innerText,
    );
  });
  assert.equal(check.length, 10);
  await page.evaluate(() => document.querySelector("#popup").close());
  for (let n = 0; n < 10; n++) {
    const ok = await page.evaluate((n) => {
      document.querySelector("#experiments").click();
      document.querySelector('[data-lab="' + n + '"]').click();
      axion.pause(true);
      return (
        !axion.sim.stop &&
        axion.sim.lane === [0, 1, 6, 7, 5, 8, 8, 9, 4, 2][n] &&
        document.querySelector("#hint").textContent.length > 5
      );
    }, n);
    assert.ok(ok);
  }
  console.log("10 experiment presets configured");
  await page.evaluate(() => {
    window.axion.mode(0);
    window.axion.camera(0, true);
    window.axion.reset(0, 0);
    document.querySelector("#data").click();
  });
  await page.waitForSelector("#chart");
  const waitDownload = page.waitForEvent("download");
  await page.evaluate(() => document.getElementById("export").click());
  const file = await waitDownload;
  assert.ok(
    (await readFile(await file.path(), "utf8")).includes("Speed (km/h)"),
  );
  await page.evaluate(() => document.querySelector("#popup").close());
  let init = await ev(() => axion.world.cam.position.toArray());
  await page.mouse.move(420, 320);
  await page.mouse.down();
  await page.mouse.move(530, 350, { steps: 2 });
  await page.mouse.up();
  await page.waitForFunction(
    (arr) => window.axion.world.cam.position.x !== arr[0],
    init,
  );
  await page.close();
  const mobile = await load(true, true);
  console.log("Offline file loaded");
  await mobile.tap('[data-key="w"]');
  assert.equal(await mobile.evaluate(() => axion.sim.throttle), 0);
  await mobile.tap('[data-truck="1"]');
  assert.equal(await mobile.evaluate(() => axion.sim.c.n), 14);
  await mobile.tap("#open");
  await mobile.waitForSelector("#gears");
  await mobile.tap('[data-tab="1"]');
  await mobile.tap("#abs");
  assert.equal(await mobile.evaluate(() => axion.sim.abs), false);
  await mobile.tap("#collapse");
  await mobile.setViewportSize({ width: 844, height: 390 });
  await mobile.waitForFunction(() => axion.world.width >= 500);
  assert.ok(
    await mobile.evaluate(() => document.body.scrollWidth <= innerWidth),
  );
  console.log("Touch, drawer, settings and rotation OK");
  await mobile.close();
  const fallback = await load(false, false, true);
  await fallback.close();
  assert.deepEqual(errors, []);
  console.log("WebGL fallback and runtime error checks OK");
} finally {
  await browser?.close();
  server.close();
}
