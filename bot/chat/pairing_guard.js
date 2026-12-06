// Pairing guard: one-time code expiry (10 min, never regenerated automatically) and a global
// lockout (15 min) after repeated wrong codes. Pure: injected clock and RNG, no I/O.
// Not wired into auth.js yet (F3 owns that file); auth.js keeps its own copy of these rules for now.
const crypto = require('node:crypto')

const CODE_TTL_MS = 10 * 60_000
const LOCK_MS = 15 * 60_000
const MAX_ATTEMPTS = 5

function safeEqual(a, b) {
  const x = Buffer.from(a), y = Buffer.from(b)
  return x.length === y.length && crypto.timingSafeEqual(x, y)
}

function createPairingGuard({ now = Date.now, random = crypto.randomInt, codeTtlMs = CODE_TTL_MS, lockMs = LOCK_MS, maxAttempts = MAX_ATTEMPTS } = {}) {
  let code = null // { value, expiresAt }
  let attempts = 0
  let lockedUntil = 0

  // Issue a new code. Only an explicit call does this; expiry never triggers it.
  function issue() {
    const value = String(random(100000, 1000000))
    code = { value, expiresAt: now() + codeTtlMs }
    return { code: value, expiresAt: code.expiresAt }
  }

  // -> { ok: true } | { ok: false, reason: 'locked' | 'no_code' | 'expired' | 'invalid', retryAt?, attemptsLeft? }
  function verify(input) {
    const t = now()
    if (t < lockedUntil) return { ok: false, reason: 'locked', retryAt: lockedUntil }
    if (!code) return { ok: false, reason: 'no_code' }
    if (t > code.expiresAt) { code = null; return { ok: false, reason: 'expired' } } // expired codes are not counted as attempts
    const given = typeof input === 'string' ? input.trim() : ''
    if (safeEqual(given, code.value)) { code = null; attempts = 0; lockedUntil = 0; return { ok: true } } // burned on use
    attempts += 1
    if (attempts >= maxAttempts) {
      lockedUntil = t + lockMs
      attempts = 0
      return { ok: false, reason: 'locked', retryAt: lockedUntil }
    }
    return { ok: false, reason: 'invalid', attemptsLeft: maxAttempts - attempts }
  }

  const state = () => ({ hasCode: code !== null, attempts, lockedUntil })

  return { issue, verify, state }
}

module.exports = { createPairingGuard, CODE_TTL_MS, LOCK_MS, MAX_ATTEMPTS }
