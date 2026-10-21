// Paired comparison of eval arms against a control arm. node ab_arms.js <control-arm> <log>...   (rows: lines containing {"slot":...})
const fs = require('fs')
const [control, ...logs] = process.argv.slice(2)
const rows = logs.flatMap(f => fs.readFileSync(f, 'utf8').split('\n').map(l => { const i = l.indexOf('{"slot"'); try { return i < 0 ? null : JSON.parse(l.slice(i)) } catch { return null } }).filter(Boolean))
const by = {}
for (const r of rows) if (r.arm && !r.invalid) (by[r.arm] ??= new Map()).set(r.slot, r)
const binom = (n, k) => { let p = 0, c = 1; for (let i = 0; i <= n; i++) { if (i > 0) c = c * (n - i + 1) / i; if (i <= k) p += c } return p / 2 ** n }
const mcnemar = (b, c) => { const n = b + c; return n ? Math.min(1, 2 * binom(n, Math.min(b, c))) : 1 }
const boot = (d, B = 4000) => { const m = []; for (let i = 0; i < B; i++) { let s = 0; for (let j = 0; j < d.length; j++) s += d[Math.floor(Math.random() * d.length)]; m.push(s / d.length) } m.sort((a, b) => a - b); return [m[Math.floor(B * 0.025)], m[Math.floor(B * 0.975)]] }
const mean = a => a.reduce((x, y) => x + y, 0) / a.length
const ctl = by[control]
console.log(`control ${control}: ${ctl.size} valid runs, mean dep ${mean([...ctl.values()].map(r => r.deposited)).toFixed(2)}, any dep ${[...ctl.values()].filter(r => r.deposited > 0).length}`)
for (const [arm, m] of Object.entries(by)) {
  if (arm === control) continue
  const slots = [...m.keys()].filter(s => ctl.has(s))
  const dep = slots.map(s => m.get(s).deposited - ctl.get(s).deposited)
  const dth = slots.map(s => m.get(s).deaths - ctl.get(s).deaths)
  const any = s => (m.get(s).deposited > 0) - (ctl.get(s).deposited > 0)
  const b = slots.filter(s => any(s) > 0).length, c = slots.filter(s => any(s) < 0).length
  const stuck = slots.filter(s => m.get(s).reason === 'stuck').length - slots.filter(s => ctl.get(s).reason === 'stuck').length
  const [lo, hi] = boot(dep), pos = dep.filter(x => x > 0).length, neg = dep.filter(x => x < 0).length
  console.log(`${arm}: ${slots.length} pairs | dep ${mean(dep) >= 0 ? '+' : ''}${mean(dep).toFixed(2)} [${lo.toFixed(2)}, ${hi.toFixed(2)}] sign p=${mcnemar(pos, neg).toFixed(3)} | any-dep +${b}/-${c} p=${mcnemar(b, c).toFixed(3)} | deaths ${mean(dth) >= 0 ? '+' : ''}${mean(dth).toFixed(2)} | stuck ${stuck >= 0 ? '+' : ''}${stuck}`)
}
