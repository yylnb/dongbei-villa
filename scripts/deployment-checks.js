async (page) => {
  const results = [], errors = [], failures = [];
  const check = (name, condition) => {
    if (!condition) throw new Error(name);
    results.push({ name, passed: true });
  };
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("response", (response) => {
    if (response.status() >= 400) failures.push(response.url());
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  const response = await page.goto("https://villa.leonyeung.com/");
  check("public HTTPS returns 200", response.status() === 200);
  await page.waitForFunction(() => document.querySelector("canvas") &&
    document.querySelector("#loading").hidden);
  check("public site keeps Dongbei Villa branding", (await page.title()).includes("Dongbei Villa"));
  check("public build excludes development inspector", await page.evaluate(() => !window.__villa));
  const rendered = () => page.evaluate(() => {
    const canvas = document.querySelector("#viewport canvas");
    const gl = canvas.getContext("webgl2") || canvas.getContext("webgl");
    const bytes = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
    gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight,
      gl.RGBA, gl.UNSIGNED_BYTE, bytes);
    const colors = new Set();
    for (let i = 0; i < bytes.length; i += 400)
      colors.add(`${bytes[i] >> 3},${bytes[i + 1] >> 3},${bytes[i + 2] >> 3}`);
    return colors.size > 35;
  });
  check("public overview has rendered geometry", await rendered());
  await page.locator('[data-view="ground"]').click();
  await page.waitForTimeout(1100);
  await page.locator('[data-view="top"]').click();
  await page.waitForTimeout(1100);
  check("public first-floor plan renders", await rendered());
  await page.screenshot({ path: "output/playwright/wolf-first-floor-plan.png" });
  for (const [id, name] of [
    ["living", "客厅"], ["kitchen", "厨房"], ["stairs", "木楼梯"],
    ["ground-bedroom-a", "一楼卧室 A"], ["ground-bedroom-b", "一楼卧室 B"],
    ["rear-toilet", "楼梯后厕所"], ["back-door", "后门平台"],
  ]) {
    await page.locator(`[data-room="${id}"]`).click();
    await page.locator("#enter").click();
    await page.waitForFunction(() => document.body.dataset.mode === "walk" &&
      !document.querySelector("#travel-veil").classList.contains("active"));
    await page.waitForTimeout(300);
    check("public navigation " + id, (await page.locator("#room-name").textContent()) === name &&
      await rendered());
    if (id === "living")
      await page.screenshot({ path: "output/playwright/wolf-living.png" });
    await page.locator("#return").click();
    await page.locator("#rooms-toggle").click();
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.reload();
  await page.waitForFunction(() => document.querySelector("#loading").hidden);
  await page.waitForTimeout(1200);
  check("public mobile viewport fits", await page.evaluate(() =>
    document.documentElement.scrollWidth <= innerWidth));
  check("public mobile canvas renders", await rendered());
  await page.screenshot({ path: "output/playwright/wolf-mobile.png" });
  check("public site has no failed HTTP responses", failures.length === 0);
  check("public site has no uncaught browser errors", errors.length === 0);
  return results;
}
