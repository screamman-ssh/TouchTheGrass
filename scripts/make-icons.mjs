// Generates the extension toolbar icons from the "tuft" pixel sprite (no dependencies).
// Usage: node scripts/make-icons.mjs
import { writeFileSync, readFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const src = readFileSync(new URL('../packages/grass-engine/src/sprite-data.ts', import.meta.url), 'utf8');
const UI = JSON.parse(src.match(/UI_SPRITES[^=]*= (.*);\n/)[1]);
const PAL = JSON.parse(src.match(/UI_PALETTE[^=]*= (\{[\s\S]*?\});\n/)[1]);
// icon art: tuft on a paper tile with a soil strip, cropped to the sprite's drawn rows
const grid = UI.tuft.slice(0, 12).map((r) => r);
grid.push('ssssssssssssssss'.replace(/s/g, (_, i) => (i % 3 ? 's' : 'S')));
const pal = { ...PAL, s: '#8a5a32', S: '#5a3a20', bg: '#fbf6dc' };

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 255] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size) {
  const gw = 16;
  const gh = grid.length;
  const scale = size / gw;
  const offY = Math.floor((size - gh * scale) / 2);
  const raw = Buffer.alloc((size * 4 + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const gx = Math.floor(x / scale);
      const gy = Math.floor((y - offY) / scale);
      const ch = gy >= 0 && gy < gh ? grid[gy][gx] : '.';
      const hex = ch && ch !== '.' ? pal[ch] : null;
      const i = y * (size * 4 + 1) + 1 + x * 4;
      if (hex) {
        const n = parseInt(hex.slice(1), 16);
        raw[i] = (n >> 16) & 255;
        raw[i + 1] = (n >> 8) & 255;
        raw[i + 2] = n & 255;
        raw[i + 3] = 255;
      }
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}
function greyHex(hex) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  const y = Math.round((0.3 * r + 0.59 * g + 0.11 * b) * 0.82);
  const h = y.toString(16).padStart(2, '0');
  return `#${h}${h}${h}`;
}

for (const size of [16, 32, 48, 96, 128]) {
  writeFileSync(new URL(`../apps/extension/public/icon/${size}.png`, import.meta.url), png(size));
}
writeFileSync(new URL('../apps/web/public/favicon.png', import.meta.url), png(32));

const colorPal = { ...pal };
for (const k of Object.keys(pal)) pal[k] = greyHex(colorPal[k]);
for (const size of [16, 32, 48, 96, 128]) {
  writeFileSync(new URL(`../apps/extension/public/icon/${size}-disabled.png`, import.meta.url), png(size));
}
Object.assign(pal, colorPal);
console.log('icons written');
