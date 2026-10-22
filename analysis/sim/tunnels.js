// Offline tunnel model on the real world's diamonds (no server). Parallel 1x2 tunnels along x at height y (cells y, y+1), one every `spacing` blocks in z,
// across the oracle box. A diamond counts as found when it touches a dug cell by a face. Reports found per 100 dug blocks and per tunnel set.
// node tunnels.js [firstSlot=100] [lastSlot=159]
const { aroundSpot } = require('../measure/oracle.js')
const slots = require('../../bot/slots.json')
const R = 32
const [first = 100, last = 159] = process.argv.slice(2).map(Number)

function run(diamonds, spot, y, spacing) {
  const lines = new Set()
  for (let z = spot.z - R; z <= spot.z + R; z += spacing) lines.add(z)
  const dug = (2 * R + 1) * lines.size * 2
  const found = diamonds.filter(d => [...lines].some(z => {
    const dz = Math.abs(d.z - z)
    return (dz === 0 && (d.y === y - 1 || d.y === y + 2)) || (dz === 1 && (d.y === y || d.y === y + 1)) || (dz === 0 && (d.y === y || d.y === y + 1))
  })).length
  return { found, dug }
}

const sets = slots.filter(s => s.id >= first && s.id <= last).map(s => ({ s, d: aroundSpot(s.x, s.z, R, -64, -44) }))
const table = {}
for (const y of [-54, -56, -57, -58, -59, -60])
  for (const spacing of [2, 3, 4, 6]) {
    const r = sets.map(({ s, d }) => run(d, s, y, spacing))
    const found = r.reduce((a, x) => a + x.found, 0), dug = r.reduce((a, x) => a + x.dug, 0)
    table[`y${y} sp${spacing}`] = { foundPerSet: +(found / r.length).toFixed(2), per100Dug: +(100 * found / dug).toFixed(2) }
  }
console.table(table)
