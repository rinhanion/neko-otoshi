// PWA 用のアイコン(PNG)を依存なしで作る。夜の部屋の色に、オレンジの猫の顔
// 使い方: node scripts/make-icons.mjs
import { writeFileSync } from 'node:fs'
import { deflateSync } from 'node:zlib'

const BG = [0x34, 0x40, 0x6b]
const CAT = [0xff, 0x9a, 0x3c]
const EYE = [0x2a, 0x22, 0x33]
const NOSE = [0xff, 0x8f, 0xa3]

// 512 を基準にした形(マスカブル用に中央 60% に収める)
const inTri = (px, py, [a, b, c]) => {
  const s = (p, q, r) => (p[0] - r[0]) * (q[1] - r[1]) - (q[0] - r[0]) * (p[1] - r[1])
  const p = [px, py]
  const d1 = s(p, a, b)
  const d2 = s(p, b, c)
  const d3 = s(p, c, a)
  return !((d1 < 0 || d2 < 0 || d3 < 0) && (d1 > 0 || d2 > 0 || d3 > 0))
}
const inEllipse = (px, py, cx, cy, rx, ry) => ((px - cx) / rx) ** 2 + ((py - cy) / ry) ** 2 <= 1

function colorAt(x, y) {
  if (inEllipse(x, y, 206, 270, 16, 26) || inEllipse(x, y, 306, 270, 16, 26)) return EYE
  if (inTri(x, y, [[244, 312], [268, 312], [256, 326]])) return NOSE
  if (
    inEllipse(x, y, 256, 290, 130, 112) ||
    inTri(x, y, [[140, 240], [160, 120], [230, 190]]) ||
    inTri(x, y, [[372, 240], [352, 120], [282, 190]])
  )
    return CAT
  return BG
}

function crc32(buf) {
  let c = ~0
  for (const b of buf) {
    c ^= b
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1))
  }
  return ~c >>> 0
}

function chunk(type, data) {
  const len = Buffer.alloc(4)
  len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}

function png(size) {
  const scale = size / 512
  const raw = Buffer.alloc((size * 3 + 1) * size)
  for (let y = 0; y < size; y++) {
    const row = y * (size * 3 + 1)
    for (let x = 0; x < size; x++) {
      // 端をなめらかにするため、1 ピクセルを 4 点で見て混ぜる
      const sum = [0, 0, 0]
      for (const [ox, oy] of [[0.25, 0.25], [0.75, 0.25], [0.25, 0.75], [0.75, 0.75]]) {
        const c = colorAt((x + ox) / scale, (y + oy) / scale)
        for (let i = 0; i < 3; i++) sum[i] += c[i] / 4
      }
      for (let i = 0; i < 3; i++) raw[row + 1 + x * 3 + i] = Math.round(sum[i])
    }
  }
  const ihdr = Buffer.alloc(13)
  ihdr.writeUInt32BE(size, 0)
  ihdr.writeUInt32BE(size, 4)
  ihdr[8] = 8 // bit depth
  ihdr[9] = 2 // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0)),
  ])
}

for (const [name, size] of [
  ['icon-192.png', 192],
  ['icon-512.png', 512],
  ['apple-touch-icon.png', 180],
]) {
  writeFileSync(new URL(`../public/${name}`, import.meta.url), png(size))
  console.log(`public/${name}`)
}
