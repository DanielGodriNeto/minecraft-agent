const { load, km, kmAt, logrank, binary } = require('./lib')
const L = load()
const full = L.filter(r => !r.scenario), ok = x => x !== undefined
// --- evento A: morte/stuck em runs completos (tempo = minutes; so ha tempo do fim do run)
const dsEv = r => ({ t: r.minutes, e: (r.reason === 'deaths' || r.reason === 'stuck') ? 1 : 0 })
const ps = ts => ts.map(t => { }) // placeholder removido abaixo
function kmTable(name, items, ts) { const s = km(items); console.log(`${name} n=${items.length} eventos=${items.reduce((a, x) => a + x.e, 0)} ` + ts.map(t => `S(${t})=${kmAt(s, t).toFixed(3)}`).join(' ')) }
console.log('## KM tempo ate morte/stuck (runs completos; censura=timeout/lost/disconnected/harness/error)')
for (const d of ['easy', 'normal']) kmTable('full ' + d, full.filter(r => r.difficulty === d).map(dsEv), [5, 10, 20, 30, 60])
const sc = L.filter(r => ['s1', 's2', 's3', 's3x'].includes(r.scenario))
const inc = sc.filter(r => ok(r.firstDiamondMs) && r.firstDiamondMs / 60000 > r.minutes + 0.01).length
console.log('## KM tempo ate 1o diamante (cenarios s1/s2/s3/s3x; censura em minutes)  firstDiamondMs>minutes:', inc)
const fdEv = r => ok(r.firstDiamondMs) ? { t: r.firstDiamondMs / 60000, e: 1 } : { t: r.minutes, e: 0 }
for (const s of ['s1', 's2', 's3', 's3x']) kmTable(s, sc.filter(r => r.scenario === s).map(fdEv), [1, 2, 3, 5, 8])
// --- comparacao de bracos: log-rank vs binario
function cmp(label, A, B, ev) {
  const a = A.map(ev), b = B.map(ev), lr = logrank(a, b)
  const bn = binary(a.reduce((s, x) => s + x.e, 0), a.length, b.reduce((s, x) => s + x.e, 0), b.length)
  const ratio = (bn.se / lr.se) ** 2
  console.log(`${label.padEnd(44)} nA=${a.length} nB=${b.length} evA=${a.reduce((s, x) => s + x.e, 0)} evB=${b.reduce((s, x) => s + x.e, 0)} | logrank Z=${lr.Z.toFixed(2)} SE(logHR)=${lr.se.toFixed(3)} | binario z=${bn.z.toFixed(2)} SE(logOR)=${bn.se.toFixed(3)} | info LR/bin=${ratio.toFixed(2)}`)
  return { ratio, lrZ: lr.Z, bz: bn.z }
}
const res = []
const byArm = a => L.filter(r => r.arm === a)
console.log('## Pares de bracos, evento = morte/stuck, runs completos')
for (const k of ['NOTOOLFIX', 'recovery', 'watchdog', 'hazardGrace', 'earlySeal', 'veinScan', 'drownCap', 'spawnWalk', 'pickReady', 'stationAbove', 'pickFirst']) {
  const A = byArm(k + '=1'), B = byArm(k + '=0'); if (A.length >= 40 && B.length >= 40) res.push(cmp(k + '=1 vs 0 (morte/stuck)', A, B, dsEv))
}
const base = L.filter(r => r.arm === 'gift=s1')
console.log('## Pares de bracos, evento = 1o diamante, scenario s1 vs gift=s1 base')
for (const a of ['gift=s1,veinScan=true', 'gift=s1,hazardSidestep=true' /* nao existe como arm unico */, 'gift=s1,spacing=2', 'gift=s1,tunnelLength=12', 'gift=s1,sparePick=true']) { const A = byArm(a); if (A.length >= 40) res.push(cmp(a + ' vs gift=s1', A, base, fdEv)) }
const g = res.filter(r => isFinite(r.ratio)).map(r => r.ratio).sort((a, b) => a - b)
console.log(`\nResumo: ${g.length} comparacoes; razao de informacao LR/binario  mediana=${g[Math.floor(g.length / 2)].toFixed(2)} min=${g[0].toFixed(2)} max=${g[g.length - 1].toFixed(2)}`)
const zs = res.filter(r => isFinite(r.lrZ) && isFinite(r.bz))
const sl = zs.reduce((s, r) => s + r.lrZ ** 2, 0), sb = zs.reduce((s, r) => s + r.bz ** 2, 0)
console.log(`Z^2 agregado (mesmos dados): LR=${sl.toFixed(1)} bin=${sb.toFixed(1)} razao=${(sl / sb).toFixed(2)} ; sem veinScan-s1 (outlier): ${((sl - 11.09 ** 2) / (sb - 6.48 ** 2)).toFixed(2)}`)
