const { load, spearman } = require('./lib')
const L = load()
// config = switch=valor extraido de arm. Curto = scenario (s1..s4); completo = sem scenario.
const cfgs = arm => !arm ? ['base'] : arm.split(',').filter(p => !p.startsWith('gift=')).map(p => p.replace(/=(true|1)$/, '=1').replace(/=(false|0)$/, '=0')).concat(arm.split(',').every(p => p.startsWith('gift=')) ? ['base'] : [])
const rows = {}
for (const r of L) { const sh = r.scenario ? 'short' : 'full'; for (const c of cfgs(r.arm)) { const o = rows[c] || (rows[c] = { short: {}, full: {} }); (o[sh][r.slot] = o[sh][r.slot] || []).push(r.deposited > 0 ? 1 : 0) } }
const rate = a => { const v = Object.values(a).flat(); return v.length ? v.reduce((x, y) => x + y) / v.length : NaN }
console.log('config | slotsCurto slotsCompleto slotsComuns | taxaCurto taxaCompleto')
const stat = []
for (const [c, o] of Object.entries(rows)) { const sS = Object.keys(o.short), common = sS.filter(s => o.full[s]); if (sS.length && Object.keys(o.full).length) { stat.push({ c, common: common.length, a: rate(o.short), b: rate(o.full) }); console.log(c, '|', sS.length, Object.keys(o.full).length, common.length, '|', rate(o.short).toFixed(2), rate(o.full).toFixed(2)) } }
console.log('configs com curto+completo:', stat.length, '| com >=20 slots comuns:', stat.filter(s => s.common >= 20).length, '(limiar do gate: >=6)')
// Alternativa frouxa: ignora slots em comum, so exige >=20 runs de cada lado, e pareia por config
const loose = stat.filter(s => s.a === s.a && s.b === s.b)
if (loose.length >= 3) console.log('Spearman (frouxo, todas as configs que existem nos dois lados, sem exigir slots comuns) n=' + loose.length + ':', spearman(loose.map(s => s.a), loose.map(s => s.b)).toFixed(2))
// mesma dificuldade? scenario s4 e normal; full majoritariamente easy
const dif = {}; for (const r of L) { const k = (r.scenario ? 'short' : 'full') + ':' + r.difficulty; dif[k] = (dif[k] || 0) + 1 } console.log('dificuldade:', dif)
