async (page) => {
  const results = [];
  for (const [width, height] of [[320, 740], [390, 844]]) {
    await page.setViewportSize({ width, height });
    await page.goto("http://127.0.0.1:5173");
    await page.waitForFunction(() => window.__villa);
    const stats = await page.evaluate(() => {
      const { renderer, camera } = window.__villa;
      const gl = renderer.getContext();
      const pixels = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
      gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
      let contrast = 0;
      for (let i = 0; i < pixels.length; i += 16)
        if (Math.max(pixels[i], pixels[i + 1], pixels[i + 2]) - Math.min(pixels[i], pixels[i + 1], pixels[i + 2]) > 24) contrast++;
      return { contrast, distance: camera.position.length() };
    });
    if (stats.contrast < 100) throw new Error("Mobile building lacks visible material contrast");
    await page.screenshot({ path: `output/playwright/mobile-clear-${width}.png` });
    results.push({ name: `mobile ${width}px material contrast`, passed: true, ...stats });
  }
  return results;
}
