// Scenario tests: arm param gift=s1|s2|s4 starts the bot mid-game instead of from nothing, so one stage can be measured in minutes.
// The harness places the bot as usual (home chest on the surface), then applyScenario moves it and gives the kit.
//   s1: iron pickaxe + food at Y -58 under home. Metrics: diamonds mined vs the oracle count, time to first diamond.
//   s2: iron pickaxe + food at the surface. Metric: time to reach Y <= -55.
//   s4: s1 kit + 3 diamonds at Y -58. Metric: time to bank.
const path = require('node:path')
const DEEP_Y = -58
const REACHED_Y = -55
const KIT = { iron_pickaxe: 1, cooked_beef: 16 }
const SCENARIOS = {
  s1: { give: KIT, y: DEEP_Y },
  s2: { give: KIT },
  s4: { give: { ...KIT, diamond: 3 }, y: DEEP_Y },
  s3: { give: { ...KIT, iron_pickaxe: 4 }, y: DEEP_Y }, // s1 with spare picks: does yield scale with pick supply?
  s3x: { give: { ...KIT, iron_pickaxe: 10 }, y: DEEP_Y },
}

const isScenario = (name) => Object.hasOwn(SCENARIOS, name)

// Console commands for one bot: give the kit, and for depth scenarios open a lit-free 3x3x3 pocket on a deepslate floor and tp into it.
function scenarioCommands(name, user, spot) {
  const s = SCENARIOS[name]
  const commands = Object.entries(s.give).map(([item, n]) => `give ${user} ${item} ${n}`)
  if (s.y === undefined) return commands
  const { x, z } = spot
  commands.unshift(
    `fill ${x - 1} ${s.y - 1} ${z - 1} ${x + 1} ${s.y - 1} ${z + 1} deepslate`,
    `fill ${x - 1} ${s.y} ${z - 1} ${x + 1} ${s.y + 2} ${z + 1} air`,
    `tp ${user} ${x + 0.5} ${s.y} ${z + 0.5}`)
  return commands
}

async function applyScenario(server, bot, slot, name) {
  for (const cmd of scenarioCommands(name, bot.username, slot)) await server.command(cmd)
}

// Watches one run: diamonds mined (positive inventory deltas), first diamond, first bank, first time at depth.
function trackScenario(bot, slot, name, aroundSpot) {
  const t0 = Date.now()
  const at = {}
  const stamp = (key) => { at[key] ??= Date.now() - t0 }
  const count = () => bot.inventory.count(bot.registry.itemsByName.diamond.id)
  const gifted = SCENARIOS[name].give.diamond ?? 0 // arrives through the console after tracking starts: not mined
  let last = count(), gained = 0
  const onSlot = () => {
    const now = count()
    if (now > last) { gained += now - last; if (gained > gifted) stamp('firstDiamondMs') }
    last = now
  }
  const timer = setInterval(() => {
    if (bot.entity?.position.y <= REACHED_Y) stamp('reachedMs')
    if (bot.objectiveRun?.deposited > 0) stamp('bankMs')
  }, 1000)
  bot.inventory.on('updateSlot', onSlot)
  const oracle = SCENARIOS[name].y === undefined ? undefined : aroundSpot(slot.x, slot.z).length
  return {
    stop() { clearInterval(timer); bot.inventory.off('updateSlot', onSlot) },
    fields: () => ({ scenario: name, ...(oracle !== undefined && { oracle }), mined: Math.max(0, gained - gifted), ...at }),
  }
}

const oracleModule = () => require(path.join(__dirname, '..', 'analysis', 'measure', 'oracle.js'))

module.exports = { SCENARIOS, isScenario, scenarioCommands, applyScenario, trackScenario, oracleModule, DEEP_Y }
