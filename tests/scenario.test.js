const { test } = require('node:test')
const assert = require('node:assert')
const { scenarioCommands, isScenario } = require('../bot/scenario.js')
const { aroundSpot } = require('../analysis/measure/oracle.js')

test('s1_opens_pocket_then_tps_then_gives_nothing_extra', () => {
  const c = scenarioCommands('s1', 'Bot0', { x: 10, z: -4 })
  assert.deepStrictEqual(c.slice(0, 3), [
    'fill 9 -59 -5 11 -59 -3 deepslate', 'fill 9 -58 -5 11 -56 -3 air', 'tp Bot0 10.5 -58 -3.5'])
  assert.ok(c.includes('give Bot0 iron_pickaxe 1'))
  assert.ok(!c.some(x => x.includes('diamond')))
})

test('s4_carries_three_diamonds_and_s2_stays_on_the_surface', () => {
  assert.ok(scenarioCommands('s4', 'Bot1', { x: 0, z: 0 }).includes('give Bot1 diamond 3'))
  assert.ok(!scenarioCommands('s2', 'Bot1', { x: 0, z: 0 }).some(x => x.startsWith('tp ')))
  assert.ok(isScenario('s1') && !isScenario('base'))
})

test('oracle_counts_diamonds_around_slot_100', () => {
  assert.strictEqual(aroundSpot(6144, 7168).length, 131) // read from the pristine world's region files
})

test('s3_and_s3x_give_extra_iron_picks_at_depth', () => {
  assert.ok(scenarioCommands('s3', 'Bot0', { x: 0, z: 0 }).includes('give Bot0 iron_pickaxe 4'))
  assert.ok(scenarioCommands('s3x', 'Bot0', { x: 0, z: 0 }).includes('give Bot0 iron_pickaxe 10'))
})
