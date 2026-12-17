# -*- coding: utf-8 -*-
"""生成 B-200 全息树支架的裁切布局图与侧视剖面图（Pillow，无需外部依赖）

2026-12-17 更新：结构板 1mm；半透镜 200×80（含手机壳余量）；底板/挡条 82 宽。
"""
import os
from PIL import Image, ImageDraw, ImageFont

OUT = os.path.dirname(os.path.abspath(__file__))
FONT = "C:/Windows/Fonts/msyh.ttc"
def f(sz, bold=False):
    try:
        return ImageFont.truetype(FONT, sz)
    except Exception:
        return ImageFont.load_default()

BLUE   = (74, 144, 226)
BLUEF  = (74, 144, 226, 40)
GRAY   = (120, 120, 120)
DARK   = (40, 40, 40)
RED    = (220, 60, 60)
GREEN  = (40, 150, 90)
WHITE  = (255, 255, 255)

# ---------------- 图 1：30×25cm 板裁切布局 ----------------
S = 6
OX, OY = 60, 60
CANVAS = (OX + 300 * S + 60, OY + 250 * S + 150)
img = Image.new("RGB", CANVAS, WHITE)
d = ImageDraw.Draw(img, "RGBA")

def mx(x): return OX + x * S
def my(y): return OY + y * S

# 板材
d.rectangle([mx(0), my(0), mx(300), my(250)], outline=GRAY, width=3, fill=(245, 248, 252))
d.text((mx(0) + 10, my(0) - 50), "亚克力板 300 × 250 mm（板厚 1 mm，你手上这块）", font=f(30), fill=DARK)
d.text((mx(0) + 10, my(250) + 18), "注：分光片 200×80 mm 不在此板裁切——它是购买的亚克力半透镜（含手机壳余量）", font=f(26), fill=RED)

def part(x0, y0, x1, y1, name, size, col=BLUE):
    d.rectangle([mx(x0), my(y0), mx(x1), my(y1)], outline=col, width=3, fill=(col[0], col[1], col[2], 30))
    d.text((mx(x0) + 8, my(y0) + 8), name, font=f(26, True), fill=col)
    d.text((mx(x0) + 8, my(y0) + 44), size, font=f(22), fill=GRAY)

# 底板 160×82
part(10, 8, 170, 90, "底板", "160 × 82 ×1")
# 挡条 82×10
d.rectangle([mx(180), my(8), mx(262), my(18)], outline=BLUE, width=3, fill=(BLUE[0], BLUE[1], BLUE[2], 30))
d.line([mx(200), my(40), mx(200), my(20)], fill=GRAY, width=1)
d.text((mx(180), my(38)), "挡条 82×10×1", font=f(24), fill=BLUE)
# 余料加强筋（可选）
d.rectangle([mx(180), my(48), mx(292), my(58)], outline=GRAY, width=2, fill=(200, 200, 200, 40))
d.text((mx(180), my(62)), "余料：加强筋 160×10（可选，另一条长边裁）", font=f(20), fill=GRAY)
# 两块三角侧板 141×141
tri1 = [(10, 105), (151, 105), (151, 246)]
tri2 = [(155, 105), (296, 105), (296, 246)]
for pts, name in [(tri1, "左三角侧板"), (tri2, "右三角侧板")]:
    d.polygon([(mx(x), my(y)) for x, y in pts], outline=BLUE, width=3, fill=(BLUE[0], BLUE[1], BLUE[2], 30))
    d.text((mx(pts[0][0]) + 34, my(pts[1][1]) + 26), name, font=f(26, True), fill=BLUE)
    d.text((mx(pts[0][0]) + 34, my(pts[1][1]) + 62), "141 × 141 ×1", font=f(22), fill=GRAY)

# 尺寸标注
def dim_h(x0, x1, y, label):
    d.line([mx(x0), my(y), mx(x1), my(y)], fill=DARK, width=2)
    d.line([mx(x0), my(y) - 8, mx(x0), my(y) + 8], fill=DARK, width=2)
    d.line([mx(x1), my(y) - 8, mx(x1), my(y) + 8], fill=DARK, width=2)
    d.text((mx((x0 + x1) / 2) - 40, my(y) - 34), label, font=f(24), fill=DARK)

dim_h(0, 300, 255, "300")
d.text((mx(300) + 6, my(125)), "250", font=f(24), fill=DARK)
d.line([mx(300) + 14, my(0), mx(300) + 14, my(250)], fill=DARK, width=2)
d.line([mx(300) + 6, my(0), mx(300) + 22, my(0)], fill=DARK, width=2)
d.line([mx(300) + 6, my(250), mx(300) + 22, my(250)], fill=DARK, width=2)
img.save(os.path.join(OUT, "cut-layout.png"))

# ---------------- 图 2：侧视剖面 ----------------
S2 = 7
OX2, OY2 = 240, 1150   # 底面 z=0 的屏幕位置（y 轴向下）
CANVAS2 = (OX2 + 165 * S2 + 420, OY2 + 130)
img2 = Image.new("RGB", CANVAS2, WHITE)
d2 = ImageDraw.Draw(img2, "RGBA")

def sx(y): return OX2 + y * S2
def sz(z): return OY2 - z * S2

# 桌面
d2.line([sx(-20), sz(0), sx(165), sz(0)], fill=DARK, width=4)
d2.text((sx(-18), sz(0) + 14), "桌面", font=f(22), fill=GRAY)

# 底板 1mm
d2.rectangle([sx(0), sz(1), sx(160), sz(0)], outline=GRAY, width=3, fill=(230, 236, 244, 255))
d2.text((sx(6), sz(3) - 14), "亚克力底板 160×82×1（1mm）", font=f(22), fill=DARK)

# 手机 8.2mm + 壳 2.5mm = 10.7mm（屏幕朝上）
d2.rectangle([sx(0), sz(11.2), sx(157), sz(1)], outline=(50, 50, 60), width=3, fill=(60, 60, 70, 255))
d2.rectangle([sx(3), sz(11.2), sx(154), sz(10.6)], fill=(120, 220, 170, 255))
d2.text((sx(20), sz(7.5)), "小米 14 + 壳（屏幕朝上，约 11mm）", font=f(22), fill=WHITE)
d2.text((sx(105), sz(13.5)), "屏幕 147.3×66.2", font=f(20), fill=GREEN)

# 分光片 45°：从 (0,1) 到 (141,142)，长 200
d2.polygon([(sx(y), sz(z)) for y, z in [(0, 1), (141, 142), (141, 143.8), (0, 2.8)]],
           outline=(70, 160, 220), fill=(70, 160, 220, 60))
d2.text((sx(60), sz(88)), "分光片 45°", font=f(26, True), fill=(30, 110, 180))
d2.text((sx(60), sz(80)), "200×80，半透镜（已下单）", font=f(22), fill=(30, 110, 180))

# 悬浮树像平面（虚拟像）
d2.line([sx(0), sz(1), sx(0), sz(148)], fill=GREEN, width=3)
for zz in range(3, 148, 10):
    d2.line([sx(-1.5), sz(zz), sx(1.5), sz(zz)], fill=GREEN, width=2)
d2.text((sx(4), sz(154)), "悬浮树像平面（虚拟像，高≈14.7cm）", font=f(22), fill=GREEN)

# 观察者
d2.ellipse([sx(-38), sz(119), sx(-24), sz(105)], outline=DARK, width=3)
d2.text((sx(-58), sz(93)), "眼睛", font=f(22), fill=DARK)
d2.line([sx(-30), sz(112), sx(62), sz(11.2)], fill=(150, 150, 150), width=1)

# 尺寸
def dim_v(x, z0, z1, label):
    d2.line([sx(x), sz(z0), sx(x), sz(z1)], fill=DARK, width=2)
    d2.line([sx(x) - 8, sz(z0), sx(x) + 8, sz(z0)], fill=DARK, width=2)
    d2.line([sx(x) - 8, sz(z1), sx(x) + 8, sz(z1)], fill=DARK, width=2)
    d2.text((sx(x) + 12, sz((z0 + z1) / 2) - 12), label, font=f(24), fill=DARK)

dim_v(150, 0, 147, "147（像高）")
dim_v(157, 0, 1, "1")
d2.text((sx(158), sz(1) - 10), "底板", font=f(20), fill=DARK)

d2.line([sx(0), sz(-8), sx(160), sz(-8)], fill=DARK, width=2)
d2.line([sx(0), sz(-8) - 8, sx(0), sz(-8) + 8], fill=DARK, width=2)
d2.line([sx(160), sz(-8) - 8, sx(160), sz(-8) + 8], fill=DARK, width=2)
d2.text((sx(60), sz(-8) + 12), "160（底板深）", font=f(24), fill=DARK)

img2.save(os.path.join(OUT, "section.png"))
print("SAVED", os.path.join(OUT, "cut-layout.png"), os.path.join(OUT, "section.png"))
