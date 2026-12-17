# 星钻圣诞树（diamond-starlight-tree）手机化调研

> 调研日期：2026-12-17 ｜ 目标机型：小米 14（骁龙 8 Gen 3）、荣耀 80 GT（骁龙 8+ Gen 1）｜ 目标形态：手机平放 + 45° 半透镜 + PWA WebGL2 圣诞树
> 口径：参考仓库代码事实取自 GitHub main 分支原始文件（gh api/raw 下载到系统临时目录审阅，未实机运行，仓库内未留文件）；设备与浏览器事实取自官网/MDN/caniuse，逐条标【一手】/【二手】。标注"推断"的为本机几何/性能推演，非实测。

## 1. 结论先行

1. **架构高度适配，但不是开箱即用的手机版。** 参考仓库无构建、纯静态 ES modules + importmap，Three.js r160 + 离线 MediaPipe HandLandmarker，vendor 全本地化；核心渲染与手势控制器可搬，但必须部署到 **HTTPS 静态站**，`file://` 本地双击跑不了[2][4][15]。
2. **体量不是 10.7 MB，而是约 27.7 MiB。** MediaPipe 独占 25.13 MiB（模型 7.46 + SIMD/noSIMD 两套 wasm 各约 8.2–8.3 MiB）；PWA 离线缓存必须把这部分算进去[2]。
3. **渲染是桌面级配置。** 约 10 万粒子 + DPR 上限 2 + 全屏 UnrealBloom；**没有移动端画质开关**；每帧 3.6 万粒子在 CPU 上 lerp 位置，切主题一次写 7.4 万个顶点色。旗舰 SoC 能跑，但持续 60 fps 的发热与降频风险高[7][8][9]。
4. **手势是手写 21 关键点规则，不是 GestureRecognizer。** 阈值写死，`requestAnimationFrame` 每帧调用 `detectForVideo`，**没有降频**；`createGestureController` 与渲染解耦、可直接复用，但手机端必须节流，并重新验证前摄取景/镜像[12]。
5. **桌面假设集中在 4 处**：Python 本地服务器启动脚本、滚轮缩放（无 pinch）、`getDisplayMedia` 标签页音频、键盘快捷键。触控拖拽旋转/点选照片已可用（Pointer Events），但无 pinch 缩放；file input、IndexedDB、localStorage 可迁移[5][13][14][15]。
6. **画面按横屏宽屏设计。** 竖屏 20:9 时水平半 FOV 约 10°、半宽约 5.6 单位，树底半径 5.35 仅勉强贴边，淡出半径 27.5 的银河海基本出画；无方向锁定/竖屏构图（推断，按 FOV 44° 与相机距离估算）[6][7]。
7. **缺少 PWA 三件套**（manifest、service worker、`viewport-fit=cover`/安全区）与 Wake Lock；只有基础 viewport meta[4][5]。
8. **许可通畅**：本仓 GPL-3.0 可直接吸收 MIT 代码，但须保留原作者 LICENSE 与版权行；Three.js（MIT）、MediaPipe（Apache-2.0）各自保留许可/声明文件[3][32][34]。

## 2. 代码结构与无构建性【一手】

| 位置 | 内容 | 规模/证据 |
|---|---|---|
| 入口 | `index.html` 末尾 `<script type="module" src="./js/interact.js">`；importmap 映射 `three`、`three/addons/`、`@mediapipe/tasks-vision` 到本地 vendor | 8.9 KB[4] |
| `js/` | `config` `effects` `gestures` `interact` `photoStore` `santa` `scene` `shaders` `veil` 共 9 个 ES module，无打包、无 `package.json` | [2][4] |
| `vendor/three/` | `three.module.js` 标注 `REVISION='160'`，另带 `examples/jsm/postprocessing`（含 UnrealBloomPass）与 `shaders` | 1.21 MiB[2] |
| `vendor/mediapipe/` | `vision_bundle.mjs` 881,037 B；`wasm/vision_wasm_internal.js` 205,745 B + `.wasm` 8,689,767 B；`nosimd` 版 js 205,752 B + wasm 8,554,370 B；`hand_landmarker.task` 7,819,105 B；bundle 内未检索到可确认的版本字符串，**MediaPipe 具体版本无法确认** | 25.13 MiB[2] |
| `assets/` | `diamond-frame.png` 549,772 B、`note-paper.png` 754,004 B；照片来自 `photos/`（`manifest.json` 或 IndexedDB 上传） | 1.24 MiB[2] |
| 启动 | `打开星钻圣诞树.bat`：扫 `photos/` 生成 manifest → `python -m http.server 8932 --bind 127.0.0.1` → 打开默认浏览器；`.command` 同逻辑 | 桌面脚本[15] |

**为什么必须本地服务器**：ES module / importmap、`fetch('./photos/manifest.json')`、WASM 实例化在 `file://` 下受 CORS/同源策略限制；所以 README 说"双击就能玩"实际是双击脚本，依赖桌面 Python[2][13][15]。**无构建性成立**，但"离线"只是资源全部本地，不是 PWA 离线；仓库内无 service worker[4]。

## 3. 渲染实现【一手】

- **粒子**：树 36,000（`TREE_COUNT`）、银河海 38,000（`SEA_COUNT`）、轻纱 24,000、北极星碎钻 480、飘落钻 1,600；效果池 900 / 3,600 / 7,200（烟花），另有 26 流星、24 极光流、雪橇/礼物精灵；合计约 10 万级[7][9][10][11]。
- **渲染器**：`WebGLRenderer({antialias:true, alpha:false, powerPreference:'high-performance'})`；`setPixelRatio(Math.min(devicePixelRatio||1, 2))`；ACESFilmic 色调映射、exposure 1.05；FogExp2[7]。
- **相机**：`PerspectiveCamera(44, innerWidth/innerHeight, 0.1, 220)`，位置 (0, 7.2, 30.2) 看向 (0, 2.45, 0)；resize 只改 aspect/renderer/composer，无构图适配[7]。
- **后处理**：`EffectComposer` + `RenderPass` + `UnrealBloomPass(res, 0.42, 0.38, 0.78)`（强度 0.42 / 半径 0.38 / 阈值 0.78）；除此之外无其他 pass[7]。
- **Shader**：`TREE_SAND_VERT/FRAG` 用 `aSize/aPhase/aBirth/aHeight/aAccent` 与 `uTime/uPixelRatio/uGrow/uSweep/uBeat` 做绽开、闪烁、扫光、星芒，`gl_PointSize` 夹在 1.35–15.0；`SEA_VERT/FRAG` 用 `uBass/uMid/uTreble` 驱动外海半径 >5.8 的涟漪，径向淡出 16→27.5；点大小 1.35–5.8。点精灵靠 canvas 生成 512 px 星芒 / 64 px 圆点贴图[8]。
- **每帧 CPU 负担**：`animate()` 里对 36,000 粒子做 `posArr += (target-pos)*Math.min(1,dt*3.6)` 并置 `needsUpdate`；`setTheme` 遍历写 36,000 + 38,000 个顶点色；`setShape` 同量级[7]。疑似卡顿点：JS 主线程几何写入 + 全屏 bloom 多趟 + 2× DPR。
- **降级开关**：**没有**。只有 DPR≤2 与 `antialias`，没有低端模式/粒子分级/30 fps 档/暂停渲染/自适应分辨率[7]。
- **开场**：海绽开 3.8 s；领航星 1.6 s 起飞、7.8 s 盘旋、9.4 s 落定树顶，约 11 s（README 口径一致）[2][7]。
- **主题/形态**：4 主题（silver/champagne/rose/emerald，7 色树色板 + 海三色 + 丝带/星色）与 4 形态（tree/ring/galaxy/nebula）；均由 config 内数据与 scene 顶点生成器驱动[6][7]。
- **宽高比/方向**：全屏透视、竖屏仍是同一相机；海半径 27.5 是为"铺满宽屏底部"设计；无 `orientation`/`fullscreen` 相关代码。竖屏 20:9 水平 FOV ≈ 21°（横向半宽不到 6 单位），树底半径 5.35 贴边、银河海看不见；横屏 20:9 水平 FOV ≈ 84°，海完整（推断）[5][7]。

## 4. 手势管线【一手】

| 项 | 实现 |
|---|---|
| 模型/任务 | MediaPipe **HandLandmarker**（21 关键点），不是 GestureRecognizer；`FilesetResolver.forVisionTasks('./vendor/mediapipe/wasm')`；`HandLandmarker.createFromOptions(..., { baseOptions:{ modelAssetPath:'./vendor/mediapipe/hand_landmarker.task', delegate:'GPU' }, runningMode:'VIDEO', numHands:1 })`[12] |
| 摄像头约束 | `getUserMedia({ video:{ facingMode:'user', width:480, height:360 } })`，即 4:3、请求 480×360[12] |
| 推理频率 | `detectLoop()` 在 `requestAnimationFrame` 中每帧 `handLandmarker.detectForVideo(video, now)`，**无节流**；输入框聚焦或 `handlers.isTypingPaused()` 时暂停[12] |
| 手势判定（`classifyHand`） | 掌长 `palm = max(0.05, dist(wrist, lm9))`；伸指 `dist(tip,wrist) > dist(pip,wrist)*1.16`；蜷指 `< *1.07`；`pinchRatio = dist(lm4,lm8)/palm`；优先级：FIST（四指蜷）→ POINT（仅食指伸）→ PINCH（`pinchRatio<0.34` 且中指伸且无名/小指至少一伸）→ PEACE（食中指伸、无名小指蜷、`pinchRatio>0.42`）→ OPEN（四指全伸、`pinchRatio>0.45`）→ NEUTRAL[12] |
| 单指滑动 | POINT 时记录 360 ms 内轨迹（≥4 点、距上次触发 >1800 ms），`dx<-0.14` 且纵向位移（取绝对值）<0.16 → 银河雨；`dx>+0.14` → 烟花[12] |
| 手掌转向 | OPEN/NEUTRAL 且未开照片，`mirrorCenterX=(1-lm9.x)-0.5`，横向偏移绝对值 >0.08 时回调 `onPalmSteer(x*0.045)`[12] |
| 防抖/冷却 | 稳定帧：PINCH 4 帧、其他 5 帧（开照片时 FIST 8 帧）；冷却 PINCH 750 ms、其他 1100 ms；`pinchRatio>0.44` 才重新武装捏合[12] |
| 镜像/左右 | 预览靠 CSS `scaleX(-1)` 镜像；关键点 x 在代码中手动镜像（`screenX = 1.0 - lm[8].x`）；滑动方向按镜像后的屏幕坐标判定[5][12] |
| 输入抽象 | `createGestureController({ video, camBox, gestureBtn, gestureTag, onToast, handlers })`，handlers 为 `onGatherTree/onScatterNebula/onPinchPhoto/onClosePhoto/onFirework/onDiamondRain/onPalmSteer/isPhotoOpen/isTypingPaused`；只依赖传入的 `<video>` 与回调，**可直接复用**，事件接线在 `js/gestures.js` 与 `js/interact.js`[12][13] |

**移植注意**：每帧推理在手机上过重，建议降到 10–15 fps 并把 `video` 降到 320×240；`facingMode:'user'` 在手机平放、手在屏幕上方时取景角度需实机验证；CSS 镜像与关键点镜像方向需在竖屏 Android Chrome 重新校准（推断）。[12]

## 5. 桌面假设 / 手机浏览器不兼容点

| 功能 | 代码事实 | Android Chrome 影响 / 处理 |
|---|---|---|
| 本地服务器 | `.bat/.command` 调 Python `http.server`[15] | 手机无意义；改为 HTTPS 静态托管 |
| `file://` 运行 | ESM、fetch、wasm 依赖 HTTP[4][13] | 失败；必须 http(s)，`localhost` 仅本机有效 |
| 滚轮缩放 | 仅 `wheel` 事件改 `targetZoom`（15–40），无 touch pinch[13] | 手机无滚轮、无法缩放；需补双指 pinch / 双击复位 |
| 旋转与点照片 | `pointerdown/move/up` 单指拖拽旋转，未移动则 `hitTestPhoto`；`touch-action:none`[5][13] | 可用；触控已基本支持 |
| 手势摄像头 | `getUserMedia` 前摄[12] | HTTPS + 用户授权可用；页面切后台会停流 |
| 标签页音频 | `getDisplayMedia({video:true,audio:true})` 抓标签页声音[13] | 移动端受限/基本不可用；手机上应隐藏，改用本地音频或麦克风 |
| 麦克风联动 | `getUserMedia({audio:...})` + AnalyserNode[13] | HTTPS 可用，但外放→麦克风回授/啸叫；需耳机或限制增益 |
| 照片导入 | `<input type=file accept="image/*" multiple>` + IndexedDB；`fetch photos/manifest.json`[13][14] | file input 可用；文件夹 `photos/` 扫描流程不可用，改界面添加或内置样例图 |
| 键盘快捷键 | `keydown`：h/r/Escape/←→（桌面）[13] | 手机无键盘，忽略 |
| 右键/拖拽/目录选择 | 无 `showDirectoryPicker`；"拖文件夹"是磁盘 `photos/` + 启动脚本扫描[13][15] | 不涉及；不要误以为有 File System Access |
| IndexedDB/localStorage | 照片 Blob 存 IndexedDB，便签/心愿存 localStorage[13][14] | 可用；隐私模式/清理缓存会丢，需降级提示 |
| 字体 | 字体栈 `-apple-system, BlinkMacSystemFont, "PingFang SC", "Hiragino Sans GB", sans-serif`；标题用 `Zapfino/Snell Roundhand`[5] | 中文回退 Noto Sans CJK 可接受；标题手写体在 Android 回退为默认字体，字形会变 |
| 音频上下文 | `AudioContext` 由按钮触发；八音盒/分析器[13] | 需用户手势恢复；首次交互前无声 |
| manifest/SW/Wake Lock | 不存在[4][5] | 不能"安装"为 PWA、不能离线首启、屏幕会熄 |
| 布局 | `100%` 高度、无 `safe-area`、无 `dvh`；`.cam-box` 固定 156 px；≤720 px 时 dock 变底部抽屉 40vh[5] | 刘海/手势条可能遮挡；小屏相机预览与抽屉易重叠 |

## 6. 手机化还需要补什么（基于代码事实）

| 项 | 现状 | 要补/注意 |
|---|---|---|
| viewport/安全区 | 仅 `width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no`[4] | 加 `viewport-fit=cover`，用 `env(safe-area-inset-*)`、`100dvh` |
| PWA manifest | 无[4] | `name/short_name/start_url/display`（`standalone` 或 `fullscreen`）、`orientation/theme_color/background_color/icons`（192/512/maskable）；满足 HTTPS + manifest + 注册 SW 三项才可安装[28] |
| Service Worker | 无[4] | 预缓存 app shell + 27.7 MiB 资源（model/wasm/assets）；首次安装后离线可用；注意缓存更新与 `photos/` 用户数据不入缓存 |
| HTTPS | 本地 http 脚本[15] | 摄像头、SW、Wake Lock 都要求安全上下文[24][25][27]；GitHub Pages 是 HTTPS，但国内访问 github.io 不稳，建议自有域名/局域网可信证书 |
| Wake Lock | 无 | `navigator.wakeLock.request('screen')` 须 HTTPS，且在用户手势后与页面恢复可见时重新申请；受省电模式影响可能被拒[24] |
| 全屏与方向 | 无 | 全屏需用户手势；`screen.orientation.lock()` 在浏览器中可能要求全屏或已安装 PWA，退出全屏会解锁[29] |
| 前摄与分光片 | 前摄 `facingMode:'user'`、480×360[12] | 手机平放、前摄在顶边向上看，45° 半透镜与手的位置会造成遮挡/反光；手应悬在镜片上方/斜上方并留距离；需真机调姿态（原理判断，未实测） |
| 触摸 | 只有拖拽旋转/点选[13] | 加 pinch 缩放、双击复位、模态内滚动；避免 `touch-action:none` 阻断弹窗滚动 |
| 性能 | DPR≤2、无降级[7] | 详见 §9：自适应 DPR、粒子分级、bloom 半分辨率或关闭、CPU 粒子更新移入 shader/减少数量 |
| 音频 | getDisplayMedia 抓标签页[13] | 删除/隐藏；保留本地音频文件与麦克风输入，处理 AudioContext 恢复与回授 |
| 手势频率 | 每帧推理[12] | 节流 10–15 fps；GPU delegate 失败回落 CPU；监控手机发热 |
| 启动脚本 | `.bat/.command`[15] | 仅保留桌面开发用；手机部署不携带 |

## 7. 设备与浏览器事实

| 项 | 小米 14【一手】[17][18] | 荣耀 80 GT【一手】[19][20][21] |
|---|---|---|
| 屏幕 | 6.36" AMOLED，2670×1200（20:9），460 ppi，LTPO 1–120 Hz | 6.67"，2400×1080（20:9），120 Hz，2160 Hz PWM 调光，10.7 亿色 DCI-P3 |
| SoC | 第三代骁龙 8（Snapdragon 8 Gen 3，4 nm） | 第一代骁龙 8+（Snapdragon 8+ Gen 1）+ 独显芯片 |
| 机身 | 152.8×71.5×8.20 mm，193 g | 7.9 mm，187 g（星际黑）/195 g（其他） |
| 前摄/电池 | 3200 万像素前摄 | 1600 万像素前摄（f/2.4）；4800 mAh，66 W |
| 系统 | Xiaomi HyperOS | 发布时 MagicOS 7.0（Android 13） |

**浏览器与 Web 能力**：

- **Android Chrome 能力基线**：WebGL2 已支持[30]；`getUserMedia` 仅安全上下文[25]；`getDisplayMedia` 为 Limited availability、移动端有限[26]；Service Worker 仅安全上下文[27]；PWA 安装需 HTTPS + manifest（`name/short_name`、`icons`、`start_url`、`display`）+ 带 `fetch` 处理器的 SW[28]；Screen Wake Lock 已在 2025-03 进入 Baseline，仅 HTTPS，权限策略 `screen-wake-lock` 默认 self[24]；`screen.orientation.lock()` 前置条件由 UA 决定，可能要求全屏或已安装[29]。
- **荣耀国行系统的谷歌服务**：80 GT 出厂无预装 GMS；荣耀社区反馈升级 MagicOS 8.0 后支持 Google Play 服务（需在设置中手动开启）【二手】[22]。因此国行机安装 Chrome 需侧载 APK 且依赖 GMS；Edge 为 Chromium 内核，通常可从国内应用商店获取，但未找到官方"可安装"文档（待实机验证）。自带浏览器内核：社区整理称 MagicOS 的 `com.honor.browser` 为 Chromium 内核，老机型 `com.hihonor.baidu.browser` 为 M97 套壳【二手、社区测量】[23]；**未找到荣耀官方内核版本与 PWA 安装支持文档**，建议以自带浏览器 + Edge 双保险实机验证。
- **国行设备可用性结论**：PWA 安装最稳妥路径是"自带浏览器或 Edge 支持 + HTTPS 站点"；Chrome 不应作为唯一验收浏览器（推断，基于上述服务缺失与内核不确定性）。

## 8. 许可

| 组件 | 许可 | 义务/证据 |
|---|---|---|
| diamond-starlight-tree | MIT，Copyright (c) 2026 Mian & ShenYan | 保留版权声明与许可文本；代码取自该仓[3] |
| Three.js r160 | MIT | 保留 MIT 许可与版权行[34] |
| MediaPipe tasks-vision / wasm | Apache-2.0 | 保留 Apache-2.0 许可、NOTICE（如有），修改文件需标明；SDK 为 Apache-2.0，个别模型另有条款[35][32] |
| HandLandmarker 模型 | 模型卡标 Apache-2.0【二手转述】 | 随包保留模型卡/许可声明；上架前复核官方模型卡[33] |
| 仓库 assets 图片 | 随仓库 MIT（未单独声明） | 保留仓库 LICENSE；若对外发布衍生图，注明来源 |

**并入 GPL-3.0 本仓的结论**：MIT 与 Apache-2.0 均与 GPL-3.0 兼容[3][32][34]。做法：① 把参考实现放 `third_party/diamond-starlight-tree/`，保留其 `LICENSE` 与每个文件版权行；② 在仓库根或 `third_party/` 放 `THIRD_PARTY_NOTICES`，列 Three.js MIT、MediaPipe Apache-2.0（附 LICENSE 文本）及模型许可；③ 本仓新增/修改代码按 GPL-3.0 发布并保持源码可得；④ 不要删除 vendor 内任何许可声明，压缩后的 `vision_bundle.mjs` 无版权头，更要在同级目录补 LICENSE/NOTICE（推断）。

## 9. 对手机移植的直接建议

1. **优先复用**：`js/config.js`、`js/scene.js`、`js/shaders.js`、`js/veil.js`、`js/effects.js`、`js/gestures.js` 的控制器与 `js/photoStore.js`；`js/interact.js` 只保留触控/UI 部分，重写启动、音频、布局。
2. **先跑通竖屏基线**：锁定竖屏；把相机 lookAt/距离改成按 aspect 自适应（竖屏拉远 1.4–1.6 倍），或把树整体缩放到安全框；海半径与 bloom 阈值不依赖宽度。加 `pinch` 缩放与双击复位。
3. **性能档位**：第一版手机用 DPR≤1.5、树 18k/海 18k/轻纱 10k、bloom 半分辨率或阈值提高；把 36k 粒子 lerp 移入 vertex shader，或只对变化粒子更新；切主题时按内容异步分帧更新顶点色；监控帧率动态降 DPR/粒子。骁龙 8+ Gen 1 与 8 Gen 3 都属于可跑旗舰，但持续高负载发热明显，建议加 30 fps 档（推断）。
4. **手势**：保留 `createGestureController` 接口与规则，先降频到 10–15 fps（`video.requestVideoFrameCallback` 或时间戳节流），分辨率 320×240，GPU delegate 失败回落 CPU；在真实手机平放 + 分光片位置上重新标定 `mirrorCenterX`/滑动方向与手掌距离；摄像头权限须 HTTPS + 首次触摸后申请。
5. **去掉桌面依赖**：删除 `.bat/.command`、`getDisplayMedia` 标签页捕获、键盘快捷键；照片改为界面选择 + IndexedDB，随包带 3–5 张示例图；音频保留本地文件与麦克风（提示回声）。
6. **PWA 与离线**：manifest（`display:"fullscreen"`、`orientation:"portrait"`、192/512 图标）、SW 预缓存 html/js/css/vendor/assets（约 27.7 MiB，首次安装后离线）；用版本号管理缓存；`viewport-fit=cover` + 安全区 + `dvh`；全屏按钮 + `wakeLock.request('screen')`，`visibilitychange` 时重新申请。
7. **验证顺序**：先小米 14（性能余量大）验证竖屏构图/手势/发热，再荣耀 80 GT 验证 MagicOS 自带浏览器与 Edge 的摄像头、SW、安装、Wake Lock；Chrome 仅作参考。

## 10. 一段话结论

参考仓库是一个完成度高但面向桌面横屏的 Three.js + MediaPipe 圣诞树：无构建、可复用性强，手势规则与渲染模块可直接搬，但它的"离线"依赖本地 Python 服务器、画面按宽屏铺满设计、音频与交互带桌面假设、且缺少 PWA 三件套和任何移动端降级。手机移植的工程量主要在**竖屏构图、性能/发热分级、手势节流与前摄标定、HTTPS 下的 PWA/离线和安全区**，而不是重写圣诞树本身；许可上 MIT 代码并入 GPL-3.0 无障碍，保留原 LICENSE、版权行与 Three.js/MediaPipe 的 MIT/Apache-2.0 声明即可。

## 11. 来源

1. GitHub，*Caleb-Freya/diamond-starlight-tree*（仓库主页，main 分支）— https://github.com/Caleb-Freya/diamond-starlight-tree（访问 2026-12-17）
2. 同上，*README.md*（功能、体积自述）— https://github.com/Caleb-Freya/diamond-starlight-tree/blob/main/README.md（访问 2026-12-17）
3. 同上，*LICENSE*（MIT，Copyright (c) 2026 Mian & ShenYan）— https://github.com/Caleb-Freya/diamond-starlight-tree/blob/main/LICENSE（访问 2026-12-17）
4. 同上，*index.html*（importmap、脚本入口、viewport、UI 控件）— https://github.com/Caleb-Freya/diamond-starlight-tree/blob/main/index.html（访问 2026-12-17）
5. 同上，*style.css*（字体、`.cam-box`、`touch-action`、720 px 媒体查询）— https://github.com/Caleb-Freya/diamond-starlight-tree/blob/main/style.css（访问 2026-12-17）
6. 同上，*js/config.js*（4 主题、TREE_BASE_R=5.35、TREE_HEIGHT=16、形态生成器）— https://github.com/Caleb-Freya/diamond-starlight-tree/blob/main/js/config.js（访问 2026-12-17）
7. 同上，*js/scene.js*（粒子数、相机、renderer、DPR、bloom、开场时间、CPU 更新）— https://github.com/Caleb-Freya/diamond-starlight-tree/blob/main/js/scene.js（访问 2026-12-17）
8. 同上，*js/shaders.js*（树/海 shader、星芒贴图）— https://github.com/Caleb-Freya/diamond-starlight-tree/blob/main/js/shaders.js（访问 2026-12-17）
9. 同上，*js/veil.js*（轻纱 24,000 点、北极星 480、飘落钻 1,600）— https://github.com/Caleb-Freya/diamond-starlight-tree/blob/main/js/veil.js（访问 2026-12-17）
10. 同上，*js/effects.js*（池 900/3,600/7,200、流星 26、极光流 24）— https://github.com/Caleb-Freya/diamond-starlight-tree/blob/main/js/effects.js（访问 2026-12-17）
11. 同上，*js/santa.js*（雪橇/礼物精灵）— https://github.com/Caleb-Freya/diamond-starlight-tree/blob/main/js/santa.js（访问 2026-12-17）
12. 同上，*js/gestures.js*（HandLandmarker、classifyHand、detectLoop、handlers）— https://github.com/Caleb-Freya/diamond-starlight-tree/blob/main/js/gestures.js（访问 2026-12-17）
13. 同上，*js/interact.js*（Pointer/wheel/keydown、getDisplayMedia、getUserMedia、file input）— https://github.com/Caleb-Freya/diamond-starlight-tree/blob/main/js/interact.js（访问 2026-12-17）
14. 同上，*js/photoStore.js*（IndexedDB 照片）— https://github.com/Caleb-Freya/diamond-starlight-tree/blob/main/js/photoStore.js（访问 2026-12-17）
15. 同上，*打开星钻圣诞树.bat*（扫描 photos/、`http.server 8932`）— https://github.com/Caleb-Freya/diamond-starlight-tree/blob/main/%E6%89%93%E5%BC%80%E6%98%9F%E9%92%BB%E5%9C%A3%E8%AF%9E%E6%A0%91.bat（访问 2026-12-17）
16. GitHub Pages，*星钻圣诞树在线 demo* — https://caleb-freya.github.io/diamond-starlight-tree/（访问 2026-12-17）
17. 小米，*Xiaomi 14 规格参数*（6.36"、2670×1200、Snapdragon 8 Gen 3、193 g、3200 万前摄、HyperOS）— https://www.mi.com/xiaomi-14/specs（访问 2026-12-17）
18. Xiaomi，*Xiaomi 14 Specs*（全球站交叉核对）— https://www.mi.com/global/product/xiaomi-14/specs/（访问 2026-12-17）
19. 荣耀，*荣耀 80 GT 商品页（规格与配色）* — https://www.honor.com/cn/shop/product/10086980268483.html（访问 2026-12-17）
20. 荣耀，*荣耀 80 GT 商品页（另一 SKU）* — https://www.honor.com/cn/shop/product/10086192474692.html（访问 2026-12-17）
21. IT之家，*荣耀 80 GT 发布/参数报道*（6.67" 2400×1080、187/195 g、MagicOS 7.0）— https://m.ithome.com/html/678181.htm（访问 2026-12-17）
22. 荣耀俱乐部，*80GT 没有谷歌框架么（MagicOS 8.0 后可开 Google Play 服务）* — https://club-api.c.hihonor.com/thread-29174949-1-1.html（访问 2026-12-17）【二手】
23. n7n8，*ah-browser-fragmentation（com.honor.browser 为 Chromium 内核，旧机为 com.hihonor.baidu.browser/M97）* — https://github.com/n7n8/ah-browser-fragmentation/blob/main/2026/2026.10.16.md（访问 2026-12-17）【二手，社区整理】
24. MDN，*Screen Wake Lock API*（HTTPS、Baseline 2025、Power Save 限制）— https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API（访问 2026-12-17）
25. MDN，*MediaDevices.getUserMedia()*（安全上下文）— https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia（访问 2026-12-17）
26. MDN，*MediaDevices.getDisplayMedia()*（Limited availability、安全上下文）— https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getDisplayMedia（访问 2026-12-17）
27. MDN，*Service Worker API*（安全上下文、离线缓存）— https://developer.mozilla.org/en-US/docs/Web/API/Service_Worker_API（访问 2026-12-17）
28. MDN，*Making PWAs installable*（HTTPS、manifest 必需成员、SW）— https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable（访问 2026-12-17）
29. W3C，*Screen Orientation*（lock 前置条件、退出全屏解锁）— https://w3c.github.io/screen-orientation/（访问 2026-12-17）
30. Can I use，*WebGL 2.0*（Chrome for Android 支持）— https://caniuse.com/webgl2（访问 2026-12-17）
31. Google AI Edge，*Hand Landmarker (Web/JS)*（HandLandmarker 用法）— https://ai.google.dev/edge/mediapipe/solutions/vision/hand_landmarker/web_js（访问 2026-12-17）
32. Google AI Edge，*MediaPipe 许可说明（SDK Apache-2.0，部分模型另附条款）* — https://developers.google.com/edge/mediapipe/solutions/agents（访问 2026-12-17）
33. Google MediaPipe，*Model Card: Hand Tracking*（模型 Apache-2.0，二手转述核对用）— https://storage.googleapis.com/mediapipe-assets/Model%20Card%20Hand%20Tracking%20(Lite_Full)%20with%20Fairness%20Oct%202021.pdf（访问 2026-12-17）
34. three.js，*LICENSE*（MIT）— https://github.com/mrdoob/three.js/blob/dev/LICENSE（访问 2026-12-17）
35. Google AI Edge，*MediaPipe 开源仓库（Apache-2.0）* — https://github.com/google-ai-edge/mediapipe（访问 2026-12-17）
