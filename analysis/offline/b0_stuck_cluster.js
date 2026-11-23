// I16: agrupa runs 'stuck' (eval.jsonl + logs/trace-<run>.jsonl). Somente leitura. Uso: node analysis/offline/b0_stuck_cluster.js
const fs = require('fs'), path = require('path')
const ROOT = path.join(__dirname, '..', '..')
const rows = fs.readFileSync(path.join(ROOT, 'logs', 'eval.jsonl'), 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l) } catch { return null } }).filter(Boolean)
const stuck = rows.filter(r => r.reason === 'stuck' && r.minutes >= 30) // exclui t3 (~6 min) e qualquer run < 30 min
const sum = o => Object.values(o).reduce((a, b) => a + b, 0)
const pct = (n, d) => (d ? (100 * n / d).toFixed(1) : '0.0') + '%'
function table(title, counts, total) {
  console.log(`\n## ${title} (n=${total})`)
  Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 12).forEach(([k, v]) => console.log(`${String(v).padStart(5)}  ${pct(v, total).padStart(6)}  ${k}`))
}
const tally = (list, f) => list.reduce((m, x) => { const k = f(x); m[k] = (m[k] || 0) + 1; return m }, {})
const band = y => y <= -40 ? 'y<=-40 (fundo)' : y < 0 ? '-40<y<0' : y <= 64 ? '0<=y<=64 (superficie)' : 'y>64'
const minBand = m => m < 40 ? '30-40' : m < 50 ? '40-50' : m < 60 ? '50-60' : '60+'

function load(r) {
  const f = path.join(ROOT, 'logs', `trace-${r.run}.jsonl`)
  if (!fs.existsSync(f)) return null
  const t = fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l) } catch { return null } }).filter(Boolean)
  if (!t.length) return null
  const picks = x => sum(x.inv.pickaxes)
  const last = t[t.length - 1]
  let i = t.length - 1; while (i > 0 && picks(t[i - 1]) === 0) i-- // inicio do trecho final sem picareta
  const maxPicks = Math.max(...t.map(picks)), maxIron = Math.max(...t.map(x => x.inv.pickaxes.iron + x.inv.pickaxes.diamond))
  const dwellMin = picks(last) === 0 ? (last.ts - t[i].ts) / 60000 : 0
  const sigs = Object.entries(last.stuck.failSigs).sort((a, b) => b[1] - a[1])
  return { r, last, picks: picks(last), maxPicks, maxIron, dwellMin, topSig: sigs[0] ? sigs[0][0] : 'nenhuma', nSigs: sigs.length }
}

const T = stuck.map(load).filter(Boolean)
console.log(`eval.jsonl: ${rows.length} linhas; stuck >=30 min: ${stuck.length} (easy ${stuck.filter(r => r.difficulty === 'easy').length}, normal ${stuck.filter(r => r.difficulty === 'normal').length}); com trace: ${T.length} (${pct(T.length, stuck.length)})`)
console.log('Excluidos: reason!=stuck, minutes<30 (inclui as 12 linhas t3 de ~6 min). Trace so existe para parte dos runs (viés de cobertura).')
const noTrace = stuck.filter(r => !fs.existsSync(path.join(ROOT, 'logs', `trace-${r.run}.jsonl`)))
console.log('Sem trace:', JSON.stringify(tally(noTrace, r => r.longrun ? 'longrun' : r.difficulty)))

const N = T.length
const mats = x => x.last.inv.stone >= 3 && x.last.inv.stick >= 2 ? 'cobble>=3+gravetos>=2' : x.last.inv.stone >= 3 ? 'cobble>=3, sem gravetos' : 'sem cobble'
table('ultimo fail (lastFailure)', tally(T, x => x.last.lastFailure ? `${x.last.lastFailure.skill}:${x.last.lastFailure.reason}` : 'null'), N)
table('assinatura dominante (failSigs)', tally(T, x => x.topSig), N)
table('banda de y no fim', tally(T, x => band(x.last.y)), N)
table('picaretas no fim', tally(T, x => x.picks === 0 ? '0 picaretas' : `${x.picks}+ (melhor: ${x.last.inv.pickaxes.diamond ? 'diamante' : x.last.inv.pickaxes.iron ? 'ferro' : 'pedra/madeira'})`), N)
table('materiais na mochila (so os sem picareta)', tally(T.filter(x => x.picks === 0), mats), T.filter(x => x.picks === 0).length)
table('minuto do fim', tally(T, x => minBand(x.r.minutes)), N)
table('ja depositou', tally(T, x => x.r.deposited > 0 ? 'depositou' : 'nunca depositou'), N)

// cadeia: M1 = zero picaretas com cobble+gravetos (craftavel); M2 = ainda tinha 1 picareta
const zero = T.filter(x => x.picks === 0), one = T.filter(x => x.picks === 1), many = T.filter(x => x.picks >= 2)
const craftable = x => x.last.inv.stone >= 3 && x.last.inv.stick >= 2
const m1 = zero.filter(craftable), m1ns = zero.filter(x => !craftable(x))
const chain = {
  'M1: 0 picaretas, cobble>=3 e gravetos>=2 (escape/craft)': m1.length,
  '0 picaretas, sem material craftavel': m1ns.length,
  'M2: 1 picareta no fim, material de picareta de pedra': one.filter(craftable).length,
  '1 picareta no fim, sem material': one.filter(x => !craftable(x)).length,
  '2+ picaretas no fim (stuck nao e picareta)': many.length,
}
table('CADEIA M1 vs M2', chain, N)
console.log(`\nM1 vs M2 (so quem tem material): ${m1.length} vs ${one.filter(craftable).length}`)
console.log(`Runs sem picareta, ja tiveram 2+ picaretas: ${zero.filter(x => x.maxPicks >= 2).length}/${zero.length}; nunca passaram de 1: ${zero.filter(x => x.maxPicks <= 1).length}/${zero.length}`)
const d = zero.map(x => x.dwellMin).sort((a, b) => a - b)
console.log(`Tempo parado sem picareta ate o fim (min): mediana ${d.length ? d[d.length >> 1].toFixed(1) : '-'}, p25 ${d.length ? d[d.length >> 2].toFixed(1) : '-'}, p75 ${d.length ? d[(3 * d.length) >> 2].toFixed(1) : '-'}`)
table('M1 (0 picaretas+material): ultimo fail', tally(m1, x => x.last.lastFailure ? `${x.last.lastFailure.skill}:${x.last.lastFailure.reason}` : 'null'), m1.length)
table('M1: banda de y', tally(m1, x => band(x.last.y)), m1.length)
table('M1: ja depositou', tally(m1, x => x.r.deposited > 0 ? 'depositou' : 'nunca'), m1.length)

// grupos conjuntos (I16): lastFailure x banda y x picareta>0 x material
table('TOP 10 grupos (lastFailure | y | pick>0 | material)', tally(T, x => `${x.last.lastFailure ? x.last.lastFailure.skill + ':' + x.last.lastFailure.reason : 'null'} | ${band(x.last.y)} | pick>0=${x.picks > 0} | ${mats(x)}`), N)
