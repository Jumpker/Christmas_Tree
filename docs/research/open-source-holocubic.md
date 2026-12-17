# 开源伪全息（HoloCubic 类）项目调研

- 调研日期：2026-12-13（所有链接与价格均在该日访问/抓取）
- 用途：为 `Christmas_Tree`（伪全息桌面站 · 动态圣诞树 · 隔空挥手）选技术底座
- 价格口径：CNY；注明平台与日期；无精确价时给区间并写明依据
- 证据分级：**【一手】** 仓库源码/README/issue（作者本人发言）；**【二手】** DeepWiki 衍生解读、媒体报道、测评

---

## 1. 结论先行

1. **不存在「伪全息圣诞树」的现成开源项目。** GitHub 搜 `christmas tree esp32`（2026-12-13，total_count=40）命中全是 LED 灯串/圣诞球（`Spritetm/esp32c3-doom-bauble` 89★、`ZANEsystems/ChristmasTree` 1★ 等），没有一个是「分光棱镜 + 树」；Pepper's ghost 类仓库只有软件（Resolume 插件、旧显示器改造），无硬件整机。**树渲染必须自写。**
2. **光路与结构只抄一家：HoloCubic 原版。** 6865★ / 1286 fork / GPL-3.0 / 最后 push 2023-10-29。核心参数：25.4mm 立方分光棱镜、45° 安装、1.3″ 240×240 ST7789 屏朝上、整板 BOM <¥50（不含屏与棱镜）。
3. **固件底座抄 `HoloCubic_AIO`，不要抄原版固件。** 1395★ / GPL-3.0 / push 2025-03-30，2 万行固件 + 4 千行上位机，已修好 SPI 引脚、带 MPU6050 交互与 Web 配网；原版固件被作者自述为「非常杂乱有很多 dirty code」的模板代码。
4. **12 天工期不要投板。** 自制 PCB + OCA 全贴合 + 打印光机三件套串行做，任一步返工就吃光缓冲；改走「开发板 + 现成 1.3″ 屏模块 + 打印/亚克力光机」，把时间押在树渲染和灯效上。
5. **「挥手」不是 HoloCubic 的能力。** 原版只用 MPU6050 做倾斜/摇晃当作编码器键值，无隔空识别；需另加 PAJ7620U2（I2C 九手势，15cm）或 APDS-9960，并自写接入层——这是 12 天里的**新增**风险项，不是复用项。

---

## 2. 证据与对比表

### 2.1 项目对比（star / 更新时间为 GitHub API 于 2026-12-13 抓取）

| 项目 | 链接 | 最近更新 | star | 许可证 | 可复用度 | 理由 |
|---|---|---|---|---|---|---|
| HoloCubic 原版 | [peng-zhihui/HoloCubic](https://github.com/peng-zhihui/HoloCubic) | 2023-10-29 | 6865 | GPL-3.0 | **高（光路/结构）** | 唯一有完整 Altium 源文件 + 4 版外壳 + 实测光机的项目；固件仅模板 |
| HoloCubic_AIO | [ClimbSnail/HoloCubic_AIO](https://github.com/ClimbSnail/HoloCubic_AIO) | 2025-03-30 | 1395 | GPL-3.0 | **高（固件）** | 2w+ 行固件、APP 可裁剪、投屏/相册/视频/配网全有，是事实上的主线 |
| My_HoloCubic | [fan-ziqi/My_HoloCubic](https://github.com/fan-ziqi/My_HoloCubic) | 2021-06-19 | 68 | GPL-3.0 | 低 | 纯复刻流水账，README 后半照抄原版，无新增设计 |
| HoloCubicX | [forza0310/HoloCubicX](https://github.com/forza0310/HoloCubicX) | 2024-12-24 | 13 | GPL-3.0 | 中 | ESP32-S3 移植参考，功能少但引脚改动可借鉴 |
| HoloCubicS3 | [kangkang198/HoloCubicS3](https://github.com/kangkang198/HoloCubicS3) | 2025-04-12 | 8 | GPL-3.0 | 低 | 「AI 语音版」，与本次需求（视觉/手势）无关 |
| Holo | [fiberpunk1/Holo](https://github.com/fiberpunk1/Holo) | 2023-01-07 | 126 | GPL-3.0 | 中 | 另一套整机衍生，可当第二实现对照 |
| holocubic-apps | [clocteck/holocubic-apps](https://github.com/clocteck/holocubic-apps) | 2026-12-13 | 125 | **无** | 低（法律上不可复用） | SD 卡 Lua app 框架 + LVGL 绑定很好用，但**无许可证 = 保留所有权利** |
| MicroCubic | [huanghan0912/MicroCubic](https://github.com/huanghan0912/MicroCubic) | 2023-01-10 | 7 | 无 | 低 | ESP-IDF + S3 的另一种做法，缺许可证 |

> 许可提示：本仓库已是 GPL-3.0，与 HoloCubic / AIO 同许可，**抄代码合法且不引入新义务**；但 `clocteck/holocubic-apps` 无许可证，只能读思路不能复制代码。

### 2.2 关键一手原文（HoloCubic README，2026-12-13 抓取）

- 棱镜：「我用的时 **25.4mm x 25.4mm x 25.4mm** 的棱镜，淘宝应该可以搜到，单个价格 **80 元**左右。」
- 固定：「用胶水的话容易渗入屏幕导致水印，因此建议去 TB 搜一下 `OCA胶`……但是 OCA 粘性非常强，大家操作一定要仔细不要留气泡。」
- 成本：「PCB 打样……整板成本在 **50 元以内**。」
- 主控：ESP32-PICO-D4（SiP，PCBA 可做到硬币大小）；屏 ST7789 1.3″ 240×240；MPU6050 作输入设备，「通过感应的方式模拟编码器键值」。
- 固件坑（原版）：「必须修改官方库 `esp32\hardware\esp32\1.0.4\libraries\SPI\src\SPI.cpp`，将 HSPI 默认的 MISO 12 修改为 26」——因为 GPIO12 是 flash 电平脚，上拉会导致无法启动；屏幕与 SD 卡各占一路硬件 SPI。
- 作者自评固件：「代码写的非常杂乱有很多 dirty code……只是所有驱动调通之后的模板代码」。
- AIO 已把这些坑修掉：内置改好引脚的 SPI 库、`app_conf.h` 里宏置 0 裁剪 APP、开机前 3 秒静置等 MPU6050、TF 卡须 FAT32、AP 热点 `HoloCubic_AIO` 无密码（访问 `http://holocubic`）。

### 2.3 硬件与成本（2026-12-13 实抓价）

| 项 | 型号/规格 | 价格 | 平台 | 依据 |
|---|---|---|---|---|
| 分光棱镜 | 25.4mm 立方、半透半反 1:1、教学级 | **¥40.00** | 淘宝 | 商品页直显价；原版 README 2021 年为 ¥80，已降价 |
| 分光棱镜（科研级对照） | 25.4mm 非偏振、@400–700nm、面型 λ/10 | ¥1150 | 光电汇（goldway） | 说明「分光棱镜」价格跨度极大，别买错档 |
| 显示 | 1.3″ IPS 240×240 ST7789 SPI | **¥70.38**（微雪 LCD HAT）/ ¥44（普通模块） | 淘宝/微雪 | 两个价位并存，HAT 版带排针与亚克力 |
| 主控（原版路线） | ESP32-PICO-D4 | ¥27.14（1+）/ ¥24.05（10+） | 立创商城 | 芯片单价，需自行贴片 |
| 主控（模块化路线） | ESP32-S3-DEV-KIT-N8R8 | ¥58.58 | 微雪 | 免焊接，8MB Flash + 8MB PSRAM |
| 主控（更省） | LCKFB-ESP32S3R8N8 | ¥35.90（1+） | 立创商城 | 国产开发板 |
| 贴合 | OCA 干胶（全贴合用） | ¥0.5–14 / 小片 | 淘宝 | 按尺寸切卖，需自己裁 |
| 手势 | PAJ7620U2 Grove 模块 | ¥100.1 | iceasy 自营 | 裸模块更便宜，未逐一核价 |
| 整机对照 | 淘宝/闲鱼 HoloCubic 成品 | ¥99.8–166 | 淘宝/闲鱼 | 媒体报道价，非官方定价 |

> BOM 结论：**模块化自组 ≈ ¥170–260**（屏 70 + 棱镜 40 + 开发板 50 + 结构件/杂项 30–100），比原版投板贵 ¥100 左右，但省 3–5 天。

### 2.4 已知坑（按证据强度排序）

1. **【一手】棱镜必须买「分光棱镜」而不是普通三棱镜。** issue #58 中作者本人纠正：「不是买三棱镜，是买分光棱镜」。买「已胶合好的立方体」最省事；单块三棱镜虽能反射，但背面会透出镜像。
2. **【一手】OCA 要用两次**（issue #59）：①两块棱镜粘成方块 ②方块粘到屏上；裁剪 OCA 易把边缘挤得不平。
3. **【一手】原版固件烧录坑**（issue #13）：C7 由 0.1µF 改 10µF 才能 Arduino IDE 一键下载，否则每次手动拉低 GPIO0；issue #33 还有 FastLED「No hardware SPI pins defined」告警与烧录后无反应。
4. **【一手】原版停更 3 年**：2023-10 之后无提交，54 个 open issue；新硬件（S3）适配都在衍生仓库里。
5. **【二手/物理推断】亮度**：1:1 分光后反射像最多只剩屏亮度的一半，再经 OCA 与棱镜吸收，白底会明显发灰——这正是「伪全息」该有的观感，但别指望白天看清。
6. **【二手/物理推断】鬼影**：立方棱镜除 45° 分光面外还有 4 个内表面，各约 4% 菲涅尔反射会叠出弱重影；若透射的那一半没被外壳挡干净，会出现第二重像。**这是本项目最需要在样机上验证的一条。**
7. **【未知】发热**：ESP32 常开 WiFi + 屏背光，密闭外壳内温升无一手数据。

### 2.5 可直接复用 vs 必须重做

| 层 | 直接复用 | 必须重做 |
|---|---|---|
| 光路 | 25.4mm 立方分光棱镜 + 45° + 屏朝上 + OCA 全贴合（照抄原版几何） | 外壳内腔的遮光（挡掉向上透射的那一半）需按自家结构重画 |
| 电路 | 模块化路线直接买开发板 + 屏模块，无需电路设计 | 若要一体板，需重画（不建议 12 天内做） |
| 固件 | AIO 的 LVGL 移植、SPI/SD/IMU 驱动、APP 框架、Web 配网 | 树渲染、动画调度、手势接入 |
| 渲染 | LVGL canvas 逐点/逐线绘制；或离线渲染成 `Indexed 4 colors` 的 `.bin` 帧序列，走 AIO 现成的相册/视频播放管线 | 3D 树几何、粒子/灯珠动画、音乐同步 |
| 结构 | 原版 `4.3D Model` 的 STL 可参考尺寸与 45° 卡槽 | 需为「圣诞树 + 挥手传感器」重画前面板与开孔 |

---

## 3. 推荐与备选

### 方案 A（推荐）：模块化光机 + AIO 固件底座 + 自写树渲染

- **硬件**：ESP32-S3-DEV-KIT-N8R8（¥58.58，微雪）+ 1.3″ ST7789 240×240 模块（¥70.38）+ 25.4mm 分光棱镜（¥40）+ 3D 打印/亚克力光机 + PAJ7620U2（¥100.1）。
- **软件**：以 AIO 为底板（GPL-3.0 兼容），砍掉无关 APP，保留 LVGL/显示/IMU/Web 配网；树用 LVGL canvas 画（先 2D 分层伪 3D 旋转，再上粒子）。
- **为什么**：12 天内唯一能把「能亮、能看、能挥手」三件事都做完的路径；返工成本最低（换模块不换板）。

### 方案 B（备选，工期紧时降级）：买 99 元成品机改造

- 淘宝/闲鱼 ¥99.8–166 有现成 HoloCubic 整机（媒体报道价），拆开换成自写固件 + 自制外壳面板即可。
- **代价**：光机尺寸与螺丝孔位被锁死，圣诞树造型只能贴在前脸，做不出「树长在玻璃里」的定制感；且来路固件版本不明。
- **适用**：只剩 5 天时的保底方案。

### 方案 C（不推荐）：照抄原版投板

- 需 Altium + SMT + OCA 手工全贴合 + 打印四件套，任何一环延误即超期；且原版固件是模板，仍要重写应用层。

---

## 4. 风险与未知

1. **45° 与遮光缺一手文档。** README 只给棱镜尺寸与 OCA 工艺，未写安装角度与遮挡；DeepWiki（二手，由仓库生成）称「45° ±1°」。**必须用一次打样验证**：屏朝上、分光面 45°、反射像水平出射、透射光向上由黑腔吃掉。
2. **鬼影/亮度无实测数据。** 见 2.4 第 5、6 条，属物理推断，需样机拍照确认；若不满意，备选是换「50/50 非偏振分光片 + 45° 支架」的简化光机。
3. **屏型替代风险。** 1.3″ 240×240 ST7789 是原版方案；1.28″ 圆屏（GC9A01）驱动不同、可视区更小，换屏要改初始化序列与 UI 布局。
4. **手势是新增工作量。** PAJ7620U2 的 Arduino 驱动成熟，但「挥手 → 树响应」的阈值、去抖、防误触要自己调；12 天内应作为「加分项」而非主线，先保证按键/摇晃可用。
5. **许可证。** 原版与 AIO 均 GPL-3.0，与本仓库一致，可放心改；但**分发固件时必须开源**，若要商业化需另评估。
6. **价格与链接时效。** 淘宝商品页与闲鱼价随行情浮动，本文件价格为 2026-12-13 快照；棱镜教学级 ¥40 与科研级 ¥1150 差 28 倍，下单前务必确认「半透半反 1:1、25.4mm 立方、已胶合」。
7. **未知**：原版金属外壳 CNC 报价（README 称 ≥¥1000）、AIO 在 S3 上的实际帧率、屏在 45° 反射后的色偏程度。

---

## 5. 来源（访问日期均为 2026-12-13）

**一手（仓库/issue）**

1. peng-zhihui/HoloCubic 仓库与 README：https://github.com/peng-zhihui/HoloCubic
2. issue #58 分光棱镜选购（作者本人回复）：https://github.com/peng-zhihui/HoloCubic/issues/58
3. issue #59 OCA 使用位置：https://github.com/peng-zhihui/HoloCubic/issues/59
4. issue #13 C7 电容与一键下载：https://github.com/peng-zhihui/HoloCubic/issues/13
5. issue #33 FastLED SPI 告警：https://github.com/peng-zhihui/HoloCubic/issues/33
6. issue #56 天线型号笔误：https://github.com/peng-zhihui/HoloCubic/issues/56
7. ClimbSnail/HoloCubic_AIO：https://github.com/ClimbSnail/HoloCubic_AIO
8. fan-ziqi/My_HoloCubic：https://github.com/fan-ziqi/My_HoloCubic
9. forza0310/HoloCubicX：https://github.com/forza0310/HoloCubicX
10. kangkang198/HoloCubicS3：https://github.com/kangkang198/HoloCubicS3
11. fiberpunk1/Holo：https://github.com/fiberpunk1/Holo
12. clocteck/holocubic-apps（无许可证）：https://github.com/clocteck/holocubic-apps
13. huanghan0912/MicroCubic：https://github.com/huanghan0912/MicroCubic

**价格与器件**

14. 淘宝 25.4mm 半透半反分光棱镜 ¥40：https://www.taobao.com/list/item/583924549232.htm
15. 光电汇 25.4mm 非偏振分光棱镜 ¥1150（对照）：https://shop.goldway.com.cn/product/product/id/706001/
16. 立创商城 ESP32-PICO-D4 ¥27.14：https://item.szlcsc.com/232094.html
17. 微雪 1.3inch LCD HAT（ST7789 240×240）¥70.38：https://world.taobao.com/lang/en-us/item/OWsrZitvbXRIV1hJWXN0akprT1hJZz09.htm
18. 淘宝 1.33″ IPS ST7789V2 模块 ¥44：https://shuma.taobao.com/topic/xianshiqijian_85/a05ca7b5e663ce5fd2408ced1ad25fff.html
19. 淘宝 OCA 干胶 ¥0.5–14：https://www.taobao.com/chanpin/74506520bfd8369c2e3a1e2fa89e7b04.html
20. PAJ7620U2 Grove 手势模块 ¥100.1：https://www.iceasy.com/supply/detail/1639224051442024450
21. 微雪 ESP32-S3-DEV-KIT-N8R8 ¥58.58：https://www.waveshare.net/left_column/IoT-Short-Range.htm
22. 立创 LCKFB-ESP32S3R8N8 ¥35.90：https://item.szlcsc.com/22034693.html

**二手（仅作佐证）**

23. DeepWiki 装配说明（45° 说法来源）：https://deepwiki.com/peng-zhihui/HoloCubic/5.2-assembly-instructions
24. 什么值得买：成品价与棱镜历史价：https://post.smzdm.com/p/amvl2q4d/
25. 少数派 Holocubic 上手（¥166 淘宝购入）：https://sspai.com/post/76418
