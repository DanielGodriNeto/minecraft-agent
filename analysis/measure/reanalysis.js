// Offline re-analysis of every paired A/B in logs/eval.jsonl. Run from repo root: node analysis/measure/reanalysis.js [--selftest]
// Pairing convention (as sparepick_paired.js): latest non-invalid row per (arm, slot); pair by shared slot; a pair needs equal difficulty.
// Experiments need >=12 shared valid slots, else skipped (listed). Output also written to analysis/measure/reanalysis.out.txt.
// Effect = banked rate(on) - banked rate(off), banked = deposited >= 1.
// Min detectable effect (80% power, two-sided alpha .05), paired binary: delta = (1.96+0.8416) * sqrt(pd/n), pd = (b+c)/n observed discordance
//   (variance of the paired difference under H0 is pd/n; normal approximation, ignores the smaller variance under the alternative so slightly conservative).
// Pairs needed to detect the observed effect at 80% power: n = 7.85 * pd / effect^2.
const { evalRows, fs, path } = require('./common')

// ---- statistics ----
const lf = [0]; for (let i = 1; i < 2000; i++) lf[i] = lf[i - 1] + Math.log(i)
const binomPmfHalf = (n, k) => Math.exp(lf[n] - lf[k] - lf[n - k] - n * Math.LN2)
function mcnemarExact(b, c) {
  const n = b + c; if (n === 0) return 1
  let p = 0; for (let k = 0; k <= Math.min(b, c); k++) p += binomPmfHalf(n, k)
  return Math.min(1, 2 * p)
}
const erf = x => { const t = 1 / (1 + 0.3275911 * Math.abs(x)); const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); return x >= 0 ? y : -y }
const normCdf = z => 0.5 * (1 + erf(z / Math.SQRT2))
function wilcoxon(d) { // normal approximation with average ranks, no tie correction (same as sparepick_paired.js)
  const nz = d.filter(x => x !== 0), n = nz.length
  if (n < 6) return NaN
  const s = nz.map(x => ({ a: Math.abs(x), sg: Math.sign(x) })).sort((p, q) => p.a - q.a)
  let i = 0; while (i < n) { let j = i; while (j + 1 < n && s[j + 1].a === s[i].a) j++; for (let k = i; k <= j; k++) s[k].rank = (i + j) / 2 + 1; i = j + 1 }
  const W = s.reduce((t, x) => t + (x.sg > 0 ? x.rank : 0), 0)
  return 2 * (1 - normCdf(Math.abs(W - n * (n + 1) / 4) / Math.sqrt(n * (n + 1) * (2 * n + 1) / 24)))
}
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
function bootCI(diffs, B = 2000, seed = 12345) { // diffs in {-1,0,1}; percentile CI of the mean
  const r = rng(seed), n = diffs.length, m = []
  for (let i = 0; i < B; i++) { let s = 0; for (let j = 0; j < n; j++) s += diffs[Math.floor(r() * n)]; m.push(s / n) }
  m.sort((a, b) => a - b); return [m[Math.floor(0.025 * B)], m[Math.ceil(0.975 * B) - 1]]
}
const median = a => { if (!a.length) return NaN; const s = [...a].sort((x, y) => x - y), h = s.length >> 1; return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2 }
function holm(ps) {
  const idx = ps.map((p, i) => [p, i]).sort((a, b) => a[0] - b[0]), out = new Array(ps.length); let run = 0
  idx.forEach(([p, i], k) => { run = Math.max(run, Math.min(1, (ps.length - k) * p)); out[i] = run })
  return out
}

// ---- experiments: [name, offArm, onArm, status]; status 'rejected' = declared rejected / left off in PLAN.md ----
const EXPS = [
  ['reserve', 'reserve=0', 'reserve=1', 'rejected'], ['shaft', 'shaft=0', 'shaft=1', 'adopted'], ['crowdflee', 'crowdflee=0', 'crowdflee=1', 'adopted'],
  ['procs3', 'procs=0', 'procs=3', 'other'],
  ['nightBundle', 'nightAscent=0,branchRelocate=0,goUpLoop=0', 'nightAscent=1,branchRelocate=1,goUpLoop=1', 'adopted'],
  ['localSurface', 'localSurface=0', 'localSurface=1', 'rejected'], ['pickFirst', 'pickFirst=0', 'pickFirst=1', 'rejected'],
  ['hazardGrace', 'hazardGrace=0', 'hazardGrace=1', 'other'], ['watchdog1', 'watchdog=0', 'watchdog=1', 'rejected'],
  ['watchdog3', 'watchdog=0', 'watchdog=3', 'rejected'], ['watchdog5', 'watchdog=0', 'watchdog=5', 'rejected'],
  ['recovery', 'recovery=0', 'recovery=1', 'rejected'], ['branchY-53', 'branchY=-58', 'branchY=-53', 'rejected'],
  ['drownCap', 'drownCap=0', 'drownCap=1', 'rejected'], ['stationAbove', 'stationAbove=0', 'stationAbove=1', 'rejected'],
  ['spawnEscape', 'spawnEscape=0', 'spawnEscape=1', 'rejected'], ['veinScan', 'veinScan=0', 'veinScan=1', 'rejected'],
  ['earlyBank', 'earlyBank=0', 'earlyBank=1', 'rejected'], ['spawnWalk', 'spawnWalk=0', 'spawnWalk=1', 'rejected'],
  ['pickReady', 'pickReady=0', 'pickReady=1', 'rejected'],
  ['gift:armor', 'gift=base', 'gift=armor', 'other'], ['gift:spare', 'gift=base', 'gift=spare', 'other'],
  ['gift:fortune2', 'gift=base', 'gift=fortune2', 'other'], ['gift:diamondpick', 'gift=base', 'gift=diamondpick', 'other'],
  ['earlySeal', 'earlySeal=0', 'earlySeal=1', 'rejected'], ['SPAREPICK', 'SPAREPICK=0', 'SPAREPICK=1', 'rejected'],
  ['NOTOOLFIX', 'NOTOOLFIX=0', 'NOTOOLFIX=1', 'other'],
]
const MIN_PAIRS = 12

function latestBy(rows) { // arm -> slot -> row, file order = chronological, last wins
  const by = {}; for (const r of rows) if (r.arm && !r.invalid) (by[r.arm] ??= {})[r.slot] = r
  return by
}
const firstBank = r => r.deposited >= 1 && r.deposits?.length ? Math.min(...r.deposits.map(d => d.minute)) : null

function analyse(offRows, onRows) {
  const slots = Object.keys(onRows).filter(s => offRows[s] && offRows[s].difficulty === onRows[s].difficulty)
  const n = slots.length, bk = r => r.deposited >= 1
  let b = 0, c = 0; const diffs = [], dDep = [], dDeath = [], dT = []
  for (const s of slots) {
    const off = offRows[s], on = onRows[s], x = (bk(on) ? 1 : 0) - (bk(off) ? 1 : 0)
    diffs.push(x); if (x > 0) b++; if (x < 0) c++
    dDep.push(on.deposited - off.deposited); dDeath.push((on.deaths || 0) - (off.deaths || 0))
    const [tOn, tOff] = [firstBank(on), firstBank(off)]; if (tOn != null && tOff != null) dT.push(tOn - tOff)
  }
  const eff = n ? diffs.reduce((a, d) => a + d, 0) / n : NaN, pd = n ? (b + c) / n : NaN
  const [lo, hi] = n ? bootCI(diffs) : [NaN, NaN]
  const mde = n ? (1.96 + 0.8416) * Math.sqrt(pd / n) : NaN
  return { n, b, c, p: mcnemarExact(b, c), eff, lo, hi, wDep: wilcoxon(dDep), wDeath: wilcoxon(dDeath),
    sumDep: [slots.reduce((a, s) => a + offRows[s].deposited, 0), slots.reduce((a, s) => a + onRows[s].deposited, 0)],
    dT: median(dT), nT: dT.length, mde, nReq: eff ? Math.ceil(7.85 * pd / (eff * eff)) : Infinity,
    verdict: hi < 0 ? 'harmful' : lo > 0 ? 'helpful' : 'inconclusive' }
}

function selftest() {
  const ok = (cond, msg) => { if (!cond) { console.error('FAIL ' + msg); process.exit(1) } }
  ok(Math.abs(mcnemarExact(8, 2) - 0.1094) <= 0.0005, 'mcnemar b=8 c=2 -> ' + mcnemarExact(8, 2))
  ok(mcnemarExact(5, 5) === 1 && mcnemarExact(0, 0) === 1, 'mcnemar b=c -> 1')
  ok(Math.abs(holm([0.01, 0.04, 0.03])[0] - 0.03) < 1e-12, 'holm')
  console.log('selftest ok')
}

const f = (x, d = 3) => Number.isFinite(x) ? x.toFixed(d) : 'n/a'
function main() {
  const by = latestBy(evalRows()), res = [], skipped = []
  for (const [name, off, on, status] of EXPS) {
    const a = analyse(by[off] ?? {}, by[on] ?? {})
    if (a.n < MIN_PAIRS) { skipped.push(`${name} (${off} vs ${on}): ${a.n} shared valid pairs${!by[off] || !by[on] ? ', an arm has no valid rows' : ''}`); continue }
    res.push({ name, status, ...a })
  }
  const hp = holm(res.map(r => r.p)); res.forEach((r, i) => { r.pHolm = hp[i] })
  const L = []
  L.push('| experiment | status | n | b(on only) | c(off only) | McNemar p | Holm p | d banked [95% boot CI] | verdict | MDE(80%) | pairs for obs. effect | Wilcoxon dia p | Wilcoxon deaths p | dia off/on | med dT first bank (n) |')
  L.push('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|')
  for (const r of res) L.push(`| ${r.name} | ${r.status} | ${r.n} | ${r.b} | ${r.c} | ${f(r.p)} | ${f(r.pHolm)} | ${f(r.eff * 100, 1)}pp [${f(r.lo * 100, 1)}, ${f(r.hi * 100, 1)}] | ${r.verdict} | ${f(r.mde * 100, 1)}pp | ${r.nReq === Infinity ? 'inf' : r.nReq} | ${f(r.wDep)} | ${f(r.wDeath)} | ${r.sumDep[0]}/${r.sumDep[1]} | ${f(r.dT, 1)} (${r.nT}) |`)
  L.push('', 'Skipped: ' + (skipped.length ? '' : 'none')); skipped.forEach(s => L.push('- ' + s))
  const cnt = v => res.filter(r => r.verdict === v).length
  L.push('', '## Conclusion', '', `${res.length} experiments analysed: ${cnt('inconclusive')} inconclusive, ${cnt('harmful')} harmful, ${cnt('helpful')} helpful (95% paired-bootstrap CI on banked-rate difference). Holm-significant (p<.05): ${res.filter(r => r.pHolm < 0.05).map(r => r.name).join(', ') || 'none'}. Median MDE across experiments: ${f(median(res.map(r => r.mde)) * 100, 1)}pp.`, '')
  const rej = res.filter(r => r.status === 'rejected')
  const inc = rej.filter(r => r.verdict === 'inconclusive').sort((a, b) => b.eff - a.eff)
  L.push(`Previously rejected/left-off switches: ${rej.length}; inconclusive ${inc.length}; harmful ${rej.filter(r => r.verdict === 'harmful').map(r => r.name).join(', ') || 'none'}; helpful ${rej.filter(r => r.verdict === 'helpful').map(r => r.name).join(', ') || 'none'}.`, '', 'Inconclusive rejected switches ranked by observed banked-rate effect (on - off); "pairs needed" = pairs to detect that effect at 80% power:', '')
  inc.forEach((r, i) => L.push(`${i + 1}. ${r.name}: ${f(r.eff * 100, 1)}pp [${f(r.lo * 100, 1)}, ${f(r.hi * 100, 1)}], n=${r.n}, b/c=${r.b}/${r.c}, dia ${r.sumDep[0]}->${r.sumDep[1]}, pairs needed ${r.nReq === Infinity ? 'inf (zero effect)' : r.nReq}${r.eff <= 0 ? ' (observed effect not positive: low priority)' : ''}`))
  const dia = rej.filter(r => r.wDep < 0.1 || r.wDeath < 0.1)
  L.push('', 'Rejected switches with a diamond-count or death signal (Wilcoxon p<0.1, uncorrected; banked rate alone shows little): ' + (dia.map(r => `${r.name} (dia ${r.sumDep[0]}->${r.sumDep[1]}, p=${f(r.wDep)}; deaths p=${f(r.wDeath)})`).join('; ') || 'none'))
  const out = L.join('\n') + '\n'
  console.log(out); fs.writeFileSync(path.join(__dirname, 'reanalysis.out.txt'), out)
}

process.argv.includes('--selftest') ? selftest() : main()
