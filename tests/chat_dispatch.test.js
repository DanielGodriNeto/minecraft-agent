const { test } = require('node:test')
const assert = require('node:assert')
const { resolveCommand } = require('../bot/bot.js')
const { createAuth } = require('../bot/chat/auth.js')

const UUID = '4d3c2b1a-0000-4000-8000-000000000001' // v4 (online)
const player = { username: 'Alice', uuid: UUID }
const legacyAuth = { ownerName: 'Alice', ownerUuid: UUID, allowOffline: false }
const auth = createAuth({ mode: 'online', owner: { name: 'Alice', uuid: UUID } })
const base = { username: 'Alice', player, botName: 'DiamondBot', legacyAuth, auth }

test('flag off: legacy path, ! commands only, owner by player uuid', () => {
  const r = m => resolveCommand({ ...base, v2: false, message: m })
  assert.deepEqual(r('!get diamond 3'), { cmd: 'get', item: 'diamond', count: 3 })
  assert.equal(r('DiamondBot pare'), null)
  assert.equal(resolveCommand({ ...base, v2: false, message: '!stop', player: { username: 'Alice', uuid: 'x' } }), null)
})

test('flag on: natural chat by uuid, ! fallback, strangers ignored, spoofed uuid ignored', () => {
  const r = (m, extra = {}) => resolveCommand({ ...base, v2: true, message: m, ...extra })
  assert.deepEqual(r('DiamondBot pare'), { cmd: 'stop' })
  assert.deepEqual(r('!store 1 2 3'), { cmd: 'store', pos: { x: 1, y: 2, z: 3 } })
  assert.deepEqual(r('DiamondBot pegue 2 diamantes'), { cmd: 'get', item: 'diamond', count: 2 })
  assert.equal(r('DiamondBot pare', { player: { username: 'Alice', uuid: 'spoof' } }), null)
  assert.equal(r('!stop', { player: { username: 'Alice', uuid: 'spoof' } }), null)
  assert.equal(r('DiamondBot pare', { username: 'Bob', player: { username: 'Bob', uuid: UUID + '1' } }), null)
  assert.equal(r('hello there'), null)
})
