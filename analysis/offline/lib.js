// Leitura somente-leitura de logs/eval.jsonl + utilitarios estatisticos sem libs.
const fs = require('fs'), path = require('path')
const FILE = path.join(__dirname, '..', '..', 'logs', 'eval.jsonl')
const load = () => fs.readFileSync(FILE, 'utf8').split('\n').filter(Boolean).map(l => { try { return JSON.parse(l) } catch { return null } }).filter(Boolean)
const normCdf = z => { const t = 1 / (1 + 0.2316419 * Math.abs(z)); const d = 0.3989423 * Math.exp(-z * z / 2); const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274)))); return z > 0 ? 1 - p : p }
const pTwo = z => 2 * (1 - normCdf(Math.abs(z)))
// KM: items [{t, e}] e=1 evento, 0 censura. Retorna passos {t, s, n, d}.
function km(items) {
  const a = [...items].sort((x, y) => x.t - y.t); let n = a.length, s = 1; const out = []
  for (let i = 0; i < a.length;) { let j = i, d = 0; while (j < a.length && a[j].t === a[i].t) { d += a[j].e; j++ } if (d) { s *= 1 - d / n; out.push({ t: a[i].t, s, n, d }) } n -= j - i; i = j }
  return out
}
const kmAt = (steps, t) => { let s = 1; for (const x of steps) { if (x.t <= t) s = x.s; else break } return s }
// log-rank grupo A vs B. Retorna Z, O-E, V, SE(logHR)=1/sqrt(V), logHR=(O-E)/V
function logrank(A, B) {
  const all = [...A.map(x => ({ ...x, g: 1 })), ...B.map(x => ({ ...x, g: 0 }))].sort((x, y) => x.t - y.t)
  let nA = A.length, nB = B.length, O = 0, E = 0, V = 0
  for (let i = 0; i < all.length;) { let j = i, d = 0, dA = 0; while (j < all.length && all[j].t === all[i].t) { d += all[j].e; dA += all[j].e * all[j].g; j++ }
    const n = nA + nB; if (d && n > 1) { O += dA; E += d * nA / n; V += d * (nA / n) * (nB / n) * (n - d) / (n - 1) }
    for (let k = i; k < j; k++) all[k].g ? nA-- : nB--; i = j }
  return { O, E, V, Z: V ? (O - E) / Math.sqrt(V) : NaN, logHR: V ? (O - E) / V : NaN, se: V ? 1 / Math.sqrt(V) : NaN }
}
// binario: log-OR e SE (correcao 0.5), z de duas proporcoes
function binary(a1, n1, a0, n0) {
  const c = [a1 + .5, n1 - a1 + .5, a0 + .5, n0 - a0 + .5]
  const lor = Math.log(c[0] * c[3] / (c[1] * c[2])), se = Math.sqrt(1 / c[0] + 1 / c[1] + 1 / c[2] + 1 / c[3])
  const p = (a1 + a0) / (n1 + n0), sp = Math.sqrt(p * (1 - p) * (1 / n1 + 1 / n0))
  return { lor, se, z: sp ? (a1 / n1 - a0 / n0) / sp : NaN }
}
function spearman(x, y) {
  const rk = v => { const o = v.map((a, i) => [a, i]).sort((p, q) => p[0] - q[0]); const r = Array(v.length); for (let i = 0; i < o.length;) { let j = i; while (j < o.length && o[j][0] === o[i][0]) j++; for (let k = i; k < j; k++) r[o[k][1]] = (i + j - 1) / 2 + 1; i = j } return r }
  const a = rk(x), b = rk(y), n = a.length, ma = a.reduce((s, v) => s + v) / n, mb = b.reduce((s, v) => s + v) / n
  let sab = 0, sa = 0, sb = 0; for (let i = 0; i < n; i++) { sab += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) ** 2; sb += (b[i] - mb) ** 2 }
  return sab / Math.sqrt(sa * sb)
}
module.exports = { load, km, kmAt, logrank, binary, spearman, normCdf, pTwo }
