const { test } = require('node:test')
const assert = require('node:assert')
const { createPairingGuard, CODE_TTL_MS, LOCK_MS, MAX_ATTEMPTS } = require('../bot/chat/pairing_guard.js')

function clock(start = 1_000_000) {
  let t = start
  return { now: () => t, advance: ms => { t += ms } }
}
const make = (c, extra = {}) => createPairingGuard({ now: c.now, random: (a) => a, ...extra }) // random(a) -> a, so code is '100000'

test('defaults: 10 min code, 15 min lock, 5 attempts', () => {
  assert.equal(CODE_TTL_MS, 600_000)
  assert.equal(LOCK_MS, 900_000)
  assert.equal(MAX_ATTEMPTS, 5)
})

test('correct code passes once and is burned', () => {
  const c = clock()
  const g = make(c)
  const { code } = g.issue()
  assert.deepEqual(g.verify(code), { ok: true })
  assert.deepEqual(g.verify(code), { ok: false, reason: 'no_code' })
})

test('code expires after 10 min and is not regenerated automatically', () => {
  const c = clock()
  const g = make(c)
  const { code, expiresAt } = g.issue()
  assert.equal(expiresAt - c.now(), CODE_TTL_MS)
  c.advance(CODE_TTL_MS + 1)
  assert.deepEqual(g.verify(code), { ok: false, reason: 'expired' })
  assert.deepEqual(g.verify(code), { ok: false, reason: 'no_code' }) // gone; nothing new appeared
  assert.equal(g.state().hasCode, false)
  g.issue() // only an explicit issue creates a new code
  assert.equal(g.state().hasCode, true)
})

test('code still valid right up to 10 min', () => {
  const c = clock()
  const g = make(c)
  const { code } = g.issue()
  c.advance(CODE_TTL_MS)
  assert.deepEqual(g.verify(code), { ok: true })
})

test('wrong codes count down, 5th locks everything for 15 min', () => {
  const c = clock()
  const g = make(c)
  const { code } = g.issue()
  for (let i = 1; i < MAX_ATTEMPTS; i++) assert.deepEqual(g.verify('000000'), { ok: false, reason: 'invalid', attemptsLeft: MAX_ATTEMPTS - i })
  const locked = g.verify('000000')
  assert.equal(locked.reason, 'locked')
  assert.equal(locked.retryAt, c.now() + LOCK_MS)
  assert.equal(g.verify(code).reason, 'locked') // even the right code is refused during the lock
  c.advance(LOCK_MS - 1)
  assert.equal(g.verify(code).reason, 'locked')
})

test('after the lock the code has expired too (lock outlasts the code)', () => {
  const c = clock()
  const g = make(c)
  const { code } = g.issue()
  for (let i = 0; i < MAX_ATTEMPTS; i++) g.verify('x')
  c.advance(LOCK_MS)
  assert.deepEqual(g.verify(code), { ok: false, reason: 'expired' })
})

test('a correct code resets the failure count', () => {
  const c = clock()
  const g = make(c)
  g.issue()
  for (let i = 0; i < MAX_ATTEMPTS - 1; i++) g.verify('x')
  const { code } = g.issue()
  assert.deepEqual(g.verify(code), { ok: true })
  g.issue()
  for (let i = 0; i < MAX_ATTEMPTS - 1; i++) assert.equal(g.verify('x').reason, 'invalid')
  assert.equal(g.state().attempts, MAX_ATTEMPTS - 1)
})

test('non-string and padded input', () => {
  const c = clock()
  const g = make(c)
  const { code } = g.issue()
  assert.equal(g.verify(123456).reason, 'invalid')
  assert.equal(g.verify(undefined).reason, 'invalid')
  assert.deepEqual(g.verify(` ${code} `), { ok: true })
})

test('code is six digits from the injected RNG', () => {
  const g = createPairingGuard({ now: () => 0, random: (a, b) => { assert.deepEqual([a, b], [100000, 1000000]); return 987654 } })
  assert.equal(g.issue().code, '987654')
})
