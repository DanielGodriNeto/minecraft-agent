const { test } = require('node:test')
const assert = require('node:assert')
const { parseChat } = require('../bot/chat/parse.js')
const { itemGoal, isChatItem, canRun, CHAT_ITEMS } = require('../bot/items.js')
const { GROUPS, SOURCES } = require('../bot/planner.js')

const ask = text => parseChat({ sender: 'Alice', text: `!${text}`, botName: 'DiamondBot', isOwner: () => true })
const NINE = ['oak', 'spruce', 'birch', 'jungle', 'acacia', 'dark_oak', 'mangrove', 'cherry', 'pale_oak'].map(w => `${w}_log`)

// phrase -> [item, minimum tool]
const PHRASES = [
  ['colete madeira 10', 'log', null], ['get wood 10', 'log', null], ['colete log 10', 'log', null],
  ['colete pedra 10', 'cobblestone', 'wooden_pickaxe'], ['get stone 10', 'cobblestone', 'wooden_pickaxe'],
  ['colete ferro 10', 'raw_iron', 'stone_pickaxe'], ['get iron 10', 'raw_iron', 'stone_pickaxe'],
  ['colete lingote 10', 'iron_ingot', 'stone_pickaxe'], ['get iron ingot 10', 'iron_ingot', 'stone_pickaxe'],
  ['colete diamante 10', 'diamond', 'iron_pickaxe'], ['get diamond 10', 'diamond', 'iron_pickaxe'],
]
for (const [phrase, item, tool] of PHRASES) {
  test(`chat: ${phrase}`, () => {
    const intent = ask(phrase)
    assert.deepEqual(intent, { kind: 'goal', item, count: 10 })
    const goal = itemGoal(intent.item, intent.count)
    assert.equal(goal.toolMin, tool)
    assert.ok(goal.blocks.length > 0)
  })
}

test('wood is exactly the 9 overworld log species', () => {
  assert.deepEqual(itemGoal('log', 1).blocks, NINE)
  assert.deepEqual(GROUPS.log, NINE)
  for (const b of itemGoal('log', 1).blocks) assert.ok(/^[a-z_]+_log$/.test(b) && !/stripped_|_wood|_planks|_stem/.test(b), b)
})

test('wood words never match stripped, planks, wood-block or stem items', () => {
  for (const phrase of ['colete stripped oak log', 'colete tabua', 'colete planks']) {
    const intent = ask(phrase)
    assert.ok(intent.kind !== 'goal' || itemGoal(intent.item, 1).blocks.every(b => b.endsWith('_log')), phrase)
  }
})

test('iron_ingot is mined as raw_iron then smelted; others are not smelted', () => {
  assert.deepEqual(itemGoal('iron_ingot', 1).blocks, SOURCES.raw_iron.blocks)
  assert.equal(itemGoal('iron_ingot', 1).smelt, true)
  assert.equal(itemGoal('raw_iron', 1).smelt, false)
  assert.deepEqual(itemGoal('cobblestone', 1).blocks, SOURCES.stone.blocks)
  assert.deepEqual(itemGoal('diamond', 1).blocks, SOURCES.diamond.blocks)
})

test('only diamond is executable; unknown items have no goal', () => {
  assert.deepEqual(CHAT_ITEMS.filter(canRun), ['diamond'])
  assert.equal(itemGoal('coal', 1), null)
  assert.equal(isChatItem('bucket'), false)
})

test('count cap is unchanged', () => {
  assert.equal(ask('colete madeira 2305').kind, 'unknown')
  assert.equal(ask('colete madeira 2304').count, 2304)
})
