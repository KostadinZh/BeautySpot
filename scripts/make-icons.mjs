import { deflateSync } from "node:zlib";
import { writeFile } from "node:fs/promises";

function crc32(buf) {
  let c = 0xffffffff;
  for (const byte of buf) {
    c ^= byte;
    for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const name = Buffer.from(type),
    size = Buffer.alloc(4),
    crc = Buffer.alloc(4);
  size.writeUInt32BE(data.length);
  crc.writeUInt32BE(crc32(Buffer.concat([name, data])));
  return Buffer.concat([size, name, data, crc]);
}
function png(size) {
  const pixels = Buffer.alloc((size * 4 + 1) * size);
  // Match the four curved petals in favicon.svg and the navigation mark.
  const segments = [];
  const curves = [
    [
      [16, 15],
      [9, 12],
      [9, 5],
      [16, 3],
    ],
    [
      [16, 3],
      [23, 5],
      [23, 12],
      [16, 15],
    ],
  ];
  for (let turn = 0; turn < 4; turn++) {
    const rotate = ([x, y]) => {
      for (let i = 0; i < turn; i++) [x, y] = [32 - y, x];
      return [4.5 + x * 0.72, 4.5 + y * 0.72];
    };
    for (const [a, b, c, d] of curves) {
      let previous = rotate(a);
      for (let i = 1; i <= 16; i++) {
        const t = i / 16,
          u = 1 - t;
        const next = rotate(
          [0, 1].map(
            (axis) =>
              u ** 3 * a[axis] +
              3 * u ** 2 * t * b[axis] +
              3 * u * t ** 2 * c[axis] +
              t ** 3 * d[axis],
          ),
        );
        segments.push([previous, next]);
        previous = next;
      }
    }
  }
  const clamp = (n) => Math.max(0, Math.min(1, n));
  for (let y = 0; y < size; y++)
    for (let x = 0; x < size; x++) {
      const px = ((x + 0.5) / size) * 32,
        py = ((y + 0.5) / size) * 32;
      const corner = Math.hypot(
        Math.max(8 - px, 0, px - 24),
        Math.max(8 - py, 0, py - 24),
      );
      const alpha = clamp(((8 - corner) * size) / 32 + 0.5);
      let distance = Infinity;
      for (const [[ax, ay], [bx, by]] of segments) {
        const dx = bx - ax,
          dy = by - ay;
        const t = clamp(
          ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy),
        );
        distance = Math.min(
          distance,
          Math.hypot(px - ax - t * dx, py - ay - t * dy),
        );
      }
      const stroke = clamp((((1.65 * 0.72) / 2 - distance) * size) / 32 + 0.5);
      const background = [32, 78, 63],
        foreground = [243, 197, 169];
      const color = background.map((v, i) =>
        Math.round(v + (foreground[i] - v) * stroke),
      );
      pixels.set(
        [...color, Math.round(255 * alpha)],
        y * (size * 4 + 1) + 1 + x * 4,
      );
    }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(size, 0);
  header.writeUInt32BE(size, 4);
  header[8] = 8;
  header[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(pixels)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
const small = png(192),
  large = png(512),
  icoPng = png(32);
await writeFile("public/icon-192.png", small);
await writeFile("public/icon-512.png", large);
const ico = Buffer.alloc(22);
ico.writeUInt16LE(1, 2);
ico.writeUInt16LE(1, 4);
ico[6] = 32;
ico[7] = 32;
ico.writeUInt16LE(1, 10);
ico.writeUInt16LE(32, 12);
ico.writeUInt32LE(icoPng.length, 14);
ico.writeUInt32LE(22, 18);
await writeFile("public/favicon.ico", Buffer.concat([ico, icoPng]));
