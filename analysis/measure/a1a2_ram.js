// A1/A2: same batch as t3_ram_mspt.js (12 bots, dev slots 100-111, 1 instance), no NMT, one JSON per run.
//   MC_HEAP_GB=2 [PHYSFIX_MEMO=1] [NODE_OPTIONS="--max-old-space-size=384 --max-semi-space-size=2"] node analysis/measure/a1a2_ram.js <label> [minutes=6]
// Output: logs/a1a2_<label>.json (per-process WS/Priv at 3/4/5 min, MSPT, loopDelayMs p99, timeouts)
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { execFileSync } = require('node:child_process')
const { runBatch, SLOTS, readDifficulty } = require('../../bot/eval.js')

const LABEL = process.argv[2] || 'run'
const MINUTES = Number(process.argv[3]) || 6
const OUT = path.join(__dirname, '..', '..', 'logs', `a1a2_${LABEL}.json`)
const T = (min) => min * 60000
const out = { label: LABEL, env: { memo: process.env.PHYSFIX_MEMO, nodeOptions: process.env.NODE_OPTIONS }, samples: [], tick: [], mspt: [], cpu: null }

const ps = (script) => execFileSync('powershell', ['-NoProfile', '-Command', script], { encoding: 'utf8' })

// Per-process memory and CPU seconds of the java server and of every node process descended from this one.
function procs(javaPid) {
  const raw = ps(`$all = Get-CimInstance Win32_Process -Filter "Name='node.exe' or Name='java.exe'"
$mine = @(${process.pid}); do { $n = $all | Where-Object { $mine -contains $_.ParentProcessId -and $mine -notcontains $_.ProcessId }; $mine += $n.ProcessId } while ($n)
$ids = $mine + ${javaPid}
Get-Process -Id $ids -ErrorAction SilentlyContinue | ForEach-Object { [pscustomobject]@{ pid=$_.Id; name=$_.ProcessName; ws=$_.WorkingSet64; priv=$_.PrivateMemorySize64; cpu=$_.TotalProcessorTime.TotalSeconds } } | ConvertTo-Json -Compress`)
  const v = JSON.parse(raw)
  return Array.isArray(v) ? v : [v]
}

function sampleProcs(javaPid, label) {
  const list = procs(javaPid)
  const t = Date.now()
  const s = { label, t, freeGB: os.freemem() / 2 ** 30, list }
  out.samples.push(s)
  return s
}

// Collects every console line printed within `ms` after the command (tick query is multi-line).
async function consoleLines(server, cmd, ms = 2500) {
  const lines = []
  const h = (l) => lines.push(l.replace(/\u001b\[[\d;]*m/g, ''))
  server.lines.on('line', h)
  server.command(cmd)
  await new Promise(r => setTimeout(r, ms))
  server.lines.off('line', h)
  return lines
}

function cpuSummary(a, b, cores) {
  const dt = (b.t - a.t) / 1000
  const sum = (s, f) => s.list.filter(f).reduce((x, p) => x + p.cpu, 0)
  const java = (sum(b, p => p.name === 'java') - sum(a, p => p.name === 'java')) / dt
  const node = (sum(b, p => p.name === 'node') - sum(a, p => p.name === 'node')) / dt
  return { windowS: dt, javaCores: java, nodeCores: node, javaPctOfAll: 100 * java / cores, nodePctOfAll: 100 * node / cores, totalPctOfAll: 100 * (java + node) / cores }
}

function sleepUntil(ms) { return new Promise(r => setTimeout(r, Math.max(0, ms))) }

function schedule(server, t0) {
  const cores = os.cpus().length
  const run = async () => {
    await sleepUntil(t0 + T(3) - Date.now())
    const a = sampleProcs(server.pid, 'A@3m')
    out.tick.push({ at: '3m', lines: await consoleLines(server, 'tick query') })
    out.mspt.push({ at: '3m', lines: await consoleLines(server, 'mspt', 1500) })
    await sleepUntil(t0 + T(4) - Date.now())
    sampleProcs(server.pid, 'mid@4m')
    out.tick.push({ at: '4m', lines: await consoleLines(server, 'tick query') })
    await sleepUntil(t0 + T(5) - Date.now())
    const b = sampleProcs(server.pid, 'B@5m')
    out.tick.push({ at: '5m', lines: await consoleLines(server, 'tick query') })
    out.mspt.push({ at: '5m', lines: await consoleLines(server, 'mspt', 1500) })
    out.cpu = { cores, ...cpuSummary(a, b, cores) }
    fs.writeFileSync(OUT, JSON.stringify(out, null, 1))
  }
  const p = run().catch(e => { out.error = e.message; fs.writeFileSync(OUT, JSON.stringify(out, null, 1)) })
  return () => p
}

// Compact result: node WS/Priv sums per sample, java WS, mean of per-bot loop p99, timeouts.
function summarize() {
  const mb = (b) => Math.round(b / 2 ** 20)
  const samples = out.samples.map(s => {
    const node = s.list.filter(p => p.name === 'node').sort((a, b) => a.ws - b.ws)
    const java = s.list.find(p => p.name === 'java')
    const workers = node.slice(1)
    return { label: s.label, freeGB: +s.freeGB.toFixed(2), parentWsMB: mb(node[0].ws), workersWsMB: workers.map(p => mb(p.ws)), workersWsSumMB: mb(workers.reduce((x, p) => x + p.ws, 0)), workersPrivSumMB: mb(workers.reduce((x, p) => x + p.priv, 0)), javaWsMB: mb(java.ws), javaPrivMB: mb(java.priv) }
  })
  const p99 = out.rowsSummary.map(r => r.loopDelayMs?.p99).filter(Number.isFinite).sort((a, b) => a - b)
  const timeouts = out.rowsSummary.filter(r => r.reason === 'timeout').length
  return { samples, loopP99: { min: p99[0], median: p99[p99.length >> 1], max: p99[p99.length - 1] }, timeouts, reasons: out.rowsSummary.map(r => r.reason) }
}

async function main() {
  const slots = SLOTS.filter(s => s.id >= 100 && s.id <= 111)
  if (slots.length !== 12) throw new Error(`expected 12 dev slots, got ${slots.length}`)
  let waitDone
  const rows = await runBatch(slots, MINUTES, readDifficulty(), { onStart: (server) => { waitDone = schedule(server, Date.now()); return () => {} } })
  await waitDone?.()
  out.rowsSummary = rows.map(r => ({ slot: r.slot, reason: r.reason, deposited: r.deposited, loopDelayMs: r.loopDelayMs, tickRate: r.tickRate }))
  out.summary = summarize()
  fs.writeFileSync(OUT, JSON.stringify(out, null, 1))
  console.log('a1a2 done', OUT)
}

main().catch(e => { console.error(e); process.exit(1) })
