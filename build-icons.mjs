// Generates the PWA / home-screen icons with no external dependencies.
// Draws the app's location-marker motif (white ring + green dot on navy) so the
// installed icon matches the in-map selection marker. Run: node build-icons.mjs
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";

const crcTable = (() => {
  const table = [];
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buffer) {
  let c = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) c = crcTable[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const typeBuffer = Buffer.from(type, "latin1");
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])));
  return Buffer.concat([length, typeBuffer, data, crc]);
}

function encodePng(size, rgba) {
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;  // bit depth
  ihdr[9] = 6;  // RGBA
  const stride = size * 4 + 1;
  const raw = Buffer.alloc(stride * size);
  for (let y = 0; y < size; y += 1) {
    raw[y * stride] = 0; // no filter
    rgba.copy(raw, y * stride + 1, y * size * 4, (y + 1) * size * 4);
  }
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([signature, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", Buffer.alloc(0))]);
}

function render(size) {
  const buffer = Buffer.alloc(size * size * 4);
  const cx = size / 2, cy = size / 2;
  const ringRadius = size * 0.30, stroke = size * 0.05, dotRadius = size * 0.085;
  const navy = [15, 23, 42], white = [244, 247, 250], green = [39, 174, 96];
  const samples = 3;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let r = 0, g = 0, b = 0;
      for (let sy = 0; sy < samples; sy += 1) {
        for (let sx = 0; sx < samples; sx += 1) {
          const px = x + (sx + 0.5) / samples;
          const py = y + (sy + 0.5) / samples;
          const distance = Math.hypot(px - cx, py - cy);
          let color = navy;
          if (Math.abs(distance - ringRadius) <= stroke / 2) color = white;
          if (distance <= dotRadius) color = green;
          r += color[0]; g += color[1]; b += color[2];
        }
      }
      const n = samples * samples;
      const i = (y * size + x) * 4;
      buffer[i] = Math.round(r / n);
      buffer[i + 1] = Math.round(g / n);
      buffer[i + 2] = Math.round(b / n);
      buffer[i + 3] = 255;
    }
  }
  return buffer;
}

mkdirSync("icons", { recursive: true });
for (const size of [192, 512]) {
  writeFileSync(`icons/icon-${size}.png`, encodePng(size, render(size)));
}
writeFileSync("icons/apple-touch-icon.png", encodePng(180, render(180)));
console.log("Wrote icons/icon-192.png, icons/icon-512.png, icons/apple-touch-icon.png");
