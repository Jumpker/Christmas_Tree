# 手机当光源的伪全息桌面摆件：几何、手势取景与 ¥100 可行性

> 调研 2026-12-13｜交付硬截止 2026-12-25（实剩 12 天）｜物料预算 **¥100**｜价格 CNY，标平台与依据
> 关联地图：#1 圣诞树伪全息桌面站。对照文档：`optics-and-display.md`、`sourcing-and-cost.md`、`gesture-sensing.md`
> 标注：【实测】文献/官方数据｜【推导】由几何公式算出｜【估价】按同页/同类商品外推，未逐店询价

## 1. 结论先行

1. **物理上成立，物料 ¥95–150**：100×100 mm 50/50 分光片 ¥50 + 激光切亚克力盒 ¥30–45 + 杂项 ¥15–25；手机自带，省掉 MCU、屏、电源。但 ¥100 只够「裁掉 1/3 画面」的版本。
2. **只有一种几何成立：手机平放、屏朝上、分光片 45°。** 竖放屏朝前 + 45° 片是**潜望镜**——出射光被折 90° 变成垂直向上，人必须从上方俯视，前置摄像头经反射只能看见天花板。直接否掉。
3. **100×100 不够。** iPhone 16 有效区 141.1×65.1 mm，45° 下要求片宽 ≥141 mm、斜率 ≥92 mm。100×100 扣边后有效 **94×62 mm（4.43″ 对角线），只覆盖屏宽的 67%**。全幅需 145×100 定制片，¥70–90【估价】。
4. **画质是手机方案唯一压倒性优势**：OLED 1000 nit 典型值，过 50% 分光后 **500 nit，黑位真 0**；对照 2.4″ LCD 的 125–150 nit 且黑位 0.3–0.8 nit。且重影在手机尺度上**可忽略**——1.1 mm 片二次像偏移 1.1–1.6 mm 只占画面宽 1%（2.4″ 屏上是 7–10%）。
5. **手势是决定性短板，且与悬浮感部分冲突。** 前置摄像头与屏同面：它能看见手的区域 ≈ 观众视线要穿过的区域。横放（摄像头在板下）→ 手正好挡在像的中高；竖放（摄像头越过板上沿、朝上）→ 手在盒子上方不挡像，但手掌俯视变形、工作距离拉长到 25–35 cm、且像从下方被看到。
6. **12 天里最不该赌的是「礼物形态」。** 这方案不是一件东西，是一个「请对方交出手机、插着线、常亮 4 小时、还要装个网页」的底座；而且 iPhone 自动亮度在暗室会把 1000 nit 压到 300–400 nit，正好毁掉它唯一的优势。
7. **建议**：不作主方案；作 A 方案（极简硬件）的「观感天花板参照」与 Plan B。主方案见 §3。

## 2. 证据与对比

### 2.1 两种几何（【推导】，几何模型见 `optics-and-display.md` §2）

| 项 | A：平放，屏朝上 | B：竖放，屏朝前 |
|---|---|---|
| 分光片 | 下沿压屏前缘，45° 向北倾 | 竖直面南倾 45° |
| 出射方向 | 水平，向观众 | 被折 90°，**垂直向上** |
| 观众 | 桌前平视 / 略俯 | 必须从上方 30–40° 俯视 |
| 盒体（外廓） | **150 × 72 × 76 mm** | 需更高，且顶面开口朝上 |
| 前置摄像头视线 | 经片反射后水平出前脸，高度 ≈ 摄像头到屏下沿的距离 d | 经片反射后朝天；或越过片上沿直接朝上 |
| 判 | **可用** | **否**（桌面场景下观众不会悬在盒子上方） |

A 的盒体算式：宽 ≥ 141.1 + 8 ≈ 150；深 ≥ 65.1 + 8 ≈ 73；高 ≥ 65.1×1 + 10 ≈ 76（片斜率仅需 92，盒高由「屏后壁 + 观众视线」定）。

### 2.2 100×100 到底够不够（【推导】）

- iPhone 16：2556×1179 @ 460 ppi = **141.1 × 65.1 mm**（官方规格 6.1″ OLED、1000 nit 典型 / 1600 HDR / 2000 户外 / 1 nit 最低，[Apple 规格页](https://www.apple.com.cn/iphone-16/specs/)）。
- 45° 平板投影：需宽 = 屏宽 141.1；需斜率 = 屏深 65.1 × √2 = **92.1**。
- 100×100 片留 3 mm 边 → 有效 **94 × 62.1 mm**，对角线 **4.43″**，屏宽覆盖 **67%**。
- 结论：¥50 的现货片能做出「4.4″ 窗口、左右各裁掉一整列树」，观感仍远好于 2.4″ 方案；要全幅必须 145×100 定制（面积 1.45×，¥70–90 为按 ¥50/100×100 线性外推的估价，未询价）。
- 视角：由前脸开口与片边共同决定，估算水平 ±35°、垂直 ±25°（与 25 mm 立方体的 ±30–40°/±20–25° 同量级但略宽）。**坐在桌前 35° 俯视会切掉画面上下缘** → 摆件需垫高 5–8 cm 或前倾 5–10°，这是 12 天里容易漏掉的装配约束。

### 2.3 亮度与重影

- 1000 nit × 50% = **500 nit**；画面平均亮度（APL）约 15% 的树 → 均值 ~75 nit、亮星点 500 nit。夜间极佳，白天客厅可读。
- 同一结论的旁证：GhostFlip（ACM NordiCHI 2026，折叠机自当光源 + 半反）实测口径——**"the bottom display should be at least twice as bright relative to the top display to achieve comparable intensities"**，即 50/50 折损需 2× 亮度补偿，[dl.acm.org/doi/10.1145/3821402.3830092](https://dl.acm.org/doi/10.1145/3821402.3830092)。
- 重影：1.1 mm K9 片在 45° 的二次反射偏移 1.1–1.6 mm，对 141 mm 宽画面是 1%，肉眼不可辨——**这是手机方案比小屏方案更宽容的地方**（小屏上同样偏移是 7–10%）。
- 实现细节：单次反射是**左右镜像**，渲染需 `scale(-1,1)`，否则树上挂的字母反着。

### 2.4 手势取景（决定性）

- 前置 12 MP f/1.9，等效 ~23 mm → 对角 **86.5°**、水平 76.1°、垂直 55.1°【推导】。
- 工作距离：手约 19 cm 高，占画面 20–35% 时需 **25–50 cm**；手掌在画面里 ≳100 px 宽时关键点才稳（【经验值】，社区口径），对应 ≲60 cm。
- MediaPipe 模型 hand_landmarker.task = **7.82 MB FP16**（[litert-community 模型卡](https://huggingface.co/litert-community/MediaPipe-HandLandmarker-Full)）——手机端可接受，不构成加载瓶颈。
- 实测帧率（第三方 benchmark，[svenflow/micro-handpose](https://github.com/svenflow/micro-handpose)；该仓库 README 页面本次多次 ECONNRESET，数据取自搜索摘要，建议搭台时复测）：
  - **iPhone 17 Pro / Safari / iOS 26 / WebGPU：MediaPipe 11.4 ms，60 FPS**
  - **iPhone（iOS 18 Safari）：micro-handpose 本体 72 ms 中位（14 FPS），比 MediaPipe GPU 快 1.4×、比 CPU 快 1.9×** → 反推 MediaPipe GPU ≈ 100 ms（10 fps）
- 端到端：60 fps 档 ≈ 35 ms（跟手）；10 fps 档 ≈ 200 ms（挥手变"逐帧"）。**结论：新机（iOS 26）可用，旧机降质到勉强可用，且这一档位取决于对方手机的 iOS 版本——礼物不能这么赌。**
- 摄像头透过 50/50 片看手：可行（OpenGhost 就是摄像头与分光件共处的先例）。关键几何是：**屏的光经片反射去了观众方向，不原路返回进镜头**，所以不存在"屏光糊镜头"的串扰；真正的问题是相机自动增益会把暗室里的手拍成剪影，需要手动曝光或补光。
- **遮挡判据**（【推导】）：摄像头在屏平面内、距片下沿 d，反射后视线高度 ≈ d。
  - 横放（长边沿观众视线）：摄像头 x ≈ 32 mm ≈ 像的中高 → **手正好挡树**。
  - 竖放（长边垂直观众视线）：摄像头 x ≈ 125 mm 已越过片上沿（片脚印仅 65 mm）→ 视线不经片、直接朝上 → 手在盒子上方，不挡像。
- 因此 **「手势」与「悬浮感」不是绝对冲突，是视角分工问题**：想让手不挡树，就得让摄像头朝上、手从上方入画，代价是俯视变形 + 像被从下方看；想让悬浮感正对眼睛，摄像头就得在板下，手必然穿过像面。二者不能同时最优。

### 2.5 分光件成本（¥100 内候选）

| 方案 | 价（2026-12-13） | 成像 | 观感 |
|---|---|---|---|
| K9 50/50 片 100×100×1.1 | **¥50/片**（茗远，1688/淘宝） | 94×62 有效 | 玻璃平直、无雾度，最好 |
| 同上 145×100 定制 | ¥70–90【估价】 | 全幅 141×65 | 最好，但吃掉一半预算 |
| 亚克力半透镜 2 mm | ¥6.5–35/片 | 全幅 | 雾度大、双面反射重影明显，只适合暖光点阵 |
| 手机金字塔 4 片亚克力（成品） | **¥7.9 / ¥12 / ¥15**；千水星倒金字塔 ¥12（145×115×43 mm） | 4 面小像 | 经典做法，4 面同时成像是卖点，但每面只有屏宽的 1/4 |

- 手机方案的最优组合：**¥50 玻璃片 + ¥30–45 激光切亚克力盒 + ¥15 杂项 = ¥95–110**，观感靠玻璃撑住；换成亚克力片可压到 ¥70，但雾度会让「悬浮感」打折。
- 现成金字塔是**另一条路**（纯软件 + ¥12 道具），见 §3 备选 B。

### 2.6 手机常驻

- **Wake Lock**：Baseline 2025-03；[WebKit 18.4 发布说明](https://webkit.org/blog/16574/webkit-features-in-safari-18-4/) 原文 "The Screen Wake Lock API now also works in Home Screen Web Apps on iOS and iPadOS 18.4"；桌面 Safari 自 16.4。**iOS 18.4 以下无解**。
- **自动亮度是暗室杀手**：暗环境里系统会把 1000 nit 压到 300–400 nit，正好抵消唯一优势 → 必须引导用户关 Auto-Brightness（设置 › 辅助功能 › 显示与文字大小）。
- **功耗**：1000 nit 满亮 ≈ 3–4 W，黑底树 15% APL ≈ 1.2–2 W，加相机 0.5–1 W、WebGL/MediaPipe 1–2 W → **3–5 W【估价】**；iPhone 16 电池 13.7 Wh → **3–4.5 h**，整晚必须插电（盒子要留走线孔）。
- **发热降频**：持续高亮 + 相机 + WebGL 10–20 min 后降亮度是社区共识（无权威一手数据，标二手）；表现为"越看越暗"。
- **kiosk**：iOS 用引导式访问（Guided Access）锁在单 App；Android 用固定屏幕/专用设备模式。
- **PWA vs 原生**：PWA 够用（iOS 16.4+ 可加主屏、18.4 起 Wake Lock 对主屏 Web App 生效）；`screen.orientation.lock()` 在 iOS 不支持（[MDN 标 Limited availability](https://developer.mozilla.org/en-US/docs/Web/API/ScreenOrientation/lock)），只能靠 manifest orientation + 布局自适应。
- **getUserMedia 坑**：需 HTTPS + 用户手势；**同一时刻只能开一路摄像头，第二次调用会杀掉前一路并黑屏**（[WebKit bug 192849](https://bugs.webkit.org/show_bug.cgi?id=192849)）——手势与预览不能各开一路。
- 烧屏：静态 UI 长时间高亮有残影风险，树在动则风险低。

### 2.7 硬对比（¥100 内）

| 维度 | 手机方案 | 极简硬件方案 |
|---|---|---|
| 物料 | ¥95–150（片 50 + 盒 30–45 + 杂 15） | **¥70–120**（S3 SuperMini 16–25 + 1.54″ ST7789 8–20 + PAJ7620 12–25 + 亚克力半透镜 8–15 + 切盒 25–40 + 线电 10） |
| 成像面积 | 94×62 mm（4.43″） | 27×27 mm（1.54″）或 32×32（1.28″ 圆） |
| 亮度/对比 | **500 nit，黑位 0** | 125 nit，黑位 0.3–0.8 nit |
| 帧率 | 60 fps（新机）/ 10 fps（旧机） | 45–50 fps（S3 + ST7789，已实测） |
| 手势 | MediaPipe 21 点，但几何受限 | PAJ7620 9 手势，5–15 cm、300–800 ms |
| 12 天风险 | 低（纯 Web）但取景调试 + 物装 | 中（固件 + 8 根线焊接） |
| 礼物感 | **弱**：要对方手机、要插电、要装网页 | **强**：独立物件，插电即亮 |
| 依赖 | 对方手机型号 + iOS 版本 | 无 |

## 3. 推荐与备选

**主方案：极简硬件（同价、更强的礼物）**。ESP32-S3 SuperMini + 1.54″ ST7789 + PAJ7620 + 亚克力半透镜 + 激光切盒，¥70–120。成像面积只有手机方案的 1/5，但它是**一件插电就亮的东西**，且渲染栈（S3 + Jet 软光栅）已在 `compute-and-rendering.md` 验证过帧率。12 天内可交付。

**备选 A：手机方案（若坚持）**。必须走「竖放取景」：100×100 片 + 亚克力盒，¥95–150，摄像头越过板上沿朝上、手在盒上方 25–35 cm。**Day-1 三小时台架门禁**（不过就不做）：① 45° 片下画面亮度是否够；② 摄像头朝上时手是否稳定入画、俯视变形是否可接受；③ 遮挡手时树是否仍可见；④ 暗室自动亮度是否被压暗（关 Auto-Brightness 前后各拍一张）；⑤ 连跑 20 min 是否降亮度。

**备选 B：纯软件 + 现成金字塔**。¥12–25 道具 + PWA，总价 ¥30 内。手势用 MediaPipe 在金字塔上方 20–30 cm，不涉及分光板——**这是三条路里手势最自然的一条**（手与像不共线）。代价：礼物是一段网页 + 一个塑料件，且四片式每面只有 1/4 屏宽。

## 4. 风险

1. **取景门禁不过**（最高）：手挡像或手拍不清，方案作废，且要花掉 1–2 天才会发现 → 必须先跑 Day-1 台架。
2. **100×100 裁剪**：左右各裁掉一整列，圣诞树是中心对称图形尚可，若改成"带文字祝福"会露馅。
3. **自动亮度/发热降频**：暗室里越看越暗，直接摧毁"亮得不像屏幕"的核心体验。
4. **礼物形态**：把手机交出来这件事本身，在 12-25 当晚是被拒绝的高概率事件。
5. 重影/偏振：低（1% 偏移、OLED 出射为圆偏振，无额外损失）。
6. 镜像：实现细节，忘做就是反字。
7. 价格：100×100 片 ¥50 为单店价（茗远），145×100 定制价与亚克力盒价均为【估价】，未逐店核验。

## 5. 来源（访问日期 2026-12-13）

1. Apple iPhone 16 技术规格（亮度 1000/1600/2000 nit、1 nit 最低）— https://www.apple.com.cn/iphone-16/specs/
2. GhostFlip, "Folded Smartphone as a Pepper's Ghost Light Source", ACM NordiCHI 2026 — https://dl.acm.org/doi/10.1145/3821402.3830092
3. OpenGhost 开源整机（摄像头与分光件共处）— https://github.com/rtulke/openghost
4. WebKit "Features in Safari 18.4"（Wake Lock 对主屏 Web App 生效）— https://webkit.org/blog/16574/webkit-features-in-safari-18-4/
5. web-platform-dx: Screen Wake Lock 支持矩阵（Safari 16.4 / iOS 18.4）— https://web-platform-dx.github.io/web-features-explorer/features/screen-wake-lock/
6. MDN Screen Wake Lock API（Baseline 2025-03，需 HTTPS）— https://developer.mozilla.org/en-US/docs/Web/API/Screen_Wake_Lock_API
7. web-platform-dx: WebGPU（Safari 26 / iOS 26，2025-09-15）— https://web-platform-dx.github.io/web-features-explorer/features/webgpu/
8. MDN ScreenOrientation.lock()（Limited availability，iOS 不支持）— https://developer.mozilla.org/en-US/docs/Web/API/ScreenOrientation/lock
9. WebKit bug 192849（iOS 同时只能开一路摄像头）— https://bugs.webkit.org/show_bug.cgi?id=192849
10. MediaPipe HandLandmarker 模型卡（7.82 MB FP16 两级）— https://huggingface.co/litert-community/MediaPipe-HandLandmarker-Full
11. micro-handpose 第三方 benchmark（iPhone 17 Pro / iOS 26 / WebGPU 60 FPS；iOS 18 Safari 72 ms 中位）— https://github.com/svenflow/micro-handpose
12. 千水星「幻影成像倒金字塔」¥12，145×115×43 mm — http://qianshuixing.com/goods.php?id=2118
13. 淘宝手机全息金字塔现货 ¥7.9–15 — https://s.taobao.com/search?q=手机全息金字塔
14. 淘宝 ESP32-C3/S3 SuperMini ¥7.5–16.9 — https://guangtao.taobao.com/product-c8131aa769ab25ab52de0a3975a34fb2b99fb8c544b3d612f8521d258e7d6738.html
15. 仓库内部：`docs/research/optics-and-display.md`（100×100 50/50 ¥50、重影 1.1–1.6 mm、视角 ±30–40°/±20–25°）、`docs/research/compute-and-rendering.md`（S3 45–50 fps）、`docs/research/sourcing-and-cost.md`（¥126–255 全套）、`docs/research/gesture-sensing.md`（PAJ7620 ¥12–25）
