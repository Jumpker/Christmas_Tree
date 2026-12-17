# 采购与成本基线：12 天做出 HoloCubic 级伪全息圣诞树

> 调研日期 **2026-12-13（周日）**，交付日 **2026-12-25（周五）**，实剩 **12 天**。
> 价格单位 CNY，均来自公开商品页/搜索快照，**未下单核验库存**；标价含促销时点，实际以结算页为准。
> 结构：① 结论 ② 可下单 BOM ③ 交期与风险红黄绿 ④ 替代件 ⑤ 来源。

## ① 结论先行

1. **12 天可行，但只有一条路：模块化（开发板 + 成品屏 + 现成棱镜 + 3D 打印壳）。** 任何"自己画板 + 贴片 + 定制光学件"的路线在 12 天内没有返工余量，直接判红。
2. **硬截止 12-17（周四）**：所有件必须到手。12-13 周日下单 → 卖家 12-14 发货 → 顺丰 12-15/16 到；12-17 未齐即启动降级，否则装配+调试+烤机时间不够。
3. **两档成本差 2–3 倍**：ESP32-S3 档全包 **¥130–260**；Pi Zero 2 W 档 **¥330–620**，且 Pi 的**官方价根本买不到**（官方渠道排到 2027-03，现货是 ¥275 的溢价货）。
4. **唯一"买错就废"的件是分光棱镜**：必须是「分光棱镜 / 半透半反 50:50 / 立方体」，买成「直角棱镜」就是一块照妖镜，光透不过去。
5. **手势建议 PAJ7620U2（¥12–25 裸模块）**，I2C、9 种手势、资料最全；VL53L5CX 单价 ¥100–190 且交期不稳，留给"有余量再说"。

## ② 可下单 BOM 草表

### A 档 · HoloCubic 级（ESP32-S3 + 1.54"）

| # | 件 | 型号/规格（搜索词） | 数量 | 单价 | 小计 | 平台 |
|---|---|---|---|---|---|---|
| A1 | 主控 | ESP32-S3 开发板 N16R8（16MB Flash/8MB PSRAM） | 1 | 25–45 | 25–45 | 淘宝 |
| A2 | 屏 | 1.54" 240×240 IPS，ST7789，SPI 10PIN | 1 | 8–20 | 8–20 | 淘宝/1688 |
| A3 | 棱镜 | **分光棱镜 25.4×25.4×25.4mm，50:50** | 1 | 30–60 | 30–60 | 淘宝 |
| A4 | 外壳 | SLA 光敏树脂 3D 打印（同城优先） | 1 套 | 40–80 | 40–80 | 淘宝同城 |
| A5 | 电源 | USB-C 5V/3A 适配器 + 1m 线 | 1 | 10–25 | 10–25 | 淘宝/iCEasy |
| A6 | 连接 | 杜邦线 20cm 母母 ×20、2.54 排针、FFC 0.5mm 10P 转接 | 1 批 | 5–10 | 5–10 | 淘宝 |
| A7 | 结构 | M2×6/8 螺丝、铜柱、φ6×2 磁铁 ×4 | 1 批 | 8–15 | 8–15 | 淘宝 |
| — | — | **合计（不含手势）** | — | — | **¥126–255** | — |

> 参考锚点：HoloCubic 原作者称整板器件 BOM「50 元以内」，棱镜「80 元左右」（[README](https://github.com/peng-zhihui/HoloCubic)）；社区"赛博鱼缸"料单 ESP32-C3 ¥16 + 1.54" 屏 ¥20 + 棱镜 ¥30 + 线材 ¥20 = **¥86**（[什么值得买](https://post.smzdm.com/p/a5r0p7mk/)）。A 档落在两者之间是合理的。

### B 档 · Pi 级（Pi Zero 2 W + 更大屏）

| # | 件 | 型号/规格 | 数量 | 单价 | 小计 | 平台 |
|---|---|---|---|---|---|---|
| B1 | 主控 | Raspberry Pi Zero 2 W（512MB） | 1 | 150–280 | 150–280 | 淘宝现货（溢价） |
| B2 | 存储 | microSD 32GB A1 | 1 | 20–30 | 20–30 | 淘宝/京东 |
| B3 | 屏 | 2.4" 240×320 IPS，ST7789，SPI | 1 | 10–25 | 10–25 | 淘宝 |
| B4 | 棱镜 | 分光棱镜 30×30×30mm，50:50 | 1 | 60–120 | 60–120 | 淘宝/1688 |
| B5 | 外壳 | SLA 打印（更大体积，耗材更多） | 1 套 | 50–100 | 50–100 | 淘宝同城 |
| B6 | 电源 | USB-C 5V/3A + micro-USB 转接 | 1 | 15–30 | 15–30 | 淘宝 |
| B7 | 转接 | micro-HDMI 转 HDMI 母 / 或 SPI 直连排线 | 1 | 10–20 | 10–20 | 淘宝 |
| B8 | 结构 | 螺丝、铜柱、磁铁 | 1 批 | 8–15 | 8–15 | 淘宝 |
| — | — | **合计（不含手势）** | — | — | **¥323–620** | — |

### 手势增量（两档通用，按需叠加）

| 方案 | 单价 | 增量说明 | 建议 |
|---|---|---|---|
| PAJ7620U2 裸模块（I2C） | 12–25 | 9 种手势，Arduino/ESP32 库成熟 | **首选** |
| APDS-9960 模块（I2C） | 10–20 | 4 向 + 接近，库稍旧，抗光弱 | 备选 |
| VL53L5CX（8×8 ToF） | 100–190 | 8×8 深度矩阵，能做"隔空划动" | 不推荐（贵+交期） |
| 线材/支架 | 5 | 杜邦线 + 打印支架 | 必配 |

> DFRobot 的 Gravity PAJ7620U2 成品模块 ¥79（[dfrobot](https://www.dfrobot.com.cn/goods-2677.html)），Seeed Grove 版约 ¥10.6（[okaychip](https://cn.okaychip.com/product/category/development-boards-kits-programmers-294/evaluation-boards-expansion-boards-daughter-cards-303.html)）——**贵的是转接板和包装，不是芯片**，所以买裸模块。

## ③ 交期与风险红黄绿

### 12 天日历（可执行版）

| 日期 | 动作 | 失败后果 |
|---|---|---|
| 12-13 日 | **全部下单**（顺丰/京东，优先深圳、东莞、华强北发货） | 整体后移 2 天，直接判红 |
| 12-14 一 | 卖家发货；同城 3D 打印排单 | — |
| 12-15/16 | 主件到货；**当天点亮屏幕**（先验证最容易坏的件） | 换货窗口只剩 1 天 |
| 12-16/17 | 3D 打印件到；试装、修配 | 手工改壳，吃掉动画时间 |
| 12-17 四 | **硬截止：全部件到手** | 启动 ④ 降级顺序 |
| 12-18–20 | 装配、光路对 45°、调焦/调亮度 | — |
| 12-20–22 | 动画 + 固件 + 联网（若做） | 砍功能保交付 |
| 12-22–23 | **24h 连续烤机**（电源/发热/死机） | 无烤机直接送人 = 赌博 |
| 12-24 四 | 清洁、包装 | — |
| 12-25 五 | 交付 | — |

### 红黄绿

| 件 | 灯 | 依据 | 应对 |
|---|---|---|---|
| ESP32-S3 模组/开发板 | 🟢 | 立创 ESP32-S3-WROOM-1-N4 现货 2144 片，**最快 4 小时发货**，1+ ¥26.04（[立创](https://item.szlcsc.com/3198295.html)） | 可直接立创下单，次日达 |
| 1.54" 240×240 屏 | 🟢 | 淘宝 ¥7.5 起、1688 ¥13、多家现货（[jdzj](http://m.jdzj.com/tftxingyejp/1-20506801.html)） | 买 2 片做备件（+¥10） |
| 2.4" 240×320 屏 | 🟢 | 淘宝 ¥8–16、艾蓝 ¥25–28 | 同上 |
| 分光棱镜 25.4mm | 🟡 | 淘宝 ¥39–60 有货，但**品质参差**（镀膜均匀性、内部气泡） | 只买标明「50:50 分光/半透半反/立方」的；买 2 个比价 |
| 3D 打印壳（同城） | 🟡 | 同城 SLA 2–4 天；1688 代工「承诺 5 天发货」 | 优先同城，宁可贵 ¥20 |
| 3D 打印壳（外地） | 🟡 | 3–5 天发货 + 2 天快递 | 12-13 必须下单 |
| 定制亚克力切割 | 🟡 | 激光切割 2mm 起 ¥55–110/版，工期约 5 天 | 只做"平板 + 卡槽"，不做 UV 印刷 |
| Pi Zero 2 W | 🔴 | 淘宝现货 **¥275**（溢价 ~2×）；官方 DigiKey ¥148.86 但**缺货至 2027-03**；e络盟 ¥109.69「制造商标准货期 70 周」；Mouser ¥124、2.7 万片在途（[DigiKey](https://punchouttest.digikey.cn/zh/products/detail/raspberry-pi/SC0721/24627135)、[e络盟](https://www.element14.cn/raspberry-pi/rpi-zero-w-v2/raspberry-pi-kit-64bit-arm-cortex/dp/3838499)） | 只走溢价现货；否则整档降为 A 档 |
| 自绘 PCB + SMT | 🔴 | 嘉立创样板 5 片 ¥30–50、12h/48h 加急可发（[jlc](https://www.jlc.com/portal/server_guide_4104.html)），但**贴片+调试+改版 ≥10 天** | 12 天内不做首版；直接用开发板 |
| 定制镀膜/定制尺寸棱镜 | 🔴 | 打样 7–15 天，且要开模费 | 只买标准品 |
| 全贴合定制屏 / 定制 FPC | 🔴 | 需开模/打样，≥15 天 | 用标准 SPI 模块 |
| 金属 CNC / 注塑外壳 | 🔴 | 打样 7–10 天 + 后处理 | SLA 树脂喷漆替代 |

### 「12 天内不可能」清单（明确放弃）

- 自绘 PCB 首版 + SMT 贴片（含一次返工）。
- 按官方价（¥110–150）买到 Pi Zero 2 W。
- 定制分光膜系 / 非标尺寸立方棱镜。
- 全贴合屏、定制 FPC、任何需要开模的结构件。
- 金属 CNC、注塑、压铸。

## ④ 替代件与降级顺序

按"效果损失从小到大"排，**前一项失败才动下一项**：

1. **棱镜**：25.4mm 立方 50:50 → 30mm 立方（画面更大，壳要改）→ 分光片（plate）¥70 + 3D 打印 45° 支架 → 亚克力半透板（亮度损失大，仅应急）。
2. **主控**：ESP32-S3 N16R8 → ESP32-S3 SuperMini（¥13–20，引脚少但够驱动 SPI 屏）→ ESP32-C3 SuperMini（¥16，无 PSRAM，动画帧率降级）→ 现成 ESP32-S3 屏一体开发板（¥60，省接线但体积大）。
3. **屏**：1.54" 240×240 → 2.0" 240×320（需更大棱镜）→ 1.28" 240×240 圆屏（可视区浪费，不推荐）。
4. **手势**：PAJ7620 → APDS-9960 → **直接砍掉**，改用手机网页/物理按键控制（0 成本，0 风险）。
5. **外壳**：同城 SLA → 外地 SLA → FDM PLA（纹路明显，需打磨）→ 亚克力板 + 铜柱（工业风，最稳）。
6. **电源**：USB-C 5V/3A 适配器 → 任意 5V/2A 手机充电器 + A-to-C 线（屏+ESP32 峰值 <1A，够用）。

**降级决策点**：12-17 晚。若棱镜未到 → 立刻改分光片方案；若主控未到 → 本地电子市场（华强北/中关村）自提。

## ⑤ 来源

全部访问日期 **2026-12-13**。

| # | 用途 | 链接 |
|---|---|---|
| 1 | HoloCubic 原项目（棱镜 25.4mm ≈¥80、整板 BOM <¥50） | https://github.com/peng-zhihui/HoloCubic |
| 2 | HoloCubic 装配说明（含件清单） | https://deepwiki.com/peng-zhihui/HoloCubic/5.2-assembly-instructions |
| 3 | 赛博鱼缸料单 ¥86（ESP32-C3/1.54"/棱镜/线材） | https://post.smzdm.com/p/a5r0p7mk/ |
| 4 | 分光棱镜 25.4mm 淘宝在售 ¥39–60 | https://www.taobao.com/chanpin/7a750081c143fca80155cda81b6dc4d13bc55d27390a9bd0b4e8bf5e1dfdea04.html |
| 5 | ESP32-S3-WROOM-1-N4 立创现货 ¥26.04 | https://item.szlcsc.com/3198295.html |
| 6 | 1.54" 240×240 ST7789 SPI ¥20 | http://m.jdzj.com/tftxingyejp/1-20506801.html |
| 7 | 1.54" 触摸模组（对照价，勿买）¥79.9 | https://spotpear.cn/shop/Raspberry-Pi-ESP32-Pico-Arduino-STM32-1.54inch-Touch-LCD-ST7789S-CST816D/1.54inch-Touch-LCD-Module.html |
| 8 | 2.4" 240×320 TFT ¥8–16 | https://www.taobao.com/list/product/10%E5%AF%B8lcd%E5%B1%8F.htm |
| 9 | PAJ7620U2 Gravity 模块 ¥79 | https://www.dfrobot.com.cn/goods-2677.html |
| 10 | PAJ7620 Grove 模块 ≈¥10.6 | https://cn.okaychip.com/product/category/development-boards-kits-programmers-294/evaluation-boards-expansion-boards-daughter-cards-303.html |
| 11 | VL53L5CX 评估板 ¥187–316 | https://www.digikey.cn/zh/products/filter/%e8%af%84%e4%bc%b0%e6%9d%bf/795 |
| 12 | Pi Zero 2 W 官方 ¥148.86、缺货至 2027-03 | https://punchouttest.digikey.cn/zh/products/detail/raspberry-pi/SC0721/24627135 |
| 13 | Pi Zero 2 W e络盟 ¥109.69、货期 70 周 | https://www.element14.cn/raspberry-pi/rpi-zero-w-v2/raspberry-pi-kit-64bit-arm-cortex/dp/3838499 |
| 14 | Pi Zero 2 W 淘宝溢价 ¥275 | https://www.taobao.com/list/item/T2pxb3BoOUU5THRqbm9VRHdBbkdMUT09.htm |
| 15 | 嘉立创 PCB 交期（12h/48h 加急） | https://www.jlc.com/portal/server_guide_4104.html |
| 16 | PCB 打样价格 ¥30–50/5 片 | https://www.jc-pcba.com/InfoDetial/6416.html |
| 17 | SLA 3D 打印代工「5 天发货」 | https://detail.1688.com/offer/861728307855.html |
| 18 | 亚克力激光切割报价/工期 | https://www.xiaohongshu.com/discovery/item/685a0df80000001c037281 |
| 19 | USB-C 5V/3A 适配器 ¥4 自营现货 | https://www.iceasy.com/supply/detail/1646437120695037954 |
| 20 | 30mm K9 立方分束器 ¥66（10 件起） | https://www.alibaba.com/suppliersubdomainalibabacom/product-detail/Custom-High-Quality-K9-Optical-Glass_60779073502.html |

---

**下单备注**
- 快递：全部选顺丰（深圳→华东 1–2 天）；12 月为双十二后高峰，通达系会慢 1–2 天，别赌。
- 屏、棱镜各买 **2 件**：合计 +¥40–80，换掉"坏一片等一周"的风险，是这 12 天里性价比最高的一笔保险。
- 卖家发货地优先级：深圳 > 东莞 > 广州 > 苏州 > 其它；「预售/7 天发货」一律不买。
