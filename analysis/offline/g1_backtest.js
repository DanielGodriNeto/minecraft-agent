// G1/G4: backtest de parada sequencial em A/B ja decididos. Somente leitura de logs/eval.jsonl.
// uso: node analysis/offline/g1_backtest.js [--json]
const { load } = require('./lib')
const B = 2000
let seed = 12345
const rnd = () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 }

// ---- pares ----
const norm = v => ({ true: '1', false: '0' })[v] || v
const parse = arm => { const o = {}; for (const t of (arm || '').split(',').filter(Boolean)) { const [k, v] = t.split('='); o[k.toLowerCase()] = norm(v) } return o }
function build() {
  const cells = {} // ctx -> armKey -> slot -> first run
  for (const r of load()) {
    const ctx = (r.scenario || 'full') + '|' + r.difficulty, a = r.arm || '(base)'
    const c = ((cells[ctx] = cells[ctx] || {})[a] = cells[ctx][a] || {})
    if (!c[r.slot] || r.run < c[r.slot].run) c[r.slot] = r
  }
  const pairs = []
  for (const [ctx, arms] of Object.entries(cells)) {
    const names = Object.keys(arms)
    for (let i = 0; i < names.length; i++) for (let j = i + 1; j < names.length; j++) {
      const pa = parse(names[i] === '(base)' ? '' : names[i]), pb = parse(names[j] === '(base)' ? '' : names[j])
      const keys = [...new Set([...Object.keys(pa), ...Object.keys(pb)])].filter(k => pa[k] !== pb[k])
      if (keys.length !== 1) continue // exatamente UM switch muda (valor ou presente/ausente)
      const A = arms[names[i]], Bm = arms[names[j]], slots = Object.keys(A).filter(s => Bm[s]).map(Number).sort((x, y) => x - y)
      if (slots.length < 20) continue
      const ra = slots.map(s => A[s]), rb = slots.map(s => Bm[s])
      const cm = x => [...new Set(x.map(r => r.commit))].sort().join('+')
      pairs.push({ ctx, key: keys[0], A: names[i], B: names[j], slots, ra, rb, sameCommit: cm(ra) === cm(rb), commits: cm(ra) + ' / ' + cm(rb) })
    }
  }
  return pairs
}

// ---- estatisticas ----
const bin = r => r.deposited >= 1 ? 1 : 0
const mcZ = (b, c) => b + c ? (b - c) / Math.sqrt(b + c) : 0
const sign = z => z > 0 ? 1 : -1
const fixedLabel = z => Math.abs(z) >= 1.96 ? sign(z) : 0
const pairedZ = d => { const n = d.length, m = d.reduce((s, x) => s + x, 0) / n, v = d.reduce((s, x) => s + (x - m) ** 2, 0) / (n - 1); return v > 0 ? m / Math.sqrt(v / n) : 0 }
const L1 = Math.log(0.75 / 0.5), L2 = Math.log(0.25 / 0.5), UP = Math.log(0.8 / 0.05), LO = Math.log(0.2 / 0.95)
const POC = [2.289, 2.289, 2.289], OBF = [3.471, 2.454, 2.004]
// d = vetor de diferencas binarias por slot (+1, 0, -1) na ordem revelada. Retorna {dec, stop}
function sprt(d) {
  let b = 0, c = 0
  for (let i = 0; i < d.length; i++) {
    if (d[i] > 0) b++; else if (d[i] < 0) c++
    const up = b * L1 + c * L2, dn = c * L1 + b * L2
    if (up >= UP) return { dec: 1, stop: i + 1 }
    if (dn >= UP) return { dec: -1, stop: i + 1 }
    if (up <= LO && dn <= LO) return { dec: 0, stop: i + 1 }
  }
  return { dec: 0, stop: d.length }
}
function gs(d, bounds) {
  const n = d.length
  for (let k = 1; k <= 3; k++) {
    const m = Math.ceil(n * k / 3); let b = 0, c = 0
    for (let i = 0; i < m; i++) { if (d[i] > 0) b++; else if (d[i] < 0) c++ }
    const z = mcZ(b, c)
    if (Math.abs(z) >= bounds[k - 1]) return { dec: sign(z), stop: m }
  }
  return { dec: 0, stop: n }
}
const fullLabel = d => { let b = 0, c = 0; for (const x of d) { if (x > 0) b++; else if (x < 0) c++ } return fixedLabel(mcZ(b, c)) }
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]] } return a }
const RULES = { SPRT: sprt, Pocock: d => gs(d, POC), OBF: d => gs(d, OBF) }

function boot(d) {
  const n = d.length, out = {}
  for (const k of Object.keys(RULES)) out[k] = { wrong: 0, sign: 0, fp: 0, miss: 0, stop: 0, null_pos: 0 }
  out.Fixed = { null_pos: 0 }
  for (let it = 0; it < B; it++) {
    const s = Array.from({ length: n }, () => d[Math.floor(rnd() * n)]) // ordem aleatoria
    const truth = fullLabel(s), nul = s.map(x => rnd() < .5 ? -x : x) // nulo: troca A/B por slot
    for (const [k, f] of Object.entries(RULES)) {
      const r = f(s), o = out[k]
      o.stop += r.stop / n
      if (r.dec !== truth) { o.wrong++; if (r.dec && truth && r.dec !== truth) o.sign++; else if (r.dec && !truth) o.fp++; else o.miss++ }
      if (f(nul).dec !== 0) o.null_pos++
    }
    if (fullLabel(nul) !== 0) out.Fixed.null_pos++
  }
  return out
}

function analyze(p) {
  const n = p.slots.length, d = p.ra.map((r, i) => bin(r) - bin(p.rb[i]))
  let b = 0, c = 0; for (const x of d) { if (x > 0) b++; else if (x < 0) c++ }
  const res = { ...p, n, b, c, zb: mcZ(b, c), rateA: p.ra.reduce((s, r) => s + bin(r), 0) / n, rateB: p.rb.reduce((s, r) => s + bin(r), 0) / n }
  res.truth = fixedLabel(res.zb)
  res.seq = {}; for (const [k, f] of Object.entries(RULES)) res.seq[k] = f(d)
  res.boot = boot(d)
  const dep = p.ra.map((r, i) => r.deposited - p.rb[i].deposited), lg = p.ra.map((r, i) => Math.log1p(r.deposited) - Math.log1p(p.rb[i].deposited))
  res.zc = pairedZ(dep); res.zl = pairedZ(lg)
  if (p.ra.every((r, i) => r.mined !== undefined && p.rb[i].mined !== undefined)) res.zm = pairedZ(p.ra.map((r, i) => r.mined - p.rb[i].mined))
  res.minutes = [...p.ra, ...p.rb].reduce((s, r) => s + (r.minutes || 0), 0) / (2 * n)
  return res
}

const out = build().map(analyze)
if (process.argv.includes('--json')) { console.log(JSON.stringify(out.map(({ ra, rb, slots, ...x }) => ({ ...x, slotRange: [slots[0], slots[slots.length - 1]] })))); process.exit() }
// ---- relatorio ----
const f = (x, k = 2) => x === undefined || Number.isNaN(x) ? '-' : x.toFixed(k)
const med = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : NaN }
out.forEach(p => { p.primary = p.sameCommit && !p.A.includes('(base)') && !p.B.includes('(base)') && p.key !== 'gift' })
const tier = out.filter(p => p.primary), conf = out.filter(p => !p.primary)
console.log('pares totais', out.length, '| primarios (mesmo commit, bracos explicitos, sem gift)', tier.length, '| confundidos (commit/base/gift)', conf.length)
function summary(name, set) {
  console.log('\n== ' + name + ' (' + set.length + ' pares) ==')
  const t = { '1': 0, '-1': 0, '0': 0 }; set.forEach(p => t[p.truth]++)
  console.log('verdade (|Z McNemar|>=1.96 no conjunto completo): A melhor', t['1'], '| B melhor', t['-1'], '| sem efeito/inconclusivo', t['0'])
  for (const k of Object.keys(RULES)) {
    const st = set.filter(p => p.seq[k].stop < p.n), agree = set.filter(p => p.seq[k].dec === p.truth)
    const dec = set.filter(p => p.truth !== 0), decAgree = dec.filter(p => p.seq[k].dec === p.truth), decEarly = dec.filter(p => p.seq[k].dec === p.truth && p.seq[k].stop < p.n)
    const bo = set.reduce((a, p) => { const o = p.boot[k]; a.w += o.wrong; a.s += o.sign; a.fp += o.fp; a.m += o.miss; a.st += o.stop; a.np += o.null_pos; return a }, { w: 0, s: 0, fp: 0, m: 0, st: 0, np: 0 })
    const N = set.length * B
    console.log(k, '| parou antes do fim em', st.length, '| coincide com a verdade em', agree.length + '/' + set.length, '| pares com efeito real: acertou', decAgree.length + '/' + dec.length, ', acertou e parou cedo', decEarly.length,
      '| slots economizados nos que acertaram cedo (media %):', f(100 * decEarly.reduce((s, p) => s + (p.n - p.seq[k].stop) / p.n, 0) / (decEarly.length || 1), 0),
      '| boot errado', f(bo.w / N * 100, 1) + '% (sinal oposto ' + f(bo.s / N * 100, 2) + '%, falso positivo ' + f(bo.fp / N * 100, 1) + '%, nao detectou ' + f(bo.m / N * 100, 1) + '%)',
      '| fracao media do conjunto usada (boot) ' + f(bo.st / N * 100, 0) + '%', '| erro tipo I (nulo por troca de bracos) ' + f(bo.np / N * 100, 1) + '%')
  }
  console.log('Fixo (1 olhar, 1,96) erro tipo I no nulo:', f(set.reduce((s, p) => s + p.boot.Fixed.null_pos, 0) / (set.length * B) * 100, 1) + '%')
  const hi = set.filter(p => p.zb ** 2 >= 1), z2 = (g) => set.reduce((s, p) => s + (p[g] ** 2 || 0), 0)
  console.log('Z^2 agregado: binario', f(set.reduce((s, p) => s + p.zb ** 2, 0), 1), '| deposited(contagem)', f(z2('zc'), 1), '| log1p(deposited)', f(z2('zl'), 1), '| razao cont/bin', f(z2('zc') / set.reduce((s, p) => s + p.zb ** 2, 0)), f(z2('zl') / set.reduce((s, p) => s + p.zb ** 2, 0)))
  console.log('mediana por par da razao Zcont^2/Zbin^2 (pares com Zb^2>=1, n=' + hi.length + '): deposited', f(med(hi.map(p => p.zc ** 2 / p.zb ** 2))), '| log1p', f(med(hi.map(p => p.zl ** 2 / p.zb ** 2))))
  const mx = set.reduce((a, p) => Math.abs(p.zc) > Math.abs(a.zc) ? p : a, set[0]), rest = set.filter(p => p !== mx), sb = rest.reduce((s, p) => s + p.zb ** 2, 0)
  console.log('sem o par de maior |Zdep| (' + mx.A + ' vs ' + mx.B + ', slots ' + mx.slots[0] + '-' + mx.slots[mx.n - 1] + '): Z^2 bin', f(sb, 1), '| deposited', f(rest.reduce((s, p) => s + p.zc ** 2, 0), 1), '| log1p', f(rest.reduce((s, p) => s + p.zl ** 2, 0), 1), '| razoes', f(rest.reduce((s, p) => s + p.zc ** 2, 0) / sb), f(rest.reduce((s, p) => s + p.zl ** 2, 0) / sb))
  const zm = set.filter(p => p.zm !== undefined)
  if (zm.length) console.log('mined (so cenarios, n=' + zm.length + ' pares): Z^2 mined', f(zm.reduce((s, p) => s + p.zm ** 2, 0), 1), 'vs binario', f(zm.reduce((s, p) => s + p.zb ** 2, 0), 1))
  const runsSaved = (k) => set.reduce((s, p) => s + 2 * (p.n - p.seq[k].stop), 0), runs = set.reduce((s, p) => s + 2 * p.n, 0), mm = set.reduce((s, p) => s + p.minutes * 2 * p.n, 0) / runs
  console.log('runs totais (2 bracos x slots)', runs, '| minutos reais medios/run', f(mm, 1), '| runs economizados:', Object.keys(RULES).map(k => k + ' ' + runsSaved(k)).join(' '),
    '| horas (runs x 60min/48):', Object.keys(RULES).map(k => k + ' ' + f(runsSaved(k) * 60 / 48 / 60, 1)).join(' '), 'de', f(runs / 48, 1), 'h; com minutos reais:', Object.keys(RULES).map(k => k + ' ' + f(runsSaved(k) * mm / 48 / 60, 1)).join(' '))
}
summary('PRIMARIOS', tier); summary('CONFUNDIDOS', conf)
if (process.argv.includes('--detail')) for (const p of out) console.log([p.primary ? 'P' : 'C', p.ctx, p.A, 'vs', p.B, 'n=' + p.n, 'sl ' + p.slots[0] + '-' + p.slots[p.n - 1], 'taxa ' + f(p.rateA) + '/' + f(p.rateB), 'b/c ' + p.b + '/' + p.c, 'Zb ' + f(p.zb), 'Zdep ' + f(p.zc), 'Zlog ' + f(p.zl), 'v ' + p.truth, Object.entries(p.seq).map(([k, r]) => k + ' ' + r.stop + '/' + r.dec).join(' '), Object.entries(p.boot).filter(([k]) => k !== 'Fixed').map(([k, o]) => f(o.wrong / B * 100, 0) + '%').join('/')].join(' | '))
