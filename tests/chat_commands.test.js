const { test } = require('node:test')
const assert = require('node:assert')
const { resolveCommand } = require('../bot/bot.js')
const { createAuth } = require('../bot/chat/auth.js')
const { normalize } = require('../bot/chat/normalize.js')

const UUID = '4d3c2b1a-0000-4000-8000-000000000001'
const auth = createAuth({ mode: 'online', owner: { name: 'Alice', uuid: UUID } })
const base = { v2: true, username: 'Alice', player: { username: 'Alice', uuid: UUID }, botName: 'DiamondBot', auth }
const run = (message, extra = {}) => resolveCommand({ ...base, message, ...extra })
const get = (count, item = 'diamond') => ({ cmd: 'get', item, count })

test('normalize strips accents and lowercases', () => {
  assert.equal(normalize('Está ÇÃO'), 'esta cao')
})

const VALID = [
  ['DiamondBot colete diamante 64', get(64)],
  ['DiamondBot, colete diamante max', get('max')],
  ['diamondbot colete 5 diamantes', get(5)],
  ['DiamondBot pegue 2 diamantes', get(2)],
  ['DiamondBot get diamond 3', get(3)],
  ['DiamondBot, pare', { cmd: 'stop' }],
  ['DiamondBot stop', { cmd: 'stop' }],
  ['DiamondBot por favor pare', { cmd: 'stop' }],
  ['DiamondBot estado', { cmd: 'status' }],
  ['DiamondBot, como está?', { cmd: 'status' }],
  ['DiamondBot venha', { cmd: 'come' }],
  ['DiamondBot, vem aqui', { cmd: 'come' }],
  ['<Alice> DiamondBot pare', { cmd: 'stop' }],
  ['[Admin] <Alice> DiamondBot colete diamante 64', get(64)],
  ['[VIP] DiamondBot estado', { cmd: 'status' }],
  ['<Alice>: DiamondBot venha', { cmd: 'come' }],
  ['!get diamond 3', get(3)],
  ['!get diamond max', get('max')],
  ['!stop', { cmd: 'stop' }],
  ['!status', { cmd: 'status' }],
  ['!come', { cmd: 'come' }],
  ['!colete diamante 64', get(64)],
  ['!pare', { cmd: 'stop' }],
  ['<Alice> !stop', { cmd: 'stop' }],
  ['!store', { cmd: 'store' }],
  ['!store 1 2 3', { cmd: 'store', pos: { x: 1, y: 2, z: 3 } }],
  ['!get diamond 2305', { cmd: 'overcap' }],
  ['DiamondBot colete madeira', { cmd: 'unsupported', item: 'log' }],
]

for (const [msg, expected] of VALID) test(`valid: ${msg}`, () => assert.deepEqual(run(msg), expected))

test('whisper needs no bot name', () => {
  assert.deepEqual(run('colete diamante 64', { whisper: true }), get(64))
  assert.deepEqual(run('colete diamante max', { whisper: true }), get('max'))
  assert.deepEqual(run('pare', { whisper: true }), { cmd: 'stop' })
  assert.deepEqual(run('estado', { whisper: true }), { cmd: 'status' })
  assert.deepEqual(run('venha', { whisper: true }), { cmd: 'come' })
})

test('public chat without ! or bot name is ignored', () => {
  for (const m of ['colete diamante 64', 'pare', 'estado', 'venha', 'get diamond 3', 'stop']) assert.equal(run(m), null, m)
})

test('prefix naming the bot does not address it', () => {
  assert.equal(run('[DiamondBot] pare'), null)
  assert.equal(run('<DiamondBot> colete diamante 3'), null)
})

test('strangers and spoofed uuids never trigger orders', () => {
  const spoof = { player: { username: 'Alice', uuid: 'spoof' } }
  const bob = { username: 'Bob', player: { username: 'Bob', uuid: UUID + '1' } }
  for (const m of ['DiamondBot pare', '!stop', '<Alice> !stop', 'DiamondBot colete diamante 64']) {
    assert.equal(run(m, spoof), null, m)
    assert.equal(run(m, bob), null, m)
    assert.equal(run(m, { ...spoof, whisper: true }), null, m)
  }
  assert.equal(run('<Alice> DiamondBot pare', bob), null) // sender is the event, never the text prefix
})

test('anchored: command token must lead; negations and unrelated verbs do not fire', () => {
  for (const m of ['DiamondBot eu colhi madeira ontem', 'DiamondBot ontem peguei diamante', 'DiamondBot ontem colete diamante',
    'DiamondBot nao pare', 'DiamondBot, nao colete diamante', 'DiamondBot, dont stop', 'DiamondBot colete diamnatesxx',
    'DiamondBot colete diamante 0', 'DiamondBot colete diamante 99999', 'DiamondBot', 'DiamondBot oi']) assert.equal(run(m), null, m)
})

const NEUTRAL = [
  'eu colhi madeira ontem', 'ontem peguei diamante', 'ontem eu achei um diamante enorme', 'vamos parar para comer',
  'alguem viu meu diamante', 'o estado do servidor esta bom', 'como foi o seu dia', 'qual o status do plugin',
  'eu vim aqui ontem', 'venho todo dia', 'peguei tres diamantes ontem', 'colhi trigo na fazenda', 'quem pegou meu ferro',
  'ele pegou ferro ontem', 'a fornalha esta quente', 'tem diamante na caverna', 'achei uma caverna enorme',
  'o bot esta lento hoje', 'nao pare de jogar', 'quit spamming please', 'i got diamonds yesterday', 'who took my iron',
  'where is the nether portal', 'can someone help me', 'nice build', 'gg', 'bom dia pessoal', 'boa noite',
  'preciso de ajuda com a casa', 'vamos minerar amanha', 'ontem minerei muito', 'meu estado de espirito esta otimo',
  'me empresta uma picareta', 'o diamante vale muito', 'diamante diamante diamante', 'quanto custa uma espada',
  'comprei um escudo', 'we collected wood earlier', 'she came here yesterday', 'the status page is down',
  'lol', 'alguem quer trocar ferro', 'cuidado com o creeper', 'vou dormir', 'meu amigo pegou a picareta',
  'eu faco isso depois', 'eles trouxeram madeira', 'what a nice day', 'cade o pessoal', 'aquele diamante e meu',
]

test('50 neutral sentences trigger no order (plain, plugin prefix, whisper, with bot name)', () => {
  assert.equal(NEUTRAL.length, 50)
  for (const s of NEUTRAL) {
    assert.equal(run(s), null, s)
    assert.equal(run(`<Alice> ${s}`), null, s)
    assert.equal(run(`[Rank] ${s}`), null, s)
    assert.equal(run(s, { whisper: true }), null, s)
    assert.equal(run(`DiamondBot ${s}`), null, s)
  }
})
