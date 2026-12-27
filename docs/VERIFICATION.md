# 本地验证记录

验证日期为 2026-12-27。环境为 Windows、Node.js 22.18.0、Chromium。此记录只代表本机已执行的检查，不代表所有手机硬件或浏览器的性能保证。

## 实际结果

| 检查 | 结果 |
| --- | --- |
| `npm test` | 23 项通过，0 项失败 |
| `npm run build` | 通过，产物为 `dist/` |
| `npm audit` | 未报告已知依赖漏洞 |
| 浏览器交互脚本 | 51 项通过 |
| 手机总览清晰度补测 | 320 与 390 像素宽度均通过 |
| 构建产物与错误处理脚本 | 9 项通过 |
| 本地开发服务 | `http://127.0.0.1:5173` 返回 200 |
| 构建预览服务 | `http://127.0.0.1:4173` 返回 200 |

## 已检查的行为

- 整栋、一层、二层、三层、当前楼层俯视、OrbitControls 拖动，以及十个地点的导航。
- 三层屋顶显示与隐藏、木饰面斜顶、床区与圆桌区室内画面。选择三层后直接进入三层漫游。
- 第一人称键盘移动、鼠标拖动视角、第三人称镜头分离与返回总览。
- 使用实际键盘输入从一层上到二层，再沿第二段楼梯到三层，最后沿两段楼梯返回一层。
- 三楼低檐阻止站立人物继续前进。屋面网格投影面积覆盖完整平面，顶点高度与净高算法一致。
- 真实场景碰撞数据下的门洞双向通行、墙体阻挡、家具阻挡、边界阻挡、楼梯护栏和洞口保护。
- 从客厅经两段楼梯到三层床区和休闲区的连续路线，以及回程。
- 手机触摸摇杆、触摸环顾、房间跳转与二层、三层落点。
- 1440 × 1000 桌面、390 × 844 手机、320 × 740 窄屏、768 × 1024 平板、844 × 390 横屏。
- 手机总览包含完整三层建筑，五个楼层视图按钮没有越出视口。主要界面控件没有互相遮挡。
- 320 与 390 像素宽度的最后一次画面补测检查了真实 WebGL 像素，修正远景雾导致的总览发白。
- 画质切换、隐藏界面，以及实际下载不含界面的场景图片。
- 模块加载失败和浏览器缺少 WebGL 时，页面显示可见的失败提示与重新加载按钮。
- 构建产物仅请求本地资源，不请求 CDN；没有未捕获的浏览器错误。

## 渲染记录

三层总览约 42,036 个三角形、54 次绘制调用。一层 22 次、二层 16 次、三层隐藏屋顶时 16 次。静态模型与木饰面外墙按材质合批，动态剖切墙仍保持独立。屋面使用精确平面交线，去掉了密集网格造成的折痕。

本机 Chromium 最后一次构建预览中采样 90 帧，帧间隔中位数为 16.7 毫秒，95 分位为 33.4 毫秒，结果记录在 `third-floor-release-log.txt`。该数字受硬件、窗口状态、画质和后台负载影响，不作为移动端帧率承诺。

## 证据与重跑

`output/playwright/` 中保留桌面、手机、平板、横屏、三楼室内、楼梯、错误提示和构建预览截图。本轮日志为 `third-floor-checks-log.txt`、`third-floor-release-log.txt` 与 `mobile-render-log.txt`。单元测试日志为 `output/third-floor-unit-tests.txt`。这些目录为本地验证产物，已被 `.gitignore` 排除。

开发服务器运行后，可以重跑浏览器检查。

```powershell
npx --yes --package @playwright/cli playwright-cli -s=villa-local open http://127.0.0.1:5173 --headed
npx --yes --package @playwright/cli playwright-cli -s=villa-local run-code --filename scripts/browser-checks.js
npx --yes --package @playwright/cli playwright-cli -s=villa-local run-code --filename scripts/mobile-render-checks.js
```

构建预览服务器运行在 4173 端口时，可以重跑构建产物与错误处理检查。此脚本同时需要 5173 端口上的开发服务，以测试模块加载失败。

```powershell
npx --yes --package @playwright/cli playwright-cli -s=villa-release open http://127.0.0.1:4173 --headed
npx --yes --package @playwright/cli playwright-cli -s=villa-release run-code --filename scripts/release-checks.js
```

## 保留限制

空间尺寸、精确朝向和部分相邻关系仍是估算，见 `SPACE.md`。模型属于统一风格的程序化重建，没有进行照片测量或扫描。第三人称在狭窄位置会缩短镜头距离，人物可能暂时隐藏，以减少遮挡。没有多人服务、动态家具物理、跳跃或精确建筑测量功能。
