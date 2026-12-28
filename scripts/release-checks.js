async (page) => {
  const results=[];
  const check=(name,condition,detail={})=>{
    if(!condition)throw new Error(name+" "+JSON.stringify(detail));
    results.push({name,passed:true,...detail});
  };
  const errors=[],requests=[];
  page.on("pageerror",error=>errors.push(error.message));
  page.on("request",request=>requests.push(request.url()));
  await page.goto("http://127.0.0.1:4173");
  await page.setViewportSize({width:1440,height:1000});
  await page.waitForFunction(()=>document.querySelector("canvas")&&document.querySelector("#loading").hidden);
  check("production assets are local",requests.every(url=>url.startsWith("http://127.0.0.1:4173")||url.startsWith("data:")));
  check("production excludes development inspector",await page.evaluate(()=>window.__villa===undefined));
  await page.screenshot({path:"output/playwright/production.png"});
  check("production retains Dongbei Villa branding",(await page.title()).includes("Dongbei Villa"));
  for (const [id, name] of [
    ["ground-bedroom-a", "一楼卧室 A"], ["ground-bedroom-b", "一楼卧室 B"],
    ["ground-toilet-a", "一楼厕所 A"], ["ground-toilet-b", "一楼厕所 B"],
    ["rear-toilet", "楼梯后厕所"], ["back-door", "后门平台"],
  ]) {
    await page.locator(`[data-room="${id}"]`).click();
    await page.locator("#enter").click();
    await page.waitForFunction(()=>document.body.dataset.mode==="walk"&&document.querySelector("#location").textContent==="一层");
    check("production ground-floor entry "+id,await page.locator("#room-name").textContent()===name);
    await page.locator("#return").click();
    await page.locator("#rooms-toggle").click();
  }
  for (const [id, name] of [["atrium", "挑空栏廊"], ["upper-study", "二层长桌区"]]) {
    await page.locator(`[data-room="${id}"]`).click();
    await page.locator("#enter").click();
    await page.waitForFunction(()=>document.body.dataset.mode==="walk"&&document.querySelector("#location").textContent==="二层");
    check("production second-floor entry "+id,await page.locator("#room-name").textContent()===name);
    await page.screenshot({path:`output/playwright/production-${id}.png`});
    await page.locator("#return").click();
    await page.locator("#rooms-toggle").click();
  }
  await page.getByRole("button",{name:"三层",exact:true}).click();
  await page.waitForTimeout(1000);
  check("production includes third-floor view",await page.getByRole("button",{name:"三层",exact:true}).getAttribute("aria-pressed")==="true");
  await page.locator("#enter").click();
  await page.waitForFunction(()=>document.body.dataset.mode==="walk"&&document.querySelector("#location").textContent==="三层");
  check("production starts walking on selected third floor",await page.locator("#room-name").textContent()==="三层过厅");
  await page.screenshot({path:"output/playwright/production-attic.png"});
  await page.locator("#return").click();
  const downloadPromise=page.waitForEvent("download");
  await page.locator("#snapshot").click();
  const download=await downloadPromise;
  await download.saveAs("output/playwright/saved-scene.png");
  check("scene photograph downloads",download.suggestedFilename()==="dongbei-villa.png");
  await page.bringToFront();
  const performance=await page.evaluate(()=>new Promise(resolve=>{
    const intervals=[];let last=performance.now();
    const sample=now=>{
      intervals.push(now-last);last=now;
      if(intervals.length<90)requestAnimationFrame(sample);
      else{
        intervals.sort((a,b)=>a-b);
        resolve({medianFrameMs:Math.round(intervals[45]*10)/10,p95FrameMs:Math.round(intervals[85]*10)/10});
      }
    };
    requestAnimationFrame(sample);
  }));
  check("production animation continues",performance.medianFrameMs<500,performance);
  check("production has no uncaught errors",errors.length===0,{errors});
  const browser=page.context().browser();
  const failedContext=await browser.newContext();
  const failedPage=await failedContext.newPage();
  await failedContext.route(/\/src\/main\.js(\?|$)/,route=>route.abort());
  await failedPage.goto("http://127.0.0.1:5173");
  await failedPage.waitForFunction(()=>document.querySelector("#loading").classList.contains("failed"));
  check("module failure offers visible reload",await failedPage.locator("#loading button").isVisible());
  await failedPage.screenshot({path:"output/playwright/module-failure.png"});
  await failedContext.close();
  const unsupportedContext=await browser.newContext();
  await unsupportedContext.addInitScript(()=>{
    const getContext=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(kind,...args){
      return /webgl/i.test(kind)?null:getContext.call(this,kind,...args);
    };
  });
  const unsupported=await unsupportedContext.newPage();
  await unsupported.goto("http://127.0.0.1:5173");
  await unsupported.waitForFunction(()=>document.querySelector("#loading").classList.contains("failed"));
  check("unsupported WebGL shows fallback",await unsupported.locator("#loading-title").textContent()==="场景暂时无法载入");
  await unsupported.screenshot({path:"output/playwright/webgl-fallback.png"});
  await unsupportedContext.close();
  return results;
}
