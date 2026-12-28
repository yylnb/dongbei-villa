async (page) => {
  for (const context of page.context().browser().contexts()) {
    if (context !== page.context()) await context.close();
  }
  const results = [];
  const check = (name, condition, detail = {}) => {
    if (!condition) throw new Error(name + " " + JSON.stringify(detail));
    results.push({ name, passed: true, ...detail });
  };
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("http://127.0.0.1:5173");
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.waitForFunction(
    () => window.__villa && document.querySelector("#loading").hidden,
  );
  const inspect = () =>
    page.evaluate(() => {
      const app = window.__villa;
      const gl = app.renderer.getContext();
      const pixels = new Uint8Array(
        gl.drawingBufferWidth * gl.drawingBufferHeight * 4,
      );
      gl.readPixels(
        0,
        0,
        gl.drawingBufferWidth,
        gl.drawingBufferHeight,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        pixels,
      );
      const colors = new Set();
      for (let i = 0; i < pixels.length; i += 400)
        colors.add(
          `${pixels[i] >> 3},${pixels[i + 1] >> 3},${pixels[i + 2] >> 3}`,
        );
      return {
        ...app.state,
        colors: colors.size,
        calls: app.renderer.info.render.calls,
        triangles: app.renderer.info.render.triangles,
        ground: app.villa.ground.visible,
        upper: app.villa.upper.visible,
      };
    });
  let state = await inspect();
  check(
    "desktop canvas has rendered geometry",
    state.colors > 50 && state.triangles > 1000,
    state,
  );
  check(
    "coordinate system starts hidden",
    await page.locator("#coordinates-toggle").getAttribute("aria-pressed") ===
      "false" &&
      (await page.locator("#coordinate-readout").isHidden()),
  );
  await page.locator("#coordinates-toggle").click();
  check(
    "coordinate toggle reveals axes and readout",
    await page.locator("#coordinates-toggle").getAttribute("aria-pressed") ===
      "true" &&
      (await page.locator("#coordinate-readout").isVisible()) &&
      (await page.evaluate(() => window.__villa.coordinates.group.visible)),
  );
  const coordinatePoint = await page.evaluate(() => {
    const { THREE, camera, renderer, villa } = window.__villa;
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const rect = renderer.domElement.getBoundingClientRect();
    camera.updateMatrixWorld();
    for (let y = 0.18; y < 0.84; y += 0.04) {
      for (let x = 0.18; x < 0.84; x += 0.04) {
        pointer.set(x * 2 - 1, 1 - y * 2);
        raycaster.setFromCamera(pointer, camera);
        if (raycaster.intersectObjects(villa.root.children, true).length)
          return { x: rect.left + rect.width * x, y: rect.top + rect.height * y };
      }
    }
    return null;
  });
  check("coordinate inspection finds a visible model surface", !!coordinatePoint);
  await page.mouse.move(coordinatePoint.x, coordinatePoint.y);
  check(
    "coordinate readout reports metric XYZ values",
    /^X -?\d+\.\d m  ·  Y -?\d+\.\d m  ·  Z -?\d+\.\d m$/.test(
      await page.locator("#coordinate-value").textContent(),
    ),
  );
  check(
    "coordinate inspection selects a visible surface",
    await page.evaluate(() => {
      let object = window.__villa.coordinateHit?.object;
      while (object && object !== window.__villa.villa.root) {
        if (!object.visible) return false;
        object = object.parent;
      }
      return object === window.__villa.villa.root;
    }),
  );
  await page.mouse.click(coordinatePoint.x, coordinatePoint.y);
  check(
    "coordinate pin marks a selected surface",
    await page.evaluate(() => window.__villa.coordinates.marker.visible),
  );
  await page.locator("#coordinates-toggle").click();
  check(
    "coordinate toggle hides axes and readout",
    await page.locator("#coordinates-toggle").getAttribute("aria-pressed") ===
      "false" &&
      (await page.locator("#coordinate-readout").isHidden()) &&
      !(await page.evaluate(() => window.__villa.coordinates.group.visible)),
  );
  await page.screenshot({ path: "output/playwright/desktop-overview.png" });
  for (const [name, view] of [
    ["一层", "ground"],
    ["二层", "upper"],
    ["三层", "attic"],
    ["俯视", "top"],
    ["整栋", "all"],
  ]) {
    await page.getByRole("button", { name, exact: true }).click();
    await page.waitForTimeout(1050);
    state = await inspect();
    check("view " + view, state.view === view && state.colors > 30, state);
    await page.screenshot({ path: `output/playwright/desktop-${view}.png` });
  }
  await page.getByRole("button", { name: "二层", exact: true }).click();
  await page.getByRole("button", { name: "俯视", exact: true }).click();
  await page.waitForTimeout(1050);
  state = await inspect();
  check("upstairs top view isolates upper floor", state.upper && !state.ground);
  await page.getByRole("button", { name: "三层", exact: true }).click();
  check(
    "attic inspection opens the roof",
    await page.evaluate(
      () =>
        window.__villa.villa.attic.visible &&
        !window.__villa.villa.roof.visible,
    ),
  );
  await page.locator("#roof-toggle").click();
  check(
    "roof control restores pitched envelope",
    await page.evaluate(() => window.__villa.villa.roof.visible),
  );
  await page.getByRole("button", { name: "俯视", exact: true }).click();
  check(
    "attic top view isolates third floor",
    await page.evaluate(
      () =>
        window.__villa.villa.attic.visible &&
        !window.__villa.villa.upper.visible &&
        !window.__villa.villa.ground.visible &&
        !window.__villa.villa.roof.visible,
    ),
  );
  await page.getByRole("button", { name: "整栋", exact: true }).click();
  const beforeOrbit = await page.evaluate(() =>
    window.__villa.camera.position.toArray(),
  );
  await page.mouse.move(850, 580);
  await page.mouse.down();
  await page.mouse.move(1040, 600, { steps: 15 });
  await page.mouse.up();
  await page.waitForTimeout(350);
  const afterOrbit = await page.evaluate(() =>
    window.__villa.camera.position.toArray(),
  );
  check(
    "orbit drag changes camera",
    Math.hypot(...afterOrbit.map((v, i) => v - beforeOrbit[i])) > 0.5,
  );
  for (const room of [
    "living",
    "dining",
    "kitchen",
    "stairs",
    "entrance",
    "mahjong",
    "ground-bedroom-a",
    "ground-bedroom-b",
    "ground-toilet-a",
    "ground-toilet-b",
    "rear-toilet",
    "back-door",
    "landing",
    "upper-study",
    "atrium",
    "bedroom",
    "attic-landing",
    "attic-double",
    "attic-twin",
    "attic-lounge",
  ]) {
    await page.locator(`[data-room="${room}"]`).click();
    await page.waitForTimeout(950);
    check("room navigation " + room, (await inspect()).selected === room);
  }
  for (const room of ["attic-double", "attic-twin", "attic-lounge"]) {
    await page.locator(`[data-room="${room}"]`).click();
    await page.locator("#enter").click();
    await page.waitForFunction(() => window.__villa.state.mode === "walk");
    await page.waitForTimeout(250);
    state = await inspect();
    check(
      "attic indoor rendering " + room,
      state.position[1] === 6.4 && state.colors > 40,
      state,
    );
    await page.screenshot({ path: `output/playwright/${room}.png` });
    if (room === "attic-lounge") {
      await page.evaluate(() => {
        window.__villa.walker.yaw = -Math.PI / 2;
      });
      await page.keyboard.down("Shift");
      await page.keyboard.down("w");
      await page.waitForFunction(() => window.__villa.walker.position.x > 8.5,
        null, { timeout: 15000, polling: 50 });
      await page.waitForTimeout(500);
      await page.keyboard.up("w");
      await page.keyboard.up("Shift");
      const x = (await inspect()).position[0];
      check("low roof blocks standing movement", x > 8.5 && x < 9.1, { x });
    }
    await page.keyboard.press("Escape");
    await page.locator("#rooms-toggle").click();
  }
  await page.locator('[data-room="living"]').click();
  await page
    .getByRole("button", { name: "在这里开始漫游", exact: true })
    .click();
  await page.waitForFunction(() => window.__villa.state.mode === "walk");
  await page.waitForTimeout(350);
  await page.screenshot({ path: "output/playwright/desktop-living.png" });
  let start = await page.evaluate(() => window.__villa.state.position);
  await page.keyboard.down("w");
  try {
    await page.waitForFunction((start) =>
      Math.hypot(...window.__villa.state.position.map((v, i) => v - start[i])) > 0.1,
    start, { timeout: 15000, polling: 50 });
  } finally { await page.keyboard.up("w"); }
  let end = await page.evaluate(() => window.__villa.state.position);
  check(
    "WASD changes player position",
    Math.hypot(...end.map((v, i) => v - start[i])) > 0.1,
  );
  const yaw = await page.evaluate(() => window.__villa.walker.yaw);
  await page.mouse.move(800, 500);
  await page.mouse.down();
  await page.mouse.move(1020, 510, { steps: 12 });
  await page.mouse.up();
  check(
    "mouse drag changes first person view",
    Math.abs((await page.evaluate(() => window.__villa.walker.yaw)) - yaw) >
      0.3,
  );
  await page.locator("#perspective").click();
  await page.waitForTimeout(250);
  check(
    "third person camera separates from player",
    await page.evaluate(() => {
      const { camera, walker } = window.__villa;
      return walker.third && camera.position.distanceTo(walker.position) > 1.7;
    }),
  );
  await page.screenshot({ path: "output/playwright/desktop-third-person.png" });
  await page.keyboard.press("Escape");
  await page.locator("#rooms-toggle").click();
  await page.locator('[data-room="stairs"]').click();
  await page.locator("#enter").click();
  await page.waitForFunction(() => window.__villa.state.mode === "walk");
  const drive = async (axis, target, yaw) => {
    const increasing = await page.evaluate(({ axis, target, yaw }) => {
      window.__villa.walker.yaw = yaw;
      return target > window.__villa.walker.position[axis];
    }, { axis, target, yaw });
    await page.keyboard.down("w");
    try {
      await page.waitForFunction(({ axis, target, increasing }) => increasing
        ? window.__villa.walker.position[axis] >= target
        : window.__villa.walker.position[axis] <= target,
      { axis, target, increasing }, { timeout: 15000, polling: 50 });
    } finally { await page.keyboard.up("w"); }
  };
  await drive("z", 11.95, Math.PI);
  check("keyboard ascent reaches half landing", Math.abs((await inspect()).position[1] - 1.6) < 0.01);
  await page.screenshot({ path: "output/playwright/stairs-half-landing.png" });
  await drive("x", 8.65, Math.PI / 2);
  state = await inspect();
  check(
    "keyboard follows relocated return flight in positive user Y",
    state.position[1] > 2.85 && state.position[0] < 8.7 && Math.abs(state.yaw - Math.PI / 2) < 0.01,
    state,
  );
  await page.waitForTimeout(150);
  state = await inspect();
  check("upper landing side view contains visible geometry", state.colors > 25);
  await page.screenshot({ path: "output/playwright/stairs-top.png" });
  await drive("x", 11.2, -Math.PI / 2);
  await drive("z", 7.45, 0);
  check("relocated stair returns to ground", (await inspect()).position[1] < 0.02);
  await page.locator("#rooms-toggle").click();
  await page.locator('[data-room="landing"]').click();
  await page.waitForFunction(() => window.__villa.state.position[1] === 3.2);
  await drive("x", 6.3, Math.PI / 2);
  await drive("z", 8.6, Math.PI);
  await drive("x", 4.3, Math.PI / 2);
  await page.evaluate(() => {
    window.__villa.walker.yaw = 0;
  });
  await page.keyboard.down("Shift");
  await page.keyboard.down("w");
  await page.waitForFunction(
    () =>
      window.__villa.walker.position.z < 3.45 &&
      window.__villa.walker.position.y > 6.39,
    null,
    { timeout: 15000 },
  );
  await page.keyboard.up("w");
  await page.keyboard.up("Shift");
  state = await inspect();
  check(
    "keyboard second ascent reaches attic",
    state.position[1] > 6.39,
    state,
  );
  await page.evaluate(() => {
    window.__villa.walker.yaw = -Math.PI / 2;
  });
  await page.screenshot({ path: "output/playwright/attic-stair-arrival.png" });
  await page.evaluate(() => {
    window.__villa.walker.yaw = Math.PI;
  });
  await page.keyboard.down("Shift");
  await page.keyboard.down("w");
  await page.waitForFunction(
    () =>
      window.__villa.walker.position.y < 3.21 &&
      window.__villa.walker.position.z > 8.35,
    null,
    { timeout: 15000 },
  );
  await page.keyboard.up("w");
  await page.keyboard.up("Shift");
  check(
    "keyboard second descent returns to second floor",
    (await inspect()).position[1] < 3.21,
  );
  await drive("x", 6.3, -Math.PI / 2);
  await drive("z", 8.25, 0);
  check(
    "second-floor return remains on supported floor",
    Math.abs((await inspect()).position[1] - 3.2) < 0.02,
  );
  await page.keyboard.press("Escape");
  await page.locator("summary").click();
  await page.locator("#quality").selectOption("low");
  check(
    "low quality disables shadows",
    await page.evaluate(() => !window.__villa.renderer.shadowMap.enabled),
  );
  await page.locator("#quality").selectOption("high");
  check(
    "high quality restores shadows",
    await page.evaluate(() => window.__villa.renderer.shadowMap.enabled),
  );
  await page.locator("summary").click();
  await page.locator("#hide-ui").click();
  check("hide interface control", await page.locator(".brand").isHidden());
  await page.locator("#hide-ui").click();

  const context = await page
    .context()
    .browser()
    .newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 1,
      isMobile: true,
      hasTouch: true,
    });
  const mobile = await context.newPage();
  mobile.on("pageerror", (error) => errors.push(error.message));
  await mobile.goto("http://127.0.0.1:5173");
  await mobile.waitForFunction(() => window.__villa);
  await mobile.waitForTimeout(1200);
  check(
    "mobile navigation starts collapsed",
    await mobile
      .locator("#room-panel")
      .evaluate((el) => el.classList.contains("closed")),
  );
  check(
    "mobile canvas matches viewport",
    await mobile
      .locator("canvas")
      .evaluate(
        (el) =>
          el.clientWidth === innerWidth && el.clientHeight === innerHeight,
      ),
  );
  await mobile.screenshot({ path: "output/playwright/mobile-overview.png" });
  check(
    "mobile whole-building framing",
    await mobile.evaluate(() => {
      const { camera, villa, THREE } = window.__villa;
      const p = new THREE.Vector3();
      let maxX = 0, maxY = 0;
      villa.root.updateMatrixWorld(true);
      villa.root.traverseVisible((mesh) => {
        const positions = mesh.geometry?.attributes.position;
        if (!mesh.isMesh || !positions) return;
        for (let i = 0; i < positions.count; i++) {
          p.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld).project(camera);
          maxX = Math.max(maxX, Math.abs(p.x));
          maxY = Math.max(maxY, Math.abs(p.y));
        }
      });
      return maxX < 0.98 && maxY < 0.98;
    }),
  );
  await mobile.locator("#enter").tap();
  await mobile.waitForFunction(() => window.__villa.state.mode === "walk");
  check(
    "mobile joystick visible",
    await mobile.locator("#joystick").isVisible(),
  );
  const session = await context.newCDPSession(mobile);
  const stick = await mobile.locator("#joystick").boundingBox();
  const point = { x: stick.x + stick.width / 2, y: stick.y + stick.height / 2 };
  start = await mobile.evaluate(() => window.__villa.state.position);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ ...point, id: 1, radiusX: 2, radiusY: 2, force: 1 }],
  });
  await mobile.waitForTimeout(80);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchMove",
    touchPoints: [
      { x: point.x, y: point.y - 30, id: 1, radiusX: 2, radiusY: 2, force: 1 },
    ],
  });
  await mobile.waitForTimeout(500);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  end = await mobile.evaluate(() => window.__villa.state.position);
  check(
    "touch joystick moves player",
    Math.hypot(...end.map((v, i) => v - start[i])) > 0.15,
    { start, end },
  );
  const mobileYaw = await mobile.evaluate(() => window.__villa.walker.yaw);
  await session.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: 270, y: 390, id: 1, radiusX: 2, radiusY: 2, force: 1 }],
  });
  await mobile.waitForTimeout(80);
  for (let step = 1; step <= 5; step++) {
    await session.send("Input.dispatchTouchEvent", {
      type: "touchMove",
      touchPoints: [
        {
          x: 270 + step * 14,
          y: 390 + step * 4,
          id: 1,
          radiusX: 2,
          radiusY: 2,
          force: 1,
        },
      ],
    });
    await mobile.waitForTimeout(40);
  }
  await session.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  check(
    "touch look turns camera",
    Math.abs(
      (await mobile.evaluate(() => window.__villa.walker.yaw)) - mobileYaw,
    ) > 0.1,
  );
  await mobile.screenshot({ path: "output/playwright/mobile-walk.png" });
  await mobile.waitForTimeout(600);
  await mobile.locator("#rooms-toggle").tap();
  await mobile.waitForFunction(
    () =>
      document.querySelector("#rooms-toggle").getAttribute("aria-expanded") ===
      "true",
  );
  await mobile.locator('[data-room="bedroom"]').tap();
  await mobile.waitForFunction(
    () => window.__villa.state.selected === "bedroom",
  );
  check(
    "mobile room teleport reaches upper floor",
    (await mobile.evaluate(() => window.__villa.state.position))[1] === 3.2,
  );
  await mobile.screenshot({ path: "output/playwright/mobile-bedroom.png" });
  await mobile.locator("#rooms-toggle").tap();
  await mobile.locator('[data-room="attic-twin"]').tap();
  await mobile.waitForFunction(
    () => window.__villa.state.selected === "attic-twin",
  );
  check(
    "mobile attic teleport reaches third floor",
    (await mobile.evaluate(() => window.__villa.state.position))[1] === 6.4,
  );
  await mobile.screenshot({ path: "output/playwright/mobile-attic.png" });
  for (const [width, height] of [
    [320, 740],
    [768, 1024],
    [844, 390],
  ]) {
    await mobile.setViewportSize({ width, height });
    await mobile.reload();
    await mobile.waitForFunction(() => window.__villa);
    check(
      `layout ${width}x${height} fits viewport`,
      await mobile.evaluate(() => {
        const header = document.querySelector(".brand").getBoundingClientRect();
        const toolbar = document
          .querySelector(".toolbar")
          .getBoundingClientRect();
        const floors = document
          .querySelector(".floor-switch")
          .getBoundingClientRect();
        return (
          document.documentElement.scrollWidth === innerWidth &&
          header.right < toolbar.left &&
          toolbar.right <= innerWidth &&
          floors.left >= 0 &&
          floors.right <= innerWidth
        );
      }),
    );
    check(
      `layout ${width}x${height} controls do not overlap`,
      await mobile.evaluate(() => {
        const rect = (selector) =>
          document.querySelector(selector).getBoundingClientRect();
        const overlap = (a, b) =>
          a.left < b.right &&
          a.right > b.left &&
          a.top < b.bottom &&
          a.bottom > b.top;
        return (
          !overlap(rect(".room-card"), rect(".floor-switch")) &&
          !overlap(rect(".room-card"), rect("#hide-ui"))
        );
      }),
    );
    await mobile.screenshot({ path: `output/playwright/layout-${width}.png` });
  }
  await context.close();
  check("no uncaught browser errors", errors.length === 0, { errors });
  return results;
}
