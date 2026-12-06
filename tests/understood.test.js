const { test } = require('node:test')
const assert = require('node:assert')
const { understoodReply } = require('../bot/chat/understood.js')

const TAIL = 'mas por enquanto só consigo coletar diamante'
const TAIL_EN = 'but for now I can only collect diamond'

test('madeira: no tool needed, pt reply', () => {
  assert.equal(understoodReply('log', 10), `entendi 10 madeira (não precisa de ferramenta), ${TAIL}`)
})

test('pedra: wooden pickaxe, pt reply', () => {
  assert.equal(understoodReply('cobblestone', 10), `entendi 10 pedra (precisa de picareta de madeira), ${TAIL}`)
})

test('ferro: stone pickaxe, pt reply', () => {
  assert.equal(understoodReply('raw_iron', 5), `entendi 5 ferro (precisa de picareta de pedra), ${TAIL}`)
})

test('lingote: iron ingot is mined with a stone pickaxe, then smelted', () => {
  assert.equal(understoodReply('iron_ingot', 3), `entendi 3 lingote de ferro (precisa de picareta de pedra), ${TAIL}`)
})

test('diamante: already executable, so no reply', () => {
  assert.equal(understoodReply('diamond', 10), null)
})

test('unknown items get no reply', () => {
  assert.equal(understoodReply('bucket', 1), null)
  assert.equal(understoodReply('coal', 1), null)
  assert.equal(understoodReply('xyz', 1), null)
})

test('en: same content in English', () => {
  assert.equal(understoodReply('log', 10, 'en'), `understood: 10 wood (needs no tool), ${TAIL_EN}`)
  assert.equal(understoodReply('cobblestone', 10, 'en'), `understood: 10 cobblestone (needs wooden pickaxe), ${TAIL_EN}`)
  assert.equal(understoodReply('raw_iron', 5, 'en'), `understood: 5 raw iron (needs stone pickaxe), ${TAIL_EN}`)
  assert.equal(understoodReply('iron_ingot', 3, 'en'), `understood: 3 iron ingot (needs stone pickaxe), ${TAIL_EN}`)
})

test('en: diamond still has no reply; default language is pt', () => {
  assert.equal(understoodReply('diamond', 10, 'en'), null)
  assert.equal(understoodReply('log', 10), understoodReply('log', 10, 'pt'))
})
