async (page) => {
  const results = [];
  const check = (name, passed, detail = {}) => {
    if (!passed) throw new Error(name + " " + JSON.stringify(detail));
    results.push({ name, passed, ...detail });
  };
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("http://127.0.0.1:5173");
  await page.waitForFunction(() => window.__villa && document.querySelector("#loading").hidden);
  const pixels = () => page.evaluate(() => {
    const app = window.__villa, gl = app.renderer.getContext();
    const values = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
    gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, values);
    const colors = new Set();
    for (let i = 0; i < values.length; i += 400)
      colors.add(`${values[i] >> 3},${values[i + 1] >> 3},${values[i + 2] >> 3}`);
    return colors.size;
  });
  await page.getByRole("button", { name: "二层", exact: true }).click();
  await page.waitForTimeout(1100);
  check("second floor renders geometry", await pixels() > 40);
  await page.screenshot({ path: "output/playwright/second-floor-overview.png" });
  await page.getByRole("button", { name: "俯视", exact: true }).click();
  await page.waitForTimeout(1100);
  await page.screenshot({ path: "output/playwright/second-floor-plan.png" });
  check("upper top view isolates the edited floor", await page.evaluate(() =>
    window.__villa.villa.upper.visible && !window.__villa.villa.ground.visible && !window.__villa.villa.attic.visible));
  for (const room of ["upper-study", "atrium"]) {
    await page.locator(`[data-room="${room}"]`).click();
    await page.locator("#enter").click();
    await page.waitForFunction(() => window.__villa.state.mode === "walk");
    await page.waitForTimeout(350);
    check("walk arrival " + room, await page.evaluate((id) =>
      window.__villa.state.selected === id && Math.abs(window.__villa.walker.position.y - 3.2) < 0.01, room));
    check("nonblank indoor pixels " + room, await pixels() > 40);
    await page.screenshot({ path: `output/playwright/second-floor-${room}.png` });
    if (room === "atrium") {
      await page.evaluate(() => { window.__villa.walker.yaw = 0; });
      await page.keyboard.down("w");
      await page.waitForTimeout(1200);
      await page.keyboard.up("w");
      const p = await page.evaluate(() => window.__villa.walker.position.toArray());
      check("keyboard movement stops at the atrium balustrade", p[2] > 2.65 && p[2] < 2.8 && Math.abs(p[1] - 3.2) < 0.01, { p });
    }
    await page.locator("#return").click();
    await page.locator("#rooms-toggle").click();
  }
  const context = await page.context().browser().newContext({
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1,
  });
  const mobile = await context.newPage();
  await mobile.goto("http://127.0.0.1:5173");
  await mobile.waitForFunction(() => window.__villa && document.querySelector("#loading").hidden);
  await mobile.locator("#rooms-toggle").tap();
  await mobile.locator('[data-room="atrium"]').tap();
  await mobile.locator("#enter").tap();
  await mobile.waitForFunction(() => window.__villa.state.mode === "walk");
  check("mobile gallery arrival", await mobile.evaluate(() => window.__villa.state.selected === "atrium"));
  check("mobile joystick available", await mobile.locator("#joystick").isVisible());
  check("mobile has no horizontal overflow", await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await mobile.screenshot({ path: "output/playwright/second-floor-mobile.png" });
  await context.close();
  check("second-floor flows have no uncaught errors", errors.length === 0, { errors });
  return results;
}
