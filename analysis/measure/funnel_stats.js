// Stats on funnel_runs.json (from funnel_extract.js): funnel, phase time, endings, sensitivity, correlations, slot ICC.
// node funnel_stats.js > funnel_stats.out.txt
const fs = require('fs'), path = require('path')
const all = JSON.parse(fs.readFileSync(path.join(__dirname, 'funnel_runs.json'), 'utf8'))
const MS = ['wood', 'stone', 'iron', 'deep', 'seen', 'mined', 'bank']
const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1)
const sd = a => { const m = mean(a); return Math.sqrt(a.reduce((x, y) => x + (y - m) ** 2, 0) / Math.max(1, a.length - 1)) }
const q = (a, p) => { const s = [...a].sort((x, y) => x - y); if (!s.length) return NaN; const i = (s.length - 1) * p, lo = Math.floor(i); return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (i - lo) }
const f = (x, d = 1) => Number.isFinite(x) ? x.toFixed(d) : 'n/a'
const pct = (a, b) => b ? (100 * a / b).toFixed(1) + '%' : 'n/a'
const Z = 1.96, ZB = 0.8416
const ranks = (a) => { const idx = a.map((v, i) => [v, i]).sort((x, y) => x[0] - y[0]); const r = new Array(a.length); for (let i = 0; i < idx.length;) { let j = i; while (j + 1 < idx.length && idx[j + 1][0] === idx[i][0]) j++; for (let k = i; k <= j; k++) r[idx[k][1]] = (i + j) / 2 + 1; i = j + 1 } return r }
const pearson = (x, y) => { const mx = mean(x), my = mean(y); let sxy = 0, sxx = 0, syy = 0; for (let i = 0; i < x.length; i++) { sxy += (x[i] - mx) * (y[i] - my); sxx += (x[i] - mx) ** 2; syy += (y[i] - my) ** 2 } return sxy / Math.sqrt(sxx * syy) }
const spearman = (x, y) => pearson(ranks(x), ranks(y))
// batch intended length: group by ts+instance+arm; 60 if any run in group lasted >= 59.5 min
const grp = {}; for (const r of all) (grp[`${r.t0}|${r.instance}|${r.arm}`] ??= []).push(r)
for (const g of Object.values(grp)) { const mx = Math.max(...g.map(r => r.minutes)); const b = mx > 85 ? 90 : mx > 45 ? 60 : mx > 20 ? 30 : 10; g.forEach(r => r.target = b) }
const ctrl = (r) => r.arm === null || /=0$/.test(r.arm) || r.arm === 'gift=none'
const ok = all.filter(r => !r.invalid)
const E60 = ok.filter(r => r.difficulty === 'easy' && !r.longrun && r.target === 60), E60c = E60.filter(ctrl)
const N30 = ok.filter(r => r.difficulty === 'normal' && r.longrun && r.target === 30), N30c = N30.filter(ctrl)
const L90 = ok.filter(r => r.difficulty === 'easy' && r.longrun && r.target === 90)
const reached = (r, k) => r.m[k] !== undefined
const dep = r => r.dep

function funnel(name, R) {
  console.log(`\n## FUNNEL ${name}: n=${R.length}`)
  console.log('| milestone | runs | % of spawned | % of previous | median min | IQR | SD min |')
  console.log('|---|---|---|---|---|---|---|')
  let prev = R.length
  for (const k of MS) {
    const x = R.filter(r => reached(r, k)), t = x.map(r => r.m[k])
    console.log(`| ${k} | ${x.length} | ${pct(x.length, R.length)} | ${pct(x.length, prev)} | ${f(q(t, .5))} | ${f(q(t, .25))}-${f(q(t, .75))} | ${f(sd(t))} |`)
    prev = x.length
  }
  const bk = R.filter(r => r.dep > 0)
  console.log(`eval deposited>=1: ${bk.length} (${pct(bk.length, R.length)}), mean dep ${f(mean(R.map(dep)), 2)}, SD ${f(sd(R.map(dep)), 2)}`)
  // non-monotone check: reached later milestone without earlier one (log-based proxies)
  const skip = MS.slice(1).map((k, i) => `${k}-without-${MS[i]}: ${R.filter(r => reached(r, k) && !reached(r, MS[i])).length}`).join(', ')
  console.log('order violations:', skip)
}
function endings(name, R) {
  console.log(`\n## ENDINGS + highest milestone ${name}`)
  const hi = r => MS.reduce((a, k, i) => reached(r, k) ? i + 1 : a, 0)
  const reasons = [...new Set(R.map(r => r.reason))]
  console.log('| highest milestone | n | ' + reasons.join(' | ') + ' | banked(eval) |'); console.log('|---|---|' + reasons.map(() => '---').join('|') + '|---|')
  for (let h = 0; h <= 7; h++) { const x = R.filter(r => hi(r) === h); if (x.length) console.log(`| ${h === 0 ? 'none' : MS[h - 1]} | ${x.length} | ` + reasons.map(rs => x.filter(r => r.reason === rs).length).join(' | ') + ` | ${x.filter(r => r.dep > 0).length} |`) }
  console.log('end reasons:', reasons.map(rs => `${rs} ${R.filter(r => r.reason === rs).length} (${pct(R.filter(r => r.reason === rs).length, R.length)})`).join(', '))
}
function phaseTime(name, R) {
  console.log(`\n## TIME PER PHASE (minutes, mean over runs that spent time in the phase) ${name}`)
  const names = ['0 spawn->wood', '1 wood->stone pick', '2 stone->iron pick', '3 iron->y<=-50', '4 deep, no diamond seen', '5 seen, none mined', '6 mined, not yet banked', '7 after first bank']
  const tot = {}; const per = names.map(() => ({}))
  for (const r of R) for (const [p, sk] of Object.entries(r.ph)) for (const [s, v] of Object.entries(sk)) { per[p][s] = (per[p][s] ?? 0) + v / 60; tot[s] = (tot[s] ?? 0) + v / 60 }
  console.log('| phase | mean min/run (all runs) | runs entering | top skills (share of phase) |'); console.log('|---|---|---|---|')
  names.forEach((nm, p) => {
    const sum = Object.values(per[p]).reduce((a, b) => a + b, 0); const ent = R.filter(r => r.ph[p]).length
    const top = Object.entries(per[p]).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([s, v]) => `${s} ${Math.round(100 * v / sum)}%`).join(', ')
    console.log(`| ${nm} | ${f(sum / R.length)} | ${ent} | ${top} |`)
  })
  const T = Object.values(tot).reduce((a, b) => a + b, 0); console.log('whole-run skill shares:', Object.entries(tot).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([s, v]) => `${s} ${Math.round(100 * v / T)}%`).join(', '))
}
function diamonds(name, R) {
  console.log(`\n## DIAMOND ACCOUNTING ${name}`)
  const sum = k => R.reduce((a, r) => a + r[k], 0)
  const mined = R.filter(r => reached(r, 'mined')), seen = R.filter(r => reached(r, 'seen'))
  console.log(`diamonds mined (inventory gains) ${sum('gained')}, banked (log) ${sum('bankN')}, eval deposited ${sum('dep')}, lost on death (carried at death call start) ${sum('lostOnDeath')}, carried at run end ${sum('endCarry')}`)
  console.log(`runs that mined a diamond: ${mined.length}; of those never banked: ${mined.filter(r => r.dep === 0).length} (${pct(mined.filter(r => r.dep === 0).length, mined.length)}); end reasons of those: ` + ['stuck', 'deaths', 'timeout', 'lost'].map(rs => `${rs} ${mined.filter(r => r.dep === 0 && r.reason === rs).length}`).join(', '))
  const calls = sum('dMine'), ok = sum('dMineOk'); const fails = {}; R.forEach(r => Object.entries(r.dMineFail).forEach(([k, v]) => fails[k] = (fails[k] ?? 0) + v))
  console.log(`mine[diamond_ore] calls (= diamond seen proxy): ${calls}, gained >=1: ${ok} (${pct(ok, calls)}); failures by reason: ${Object.entries(fails).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(', ')}`)
  console.log(`runs that saw a diamond but never mined one: ${seen.filter(r => !reached(r, 'mined')).length} of ${seen.length} (${pct(seen.filter(r => !reached(r, 'mined')).length, seen.length)}); their ends: ` + ['stuck', 'deaths', 'timeout', 'lost'].map(rs => `${rs} ${seen.filter(r => !reached(r, 'mined') && r.reason === rs).length}`).join(', '))
  const w = seen.filter(r => reached(r, 'mined')); console.log(`among seen+mined runs: diamond-mine calls per run median ${q(w.map(r => r.dMine), .5)}, failed calls per run mean ${f(mean(w.map(r => r.dMine - r.dMineOk)), 2)}`)
}
function deathsStuck(name, R) {
  console.log(`\n## DEATH + STUCK CAUSES ${name}`)
  const bucket = c => { c = String(c ?? 'unknown').toLowerCase(); const m = c.match(/^[a-z_ ]+/)?.[0].trim() ?? c; if (/zombie|husk|drowned/.test(m)) return /drowned/.test(m) ? 'drowned' : 'zombie'; if (/skeleton|stray|bogged/.test(m)) return 'skeleton'; return m || 'unknown' }
  const cnt = {}, zone = {}, skill = {}; let n = 0
  for (const r of R) for (const d of r.deaths) { n++; const b = bucket(d.cause); cnt[b] = (cnt[b] ?? 0) + 1; const z = d.y > 60 ? 'surface>60' : d.y >= 0 ? '0..60' : d.y >= -40 ? '-40..0' : 'deep<-40'; zone[z] = (zone[z] ?? 0) + 1; skill[d.skill] = (skill[d.skill] ?? 0) + 1 }
  const top = o => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 9).map(([k, v]) => `${k} ${v} (${pct(v, n)})`).join(', ')
  console.log(`deaths (hp<=0 in skill logs) n=${n} in ${R.length} runs (${f(n / R.length, 2)}/run). cause: ${top(cnt)}\n depth band: ${top(zone)}\n skill at death: ${top(skill)}`)
  const dd = R.filter(r => r.deaths.length); const first = dd.map(r => r.deaths[0].min); console.log(`runs with >=1 death ${pct(dd.length, R.length)}; first death minute median ${f(q(first, .5))}, IQR ${f(q(first, .25))}-${f(q(first, .75))}; first death after iron pick: ${pct(dd.filter(r => reached(r, 'iron') && r.deaths[0].min > r.m.iron).length, dd.length)}`)
  const st = R.filter(r => r.reason === 'stuck'); const sig = {}, lastFail = {}
  for (const r of st) { const l = r.last.filter(x => !x.endsWith(':ok')); const k = l.length ? l[l.length - 1] : 'none'; lastFail[k] = (lastFail[k] ?? 0) + 1; const stage = MS.filter(m => reached(r, m)).pop() ?? 'none'; sig[stage] = (sig[stage] ?? 0) + 1 }
  console.log(`stuck runs ${st.length} (${pct(st.length, R.length)}). Last failed call in final 8: ${Object.entries(lastFail).sort((a, b) => b[1] - a[1]).slice(0, 10).map(([k, v]) => `${k} ${v}`).join(', ')}`)
  console.log(` highest milestone of stuck runs: ${Object.entries(sig).map(([k, v]) => `${k} ${v}`).join(', ')}; median end minute ${f(q(st.map(r => r.minutes), .5))}; ended at y>0: ${pct(st.filter(r => r.endY > 0).length, st.length)}`)
  const noPick = st.filter(r => r.last.some(x => /no_tool/.test(x))); console.log(` stuck with a no_tool failure in the last 8 calls: ${noPick.length} (${pct(noPick.length, st.length)})`)
}
// ---- sensitivity -----
const nCont = (cv, rel) => Math.ceil(2 * (Z + ZB) ** 2 * cv * cv / (rel * rel))
function nBin(p, rel) { // per arm, relative increase of p; if capped, relative drop of (1-p)
  let p2 = p * (1 + rel), tag = `+${rel * 100}% rel`
  if (p2 > 0.995) { p2 = 1 - (1 - p) * (1 - rel); tag = `-${rel * 100}% of failure rate` }
  const pb = (p + p2) / 2, num = (Z * Math.sqrt(2 * pb * (1 - pb)) + ZB * Math.sqrt(p * (1 - p) + p2 * (1 - p2))) ** 2
  return { n: Math.ceil(num / (p2 - p) ** 2), tag }
}
function sensitivity(name, R) {
  console.log(`\n## SENSITIVITY ${name} (n=${R.length}); per-arm runs for two-sided alpha .05, power .8, unpaired`)
  console.log('| metric | type | mean/p | SD | CV | n/arm for 10% | n/arm for 20% | note |'); console.log('|---|---|---|---|---|---|---|---|')
  const dv = R.map(dep), cvD = sd(dv) / mean(dv)
  console.log(`| deposited count | count | ${f(mean(dv), 2)} | ${f(sd(dv), 2)} | ${f(cvD, 2)} | ${nCont(cvD, .1)} | ${nCont(cvD, .2)} | final metric |`)
  const pa = mean(R.map(r => +(r.dep > 0))); console.log(`| any deposit | binary | ${f(pa, 3)} | ${f(Math.sqrt(pa * (1 - pa)), 3)} | - | ${nBin(pa, .1).n} | ${nBin(pa, .2).n} | ${nBin(pa, .1).tag} |`)
  for (const k of MS) {
    const p = mean(R.map(r => +reached(r, k))); const a = nBin(p, .1), b = nBin(p, .2)
    console.log(`| reach ${k} | binary | ${f(p, 3)} | ${f(Math.sqrt(p * (1 - p)), 3)} | - | ${a.n} | ${b.n} | 10%: ${a.tag}; 20%: ${b.tag} |`)
  }
  for (const k of ['iron', 'deep', 'seen', 'mined', 'bank']) {
    const t = R.filter(r => reached(r, k)).map(r => r.m[k]); const cv = sd(t) / mean(t)
    console.log(`| minute of ${k} (reached only) | time | ${f(mean(t))} min | ${f(sd(t))} | ${f(cv, 2)} | ${nCont(cv, .1)} | ${nCont(cv, .2)} | 10%/20% faster; conditional on reaching, ${t.length} runs |`)
  }
  // time-to-diamond-ish: composite: banked-before-30 min (binary)
  { const p = mean(R.map(r => +(r.m.bank !== undefined && r.m.bank <= 30))); console.log(`| first bank by minute 30 | binary | ${f(p, 3)} | ${f(Math.sqrt(p * (1 - p)), 3)} | - | ${nBin(p, .1).n} | ${nBin(p, .2).n} | ${nBin(p, .1).tag} |`) }
  for (const T of [20, 30]) { const p = mean(R.map(r => +(r.m.mined !== undefined && r.m.mined <= T))); console.log(`| mined a diamond by minute ${T} | binary | ${f(p, 3)} | ${f(Math.sqrt(p * (1 - p)), 3)} | - | ${nBin(p, .1).n} | ${nBin(p, .2).n} | ${nBin(p, .1).tag} |`) }
}
// ---- correlations -----
function corr(name, R) {
  console.log(`\n## CORRELATION with final deposits ${name} (Spearman rho; reached-only unless stated)`)
  for (const k of ['wood', 'stone', 'iron', 'deep', 'seen', 'mined']) {
    const x = R.filter(r => reached(r, k)); if (x.length < 20) continue
    console.log(`- minute of ${k} vs dep: rho=${f(spearman(x.map(r => r.m[k]), x.map(dep)), 2)} (n=${x.length}); reached(${k}) vs dep over all runs: rho=${f(spearman(R.map(r => +reached(r, k)), R.map(dep)), 2)}`)
  }
  const b = R.filter(r => reached(r, 'bank')); console.log(`- minute of first bank vs dep (banked runs): rho=${f(spearman(b.map(r => r.m.bank), b.map(dep)), 2)} (n=${b.length})`)
  const rem = R.filter(r => reached(r, 'mined')); console.log(`- minute of first diamond vs dep (mined runs, 60-min cohort only meaningful): rho=${f(spearman(rem.map(r => r.m.mined), rem.map(dep)), 2)}`)
  console.log(`- deaths (eval) vs dep: rho=${f(spearman(R.map(r => r.edeaths), R.map(dep)), 2)}; stuck vs dep: rho=${f(spearman(R.map(r => +(r.reason === 'stuck')), R.map(dep)), 2)}`)
  console.log(`- time-in-phase 'deep, no diamond seen' vs dep: rho=${f(spearman(R.filter(r => reached(r, 'deep')).map(r => Object.values(r.ph[4] ?? {}).reduce((a, c) => a + c, 0)), R.filter(r => reached(r, 'deep')).map(dep)), 2)}`)
}
// ---- ICC across slots (one-way random effects) -----
function icc(vals) { // vals: array of arrays (reps per slot)
  const g = vals.filter(v => v.length >= 2), k = g.length; if (k < 5) return { icc: NaN, k }
  const N = g.reduce((a, v) => a + v.length, 0), gm = g.flat().reduce((a, b) => a + b, 0) / N
  const ssb = g.reduce((a, v) => a + v.length * (mean(v) - gm) ** 2, 0), ssw = g.reduce((a, v) => a + v.reduce((s, x) => s + (x - mean(v)) ** 2, 0), 0)
  const msb = ssb / (k - 1), msw = ssw / (N - k), n0 = (N - g.reduce((a, v) => a + v.length ** 2, 0) / N) / (k - 1)
  return { icc: (msb - msw) / (msb + (n0 - 1) * msw), k, N, reps: n0 }
}
function iccBoot(R, fn, B = 400, key = r => r.slot) {
  const bySlot = {}; R.forEach(r => (bySlot[key(r)] ??= []).push(r)); const slots = Object.keys(bySlot).filter(s => bySlot[s].length >= 2)
  const est = icc(slots.map(s => bySlot[s].map(fn)))
  if (!Number.isFinite(est.icc)) return est
  const bs = []; for (let b = 0; b < B; b++) { const pick = slots.map(() => slots[Math.floor(Math.random() * slots.length)]); const v = icc(pick.map(s => bySlot[s].map(fn))).icc; if (Number.isFinite(v)) bs.push(v) }
  bs.sort((a, b) => a - b); return { ...est, lo: bs[Math.floor(bs.length * .025)], hi: bs[Math.floor(bs.length * .975)] }
}
function iccTable(name, R, key = r => r.slot, label = "SLOT") {
  console.log(`
## ${label} ICC ${name}: n=${R.length} runs`)
  const bySlot = {}; R.forEach(r => (bySlot[key(r)] ??= []).push(r)); const reps = Object.values(bySlot).map(a => a.length)
  console.log(`slots ${Object.keys(bySlot).length}, slots with >=2 reps ${reps.filter(x => x >= 2).length}, reps/slot median ${q(reps, .5)} max ${Math.max(...reps)}`)
  console.log('| metric | ICC(1) | 95% slot-bootstrap CI | slots | runs |'); console.log('|---|---|---|---|---|')
  const defs = [['deposited count', dep], ['any deposit', r => +(r.dep > 0)]].concat(MS.map(k => [`reach ${k}`, r => +reached(r, k)])).concat([['minutes of iron (reached)', r => r.m.iron, k => reached(k, 'iron')], ['minutes of mined (reached)', r => r.m.mined, k => reached(k, 'mined')]])
  for (const [nm, fn, filt] of defs) { const x = iccBoot(filt ? R.filter(filt) : R, fn, 400, key); console.log(`| ${nm} | ${f(x.icc, 3)} | ${f(x.lo, 3)} to ${f(x.hi, 3)} | ${x.k} | ${x.N ?? ''} |`) }
}
const cohorts = [['E60c: easy, 60-min, control/no-arm', E60c], ['E60: easy, 60-min, all arms', E60], ['N30c: normal, 30-min, control arms (current A/B setup)', N30c], ['N30: normal, 30-min, all arms', N30], ['L90: easy, 90-min gift ablation', L90]]
console.log(`# funnel stats. total runs ${all.length}; cohorts: ${cohorts.map(([n, R]) => n + ' n=' + R.length).join('; ')}`)
for (const [nm, R] of cohorts) { funnel(nm, R); endings(nm, R); phaseTime(nm, R); diamonds(nm, R); deathsStuck(nm, R); sensitivity(nm, R); corr(nm, R); iccTable(nm, R); iccTable(nm, R.filter(r => r.commit), r => r.slot + "|" + r.commit, "SLOT+SAME-COMMIT") }
