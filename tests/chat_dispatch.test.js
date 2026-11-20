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

test('chatV2Auth refuses offline-derived (v3) owner uuid unless ALLOW_OFFLINE_OWNER=1', () => {
  const { chatV2Auth } = require('../bot/bot.js')
  const { offlineUuid } = require('../bot/chat/auth.js')
  const bot = { on() {}, once() {} }
  const saved = { u: process.env.OWNER_UUID, a: process.env.ALLOW_OFFLINE_OWNER, s: process.env.CHAT_OWNER_STORE, e: console.error }
  console.error = () => {}
  try {
    process.env.OWNER_UUID = offlineUuid('Owner')
    delete process.env.ALLOW_OFFLINE_OWNER
    assert.strictEqual(chatV2Auth(bot), null)
    process.env.ALLOW_OFFLINE_OWNER = '1'
    assert.ok(chatV2Auth(bot))
    delete process.env.ALLOW_OFFLINE_OWNER
    process.env.OWNER_UUID = UUID
    assert.ok(chatV2Auth(bot))
  } finally {
    console.error = saved.e
    for (const [k, v] of [['OWNER_UUID', saved.u], ['ALLOW_OFFLINE_OWNER', saved.a]]) v === undefined ? delete process.env[k] : (process.env[k] = v)
  }
})

test('over-cap !get: owner gets the overcap reply in both modes, strangers and in-cap counts do not', () => {
  const over = '!get diamond 2305'
  assert.deepEqual(resolveCommand({ ...base, v2: false, message: over }), { cmd: 'overcap' })
  assert.deepEqual(resolveCommand({ ...base, v2: true, message: over }), { cmd: 'overcap' })
  assert.equal(resolveCommand({ ...base, v2: false, message: over, player: { username: 'Alice', uuid: 'x' } }), null)
  assert.equal(resolveCommand({ ...base, v2: true, message: over, player: { username: 'Alice', uuid: 'spoof' } }), null)
  assert.deepEqual(resolveCommand({ ...base, v2: true, message: '!get diamond 2304' }), { cmd: 'get', item: 'diamond', count: 2304 })
  assert.deepEqual(resolveCommand({ ...base, v2: false, message: '!get diamond 2304' }), { cmd: 'get', item: 'diamond', count: 2304 })
  assert.deepEqual(resolveCommand({ ...base, v2: false, message: '!get diamond 99999999999999999' }), { cmd: 'overcap' })
})
