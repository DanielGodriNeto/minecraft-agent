// Chat items (F2): the goals the owner may ask for by chat, with the minimum tool each needs.
// Pure. Only 'diamond' is executable end to end today (the planner is diamond-specific); see canRun.
const goals = require('./goals/goals.json').goals
const { SOURCES } = require('./planner.js')

const CHAT_ITEMS = ['log', 'cobblestone', 'raw_iron', 'iron_ingot', 'diamond']
const EXECUTABLE = new Set(['diamond'])
const SOURCE_KEY = { log: 'log', cobblestone: 'stone', raw_iron: 'raw_iron', iron_ingot: 'raw_iron', diamond: 'diamond' }

const isChatItem = item => CHAT_ITEMS.includes(item)
const canRun = item => EXECUTABLE.has(item)

// { item, count, blocks, toolMin, smelt } for a chat item, else null. iron_ingot is mined as raw_iron, then smelted.
function itemGoal(item, count) {
  if (!isChatItem(item)) return null
  const src = goals[item].source
  const mined = src.smelt ? goals[src.smelt].source : src
  return { item, count, blocks: SOURCES[SOURCE_KEY[item]].blocks, toolMin: mined.tool_min ?? null, smelt: Boolean(src.smelt) }
}

module.exports = { CHAT_ITEMS, isChatItem, canRun, itemGoal }
