# 主控与实时 3D 渲染选型（240×240 伪全息圣诞树）

- 项目：`Christmas_Tree`（GPL-3.0，空脚手架）——仿 HoloCubic 的伪全息透明显示桌面站，主用途是动态圣诞树，2026-12-25 作为礼物交付。
- 约束：240×240 ~ 320×320、≥20 fps、彩色渐变 + 粒子/灯串、**12 天工期**。
- 本文只回答"哪块板 + 哪条渲染路线"；结构件、分光棱镜光学、电源另文。
- 取证日 2026-12-13。价格为 CNY，注明渠道；拿不到实价的给区间并写依据。二手博客/论坛只作佐证，已标注。

## ① 结论先行

1. **主方案：ESP32-S3-WROOM-1-N16R8 + 1.3" 240×240 ST7789 IPS（SPI 80 MHz）。** 没有 GPU，但 2×240 MHz LX7（带向量扩展）+ 512 KB SRAM 足够跑"低模锥体 + 2000~4000 个加色粒子"，目标 25–30 fps；整机 ¥50–80，启动 <1 s，USB-JTAG 一根线调试，是 12 天内失败模式最少的选择。
2. **渲染路线：定点软件光栅化（自写，或直接用 MIT 的 Jet）+ 加色 sprite 粒子，不要碰 Three.js / 浏览器。** Jet 在 S3 上实测 **100k tris/s**（不含扫描输出），自带 `ParticleSystem`、`HALF_WIDTH_BUFFERS`、`ADDITIVE` 混合——正好是粒子树要的三件套。
3. **像素填充不是瓶颈，SPI 带宽才是。** 240×240 RGB565 = 115.2 KB/帧；80 MHz SPI 理论 11.5 ms/帧（86 fps），实测全屏刷新 45–50 fps，DMA 优化好的管线可到 66–77 fps。留给渲染 15–20 ms，30 fps 有余量。
4. **要 320×320 或 60 fps 就上 ESP32-P4**（2×400 MHz RISC-V、32 MB PSRAM、PPA 2D 加速、MIPI-DSI、JPEG/H.264 硬编解码，仍无 3D GPU）。乐鑫官方 ESP-GSP 基准：P4 在 SPI 240×240 满屏重绘 **70.6 fps / CPU 13.3%**，S3 同口径 27.0 fps / CPU 16.2%，约 2.6× 余量。代价是板价 ¥150–230、生态较新、片上无 WiFi（要外挂 C6）。
5. **真 GLSL shader 才轮到 Pi Zero 2 W / Orange Pi Zero 2W**（VideoCore IV / Mali-G31，OpenGL ES 2.0/3.2）。但 30 s 开机、SD 卡掉电损坏、5 V/2.5 A 供电——对"送人的礼物"是负分项。**降级保险**：预渲染序列（离线渲好 → JPEG/MJPEG 循环播放），画质与主控无关，任何板子都能兜住。

## ② 证据与对比

### 2.1 硬指标

| 平台 | SoC / 核心 | GPU / shader | 内存 | 显示接口 | 启动 | 功耗 | 板价 CNY | 3D 能力（实测/推算） |
|---|---|---|---|---|---|---|---|---|
| **ESP32-S3**（N16R8） | 2×Xtensa LX7 @240 MHz，带向量扩展 | 无 | 512 KB SRAM + 8 MB Octal PSRAM | SPI / QSPI / 8-bit i80 并口 | <1 s | 66 mA@240 MHz（CPU），整机约 0.5 W | 模组 ¥12.5–14.5；开发板 ¥25–65 | 软光栅 100k tris/s（Jet 实测）；240×240 目标 25–30 fps |
| **ESP32-P4**（P4NRW32X） | 2×RISC-V @400 MHz | 无 3D；PPA 2D 加速 | 768 KB SRAM + 32 MB PSRAM | MIPI-DSI / RGB / SPI | ~1 s | 约 0.8–1.2 W（推算） | 模组开发板 ¥149–230 | 官方基准 240×240 满屏 70.6 fps；无 GLSL |
| **Pi Zero 2 W** | 4×Cortex-A53 @1 GHz（RP3A0） | VideoCore IV，OpenGL ES 1.1/2.0 | 512 MB LPDDR2 | SPI（fbtft）/ DPI / mini-HDMI | **~30 s 到桌面** | 待机 0.7 W，负载约 1.5–2.5 W | 官方 $15；淘宝 ¥110–275（含套装，波动大） | GPU 真 shader；240×240@60 fps 轻松，但 Chromium 在 512 MB 上吃紧 |
| **Pi 4 / 5** | 4×A72 / A76 | VideoCore VI / VII，GLES 3.x | 2–8 GB | HDMI / DSI / DPI | 20–40 s | 3–6 W，需散热 | ¥400–900 | 过杀：体积、功耗、散热都不像"桌面摆件" |
| **Luckfox Pico Pro/Max** | RV1106G3：A7 @1.2 GHz + RISC-V + NPU | 无 3D；RGA 2D | 256 MB DDR3L | SPI / RGB LCD | ~10–20 s | 约 1 W | ¥199.98（官方） | 软渲染 240×240 可到 20 fps 量级；论坛反馈 SPI 屏拖影、刷新上不去 |
| **Milk-V Duo 256M** | CV1800B：C906 @1 GHz + C906 @700 MHz | 无 | 64/256 MB | SPI LCD（需自己配） | ~10 s | 约 0.7 W | ¥60–90（社区报价，未核实） | 能跑但资料最少，显示链路要自己趟 |
| **Orange Pi Zero 2W** | H618：4×A53 @1.5 GHz | **Mali-G31 MP2，OpenGL ES 3.2** | 1 GB LPDDR4 | mini-HDMI / SPI / DPI | 20–30 s | 1–2 W | ¥89（1 GB，二手来源） | 同价位唯一"真 GPU"；但 SPI 屏与 panfrost 要自己调 |

### 2.2 帧预算（240×240 RGB565）

- 单帧像素：240×240 = 57 600 px × 2 B = **115.2 KB**；双缓冲 230 KB，**能全部放进 S3 的 512 KB 内部 SRAM**（PSRAM 只放素材），这点很关键。
- 传输：115.2 KB × 8 = 921.6 kbit；80 MHz SPI → **11.5 ms**（86 fps 上限）。实测全屏刷新 45–50 fps（普通 DMA 驱动），优化管线 66–77 fps；口径差异在 DMA/命令开销，不是芯片极限。
- 渲染（推算，需样机复核）：3000 个 6×6 加色粒子 = 108k px；按 6–10 cycle/px 定点混合 ≈ 2.7–4.6 ms。锥体/线框约 500 tris，按 Jet 100k tris/s ≈ 5 ms。合计 **8–10 ms**。
- 结论：11.5 + 10 ≈ 21.5 ms/帧 → 理论上限 45 fps；实际锁 30 fps，留 1/3 余量给 WiFi、按钮、动画曲线。
- 320×320 同理：每帧 204.8 KB，80 MHz SPI 20.5 ms（48 fps 上限），渲染同步涨 1.8×，**30 fps 勉强、20–25 fps 稳**——所以 320×320 建议直接上 P4。

### 2.3 渲染路线与 12 天可行性

| 路线 | 代表实现 | 12 天风险 | 效果上限 | 备注 |
|---|---|---|---|---|
| 自写定点光栅化 | 自己写 200–400 行：投影 + 加色 sprite + 渐变背景 | 低 | 中（无光照/无纹理） | 最可控；粒子树不需要三角形 |
| **Jet（MIT）** | CubeCoders/Jet + JetExamples（16 个 ESP-IDF 例程） | **低** | 中高（Gouraud/Phong、纹理、bloom、粒子） | S3 实测 100k tris/s；有旋转立方体模板可直接改 |
| LVGL（MIT） | HoloCubic 原固件就是 LVGL | 低 | 低（2D 控件，不是 3D） | 适合做菜单/文字层，3D 另画 |
| Three.js（浏览器） | Pi + Chromium kiosk | 高 | 高 | 512 MB 内存 + 30 s 开机，12 天内是赌博 |
| Python ModernGL | Pi + EGL/DRM + GLES2 | 中 | 高 | 240×240 下 Python 开销可接受；依赖 Pi 的 GL 驱动 |
| **预渲染序列** | Blender/Three.js 离线出帧 → JPEG/MJPEG 播放 | **最低** | 最高（离线可开满特效） | S3 + esp_new_jpeg 在 80 MHz SPI 下实测 77 fps；16 MB Flash 约放 1000–1500 帧（8–15 KB/帧） |

现成可改的代码/素材：HoloCubic（GPL-3.0，6.8k star，含 240×240 固件、分光结构、配网）是整机参考；JetExamples 提供 S3/P4 的显示与 SPI 配置；LVGL 有现成 240×240 demo。**没有找到"开箱即用的 3D 圣诞树"**——树要自己搭（锥体 + 螺旋灯串 + 粒子，工作量约 1–2 天）。

### 2.4 价格与供货（2026-12-13）

| 物料 | 价格 CNY | 渠道 | 可靠性 |
|---|---|---|---|
| ESP32-S3-WROOM-1-N16R8 模组 | 12.5–14.5 | 立创商城/淘宝批量（ESPDIY 2026 采购矩阵） | 高，现货充足 |
| ESP32-S3 DevKitC-1（N16R8） | 25–65 | 淘宝（同一料号价差极大，注意区分 N8R2） | 高 |
| ESP32-P4 Module DEV KIT | 149.48 | 微雪商城 | 中，型号较新 |
| ESP32-P4 + C6 + 屏 开发板 | 168–199 | 微雪/斑梨 | 中 |
| Pi Zero 2 W 单板 | 110–275 | 淘宝（$15 官方价 × 汇率 ≈ ¥108，溢价普遍） | 低，经常缺货 |
| Orange Pi Zero 2W 1 GB | 89 | 淘宝（二手来源，需复核） | 中 |
| Luckfox Pico Pro/Max | 199.98 | luckfox.cn 官方 | 中 |
| 1.3" 240×240 ST7789 IPS 模块 | 9–45（常见 18–30） | 淘宝 | 高 |
| 2.7" 320×320 ST7796 方屏 | 36/片 | 工业屏渠道（MCU+SPI） | 低，零售少、资料少 |

## ③ 推荐与备选

### A. 主方案（默认执行）

ESP32-S3-WROOM-1-N16R8 + 1.3" 240×240 ST7789（SPI 80 MHz，双缓冲 + DMA）+ Jet 或自写光栅化。买 **2 块板 + 2 块屏**（12 天内没有返修窗口）。软件栈：ESP-IDF 5.x → 显示驱动 → 3D 场景（锥体骨架 + 螺旋灯串 + 加色粒子 + 竖直渐变背景）→ 30 fps 锁帧。预算 ¥60–90，含备用件 ¥150。

### B. 升级（要 320×320 / 60 fps / 视频）

ESP32-P4 开发板（¥150–230）+ RGB 或 MIPI-DSI 屏。官方基准显示 240×240 有 70 fps、CPU 13%，320×320 仍会有 30 fps 以上余量；P4 还带 JPEG/H.264 硬编解码，可把"预渲染视频"路线做到 60 fps。**风险**：Arduino 支持弱于 S3，教程少，片上无 WiFi（要 C6），12 天内是"能成但更赶"。

### C. 要真 shader（折射、 bloom、体积光）

Pi Zero 2 W（¥110–275）或 Orange Pi Zero 2W（¥89，Mali-G31 更强）。用原生 GLES2 + EGL/DRM，**不要用 Chromium**。必须接受：30 s 开机、SD 卡、5 V/2.5 A、以及"礼物被直接拔电"的损坏风险（只读根文件系统可缓解）。

### D. 降级路径（按顺序退）

1. **S3 + 预渲染序列**：Blender 离线渲 240×240、20 fps、10 s 循环（200 帧 × ~12 KB ≈ 2.4 MB），放 Flash 直接播。画质最好、代码最少，代价是不能交互。
2. **S3 + 更低分辨率/更低帧率**：160×160、20 fps，填充量减半。
3. **经典 ESP32 + 预渲染**：手头只有老板子时的兜底（无向量指令，纯软光栅会掉到 10–15 fps，但播 JPEG 没问题）。
4. **放弃 3D，做 2D 粒子/渐变**：LVGL 画 2D 圣诞树 + 粒子，S3 上 60 fps，观感打折但必成。

### 12 天排期（主方案）

| 天 | 交付物 | 验收标准 |
|---|---|---|
| D1–D2 | 板 + 屏点亮，SPI 80 MHz 全屏刷新 | 彩条测试图 ≥45 fps，无撕裂 |
| D3 | 样机压力测试：3000 粒子 + 500 tris | ≥25 fps；不达标就先降粒子数 |
| D4–D5 | 3D 树：锥体 + 螺旋灯串 + 竖直渐变 | 旋转/呼吸/闪烁三种动画可切 |
| D6–D7 | 预渲染兜底：离线渲 200 帧 JPEG 并播放 | 删掉 3D 代码仍能出画面 |
| D8–D9 | 结构：底板、45° 分光棱镜、遮光腔 | 正视无重影、无漏光 |
| D10 | 配网、开机自启、看门狗 | 断电重启 <2 s 恢复 |
| D11–D12 | 连续 24 h 烤机 + 包装 | 无死机、无过热、无闪烁 |

### 选型一句话

> 12 天内要"稳定出效果"，选 S3 + 240×240 + 软光栅/预渲染；要"更大更流畅"，加钱上 P4；要"真 GPU 特效"，才付 Pi 的开机与供电代价。

## ④ 风险与未知

1. **工期是最大风险**，不是性能。每引入一层（OS、GPU 驱动、SD 卡、桌面环境）都会成倍增加失败模式；S3 是"单层"方案。
2. **PSRAM 带宽**：Octal PSRAM 实测有效带宽远低于理论值，且 cache miss 会拖慢光栅化。**帧缓冲必须放内部 SRAM**，PSRAM 只放纹理/序列。
3. **SPI 屏撕裂**：单缓冲必然撕裂，双缓冲 + DMA 是底线；要彻底无撕裂得用 RGB 并口（S3 需 16 根线）或 P4 的 DSI。
4. **320×320 屏难买**：零售渠道基本是 2.7" 工业屏（¥36/片，MOQ 与资料都不友好），240×240 才是创客生态的标准件——这也是推荐 240×240 的现实原因。
5. **P4 生态**：2024 年才量产，Arduino /core 支持与例程数量明显少于 S3；无 WiFi 需外挂 C6，配网代码要另写。
6. **Pi 的礼物风险**：SD 卡在断电/磕碰下损坏是高频故障；30 s 开机对"插电就亮"的礼物体验是硬伤。
7. **许可证**：本仓库 GPL-3.0。HoloCubic 也是 GPL-3.0（可直接改，但衍生作品必须继续 GPL-3.0）；Jet、LVGL 是 MIT，可并入。
8. **未核实项**：Pi Zero 2 W 与 Milk-V Duo 的国内实价波动大（前者缺货溢价，后者社区报价分散）；P4 的整机功耗是推算值；S3 上"3000 粒子 @30 fps"是纸面推算，**必须在第 3 天用样机实测一次**再锁定美术规格。
9. 若"灯串"指**实体 WS2812B 灯带**而非屏上像素：需独立 5 V 电源与电平转换，不占渲染预算，但要另算 BOM 与走线。

## ⑤ 来源（访问日期均为 2026-12-13）

一手（datasheet / 官方文档 / 官方基准 / 源码）：

- Espressif《ESP32-S3 Series Datasheet》— https://www.espressif.com/sites/default/files/documentation/esp32-s3_datasheet_en.pdf
- Espressif《ESP32-P4 Series Datasheet》(v0.7) — https://documentation.espressif.com/esp32-p4_datasheet_en.html
- Espressif `esp-gsp` 硬件基准（58 例，S3/P4 逐项 FPS 与 CPU）— https://github.com/espressif/esp-gsp/blob/main/docs/en/guide/hardware-benchmark.md
- CubeCoders **Jet**（MIT，C++17 软光栅）— https://github.com/CubeCoders/Jet
- CubeCoders **JetExamples**（16 个 ESP-IDF 例程，含 S3/P4 接线）— https://github.com/CubeCoders/JetExamples
- peng-zhihui **HoloCubic**（GPL-3.0，6 865 star）— https://github.com/peng-zhihui/HoloCubic
- Raspberry Pi 官方产品页 Zero 2 W — https://www.raspberrypi.com/products/raspberry-pi-zero-2-w/
- 微雪 ESP32-P4 模组开发板报价页 — https://www.waveshare.net/left_column/IoT-Short-Range.htm
- 幸狐 Luckfox Pico Pro/Max 官方页（¥199.98）— https://www.luckfox.cn/development-board/Luckfox-Pico-Pro-Max

二手（仅作佐证）：

- ESPDIY《ESP32 选型指南 2026》采购价矩阵（模组 ¥12.5–14.5 / 板 ¥25–32）— https://www.espdiy.com/zh/getting-started/choose-esp32-chip/
- CSDN《ESP32-S3 SPI LCD 双缓冲机制》80 MHz 全屏 45–50 fps — https://devpress.csdn.net/awstech/6a9259cb3bda720d4b36d9c5.html
- 微信公众号《ESP32-S3 JPEG 解码：SPI 80 MHz 跑到 77 FPS》— http://mp.weixin.qq.com/s?__biz=MzkxMTY0NDg0Ng==&mid=2247485503
- Elektor《Raspberry Pi Zero 2 W》开机约 30 s、待机 0.7 W — https://www.elektormagazine.com/news/raspberry-pi-zero-2-w
- CSDN《Orange Pi Zero 2W 全解析》1 GB ¥89、Mali-G31 MP2 — https://blog.csdn.net/weixin_28698129/article/details/161251624
- Luckfox 官方论坛：240×240 SPI 屏拖影/刷新上不去 — http://forums.luckfox.com/viewtopic.php?p=467
