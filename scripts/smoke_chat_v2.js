// Live smoke test of CHAT_V2 on a LOCAL flat server only (127.0.0.1:25565, online-mode=false, whitelist).
// Usage: node scripts/smoke_chat_v2.js   (refuses to run if java is already running)
// Starts the server and the bot itself, drives Owner and a whitelisted stranger (Bot0), kills everything at the end.
// Pairing code is read from the bot's stdout only. Owner store goes to a temp dir, not logs/owner.json.
const path = require('node:path')
const os = require('node:os')
const fs = require('node:fs')
const { spawn, execFileSync } = require('node:child_process')

const BOT_DIR = path.join(__dirname, '..', 'bot')
const req = require('node:module').createRequire(path.join(BOT_DIR, 'bot.js'))
const mineflayer = req('mineflayer')
const { startServer } = require(path.join(BOT_DIR, 'server.js'))

const sleep = ms => new Promise(r => setTimeout(r, ms))
const results = []
const check = (name, ok, evidence) => { results.push({ name, ok }); console.log(`${ok ? 'PASS' : 'FAIL'} ${name} :: ${evidence}`) }

function javaRunning() {
  try { return /java\.exe/i.test(execFileSync('tasklist', ['/FI', 'IMAGENAME eq java.exe', '/NH'], { encoding: 'utf8' })) } catch { return false }
}

function client(username) {
  const c = mineflayer.createBot({ host: '127.0.0.1', port: 25565, username, version: '1.21.11' })
  c.heard = [] // everything addressed to this client: whispers and public chat from the bot
  c.on('messagestr', s => c.heard.push(s))
  c.whispers = () => c.heard.filter(s => /whispers to you:/.test(s)).map(s => s.split('whispers to you:')[1].trim())
  c.mark = () => c.heard.length
  c.since = i => c.heard.slice(i)
  return new Promise((resolve, reject) => {
    c.once('spawn', () => resolve(c))
    c.once('error', reject)
    c.once('kicked', r => reject(new Error(`${username} kicked: ${JSON.stringify(r)}`)))
  })
}

function startBot(env, store) {
  const e = { ...process.env, MC_HEAP_GB: '2', CHAT_OWNER_STORE: store, OWNER: 'Owner' }
  for (const k of ['CHAT_V2', 'CHAT_AUTH', 'OWNER_UUID', 'ALLOW_OFFLINE_OWNER']) delete e[k]
  const proc = spawn(process.execPath, ['-e', "require('./bot.js').createBot()"], { cwd: BOT_DIR, env: { ...e, ...env }, stdio: ['ignore', 'pipe', 'pipe'] })
  const out = { text: '', proc, spawned: false }
  const feed = d => { out.text += d.toString() }
  proc.stdout.on('data', feed)
  proc.stderr.on('data', feed)
  return out
}

async function waitFor(fn, ms, what) {
  const end = Date.now() + ms
  while (Date.now() < end) { if (fn()) return; await sleep(200) }
  throw new Error(`timeout: ${what}`)
}

async function expectWhisper(c, from, pred, ms = 4000) {
  const start = c.mark()
  const end = Date.now() + ms
  while (Date.now() < end) {
    const w = c.since(start).find(s => s.includes('whispers to you:') && pred(s.split('whispers to you:')[1].trim()))
    if (w) return w
    await sleep(100)
  }
  return null
}

async function silence(c, send, ms = 3000) {
  const start = c.mark()
  send()
  await sleep(ms)
  return c.since(start).filter(s => /^DiamondBot whispers to you:|^<DiamondBot>/.test(s)) // own echo ("You whisper to", "<Bot0>") is not a bot reaction
}

async function phaseV2(owner, stranger, botOut) {
  // (1) stranger cannot order anything
  let r = await silence(stranger, () => stranger.chat('/msg DiamondBot !get diamond 1'))
  check('1a stranger "!get diamond 1" whisper -> no reply/order', r.length === 0, JSON.stringify(r))
  await sleep(2200)
  r = await silence(stranger, () => stranger.chat('/msg DiamondBot colete diamante'))
  check('1b stranger "colete diamante" whisper -> no reply/order', r.length === 0, JSON.stringify(r))
  await sleep(2200)
  r = await silence(stranger, () => stranger.chat('DiamondBot colete diamante 1'))
  check('1c stranger public "DiamondBot colete diamante 1" -> no reply/order', r.length === 0, JSON.stringify(r))

  // (2) pairing via the code printed in the bot terminal
  const code = /Pairing code[^:]*: (\d{6})/.exec(botOut.text)?.[1]
  check('2a pairing code printed in bot terminal', Boolean(code), code ? 'code found (not shown)' : botOut.text.slice(-200))
  const pre = await expectWhisper(owner, 'DiamondBot', () => true, 1)
  const before = owner.mark()
  owner.chat('/msg DiamondBot !status')
  await sleep(2500)
  check('2b owner before pairing gets no reply', owner.since(before).every(s => !/whispers to you:/.test(s)) && pre === null, JSON.stringify(owner.since(before)))
  owner.chat(`/msg DiamondBot pair ${code}`)
  const paired = await expectWhisper(owner, 'DiamondBot', t => /Paired/.test(t))
  check('2c owner whisper "pair <code>" -> Paired', Boolean(paired), String(paired))
  check('2d code appears once in bot output (not echoed after use)', botOut.text.split(code).length === 2, `offline-uuid warning logged: ${/offline-mode/.test(botOut.text)}`)

  // (3) authorised commands
  owner.chat('/msg DiamondBot !status')
  const st = await expectWhisper(owner, 'DiamondBot', t => /^hp=/.test(t))
  check('3a owner whisper !status -> whisper reply', Boolean(st), String(st))
  await sleep(2200)
  owner.chat('/msg DiamondBot !get diamond 99999')
  const cap = await expectWhisper(owner, 'DiamondBot', t => t === 'Quantidade maxima: 2304.')
  check('3b owner !get diamond 99999 -> "Quantidade maxima: 2304."', Boolean(cap), String(cap))

  // stranger still blocked after pairing
  await sleep(2200)
  r = await silence(stranger, () => stranger.chat('/msg DiamondBot !status'))
  check('3c stranger !status after pairing -> no reply', r.length === 0, JSON.stringify(r))

  // (5) public chat from the owner
  await sleep(2200)
  r = await silence(owner, () => owner.chat('status'))
  check('5a owner public unaddressed "status" -> ignored', r.length === 0, JSON.stringify(r))
  await sleep(2200)
  const mark = owner.mark()
  owner.chat('DiamondBot status')
  const addressed = await expectWhisper(owner, 'DiamondBot', t => /^hp=/.test(t))
  check('5b owner public "DiamondBot status" -> answered by whisper (design: addressed owner chat works)', Boolean(addressed), String(addressed ?? owner.since(mark)))
  await sleep(2200)
  owner.chat('!status')
  const bang = await expectWhisper(owner, 'DiamondBot', t => /^hp=/.test(t))
  check('5c owner public "!status" -> answered by whisper (design: ! commands work in chat)', Boolean(bang), String(bang))
}

async function phaseLockout(stranger, owner) {
  // fresh pairing session needed: the previous bot is already paired, so this runs on its own bot (see main)
  const before = stranger.mark()
  for (let i = 0; i < 5; i++) { stranger.chat('/msg DiamondBot pair x'); await sleep(400) }
  const invalid = stranger.since(before).filter(s => /Invalid code/.test(s)).length
  await sleep(500)
  const b2 = stranger.mark()
  stranger.chat('/msg DiamondBot pair 000000')
  const locked = await expectWhisper(stranger, 'DiamondBot', t => /locked/i.test(t))
  check('4a 5 wrong "pair x" -> Invalid code replies', invalid >= 4, `invalid replies=${invalid}`)
  check('4b 6th attempt -> "Pairing is locked" (lockout confirmed; low DoS: owner is locked out too)', Boolean(locked), String(locked ?? stranger.since(b2)))
  return locked
}

async function phaseLegacy(owner, stranger) {
  const m = owner.mark()
  owner.chat('!status')
  await waitFor(() => owner.since(m).some(s => /hp=/.test(s)), 5000, 'legacy reply').catch(() => {})
  const reply = owner.since(m).find(s => /hp=/.test(s))
  check('6a CHAT_V2 unset: owner public "!status" -> public reply (legacy path)', Boolean(reply), String(reply))
  await sleep(1000)
  const r = await silence(stranger, () => stranger.chat('!status'))
  check('6b CHAT_V2 unset: stranger "!status" -> ignored', r.length === 0, JSON.stringify(r))
}

async function main() {
  if (javaRunning()) throw new Error('java already running (server/eval?); refusing to start. Stop it first.')
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'smoke-chat-v2-'))
  const cleanup = []
  let srv
  const bots = []
  const killAll = async () => {
    for (const c of cleanup) try { c.end() } catch { /* already closed */ }
    for (const b of bots) try { b.proc.kill() } catch { /* already dead */ }
    if (srv) { try { await Promise.race([srv.stop(), sleep(20000)]) } catch { /* ignore */ } srv.kill() }
    fs.rmSync(tmp, { recursive: true, force: true })
  }
  process.on('SIGINT', () => killAll().finally(() => process.exit(130)))
  try {
    console.log('starting local server (flat world, 127.0.0.1:25565)...')
    srv = await startServer('server', { heapGb: 2 })
    // v2 / pairing bot
    const botV2 = startBot({ CHAT_V2: '1', CHAT_AUTH: 'pairing' }, path.join(tmp, 'owner.json'))
    bots.push(botV2)
    await waitFor(() => /Pairing code/.test(botV2.text), 60000, 'bot pairing code')
    await sleep(3000)
    const owner = await client('Owner'); cleanup.push(owner)
    const stranger = await client('Bot0'); cleanup.push(stranger)
    await sleep(2000)
    await phaseV2(owner, stranger, botV2)
    botV2.proc.kill(); await sleep(4000)

    // lockout on a fresh pairing session (new store, fresh bot)
    const botL = startBot({ CHAT_V2: '1', CHAT_AUTH: 'pairing' }, path.join(tmp, 'owner2.json'))
    bots.push(botL)
    await waitFor(() => /Pairing code/.test(botL.text), 60000, 'bot2 pairing code')
    await sleep(3000)
    await phaseLockout(stranger, owner)
    botL.proc.kill(); await sleep(4000)

    // legacy path
    const botLeg = startBot({ ALLOW_OFFLINE_OWNER: '1' }, path.join(tmp, 'owner3.json'))
    bots.push(botLeg)
    await sleep(15000)
    await phaseLegacy(owner, stranger)
  } finally {
    await killAll()
  }
  const failed = results.filter(r => !r.ok)
  console.log(`\n${results.length - failed.length}/${results.length} passed`)
  process.exitCode = failed.length ? 1 : 0
}

main().then(() => process.exit(), e => { console.error(e); process.exit(2) })
