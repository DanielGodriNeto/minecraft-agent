// Paired A/B: arm A (baseline, no arm, commit 3a4a1d3) vs arm B (ARM=noToolFix=1) on dev slots 100-123, normal difficulty.
// Pairs only slots that have a valid row in both arms. node ab_nofix_dev100_123.js [log]
const fs = require('fs')
const path = require('path')
const log = process.argv[2] || path.join(__dirname, '..', '..', 'logs', 'eval.jsonl')
const rows = fs.readFileSync(log, 'utf8').split('\n').map(l => { const i = l.indexOf('{"slot"'); try { return i < 0 ? null : JSON.parse(l.slice(i)) } catch { return null } }).filter(Boolean)
const inDev = r => r.slot >= 100 && r.slot <= 123 && r.difficulty === 'normal' && r.reason && !r.invalid
const armA = new Map(rows.filter(r => inDev(r) && !r.arm && r.commit === '3a4a1d3').map(r => [r.slot, r]))
const armB = new Map(rows.filter(r => inDev(r) && r.arm === 'noToolFix=1').map(r => [r.slot, r]))
const slots = [...armA.keys()].filter(s => armB.has(s)).sort((a, b) => a - b)
const binom = (n, k) => { let p = 0, c = 1; for (let i = 0; i <= n; i++) { if (i > 0) c = c * (n - i + 1) / i; if (i <= k) p += c } return p / 2 ** n }
const mcnemar = (b, c) => { const n = b + c; return n ? Math.min(1, 2 * binom(n, Math.min(b, c))) : 1 }
const summary = (list) => {
  const hours = list.reduce((h, r) => h + r.minutes / 60, 0)
  const succ = list.filter(r => r.deposited >= 1).length
  return {
    n: list.length,
    success: `${succ}/${list.length} = ${(100 * succ / list.length).toFixed(1)}%`,
    diamondsPerHour: (list.reduce((n, r) => n + r.deposited, 0) / hours).toFixed(2),
    deathsPerHour: (list.reduce((n, r) => n + r.deaths, 0) / hours).toFixed(2),
    stuck: `${(100 * list.filter(r => r.reason === 'stuck').length / list.length).toFixed(1)}%`,
  }
}
const a = slots.map(s => armA.get(s))
const b = slots.map(s => armB.get(s))
let onlyA = 0, onlyB = 0
slots.forEach((s, i) => { const x = a[i].deposited >= 1, y = b[i].deposited >= 1; if (x && !y) onlyA++; if (!x && y) onlyB++ })
console.log(`pairs: ${slots.length} (slots ${slots.join(',')})`)
console.log(`armA (3a4a1d3): ${JSON.stringify(summary(a))}`)
console.log(`armB (noToolFix=1): ${JSON.stringify(summary(b))}`)
console.log(`success McNemar: A-only ${onlyA}, B-only ${onlyB}, p=${mcnemar(onlyA, onlyB).toFixed(3)}`)
console.log(`armB all valid rows (incl. unpaired): ${JSON.stringify(summary([...armB.values()]))}`)
