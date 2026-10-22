// Oracle: diamond ore positions inside a box, read straight from the pristine world's region files (no server).
// node oracle.js <slotId> [radius=32] [y0=-64] [y1=-48]
const fs = require('node:fs')
const path = require('node:path')
const zlib = require('node:zlib')
const nbt = require(path.join(__dirname, '..', '..', 'bot', 'node_modules', 'prismarine-nbt'))

const REGION_DIR = path.join(__dirname, '..', '..', 'server', 'snapshots', 'diamonds-pristine', 'region')
const DIAMOND = /^minecraft:(deepslate_)?diamond_ore$/

const regionCache = new Map()
function regionFile(rx, rz) {
  const key = `${rx},${rz}`
  if (!regionCache.has(key)) {
    const file = path.join(REGION_DIR, `r.${rx}.${rz}.mca`)
    regionCache.set(key, fs.existsSync(file) ? fs.readFileSync(file) : null)
    if (regionCache.size > 4) regionCache.delete(regionCache.keys().next().value)
  }
  return regionCache.get(key)
}

function chunkNbt(cx, cz) {
  const buf = regionFile(cx >> 5, cz >> 5)
  if (!buf) return null
  const o = 4 * ((cx & 31) + (cz & 31) * 32)
  const sector = buf.readUIntBE(o, 3)
  if (!sector) return null
  const start = sector * 4096
  const len = buf.readUInt32BE(start)
  const data = buf.subarray(start + 5, start + 4 + len)
  const raw = buf[start + 4] === 2 ? zlib.inflateSync(data) : zlib.gunzipSync(data)
  return nbt.simplify(nbt.parseUncompressed(raw))
}

// Block-state indexes of a section; long entries never span two longs (1.16+).
function sectionIndexes(states) {
  const { palette, data } = states
  if (palette.length === 1) return () => 0
  const bits = Math.max(4, Math.ceil(Math.log2(palette.length)))
  const per = Math.floor(64 / bits)
  const mask = (1n << BigInt(bits)) - 1n
  const longs = Array.from(data, (v) => BigInt.asUintN(64, Array.isArray(v) ? (BigInt(v[0]) << 32n) | BigInt(v[1] >>> 0) : BigInt(v)))
  return (i) => Number((longs[Math.floor(i / per)] >> BigInt((i % per) * bits)) & mask)
}

function diamondsIn({ x0, x1, z0, z1, y0, y1 }) {
  const found = []
  for (let cx = x0 >> 4; cx <= x1 >> 4; cx++) {
    for (let cz = z0 >> 4; cz <= z1 >> 4; cz++) {
      const chunk = chunkNbt(cx, cz)
      if (!chunk) throw new Error(`chunk ${cx},${cz} not generated`)
      for (const sec of chunk.sections) {
        const base = sec.Y * 16
        if (base + 15 < y0 || base > y1 || !sec.block_states) continue
        const diamondIdx = new Set(sec.block_states.palette.flatMap((p, i) => (DIAMOND.test(p.Name) ? [i] : [])))
        if (!diamondIdx.size) continue
        const at = sectionIndexes(sec.block_states)
        for (let i = 0; i < 4096; i++) {
          if (!diamondIdx.has(at(i))) continue
          const x = cx * 16 + (i & 15), z = cz * 16 + ((i >> 4) & 15), y = base + (i >> 8)
          if (x >= x0 && x <= x1 && z >= z0 && z <= z1 && y >= y0 && y <= y1) found.push({ x, y, z })
        }
      }
    }
  }
  return found
}

// Diamonds around a scenario spot (x, z); box is +-radius horizontally, y0..y1 vertically.
const aroundSpot = (x, z, radius = 32, y0 = -64, y1 = -48) =>
  diamondsIn({ x0: x - radius, x1: x + radius, z0: z - radius, z1: z + radius, y0, y1 })

module.exports = { diamondsIn, aroundSpot }

if (require.main === module) {
  const slots = require('../../bot/slots.json')
  const [id, radius, y0, y1] = process.argv.slice(2).map(Number)
  const slot = slots.find((s) => s.id === id)
  if (!slot) throw new Error('usage: node oracle.js <slotId> [radius] [y0] [y1]')
  const d = aroundSpot(slot.x, slot.z, radius || 32, y0 ?? -64, y1 ?? -48)
  const byY = {}
  for (const b of d) byY[b.y] = (byY[b.y] || 0) + 1
  console.log(JSON.stringify({ slot: id, x: slot.x, z: slot.z, count: d.length, byY }))
}
