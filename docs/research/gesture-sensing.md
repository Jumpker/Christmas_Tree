# 手势识别：隔空挥手让圣诞树动起来

> 调研日期：2026-12-13 ｜ 目标机型：HoloCubic 类伪全息桌面站（ESP32-S3 + 240×240 LCD + 25.4 mm 分光棱镜）｜ 交付窗口：12 天（2026-12-25）
> 价格口径：CNY；平台与获取日期逐项标注；拿不到当日精确价时给区间并说明依据。美元按 1 USD≈7.1 CNY 粗算。

## 1. 结论先行

1. **能做，而且不必上树莓派。** ESP32-S3 + PAJ7620U2（9 种手势，含原生“挥手/wave”）即可实现“隔空挥手 → 圣诞树动起来”，增量 BOM 约 **¥30–90**，软件工作量 0.5–1 人日。
2. **“挥手触发一次动画”与“手到哪树转到哪”是两件事。** 前者只需一个手势事件；后者需要连续 x/y 坐标，ESP32-S3 上唯一稳妥的非摄像头方案是 **VL53L5CX 8×8 ToF**（45°×45° FoV、8×8@15 Hz 或 4×4@60 Hz、I²C 1 MHz），增量 BOM 约 **¥60–200**，软件 2–4 人日。
3. **APDS-9960 更便宜但不是最优。** 只有上/下/左/右 4 方向、有效距离约 100 mm，且没有原生“wave”，要用“左→右”序列拼；模块 ¥10–30，适合手头已有或极致压成本。
4. **摄像头 + MediaPipe 效果最好、代价最大。** 需要 Pi 4/5 + CSI 相机，整机增量约 ¥450–700；Pi 5 实测手势管线 14.6 FPS / 68.5 ms，Pi 4B 约 12–15 FPS。12 天内不建议为手势专门加 Pi。
5. **毫米波与红外热阵列不适合这个礼物。** LD2410（¥5–20）只有“有人/移动/距离”，没有方向手势；MLX90640 被普通玻璃挡住 8–14 μm 长波红外，且 8–16 Hz 太慢。

**一句话：** 12 天内选 **PAJ7620U2（档 A，¥30–90）**；想加“连续跟踪”就再叠一块 **VL53L5CX（档 B，A+B 总额约 ¥90–220）**，两者都走 I²C，不占 S3 算力。

## 2. 证据与对比

### 2.1 候选总表

| 方案 | 手势词汇 | 距离 / 视角 | 延迟（端到端，估） | 接线 / 尺寸 | 国内参考价（CNY） | ESP32-S3 驱动 | Pi 驱动 | 主要坑 |
|---|---|---|---|---|---|---|---|---|
| **APDS-9960** | 上/下/左/右 4 方向 + 接近；无原生 wave | 0–100 mm；四向光电二极管 | 200–400 ms（手势结束才出结果） | I²C，3.3 V；芯片 3.94×2.36×1.35 mm | 裸片约 ¥5.8；模块 ¥10–30 | 官方 `espressif/apds9960` 组件；Adafruit 库 | Adafruit/社区 Python | 距离太近；强光/结构反射误触发；无原生挥手 |
| **PAJ7620U2** | 9 种：上/下/左/右/前/后/顺时针/逆时针/**wave** | 5–15 cm（DFRobot 实测可达 20 cm）；60° 对角 | 300–800 ms（wave 本身要挥一下） | I²C 0x73，3.3 V；模块 20×20 mm | 淘宝 ¥24.2；DFRobot ¥79；微雪 ¥56.39（已停产） | DFRobot 库明确支持 ESP32；Waveshare/Seeed 例程 | WiringPi/BCM2835/Python 例程 | 手必须靠近；快挥可能超出 Normal 模式；克隆模块多 |
| **VL53L5CX** | 软件定义：左/右/上/下/悬停/推近/画圈；可做连续坐标 | 最远 400 cm；45°×45°（63° 对角）；8×8 或 4×4 | 8×8@15 Hz：66 ms/帧 + 读取滤波 ≈ 80–120 ms；4×4@60 Hz：≈ 30–50 ms | I²C 最高 1 MHz，3.3 V；芯片 6.4×3.0 mm | 淘宝模块 ¥44.5–49.5（社区 BOM，未逐店核）；立创芯片 ¥96.43；ST 官方 breakout ¥230.59 | ST ULD（C）、SparkFun Arduino 库、espp ESP32 组件 | ST ULD / Python | 开机要传固件；玻璃/棱镜反射；8×8 分辨率有限；无片上手势，需自己写逻辑 |
| **红外热阵列 MLX90640** | 手部热斑：靠近/左/右（很粗） | 32×24 像素；0.5–64 Hz；视场取决于镜头 | 60–125 ms（8–16 Hz） | I²C；TO39 约 9 mm | 芯片约 ¥165（$23.12）；Seeed Grove 约 ¥326（$45.90） | SparkFun/Adafruit 库 | 社区 Python | **普通玻璃挡 8–14 μm**；分辨率/帧率低；只能做粗 blob |
| **摄像头 + MediaPipe** | 21 关键点：挥手/捏合/指向/OK/数字…几乎无限 | 0.3–2 m；取决于镜头 | Pi 5：68.5 ms / 14.6 FPS；Pi 4B：约 65 ms 推理 / 12–15 FPS | CSI/USB；相机 25×24 mm | Pi 4B 2GB ¥300–400；Pi 5 4GB ¥500–650；相机 ¥60–90 | **跑不动**（MediaPipe 无 S3 版；ESP-DL 只有静态手势分类） | 官方 `mediapipe` Python 包 | 成本/体积/隐私/光照；12 天工期风险最高 |
| **毫米波 LD2410** | 只有“有人/移动/距离”，无方向 | 0.75–6 m（可调）；24 GHz；±60° | 100–300 ms | UART；模块约 20×20 mm | 淘宝 ¥5.00 起（LD2410B，2026-12 评价）；常见 ¥16.5–18.9 | Arduino/ESP-IDF 串口例程多 | 串口例程多 | 手在 0.75 m 内是盲区；风扇/走动误触发；做不了方向手势 |

> 说明：延迟为“手势完成 → 动画开始”的工程估计，依据是各器件帧率/识别机制 + 常见示例；不是厂商保证值。摄像头一行的 FPS/延迟来自 Pi 5 与 Pi 4B 的第三方实测（见 §5）。

### 2.2 两档需求拆解

| | 档 A：挥手触发一次动画 | 档 B：手到哪，树转到哪 |
|---|---|---|
| 需要的信号 | 一个离散事件（gesture id / 中断） | 连续 2D 坐标（最好含 z），≥10 Hz |
| 最小器件 | 1× PAJ7620 或 APDS-9960 | 1× VL53L5CX（8×8） |
| 算力 | 几乎为零：I²C 读寄存器 + 防抖 | 每帧 64  zone 质心/阈值 + 一阶滤波；S3 轻松 |
| 延迟体验 | 300–800 ms 可接受（“挥一下，树亮起来”） | 80–120 ms 可接受；15 Hz 有轻微拖影，需 easing |
| 软件工作量 | 0.5–1 人日 | 2–4 人日（含安装/标定/防误触） |
| 失败模式 | 手太远/太快 → 不触发 | 手偏离视场、背景反射、玻璃鬼影 → 坐标跳 |

### 2.3 逐项证据

**APDS-9960（Broadcom）**
- 官方规格：4 个方向光电二极管 + 可见光阻挡滤光片，识别上/下/左/右；接近检测出厂校准到 **100 mm**；封装 3.94×2.36×1.35 mm，集成 IR LED 与驱动。
- 驱动成熟度：Espressif 官方 `esp-iot-solution` 里有 `espressif/apds9960` 组件（I²C + VL 引脚），Arduino 侧 Adafruit 库成熟；国内模块（GY-9960-3.3 等）资料多。
- 结论：能用，但 10 cm 的有效距离对“桌面站前面挥手”偏近；没有原生 wave，需要“左→右”两段序列 + 时间窗，误触发比 PAJ 高。

**PAJ7620U2（PixArt）**
- 官方/微雪规格：9 种手势（含 **wave/shake**）、识别距离 **5–15 cm**、视角 **60°（对角）**、识别率 **240 Hz**、环境光抑制 **<100 k lux**；DFRobot 称实测可达 20 cm，并提供 2 s 周期的慢速模式（额外 4 种慢手势）。
- 关键细节：数据手册给的手势速度是 **60–600°/s（Normal）**、**60–1200°/s（Fast/Gaming）**；在 15 cm 处约合 15.3–153 cm/s（Normal）与最高 306 cm/s（Fast）。**挥手偏快时应开 Fast 模式**，否则会漏识别。
- 驱动成熟度：DFRobot `DFRobot_PAJ7620U2` 兼容性表明确列 **ESP32 √**；Waveshare 提供树莓派/STM32/Arduino 例程；I²C 地址 0x73，带 INT 引脚。
- 结论：**档 A 首选**。原生 wave 正好对应“隔空挥手”，模块自带 IR LED + 透镜，暗光可用。

**VL53L5CX（ST）**
- 官方规格：4×4 或 8×8 分区；最远 **400 cm**；**60 Hz** 帧率；**45°×45°** 方形视场（**63° 对角**）；I²C 最高 **1 MHz**；940 nm Class 1 激光；6.4×3.0 mm OLGA-16。
- 分辨率换算：8×8 时每区 **5.6°**；在 20 cm 处视场宽约 16.6 cm，每区约 **2.1 cm**；30 cm 处每区约 3.1 cm。做“手在哪个方向 → 树往哪转”足够，做手指级跟踪不够。
- 驱动成熟度：ST 官方 ULD（C）是事实标准；SparkFun 有完整 Arduino 库（含 8×8 示例）；`esp-cpp/espp` 有 ESP32 组件并注明支持 1 MHz I²C；ST 甚至发布了基于 8×8 距离+信号图的 **CNN2D 手势姿态模型**，说明“8×8 做手势分类”是厂商认可路径。
- 盖板玻璃：SparkFun 文档明确写“Histogram 算法对盖板玻璃 crosstalk 的免疫 **beyond 60 cm**”；换句话说，近距离（手在 15–35 cm）仍可能受盖板/棱镜反射影响，需要结构上避开或做偏移标定。
- 结论：**档 B 首选**，也是 S3 上唯一不用摄像头、能给出连续坐标的方案。

**红外热阵列（MLX90640）**
- 32×24 像素、0.5–64 Hz、I²C；优点是完全无光工作、不怕可见光；缺点是普通窗玻璃对 **8–14 μm 长波红外近乎不透明**（Pulsar/国内光学厂商科普均如此），装在玻璃立方体里必须开锗窗/PE 窗或直接开孔。
- 8–16 Hz 的有效帧率 + 32×24 分辨率，只适合“手靠近/左/右”的粗判断，做不了流畅连续跟踪；价格也不低（芯片约 ¥165，模块约 ¥326）。

**摄像头 + MediaPipe（Pi）**
- MediaPipe Hands 输出 21 个手部关键点，手势词汇几乎不受限；Pi 5 的手势识别管线实测 **14.6 FPS、平均 68.5 ms、CPU 111%**（多核合计），Pi 4B 约 **12–15 FPS、单帧推理约 65 ms**。
- 代价：Pi 4B/5 + CSI 相机 + SD/电源，整机增量约 **¥450–700**；体积、散热、开机时间、隐私、光照都是新问题。ESP32-S3 本身跑不了 MediaPipe Hands 的 21 点模型（ESP-DL/ESP-WHO 有静态手势分类，但不是连续 21 点跟踪）。
- 结论：效果上限最高，但**不适合作为 12 天礼物的主方案**；除非整机本来就打算用 Pi。

**毫米波（LD2410 等）**
- 24 GHz FMCW，擅长“有人/无人/移动/距离”，LD2410B 淘宝 ¥5 起；但它没有角度信息，且 0.75 m 内是盲区，1 m 外的手部微动又会与走动、风扇、窗帘的 Doppler 混在一起，**无法稳定区分“左挥/右挥”**。
- 真正做手势的 60 GHz 雷达（TI IWR6843、Infineon BGT60TR13C 等）价格与算法门槛都高一个数量级，不适合这个预算/工期。

### 2.4 价格明细（CNY）

| 物料 | 平台 | 价格 | 日期/备注 |
|---|---|---|---|
| APDS-9960 裸片 | 可简芯（第三方报价） | ¥5.80 起（参考估价，需核价） | 2026-12-13 检索 |
| APDS-9960 模块 | 淘宝（XLOT 超 mini） | ¥29.9 | 课程页面记录，2025 |
| PAJ7620U2 模块 | 淘宝列表页 | ¥24.2 / ¥24.8 | 页面标注 2025-08 更新 |
| PAJ7620U2 模块 | DFRobot 官方（SEN0315） | ¥79.00 | 2026-12-13 检索，有货 |
| PAJ7620U2 模块 | 立创商城/微雪 | ¥56.39（1+） | **已停产，库存 0** |
| VL53L5CX 模块 | 淘宝（社区 BOM 记录） | ¥44.5（带盖片 ¥49.5） | 社区采购清单，未逐店核价 |
| VL53L5CX 芯片 | 立创商城 | ¥96.43（1+） | 2026-12-13 检索 |
| VL53L5CX-SATEL | RS 中国 | ¥230.59（含税） | 官方 breakout，2026-12-13 |
| MLX90640 芯片 | 立创商城 | $23.12 ≈ ¥164 | 2026-12-13 |
| MLX90640 模块 | Seeed Grove | $45.90 ≈ ¥326 | 2026-12-13 |
| LD2410B | 淘宝 | ¥5.00 起；常见 ¥16.5–18.9 | 2026-12 评价 |
| Pi 4B 2GB / Pi 5 4GB | 淘宝/京东 | ¥300–400 / ¥500–650 | 区间估价，未逐店核价 |
| Pi Camera Module 3 | 淘宝/京东 | ¥60–90 | 区间估价 |

## 3. 推荐与备选

### 3.1 推荐：档 A（PAJ7620U2）

- **选型**：PAJ7620U2 模块（优先 DFRobot SEN0315 或微雪原版，克隆模块便宜但一致性差）。
- **接线**：VCC 3.3 V、GND、SDA/SCL 接 S3 的 I²C（建议 400 kHz），INT 接一个 GPIO；模块若带 5 V 稳压/电平转换，确认逻辑电平是 3.3 V。
- **交互**：识别到 `wave` → 触发 `tree_animate_once()`；同一手势 500 ms 防抖；连续两次 wave 可切换下一种动画。
- **增量 BOM**：

| 项 | 价格 |
|---|---|
| PAJ7620U2 模块 ×1（淘宝） | ¥24–30 |
| 4P 杜邦线/排线 | ¥2–3 |
| 红外透光窗（黑色亚克力边角料）或开孔 | ¥0–5 |
| 螺丝/双面胶/遮光泡棉 | ¥2–5 |
| **合计** | **¥28–43**（DFRobot 版本 ¥83–88） |

- **建议买 2 块**（¥50 左右）：克隆模块的 I²C 地址/中断行为偶有差异，留一块备件比等快递稳。

### 3.2 备选/升级：档 B（VL53L5CX）

- **选型**：VL53L5CX 模块（淘宝 ¥45–50 的“VL53L5X V2”小模块，或 SparkFun/ST 官方板）。优先带“盖片”的版本，方便固定在面板上。
- **接线**：I²C 3.3 V（先 400 kHz 跑通，再试 1 MHz）；INT 可选；注意模块的 XSHUT/固件启动时序。
- **交互**：8×8@15 Hz 读 64 区距离 → 取最近有效区的手部质心 (x,y) → 映射为旋转速度/目标角度；手离开 300 ms 后回 idle。延迟不够就切 4×4@60 Hz（分辨率降到 11.25°/区）。
- **增量 BOM**：

| 项 | 价格 |
|---|---|
| VL53L5CX 模块 ×1 | ¥45–160（淘宝模块 vs 官方板） |
| 4P 排线 | ¥3 |
| 红外窗/开孔 + 遮光筒 | ¥5–10 |
| 支架/双面胶 | ¥5 |
| **合计** | **¥58–178** |

- **工期**：驱动跑通 0.5–1 天（SparkFun 例程改 I²C 引脚），坐标映射/滤波/防误触 1–2 天，结构安装 0.5 天。

### 3.3 不推荐（本项目）

- **摄像头 + MediaPipe**：除非整机已经是 Pi；否则 12 天内要同时解决 Pi 采购、相机排线、libcamera、Python 环境、隐私与结构，风险远大于收益。
- **MLX90640**：玻璃挡住长波红外，必须开锗窗；价格/帧率/分辨率都不划算。
- **LD2410**：只能做“有人靠近唤醒”，不能做方向手势；可作为“有人靠近 → 树自动亮起”的廉价辅料（¥5），但不要指望它识别挥手。
- **纯红外反射阵列（3×3 ITR9608 等）**：¥10–20 的物料，但要自己画板、做遮光/标定，2–3 天起步，精度还不如 PAJ。

### 3.4 玻璃立方体里的安装位置与遮挡

1. **不要装在分光棱镜后面。** 棱镜面会把 LCD 画面和 IR 一起反射回传感器，APDS/PAJ 会看到“自己”，VL53L5CX 会出现近距离鬼影。传感器应放在**前下方 bezel**，独立开孔，视线朝外/朝上 15–30°。
2. **开孔 Ø6–8 mm，加黑色遮光筒（3–5 mm 长）**，避免 LCD 背光/FPC 的杂散光进入；遮光筒内壁做哑光黑。
3. **PAJ 的有效距离只有 5–15 cm**：安装高度要让手自然挥动的位置落在传感器前方 10 cm 左右（桌面站前方 10–15 cm、略高于台面）。
4. **VL53L5CX 的 45° 视场**：上仰约 15°，让 15–35 cm 的手部区域落在视场内；确认立方体边框/棱镜不在 <10 cm 的视场内。
5. **窗口材料**：优先直接开孔；要封闭就用**黑色 IR 透光亚克力**（850/940 nm 透过率较高），不要用普通透明玻璃/亚克力叠两层——两个表面各 4% 反射就足够让 ToF 近距偏移。
6. **避光**：不要正对窗户/射灯/卤素灯；PAJ 标称 <100 k lux 抑制，但直射阳光仍可能饱和。室内暖光/圣诞灯串一般没问题。
7. **共板**：I²C 与屏幕/FPC 保持 ≥10 mm，SDA/SCL 加 2.2–4.7 kΩ 上拉（很多模块已自带，确认不要并联过多）。

## 4. 风险与未知

| 风险 | 影响 | 缓解 |
|---|---|---|
| 12 天工期 + 快递 | 模块晚到就全盘延后 | 今天下单 2 块 PAJ；VL53L5CX 作为可选加购 |
| PAJ 克隆模块一致性 | 不识别/地址不对/中断抖动 | 买 DFRobot/微雪原版；到手先跑 I²C 扫描与例程 |
| 手挥得太远/太快 | 不触发或漏触发 | 面板丝印提示“10 cm 内挥手”；开 Fast 模式；加接近唤醒 |
| 玻璃/棱镜反射 | 误触发、ToF 近距鬼影 | 独立开孔 + 遮光筒；不要隔着棱镜；必要时做偏移标定 |
| 环境光/圣诞灯串 | APDS 误触发；PAJ 一般没事 | 优先 PAJ；窗口加深色滤光；软件做两次确认 |
| 连续跟踪的“拖影” | 15 Hz 看起来不够跟手 | 一阶低通/临界阻尼；只在 |dx|>阈值时更新；或 4×4@60 Hz |
| 摄像头方案的隐私/体积 | 礼物放在客厅，用户可能介意 | 不选摄像头；若选，加物理挡片与本地处理说明 |
| 价格波动 | 淘宝模块价差可达 2–3 倍 | 以 DFRobot/立创价为上限做预算，淘宝价为期望值 |

**未知（需要结构/硬件确认）**：
- 立方体内部是否还有 10×10×5 mm 的安装空间、前下方 bezel 是否可开孔；
- S3 板上是否有空闲 I²C 与 GPIO（屏幕/IMU/SD 已占用哪些引脚）；
- 玻璃是普通玻璃还是亚克力（影响 IR 窗方案与 ToF 鬼影）；
- 用户期望的“挥手”距离（10 cm 还是 30 cm）——这直接决定选 PAJ 还是 VL53L5CX。

## 5. 来源

1. Broadcom, *APDS-9960 Digital RGB, Ambient Light, Proximity and Gesture Sensor* — https://www.broadcom.com/products/optical-sensors/integrated-ambient-light-and-proximity-sensors/apds-9960（访问 2026-12-13）
2. GlobalSpec, *APDS-9960 技术规格（Operation Distance 100 mm）* — https://datasheets.globalspec.com/ds/broadcom/apds-9960/12ee053c-0c2a-4472-84af-cc8fa3efc075（访问 2026-12-13）
3. Espressif, *esp-iot-solution / APDS9960 组件* — https://github.com/espressif/esp-iot-solution/blob/master/components/sensors/gesture/apds9960/README.md（访问 2026-12-13）
4. Waveshare, *PAJ7620U2 Gesture Sensor Wiki* — https://www.waveshare.com/wiki/PAJ7620U2_Gesture_Sensor（访问 2026-12-13）
5. DFRobot, *DFRobot_PAJ7620U2 README（0–15 cm，实测 20 cm，ESP32 兼容）* — https://github.com/DFRobot/DFRobot_PAJ7620U2（访问 2026-12-13）
6. DFRobot, *Gravity: PAJ7620U2 手势识别传感器（¥79）* — https://www.dfrobot.com.cn/goods-2677.html（访问 2026-12-13）
7. PixArt, *PAJ7620U2 Datasheet v1.5（手势速度 60–600/1200°/s）* — https://files.seeedstudio.com/wiki/Grove_Gesture_V_1.0/res/PAJ7620U2_DS_v1.5_05012022_Confidential.pdf（访问 2026-12-13）
8. STMicroelectronics, *VL53L5CX 产品页* — https://www.st.com/en/imaging-and-photonics-solutions/vl53l5cx.html（访问 2026-12-13）
9. STMicroelectronics, *VL53L5CX 技术规格（45°×45°，63° 对角，I²C 1 MHz，60 Hz）* — https://my.avnet.com/wcm/connect/a5ad69ec-c6df-4d4d-9e78-5d04529e2485/stmicroelectronics-vl53l5cx-brochure.pdf（访问 2026-12-13）
10. SparkFun, *SparkFun VL53L5CX Arduino Library README（盖板玻璃 crosstalk >60 cm）* — https://github.com/sparkfun/SparkFun_VL53L5CX_Arduino_Library（访问 2026-12-13）
11. esp-cpp, *espp VL53L5CX 组件（ESP32，1 MHz I²C）* — https://github.com/esp-cpp/espp/blob/main/components/vl53l/include/vl53l5cx.hpp（访问 2026-12-13）
12. STMicroelectronics, *CNN2D-ST-HandPosture-model（基于 8×8 ToF 的手势姿态模型）* — https://huggingface.co/STMicroelectronics/CNN2D-ST-HandPosture-model（访问 2026-12-13）
13. Melexis / LCSC, *MLX90640 32×24 热阵列价格* — https://www.lcsc.com/product-detail/C488251.html（访问 2026-12-13）
14. Seeed Studio, *Grove - Thermal Imaging Camera / IR Array MLX90640（$45.90）* — https://files.seeedstudio.com/Bazaar/product_pdf/114020141.pdf（访问 2026-12-13）
15. Pulsar Vision, *Can I use a thermal imager to see through glass?（玻璃不透 8–14 μm）* — https://pulsarvision.com/faq/thermal-vision/can-i-use-a-thermal-imager-to-see-through-glass/（访问 2026-12-13）
16. 海凌科, *HLK-LD2410C 24 GHz 人体存在感应模组说明书* — https://r0.hlktech.com/download/HLK-LD2410C-24G/1/HLK%20LD2410C%e7%94%9f%e5%91%bd%e5%ad%98%e5%9c%a8%e6%84%9f%e5%ba%94%e6%a8%a1%e7%bb%84%e8%af%b4%e6%98%8e%e4%b9%a6V1.09.pdf（访问 2026-12-13）
17. GestureBot, *MediaPipe on Raspberry Pi 5 性能（14.6 FPS / 68.5 ms / CPU 111%）* — https://github.com/mvipin/gesturebot（访问 2026-12-13）
18. MDPI, *MediaPipe 在 Raspberry Pi 4B 的实时性能（12–15 FPS，约 65 ms/帧）* — https://www.mdpi.com/2227-9709/13/2/27（访问 2026-12-13）
19. 立创商城, *VL53L5CX 芯片价格（¥96.43）* — https://so.szlcsc.com/global.html?k=VL53L5CXV0GC/1（访问 2026-12-13）
20. RS 中国, *VL53L5CX-SATEL 官方 breakout（¥230.59）* — https://www.rsonline.cn/web/p/sensor-development-tools/2300106（访问 2026-12-13）
21. 淘宝, *PAJ7620U2 手势模块列表价（¥24.2 起）* — https://www.taobao.com/list/product/u2%E6%8E%A5%E5%8F%A3.htm（访问 2026-12-13；页面标注 2025-08 更新）
22. 淘宝, *HLK-LD2410B 人体存在雷达（¥5.00 起）* — https://www.taobao.com/list/item/bWlFNVRZd01FZ2hBV3JLV04yTnF4Zz09.htm（访问 2026-12-13）
23. peng-zhihui, *HoloCubic README（ESP32-PICO-D4、240×240、25.4 mm 棱镜约 ¥80、整板 BOM <¥50）* — https://github.com/peng-zhihui/HoloCubic（访问 2026-12-13）
