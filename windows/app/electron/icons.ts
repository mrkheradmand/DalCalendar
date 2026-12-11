import zlib from 'node:zlib';
import fs from 'node:fs';
import path from 'node:path';

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i]!;
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function encodeRgbaPng(width: number, height: number, rgba: Uint8Array): Buffer {
  const stride = width * 4 + 1;
  const raw = Buffer.alloc(stride * height);
  for (let y = 0; y < height; y++) {
    raw[y * stride] = 0;
    raw.set(rgba.subarray(y * width * 4, (y + 1) * width * 4), y * stride + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const compressed = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

export function renderDalCalendarIconPng(size: number): Buffer {
  const rgba = new Uint8Array(size * size * 4);
  const radius = size * 0.22;

  const setPixel = (x: number, y: number, r: number, g: number, b: number, a: number) => {
    const idx = (y * size + x) * 4;
    rgba[idx] = Math.round(r);
    rgba[idx + 1] = Math.round(g);
    rgba[idx + 2] = Math.round(b);
    rgba[idx + 3] = Math.round(a);
  };

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // Rounded rectangle SDF
      const cx = Math.abs(x + 0.5 - size / 2) - (size / 2 - radius);
      const cy = Math.abs(y + 0.5 - size / 2) - (size / 2 - radius);
      const dist = Math.hypot(Math.max(cx, 0), Math.max(cy, 0)) + Math.min(Math.max(cx, cy), 0) - radius;
      if (dist > 0.7) continue;

      const alpha = dist < -0.7 ? 255 : Math.max(0, Math.min(255, Math.round((0.7 - dist) / 1.4 * 255)));
      const ny = y / size;
      const nx = x / size;

      // Top cobalt/indigo calendar header band (top 30%)
      if (ny < 0.30) {
        const r = 10 + nx * 24;
        const g = 112 + ny * 40;
        const b = 245;
        setPixel(x, y, r, g, b, alpha);
      } else {
        // Crisp frosted white body with subtle cool tint
        const r = 244 - ny * 12;
        const g = 247 - ny * 10;
        const b = 253 - ny * 4;
        setPixel(x, y, r, g, b, alpha);
      }

      // Inner stylized "D / calendar dots" glyph
      const inGridX = nx >= 0.24 && nx <= 0.76;
      const inGridY = ny >= 0.42 && ny <= 0.80;
      if (inGridX && inGridY) {
        const gx = ((nx - 0.24) / 0.52) * 3;
        const gy = ((ny - 0.42) / 0.38) * 2;
        const cellX = gx - Math.floor(gx) - 0.5;
        const cellY = gy - Math.floor(gy) - 0.5;
        const col = Math.floor(gx);
        const row = Math.floor(gy);
        const dotDist = Math.hypot(cellX, cellY);
        if (dotDist < 0.28) {
          if (row === 0 && col === 1) {
            setPixel(x, y, 0, 122, 255, alpha); // Cobalt highlight
          } else if (row === 1 && col === 2) {
            setPixel(x, y, 245, 158, 11, alpha); // Amber task dot
          } else {
            setPixel(x, y, 42, 54, 78, alpha);
          }
        }
      }
    }
  }
  return encodeRgbaPng(size, size, rgba);
}

export function createIcoFromPngs(pngBuffers: Array<{ size: number; png: Buffer }>): Buffer {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(pngBuffers.length, 4);

  const entries: Buffer[] = [];
  let offset = 6 + pngBuffers.length * 16;
  for (const { size, png } of pngBuffers) {
    const entry = Buffer.alloc(16);
    entry[0] = size >= 256 ? 0 : size;
    entry[1] = size >= 256 ? 0 : size;
    entry[2] = 0;
    entry[3] = 0;
    entry.writeUInt16LE(1, 4);
    entry.writeUInt16LE(32, 6);
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    entries.push(entry);
    offset += png.length;
  }
  return Buffer.concat([header, ...entries, ...pngBuffers.map((p) => p.png)]);
}

export function ensureAppIcons(outDir: string): { trayPng: string; appIco: string; appPng: string } {
  fs.mkdirSync(outDir, { recursive: true });
  const trayPngPath = path.join(outDir, 'tray-icon.png');
  const appPngPath = path.join(outDir, 'icon.png');
  const appIcoPath = path.join(outDir, 'icon.ico');

  const png32 = renderDalCalendarIconPng(32);
  const png64 = renderDalCalendarIconPng(64);
  const png256 = renderDalCalendarIconPng(256);

  fs.writeFileSync(trayPngPath, png32);
  fs.writeFileSync(appPngPath, png256);
  fs.writeFileSync(
    appIcoPath,
    createIcoFromPngs([
      { size: 32, png: png32 },
      { size: 64, png: png64 },
      { size: 256, png: png256 },
    ]),
  );

  return { trayPng: trayPngPath, appIco: appIcoPath, appPng: appPngPath };
}
