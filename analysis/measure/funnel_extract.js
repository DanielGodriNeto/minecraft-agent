// Per-run funnel milestones from logs/skills-*.jsonl joined with eval.jsonl -> funnel_runs.json
// Milestone minutes are from run start t0 (timestamp suffix of the run tag). Skill row t = skill end.
// "seen diamond" is a PROXY: the planner only calls mine[diamond_ore] when a diamond is exposed and in line of sight with an iron pick in hand.
const { evalRows, eachLine, files, fs, path } = require('./common')
const rows = evalRows(), by = new Map(rows.filter(r => r.run).map(r => [r.run, r]))
const MS = ['wood', 'stone', 'iron', 'deep', 'seen', 'mined', 'bank'] // phase index = number of milestones reached
const hasLog = (inv) => Object.keys(inv).some(k => /_log$|_planks$/.test(k))
const tier = (inv) => ['stone_pickaxe', 'iron_pickaxe', 'diamond_pickaxe'].map(k => inv[k] ?? 0)
const isDiamondMine = (r) => r.skill === 'mine' && JSON.stringify(r.args?.[0] ?? '').includes('diamond_ore')
const runs = new Map()
const get = (r) => {
  if (!runs.has(r)) runs.set(r, { run: r, t0: Number(r.split('-').pop()), n: 0, m: {}, ph: {}, skillT: {}, dMine: 0, dMineOk: 0, dMineFail: {}, gained: 0, lostOnDeath: 0, deaths: [], minY: 999, prevT: null, last: [], bankN: 0, endCarry: 0 })
  return runs.get(r)
}
const mark = (s, k, t) => { if (s.m[k] === undefined) s.m[k] = (t - s.t0) / 60000 }
;(async () => {
  for (const f of files(/^skills-.*\.jsonl$/)) await eachLine(f, (r) => {
    if (!r.run || !by.has(r.run) || !r.before || !r.after) return
    const s = get(r.run), b = r.before.inv ?? {}, a = r.after.inv ?? {}
    const gap = (r.t - (s.prevT ?? s.t0)) / 1000; s.prevT = r.t; s.n++
    const phase = MS.filter(k => s.m[k] !== undefined).length
    const key = r.skill; ;(s.ph[phase] ??= {})[key] = (s.ph[phase][key] ?? 0) + Math.max(0, Math.min(gap, 300))
    const y0 = r.before.pos?.[1], y1 = r.after.pos?.[1]
    s.minY = Math.min(s.minY, y0 ?? 999, y1 ?? 999)
    if (hasLog(a)) mark(s, 'wood', r.t)
    if (tier(a)[0] + tier(a)[1] + tier(a)[2] > 0) mark(s, 'stone', r.t)
    if (tier(a)[1] + tier(a)[2] > 0) mark(s, 'iron', r.t)
    if (Math.min(y0 ?? 999, y1 ?? 999) <= -50) mark(s, 'deep', r.t)
    const gain = (a.diamond ?? 0) - (b.diamond ?? 0)
    if (isDiamondMine(r)) {
      mark(s, "seen", r.t - (r.result?.ticks ?? 0) * 50) // seen at call start
      s.dMine++
      if (gain > 0) s.dMineOk++; else { const why = r.result?.reason ?? (r.result?.ok ? 'ok_nogain' : 'fail'); s.dMineFail[why] = (s.dMineFail[why] ?? 0) + 1 }
    }
    if (gain > 0 && r.skill !== 'deposit') { mark(s, 'mined', r.t); s.gained += gain }
    if (r.skill === 'deposit' && r.result?.ok && gain < 0) { mark(s, 'bank', r.t); s.bankN += -gain }
    if (r.damage?.some(d => d.hp <= 0)) { const d = r.damage.filter(x => x.hp <= 0)[0]; s.deaths.push({ min: (r.t - s.t0) / 60000, y: y0, skill: r.skill, cause: d.cause, carried: b.diamond ?? 0 }); s.lostOnDeath += b.diamond ?? 0 }
    s.last.push(`${r.skill}:${r.result?.ok ? 'ok' : (r.result?.reason ?? 'fail')}`); if (s.last.length > 8) s.last.shift()
    s.endCarry = a.diamond ?? 0; s.endY = y1
  })
  const out = [...runs.values()].map(s => { const e = by.get(s.run); const { prevT, ...x } = s; return { ...x, slot: e.slot, reason: e.reason, dep: e.deposited, edeaths: e.deaths, minutes: e.minutes, difficulty: e.difficulty, arm: e.arm ?? null, longrun: !!e.longrun, invalid: !!e.invalid, instance: e.instance ?? null, commit: e.commit ?? null } })
  fs.writeFileSync(path.join(__dirname, 'funnel_runs.json'), JSON.stringify(out))
  console.log('runs', out.length)
})()
