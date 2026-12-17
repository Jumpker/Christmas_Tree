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

export function brightnessStats(png, box) {
  const { width, height, pixels } = png;
  const x0 = Math.max(0, Math.floor((box?.x0 ?? 0) * width));
  const x1 = Math.min(width, Math.ceil((box?.x1 ?? 1) * width));
  const y0 = Math.max(0, Math.floor((box?.y0 ?? 0) * height));
  const y1 = Math.min(height, Math.ceil((box?.y1 ?? 1) * height));
  let bright = 0, total = 0, sum = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const o = (y * width + x) * 4;
      const l = 0.2126 * pixels[o] + 0.7152 * pixels[o + 1] + 0.0722 * pixels[o + 2];
      sum += l;
      total++;
      if (l > 90) bright++;
    }
  }
  return { bright, total, brightRatio: total ? bright / total : 0, meanLuma: total ? sum / total : 0 };
}
