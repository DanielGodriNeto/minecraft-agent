// Paired scenario comparison. node scenario_arms.js <control-arm> <log>...   (rows with a "scenario" field, paired by slot)
// Metrics: minedPer100 = mined / oracle * 100 (s1/s4), firstMs and bankMs (no event = censored at the run length, so slower or missing is worse),
// banked = reached the chest. Holm-adjusted sign-test p across the arms of each metric.
const fs = require('fs')
const [control, ...logs] = process.argv.slice(2)
const rows = logs.flatMap(f => fs.readFileSync(f, 'utf8').split('\n').map(l => { const i = l.indexOf('{"slot"'); try { return i < 0 ? null : JSON.parse(l.slice(i)) } catch { return null } }).filter(Boolean))
  .filter(r => r.scenario && r.arm && !r.invalid)
const cap = r => r.minutes * 60000
const METRICS = {
  minedPer100: r => (r.oracle ? (r.mined / r.oracle) * 100 : undefined),
  firstSec: r => (r.firstDiamondMs ?? cap(r)) / 1000,
  bankSec: r => (r.bankMs ?? cap(r)) / 1000,
  banked: r => (r.deposited > 0 ? 1 : 0),
  deaths: r => r.deaths,
}
const by = {}
for (const r of rows) (by[r.arm] ??= new Map()).set(r.slot, r)
const mean = a => a.reduce((x, y) => x + y, 0) / a.length
const boot = (d, B = 4000) => { const m = []; for (let i = 0; i < B; i++) { let s = 0; for (let j = 0; j < d.length; j++) s += d[Math.floor(Math.random() * d.length)]; m.push(s / d.length) } m.sort((a, b) => a - b); return [m[Math.floor(B * 0.025)], m[Math.floor(B * 0.975)]] }
const binom = (n, k) => { let p = 0, c = 1; for (let i = 0; i <= n; i++) { if (i > 0) c = c * (n - i + 1) / i; if (i <= k) p += c } return p / 2 ** n }
const sign = d => { const pos = d.filter(x => x > 0).length, neg = d.filter(x => x < 0).length, n = pos + neg; return n ? Math.min(1, 2 * binom(n, Math.min(pos, neg))) : 1 }
const holm = ps => { const o = ps.map((p, i) => [p, i]).sort((a, b) => a[0] - b[0]); const out = []; let run = 0; o.forEach(([p, i], k) => { run = Math.max(run, Math.min(1, p * (o.length - k))); out[i] = run }); return out }
const ctl = by[control]
if (!ctl) throw new Error(`no rows for control arm "${control}"`)
const arms = Object.keys(by).filter(a => a !== control)
console.log(`control ${control}: n=${ctl.size}, scenarios ${[...new Set([...ctl.values()].map(r => r.scenario))]}`)
for (const [name, f] of Object.entries(METRICS)) {
  const cv = [...ctl.values()].map(f).filter(v => v !== undefined)
  if (!cv.length) continue
  const stats = arms.map(arm => {
    const slots = [...by[arm].keys()].filter(s => ctl.has(s) && f(by[arm].get(s)) !== undefined && f(ctl.get(s)) !== undefined)
    const d = slots.map(s => f(by[arm].get(s)) - f(ctl.get(s)))
    return { arm, n: slots.length, d }
  }).filter(s => s.n)
  const adj = holm(stats.map(s => sign(s.d)))
  console.log(`${name}: control mean ${mean(cv).toFixed(2)}`)
  stats.forEach((s, i) => { const [lo, hi] = boot(s.d); console.log(`  ${s.arm}: ${s.n} pairs, diff ${mean(s.d).toFixed(2)} [${lo.toFixed(2)}, ${hi.toFixed(2)}] holm p=${adj[i].toFixed(3)}`) })
}
