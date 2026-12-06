// Chat reply for an item the planner cannot run yet (F2.5): "entendi X (precisa de T), mas por enquanto só consigo coletar diamante".
// Pure. Tool and block data come from items.js (itemGoal); only the display names live here.
// Diamond is executable, so it gets null, as do unknown items.
const { itemGoal, canRun } = require('../items.js')

const NAMES = {
  pt: { log: 'madeira', cobblestone: 'pedra', raw_iron: 'ferro', iron_ingot: 'lingote de ferro' },
  en: { log: 'wood', cobblestone: 'cobblestone', raw_iron: 'raw iron', iron_ingot: 'iron ingot' },
}
const TOOLS = {
  pt: { wooden_pickaxe: 'picareta de madeira', stone_pickaxe: 'picareta de pedra', iron_pickaxe: 'picareta de ferro' },
  en: { wooden_pickaxe: 'wooden pickaxe', stone_pickaxe: 'stone pickaxe', iron_pickaxe: 'iron pickaxe' },
}

// understoodReply('raw_iron', 5) -> 'entendi 5 ferro (precisa de picareta de pedra), mas por enquanto só consigo coletar diamante'
function understoodReply(item, count, lang = 'pt') {
  if (canRun(item)) return null
  const goal = itemGoal(item, count)
  if (!goal) return null
  if (lang === 'en') {
    const need = goal.toolMin ? `needs ${TOOLS.en[goal.toolMin] ?? goal.toolMin}` : 'needs no tool'
    return `understood: ${count} ${NAMES.en[item] ?? item} (${need}), but for now I can only collect diamond`
  }
  const need = goal.toolMin ? `precisa de ${TOOLS.pt[goal.toolMin] ?? goal.toolMin}` : 'não precisa de ferramenta'
  return `entendi ${count} ${NAMES.pt[item] ?? item} (${need}), mas por enquanto só consigo coletar diamante`
}

module.exports = { understoodReply }
