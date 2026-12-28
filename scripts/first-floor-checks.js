async (page) => {
  const results = [], errors = [];
  const check = (name, condition, detail = {}) => {
    if (!condition) throw new Error(name + " " + JSON.stringify(detail));
    results.push({ name, passed: true, ...detail });
  };
  const labelsDoNotOverlap = () => {
    const rects = [...document.querySelectorAll(".room-label:not([hidden])")]
      .map((element) => element.getBoundingClientRect());
    return rects.length > 0 && rects.every((a, i) =>
      rects.slice(i + 1).every((b) => !(a.left < b.right && a.right > b.left &&
        a.top < b.bottom && a.bottom > b.top)));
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
    return camera.position.distanceTo(new THREE.Vector3(30, 27, -16)) < 0.02;
  });
  await page.locator("#coordinates-toggle").click();
  check("ground model renders with metric axes", await pixels() > 70);
  check("ground overview preserves full-height walls", await page.evaluate(() => {
    const { villa } = window.__villa;
    return villa.ground.children.some((mesh) =>
      mesh.isMesh && mesh.material === villa.materials.wall &&
      mesh.geometry.parameters?.height === 3.2 && mesh.scale.y === 1);
  }));
  await page.screenshot({ path: "output/playwright/first-floor-overview.png" });
  await page.locator('[data-view="top"]').click();
  await page.waitForFunction(() => {
    const { camera, THREE } = window.__villa;
    return camera.position.distanceTo(new THREE.Vector3(8, 36, 8.826)) < 0.02 &&
      camera.getWorldDirection(new THREE.Vector3()).y < -0.9999;
  });
  check("ground top view has the extended footprint", await page.evaluate(() => {
    const { villa, THREE, camera } = window.__villa;
    const corners = [[-2, 0, 16.5], [18, 0, 16.5], [-2, 0, 3],
      [18, 0, 2.7], [6.6, 0, -1.15], [3.6, 0, 18.8], [7.2, 0, 18.8]];
    return !villa.upper.visible && corners.every((p) => {
      const v = new THREE.Vector3(...p).project(camera);
      return Math.abs(v.x) < 0.98 && Math.abs(v.y) < 0.98;
    });
  }));
  check("top view still cuts walls down", await page.evaluate(() => {
    const { villa } = window.__villa;
    return villa.ground.children.some((mesh) =>
      mesh.isMesh && mesh.material === villa.materials.wall &&
      mesh.geometry.parameters?.height === 3.2 && mesh.scale.y === 0.25);
  }));
  await page.screenshot({ path: "output/playwright/first-floor-plan.png" });
  check("desktop room labels do not overlap", await page.evaluate(labelsDoNotOverlap));
  check("bedroom B is set back from the hall front", await page.evaluate(async () => {
    const { GROUND_LAYOUT, insideFootprint } = await import("/src/layout.js");
    return GROUND_LAYOUT.bedroomB.minZ === 3 && !insideFootprint(0, 1.5, 0);
  }));
  check("kitchen size and stair position follow the first-floor drawing", await page.evaluate(async () => {
    const { GROUND_LAYOUT } = await import("/src/layout.js");
    const { STAIR, STAIR_RETURN } = await import("/src/navigation.js");
    return GROUND_LAYOUT.kitchen.maxX - GROUND_LAYOUT.kitchen.minX === 6 &&
      Math.abs(GROUND_LAYOUT.kitchen.maxZ - GROUND_LAYOUT.kitchen.minZ - 5.4) < 0.001 &&
      STAIR.minZ === GROUND_LAYOUT.kitchen.maxZ && STAIR_RETURN.minZ === 11.35;
  }));
  await page.locator("#coordinates-toggle").click();
  for (const id of ["entrance", "living", "kitchen", "mahjong", "ground-bedroom-a",
    "ground-bedroom-b", "ground-toilet-a", "ground-toilet-b", "rear-toilet", "back-door"]) {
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
    check("first-person eye is 1.7 metres " + id, await page.evaluate(() => {
      const { camera, walker } = window.__villa;
      return Math.abs(camera.position.y - walker.position.y - 1.7) < 0.001;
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
      try {
        await page.waitForFunction(() => window.__villa.walker.position.x < 11.45,
          null, { timeout: 15000, polling: 50 });
      } finally { await page.keyboard.up("w"); }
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
      [[8.3, 3.8], [8.3, 6.65], [4.9, 6.65], [4.9, 7.3], [1.3, 7.3],
        [1.3, 7.75], [.2, 7.75], [.2, 9.3], [.2, 7.75], [1.3, 7.75],
        [1.3, 7.3], [4.9, 7.3], [4.9, 13.2], [1.3, 13.2], [.2, 13.2],
        [.2, 11.1], [.2, 13.2], [1.3, 13.2], [4.9, 13.2], [4.9, 6.65],
        [8.3, 6.65], [8.3, 2.5], [11.2, 2.5], [11.2, 5.05]],
      [[5, 2.5], [5, 5.65], [6.3, 5.65], [6.3, 2.5], [5, 2.5]],
      [[4.9, 9.8], [4.9, 13.8], [9.4, 13.8], [4.9, 13.8],
        [5.35, 13.8], [5.35, 17.7], [5.35, 13.8], [4.9, 13.8], [4.9, 9.8]],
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
  for (const [id, centerZ, doorZ, yaw] of [
    ["ground-bedroom-a", 11.1, 13.2, 0],
    ["ground-bedroom-b", 9.3, 7.3, Math.PI],
  ]) {
    await page.locator(`[data-room="${id}"]`).click();
    await page.locator("#enter").click();
    await page.waitForFunction(() => window.__villa.state.mode === "walk");
    await drive("x", 0.2, Math.PI / 2);
    await drive("z", centerZ, yaw);
    check("keyboard enters ensuite from " + id,
      await page.evaluate(() => window.__villa.walker.position.y === 0));
    await drive("z", doorZ, yaw + Math.PI);
    check("keyboard returns to " + id,
      await page.evaluate(() => window.__villa.walker.position.y === 0));
    await page.keyboard.press("Escape");
    await page.locator("#rooms-toggle").click();
  }
  await page.locator('[data-room="back-door"]').click();
  await page.locator("#enter").click();
  await page.waitForFunction(() => window.__villa.state.mode === "walk");
  await drive("z", 17.7, Math.PI);
  check("keyboard exits through rear door", await page.evaluate(() => window.__villa.walker.position.y === 0));
  await page.keyboard.down("w");
  await page.waitForTimeout(1500);
  await page.keyboard.up("w");
  check("keyboard stops at the outer platform edge", await page.evaluate(() => {
    const p = window.__villa.walker.position;
    return p.z > 18.1 && p.z < 18.5 && p.y === 0;
  }));
  await drive("z", 15.5, 0);
  await drive("x", 7, -Math.PI / 2);
  await drive("z", 13.8, 0);
  await drive("x", 9.5, -Math.PI / 2);
  check("keyboard enters rear toilet from public hall",
    await page.evaluate(() => window.__villa.walker.position.y === 0));
  await drive("x", 7, Math.PI / 2);
  check("keyboard returns from rear toilet",
    await page.evaluate(() => window.__villa.walker.position.y === 0));
  await page.keyboard.press("Escape");
  await page.locator("#rooms-toggle").click();
  const browser = page.context().browser();
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  const mobile = await context.newPage();
  mobile.on("pageerror", (error) => errors.push(error.message));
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
  check("mobile room labels do not overlap", await mobile.evaluate(labelsDoNotOverlap));
  check("mobile ground WebGL contains geometry", await mobile.evaluate(() => {
    const gl = window.__villa.renderer.getContext();
    const bytes = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
    gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
    const colors = new Set();
    for (let i = 0; i < bytes.length; i += 100)
      colors.add(`${bytes[i] >> 3},${bytes[i + 1] >> 3},${bytes[i + 2] >> 3}`);
    return colors.size > 70;
  }));
  await mobile.locator("#coordinates-toggle").tap();
  await mobile.locator("#rooms-toggle").tap();
  await mobile.locator('[data-room="ground-bedroom-a"]').tap();
  await mobile.locator("#enter").tap();
  await mobile.waitForFunction(() => window.__villa.state.mode === "walk");
  check("mobile reaches expanded bedroom with joystick", await mobile.locator("#joystick").isVisible() && await mobile.evaluate(() => window.__villa.walker.position.z > 9));
  await mobile.screenshot({ path: "output/playwright/first-floor-mobile-bedroom.png" });
  for (const id of ["ground-toilet-a", "ground-toilet-b", "rear-toilet", "back-door"]) {
    await mobile.locator("#rooms-toggle").tap();
    await mobile.locator(`[data-room="${id}"]`).tap();
    await mobile.waitForFunction((id) => window.__villa.state.selected === id, id);
    check("mobile indoor navigation " + id, await mobile.evaluate(async () => {
      const { canStand } = await import("/src/navigation.js");
      const { walker, villa } = window.__villa;
      return canStand(walker.position.x, walker.position.y, walker.position.z, villa.obstacles);
    }));
  }
  await context.close();
  check("first-floor flows have no uncaught errors", errors.length === 0, { errors });
  return results;
}
