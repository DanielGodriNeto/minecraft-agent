const fs = require('node:fs')
const path = require('node:path')
const mineflayer = require('mineflayer')
const { pathfinder } = require('mineflayer-pathfinder')
const { parseCommand, isOverCapGet, isOwner, MAX_COUNT } = require('./commands.js')
const { parseChat, createRateLimiter } = require('./chat/parse.js')
const { createAuth, isOfflineUuid } = require('./chat/auth.js')
const { trackRecipeBook, runSkill, skillMovements } = require('./skills.js')
const { itemGoal } = require('./items.js')
const { runObjective, stopObjective } = require('./agent.js')
const { keepHitboxOutOfBlocks, patchItemEnchants } = require('./physicsfix.js')

patchItemEnchants()

const authFromEnv = () => ({
  ownerName: process.env.OWNER || 'Owner',
  ownerUuid: process.env.OWNER_UUID,
  allowOffline: process.env.ALLOW_OFFLINE_OWNER === '1',
})

function status(bot) {
  const p = bot.entity.position
  const counts = {}
  for (const i of bot.inventory.items()) counts[i.name] = (counts[i.name] || 0) + i.count
  const run = bot.objectiveRun
  const objective = run ? `${run.objective.item} ${run.objective.count}` : 'idle'
  const storage = bot.storage ? `${bot.storage.x},${bot.storage.y},${bot.storage.z}` : 'unset'
  return `hp=${bot.health} food=${bot.food} pos=${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)} ` +
    `objective=${objective} stored=${run?.deposited ?? 0} storage=${storage} inv=${JSON.stringify(counts)}`
}

function setStorage(bot, pos, owner, say = m => bot.chat(m)) {
  const chest = pos ?? bot.findBlock({ matching: bot.registry.blocksByName.chest.id, point: owner.entity?.position, maxDistance: 16 })?.position
  if (!chest) return say('No chest within 16 blocks of you.')
  bot.storage = { x: chest.x, y: chest.y, z: chest.z }
  say(`Storage set to ${chest.x},${chest.y},${chest.z}.`)
}

async function startObjective(bot, { item, count }, say = m => bot.chat(m)) {
  if (!bot.storage) return say('Set storage first with !store.')
  stopObjective(bot)
  await bot.objectivePromise // the old run must have unwound before a new one starts
  say(`Getting ${count} ${item}.`)
  const running = runObjective(bot, { objective: { item, count }, home: bot.storage })
  bot.objectivePromise = running.catch(() => {})
  const result = await running
  say(`Objective ended (${result.reason}): deposited ${result.deposited} ${item}.`)
}

// Known chat items parse into a valid goal but the planner only runs diamond; anything else gets a plain refusal.
function unsupportedReply(item) {
  const goal = itemGoal(item, 1)
  if (!goal) return `I don't know how to get ${item}.`
  const tool = goal.toolMin ? ` (needs ${goal.toolMin})` : ''
  return `I understood ${item}${tool}, but I can only get diamond for now.`
}

function handleCommand(bot, command, owner, say = m => bot.chat(m)) {
  switch (command.cmd) {
    case 'overcap': return say(`Quantidade maxima: ${MAX_COUNT}.`)
    case 'status': return say(status(bot))
    case 'store': return setStorage(bot, command.pos, owner, say)
    case 'get': return startObjective(bot, command, say)
    case 'stop': return say(stopObjective(bot) ? 'Stopping.' : 'Nothing to stop.')
    case 'come':
      if (!owner.entity) return say("I can't see you.")
      stopObjective(bot)
      return runSkill(bot, 'approach', owner.entity)
    case 'unsupported': return say(unsupportedReply(command.item))
  }
}

// An over-cap !get is not a command, but the owner still gets told why it was refused.
const parseOrCap = message => parseCommand(message) ?? (isOverCapGet(message) ? { cmd: 'overcap' } : null)

// Pure dispatch. Legacy (v2 off): isOwner on the player + parseCommand, exactly as before.
// v2: sender comes from the chat/whisper event, owner check is uuid-based (createAuth), parseChat rate-limits.
// '!' commands (e.g. !store, which parseChat lacks) still work in v2 but only for the authorised owner.
function resolveCommand({ v2, username, message, player, botName, legacyAuth, auth, limiter, whisper = false }) {
  if (!v2) return isOwner(player, legacyAuth) ? parseOrCap(message) : null
  const uuid = player?.uuid
  const intent = parseChat({ sender: username, text: message, botName, isOwner: n => auth.isOwner(n, uuid), limiter, whisper })
  switch (intent.kind) {
    case 'status': case 'stop': case 'come': return { cmd: intent.kind }
    case 'goal': return intent.item === 'diamond' ? { cmd: 'get', item: 'diamond', count: intent.count } : { cmd: 'unsupported', item: intent.item }
    // commands.js fallback for '!' forms the parser lacks (!store, over-cap !get). Only after the owner passed parseChat (rate limit kept).
    case 'unknown': return message.trim().startsWith('!') && auth.isOwner(username, uuid) ? parseOrCap(message.trim()) : null
    default: return null
  }
}

function chatV2Auth(bot) {
  if (isOfflineUuid(process.env.OWNER_UUID) && process.env.ALLOW_OFFLINE_OWNER !== '1') {
    console.error('CHAT_V2 refused: OWNER_UUID is offline-derived (v3), so anyone can join with the owner name. Use a whitelist and set ALLOW_OFFLINE_OWNER=1 to override. Falling back to legacy chat.')
    return null
  }
  const mode = process.env.CHAT_AUTH === 'pairing' ? 'pairing' : 'online'
  // online mode without OWNER_UUID would fall back to name matching; refuse that (no owner at all).
  const owner = process.env.OWNER_UUID ? { name: process.env.OWNER || 'Owner', uuid: process.env.OWNER_UUID } : null
  const storePath = process.env.CHAT_OWNER_STORE || path.join(__dirname, '..', 'logs', 'owner.json')
  fs.mkdirSync(path.dirname(storePath), { recursive: true })
  const auth = createAuth({ mode, owner, storePath, log: console.error })
  bot.on('playerJoined', p => auth.onPlayerJoined(p.username, p.uuid))
  bot.on('playerLeft', p => auth.onPlayerLeft(p.username, p.uuid))
  bot.once('spawn', () => {
    for (const p of Object.values(bot.players)) auth.onPlayerJoined(p.username, p.uuid)
    auth.warnings.forEach(w => console.error(`WARNING: ${w}`))
    const pairing = auth.startPairingIfNeeded()
    if (pairing) console.log(`Pairing code (whisper "pair <code>" to the bot): ${pairing.code}`) // terminal only
  })
  return auth
}

function wireChatV2(bot) {
  const v2auth = chatV2Auth(bot)
  if (!v2auth) return false
  const limiter = createRateLimiter()
  const onMessage = (username, message, isWhisper) => {
    if (!bot.entity || username === bot.username) return
    const player = bot.players[username]
    const say = m => bot.whisper(username, m)
    if (isWhisper) {
      const paired = v2auth.handleWhisper(username, player?.uuid, message)
      if (paired.reply) return say(paired.reply)
    }
    const command = resolveCommand({ v2: true, username, message, player, botName: bot.username, auth: v2auth, limiter, whisper: isWhisper })
    if (command) Promise.resolve(handleCommand(bot, command, player, say)).catch(console.error)
  }
  bot.on('chat', (u, m) => onMessage(u, m, false))
  bot.on('whisper', (u, m) => onMessage(u, m, true))
  return true
}

function createBot(opts = {}, auth = authFromEnv()) {
  const options = { host: '127.0.0.1', port: 25565, username: 'DiamondBot', version: '1.21.11', ...opts }
  const bot = mineflayer.createBot(options)
  trackRecipeBook(bot)
  keepHitboxOutOfBlocks(bot)
  bot.skillLogPath = process.env.SKILL_LOG ?? path.join(__dirname, '..', 'logs', `skills-${options.username}.jsonl`)
  bot.loadPlugin(pathfinder)
  bot.once('spawn', () => bot.pathfinder.setMovements(skillMovements(bot)))
  bot.on('error', console.error)
  if (!(process.env.CHAT_V2 === '1' && wireChatV2(bot))) bot.on('chat', (username, message) => {
    const owner = bot.players[username]
    if (!bot.entity || !isOwner(owner, auth)) return
    const command = parseOrCap(message)
    if (command) Promise.resolve(handleCommand(bot, command, owner)).catch(console.error)
  })
  return bot
}

module.exports = { createBot, resolveCommand, chatV2Auth }
if (require.main === module) {
  const bot = createBot()
  bot.on('kicked', console.error)
}
