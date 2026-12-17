// 纯 Node PNG 解码（8-bit、非隔行，支持 RGB/RGBA/Gray），用于测试截图断言。
import zlib from 'node:zlib';

export function decodePng(buffer) {
  if (buffer.length < 8 || buffer.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG');
  let pos = 8;
  let width = 0, height = 0, bitDepth = 0, colorType = 0, interlace = 0;
  const idat = [];
  while (pos + 8 <= buffer.length) {
    const len = buffer.readUInt32BE(pos);
    const type = buffer.toString('ascii', pos + 4, pos + 8);
    const data = buffer.subarray(pos + 8, pos + 8 + len);
    pos += 12 + len;
    if (type === 'IHDR') {
      width = data.readUInt32BE(0);
      height = data.readUInt32BE(4);
      bitDepth = data[8];
      colorType = data[9];
      interlace = data[12];
    } else if (type === 'IDAT') {
      idat.push(data);
    } else if (type === 'IEND') {
      break;
    }
  }
  if (bitDepth !== 8) throw new Error(`unsupported PNG bit depth: ${bitDepth}`);
  if (interlace !== 0) throw new Error('interlaced PNG not supported');
  const channels = { 0: 1, 2: 3, 4: 2, 6: 4 }[colorType];
  if (!channels) throw new Error(`unsupported PNG color type: ${colorType}`);
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * channels;
  const pixels = Buffer.alloc(width * height * 4);
  let prev = Buffer.alloc(stride);
  let offset = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[offset++];
    const line = Buffer.from(raw.subarray(offset, offset + stride));
    offset += stride;
    for (let x = 0; x < stride; x++) {
      const a = x >= channels ? line[x - channels] : 0;
      const b = prev[x];
      const c = x >= channels ? prev[x - channels] : 0;
      let add = 0;
      if (filter === 1) add = a;
      else if (filter === 2) add = b;
      else if (filter === 3) add = (a + b) >> 1;
      else if (filter === 4) {
        const p = a + b - c;
        const pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        add = pa <= pb && pa <= pc ? a : pb <= pc ? b : c;
      } else if (filter !== 0) {
        throw new Error(`unsupported PNG filter: ${filter}`);
      }
      line[x] = (line[x] + add) & 0xff;
    }
    for (let x = 0; x < width; x++) {
      const o = (y * width + x) * 4;
      const s = x * channels;
      if (channels === 1) {
        pixels[o] = pixels[o + 1] = pixels[o + 2] = line[s];
        pixels[o + 3] = 255;
      } else if (channels === 2) {
        pixels[o] = pixels[o + 1] = pixels[o + 2] = line[s];
        pixels[o + 3] = line[s + 1];
      } else if (channels === 3) {
        pixels[o] = line[s];
        pixels[o + 1] = line[s + 1];
        pixels[o + 2] = line[s + 2];
        pixels[o + 3] = 255;
      } else {
        pixels[o] = line[s];
        pixels[o + 1] = line[s + 1];
        pixels[o + 2] = line[s + 2];
        pixels[o + 3] = line[s + 3];
      }
    }
    prev = line;
  }
  return { width, height, pixels };
}

function lumaAt(pixels, o) {
  return 0.2126 * pixels[o] + 0.7152 * pixels[o + 1] + 0.0722 * pixels[o + 2];
}

function boxBounds(png, box) {
  const { width, height } = png;
  return {
    x0: Math.max(0, Math.floor((box?.x0 ?? 0) * width)),
    x1: Math.min(width, Math.ceil((box?.x1 ?? 1) * width)),
    y0: Math.max(0, Math.floor((box?.y0 ?? 0) * height)),
    y1: Math.min(height, Math.ceil((box?.y1 ?? 1) * height)),
  };
}

// 遍历矩形区域内的像素（x, y, luma, width, height），各统计函数共用
function eachPixel(png, box, visit) {
  const { width, height, pixels } = png;
  const { x0, x1, y0, y1 } = boxBounds(png, box);
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      visit(x, y, lumaAt(pixels, (y * width + x) * 4), width, height);
    }
  }
}

export function brightnessStats(png, box) {
  let bright = 0, total = 0, sum = 0;
  eachPixel(png, box, (x, y, l) => {
    sum += l;
    total++;
    if (l > 90) bright++;
  });
  return { bright, total, brightRatio: total ? bright / total : 0, meanLuma: total ? sum / total : 0 };
}

// 亮度加权质心（归一化 0..1），用于判断画面上下翻转
export function brightCentroid(png, box, threshold = 45) {
  let sum = 0, sumY = 0, sumX = 0;
  eachPixel(png, box, (x, y, l, width, height) => {
    if (l <= threshold) return;
    const w = l - threshold;
    sum += w; sumX += w * (x / width); sumY += w * (y / height);
  });
  return { x: sum ? sumX / sum : 0, y: sum ? sumY / sum : 0, mass: sum };
}

// 归一化逐行亮度剖面（0..1），用于验证翻转前后画面关于水平轴对称
export function verticalProfile(png, box) {
  const { y0, y1 } = boxBounds(png, box);
  const rows = new Array(y1 - y0).fill(0);
  eachPixel(png, box, (x, y, l) => { rows[y - y0] += l; });
  const max = Math.max(...rows, 1e-6);
  return rows.map((v) => v / max);
}

export function pearson(a, b) {
  const n = Math.min(a.length, b.length);
  let ma = 0, mb = 0;
  for (let i = 0; i < n; i++) { ma += a[i]; mb += b[i]; }
  ma /= n; mb /= n;
  let cov = 0, va = 0, vb = 0;
  for (let i = 0; i < n; i++) {
    const da = a[i] - ma, db = b[i] - mb;
    cov += da * db; va += da * da; vb += db * db;
  }
  return cov / Math.sqrt((va || 1e-9) * (vb || 1e-9));
}

// 两帧亮度差异：像素平均绝对亮度差（0..1）
export function frameDiff(a, b, box) {
  if (a.width !== b.width || a.height !== b.height) throw new Error('size mismatch');
  const { width, pixels } = a;
  const { x0, x1, y0, y1 } = boxBounds(a, box);
  let sum = 0, total = 0, changed = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const o = (y * width + x) * 4;
      const d = Math.abs(lumaAt(pixels, o) - lumaAt(b.pixels, o));
      sum += d; total++;
      if (d > 30) changed++;
    }
  }
  return { mean: total ? sum / total / 255 : 0, changedRatio: total ? changed / total : 0 };
}
