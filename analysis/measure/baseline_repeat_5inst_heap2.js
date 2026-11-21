// Baseline repeat: control run (commit 4af07cc, FORCE_INSTANCES run, heap 2) vs arm A (commit 3a4a1d3, heap 6, 1 instance) on dev slots 100-123, normal difficulty.
// Pairs only slots with a valid row in both. node baseline_repeat_5inst_heap2.js [log]
const fs = require('fs')
const path = require('path')
const log = process.argv[2] || path.join(__dirname, '..', '..', 'logs', 'eval.jsonl')
const rows = fs.readFileSync(log, 'utf8').split('\n').map(l => { const i = l.indexOf('{"slot"'); try { return i < 0 ? null : JSON.parse(l.slice(i)) } catch { return null } }).filter(Boolean)
const inDev = r => r.slot >= 100 && r.slot <= 123 && r.difficulty === 'normal' && r.reason && !r.invalid
const armA = new Map(rows.filter(r => inDev(r) && !r.arm && r.commit === '3a4a1d3').map(r => [r.slot, r]))
const ctrl = new Map(rows.filter(r => inDev(r) && !r.arm && r.commit === '4af07cc').map(r => [r.slot, r]))
const slots = [...armA.keys()].filter(s => ctrl.has(s)).sort((a, b) => a - b)
const binom = (n, k) => { let p = 0, c = 1; for (let i = 0; i <= n; i++) { if (i > 0) c = c * (n - i + 1) / i; if (i <= k) p += c } return p / 2 ** n }
const mcnemar = (b, c) => { const n = b + c; return n ? Math.min(1, 2 * binom(n, Math.min(b, c))) : 1 }
const mean = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : NaN
const summary = (list) => {
  const hours = list.reduce((h, r) => h + r.minutes / 60, 0)
  const succ = list.filter(r => r.deposited >= 1).length
  const tps = list.map(r => r.tickRate?.mean).filter(x => Number.isFinite(x))
  const tpsMin = list.map(r => r.tickRate?.min).filter(x => Number.isFinite(x))
  return {
    n: list.length,
    success: `${succ}/${list.length} = ${(100 * succ / list.length).toFixed(1)}%`,
    diamondsPerRun: mean(list.map(r => r.deposited)).toFixed(2),
    diamondsPerHour: (list.reduce((n, r) => n + r.deposited, 0) / hours).toFixed(2),
    deathsPerHour: (list.reduce((n, r) => n + r.deaths, 0) / hours).toFixed(2),
    stuck: `${(100 * list.filter(r => r.reason === 'stuck').length / list.length).toFixed(1)}%`,
    tickMean: `${mean(tps).toFixed(1)} (per-run mean)`,
    tickMin: Math.min(...tpsMin).toFixed(1),
    envs: [...new Set(list.map(r => JSON.stringify(r.env ?? {})))].join(' | '),
  }
}
const a = slots.map(s => armA.get(s))
const c = slots.map(s => ctrl.get(s))
let onlyA = 0, onlyC = 0, discordant = 0
slots.forEach((s, i) => { const x = a[i].deposited >= 1, y = c[i].deposited >= 1; if (x !== y) discordant++; if (x && !y) onlyA++; if (!x && y) onlyC++ })
const agree = slots.length ? 1 - discordant / slots.length : NaN
console.log(`pairs: ${slots.length} (slots ${slots.join(',')})`)
console.log(`armA (3a4a1d3, heap 6, 1 inst): ${JSON.stringify(summary(a))}`)
console.log(`ctrl (4af07cc, heap 2, FORCE 4->2 inst): ${JSON.stringify(summary(c))}`)
console.log(`success McNemar: A-only ${onlyA}, ctrl-only ${onlyC}, discordant ${discordant}/${slots.length} (agreement ${(100 * agree).toFixed(1)}%), p=${mcnemar(onlyA, onlyC).toFixed(3)}`)
console.log(`ctrl rows by instance: ${JSON.stringify([...ctrl.values()].reduce((m, r) => (m[r.instance] = (m[r.instance] || 0) + 1, m), {}))}`)
console.log(`slots missing in ctrl (vs armA): ${JSON.stringify([...armA.keys()].filter(s => !ctrl.has(s)))}`)
