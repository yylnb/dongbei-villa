async (page) => {
  const results = [], errors = [];
  const check = (name, condition, detail = {}) => {
    if (!condition) throw new Error(name + " " + JSON.stringify(detail));
    results.push({ name, passed: true, ...detail });
  };
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("http://127.0.0.1:5173");
  await page.waitForFunction(() => window.__villa && document.querySelector("#loading").hidden);
  const pixels = () => page.evaluate(() => {
    const { renderer } = window.__villa, gl = renderer.getContext();
    const bytes = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
    gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
    const colors = new Set();
    for (let i = 0; i < bytes.length; i += 400)
      colors.add(`${bytes[i] >> 3},${bytes[i + 1] >> 3},${bytes[i + 2] >> 3}`);
    return colors.size;
  });
  await page.locator('[data-view="ground"]').click();
  await page.waitForFunction(() => {
    const { camera, THREE } = window.__villa;
    return camera.position.distanceTo(new THREE.Vector3(26, 23, -13)) < 0.02;
  });
  await page.locator("#coordinates-toggle").click();
  check("ground model renders with metric axes", await pixels() > 70);
  await page.screenshot({ path: "output/playwright/first-floor-overview.png" });
  await page.locator('[data-view="top"]').click();
  await page.waitForFunction(() => {
    const { camera, THREE } = window.__villa;
    return camera.position.distanceTo(new THREE.Vector3(6.65, 29, 7.76)) < 0.02 &&
      camera.getWorldDirection(new THREE.Vector3()).y < -0.9999;
  });
  check("ground top view has the extended footprint", await page.evaluate(() => {
    const { villa, THREE, camera } = window.__villa;
    const corners = [[-2, 0, 16.5], [12, 0, 16.5], [-2, 0, 0], [15.3, 0, 6.6], [6.6, 0, -1.15]];
    return !villa.upper.visible && corners.every((p) => {
      const v = new THREE.Vector3(...p).project(camera);
      return Math.abs(v.x) < 0.98 && Math.abs(v.y) < 0.98;
    });
  }));
  await page.screenshot({ path: "output/playwright/first-floor-plan.png" });
  await page.locator("#coordinates-toggle").click();
  for (const id of ["entrance", "living", "kitchen", "mahjong", "ground-bedroom-a", "ground-bedroom-b"]) {
    await page.locator(`[data-room="${id}"]`).click();
    await page.locator("#enter").click();
    await page.waitForFunction(() => window.__villa.state.mode === "walk");
    await page.waitForTimeout(300);
    check("indoor rendered arrival " + id, await pixels() > 35);
    check("arrival is clear " + id, await page.evaluate(async () => {
      const { canStand } = await import("/src/navigation.js");
      const { walker, villa } = window.__villa;
      return canStand(walker.position.x, walker.position.y, walker.position.z, villa.obstacles);
    }));
    if (id === "entrance" || id === "living") {
      const direction = await page.evaluate(() => {
        const { camera, THREE } = window.__villa;
        return camera.getWorldDirection(new THREE.Vector3()).toArray();
      });
      check(id + " faces positive user Y", direction[0] < -0.99 && Math.abs(direction[2]) < 0.01, { direction });
    }
    if (id === "entrance") {
      await page.keyboard.down("w");
      await page.waitForFunction(() => window.__villa.walker.position.x < 11.45, null, { timeout: 8000 });
      await page.keyboard.up("w");
      check("keyboard crosses the x-normal entrance", await page.evaluate(() => window.__villa.walker.position.y === 0));
    }
    await page.screenshot({ path: `output/playwright/first-floor-${id}.png` });
    if (id === "living") {
      await page.evaluate(() => {
        const { walker } = window.__villa;
        walker.position.set(6.45, 0, 3.3);
        walker.yaw = Math.atan2(6.45 - 8.9, 3.3 - 6);
        walker.pitch = -0.18;
      });
      await page.waitForTimeout(300);
      check("photo sofa inspection point is clear", await page.evaluate(async () => {
        const { canStand } = await import("/src/navigation.js");
        const { walker, villa } = window.__villa;
        return canStand(walker.position.x, walker.position.y, walker.position.z, villa.obstacles);
      }));
      await page.screenshot({ path: "output/playwright/first-floor-sofas-and-stairs.png" });
    }
    await page.keyboard.press("Escape");
    await page.locator("#rooms-toggle").click();
  }
  const routes = await page.evaluate(async () => {
    const { movePlayer } = await import("/src/navigation.js");
    const { villa } = window.__villa;
    const routes = [
      [[13, 1.2], [11.4, 1.2], [11.4, 4.5], [13.4, 4.5], [11.4, 4.5], [11.4, 1.2], [13, 1.2]],
      [[8.3, 3.8], [8.3, 5.8], [4.9, 5.8], [4.9, 7.45], [3.1, 7.45], [4.9, 7.45], [4.9, 13], [3.1, 13], [4.9, 13], [4.9, 5.8], [10.1, 5.8], [10.1, 5.05], [11.2, 5.05]],
      [[5, 2.5], [5, 5.65], [6.3, 5.65], [6.3, 2.5], [5, 2.5]],
    ];
    return routes.map((route) => {
      let p = { x: route[0][0], y: 0, z: route[0][1] };
      for (const [x, z] of route.slice(1)) {
        p = movePlayer(p, x - p.x, z - p.z, villa.obstacles);
        if (Math.hypot(p.x - x, p.z - z, p.y) > 0.015) return { passed: false, p, target: [x, z] };
      }
      return { passed: true, p };
    });
  });
  routes.forEach((route, i) => check("real scene round trip " + i, route.passed, route));
  const browser = page.context().browser();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  const mobile = await context.newPage();
  await mobile.goto("http://127.0.0.1:5173");
  await mobile.waitForFunction(() => window.__villa);
  await mobile.locator('[data-view="ground"]').tap();
  await mobile.waitForTimeout(1200);
  await mobile.locator("#coordinates-toggle").tap();
  check("mobile ground coordinates fit", await mobile.evaluate(() => {
    const r = document.querySelector("#coordinate-readout").getBoundingClientRect();
    return r.left >= 0 && r.right <= innerWidth && document.documentElement.scrollWidth === innerWidth;
  }));
  await mobile.screenshot({ path: "output/playwright/first-floor-mobile.png" });
  await mobile.locator("#coordinates-toggle").tap();
  await mobile.locator("#rooms-toggle").tap();
  await mobile.locator('[data-room="ground-bedroom-a"]').tap();
  await mobile.locator("#enter").tap();
  await mobile.waitForFunction(() => window.__villa.state.mode === "walk");
  check("mobile reaches expanded bedroom with joystick", await mobile.locator("#joystick").isVisible() && await mobile.evaluate(() => window.__villa.walker.position.z > 9));
  await mobile.screenshot({ path: "output/playwright/first-floor-mobile-bedroom.png" });
  await context.close();
  check("first-floor flows have no uncaught errors", errors.length === 0, { errors });
  return results;
}
