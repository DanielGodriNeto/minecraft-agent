const { test } = require('node:test')
const assert = require('node:assert')
const { parseChat, createRateLimiter, MAX_TOKENS, MAX_COUNT, TOO_LONG_REPLY } = require('../bot/chat/parse.js')

const base = { botName: 'Bot', owners: ['Owner'] }
const say = (text, sender = 'Owner', extra = {}) => parseChat({ ...base, sender, text, ...extra })
const goal = (item, count) => ({ kind: 'goal', item, count })

const CASES = [
  // goals pt
  ['Bot, pegue diamantes', goal('diamond', 'max')],
  ['Bot, pegue 5 diamantes', goal('diamond', 5)],
  ['bot: consiga um diamante', goal('diamond', 1)],
  ['@Bot me traga dois diamantes', goal('diamond', 2)],
  ['Bot, minere todos os diamantes', goal('diamond', 'max')],
  ['Bot pega tudo de diamante', goal('diamond', 'max')],
  ['Bot, minere 10 diamantes por favor', goal('diamond', 10)],
  ['Bot, pegue diamantes para mim', goal('diamond', 'max')],
  ['Bot, me traga um monte de diamantes', goal('diamond', 'max')],
  ['Bot, pegue 3 ferro', goal('raw_iron', 3)],
  ['Bot, consiga uma picareta de ferro', goal('iron_pickaxe', 1)],
  ['Bot, faça um escudo', goal('shield', 1)],
  ['Bot, consiga um balde', goal('bucket', 1)],
  // goals en
  ['Bot, get diamond max', goal('diamond', 'max')],
  ['Bot, get 3 diamonds', goal('diamond', 3)],
  ['Bot, mine all diamonds', goal('diamond', 'max')],
  ['Bot: get me five iron', goal('raw_iron', 5)],
  ['Bot, craft an iron pickaxe', goal('iron_pickaxe', 1)],
  ['Bot, bring me a furnace', goal('furnace', 1)],
  // fuzzy typos
  ['Bot, pegue diamnates', goal('diamond', 'max')],
  ['Bot, get diamnod', goal('diamond', 1)],
  ['Bot, get 2 dimaond', goal('diamond', 2)],
  ['Bot, consiga picareta de fero', goal('iron_pickaxe', 1)],
  ['Bot, get irno', goal('raw_iron', 1)],
  // stop
  ['Bot, para', { kind: 'stop' }],
  ['Bot, pare', { kind: 'stop' }],
  ['Bot stop', { kind: 'stop' }],
  ['bot: STOP!', { kind: 'stop' }],
  ['Bot, para de minerar', { kind: 'stop' }],
  ['Bot, cancela tudo', { kind: 'stop' }],
  // status
  ['Bot, status', { kind: 'status' }],
  ['Bot, como está?', { kind: 'status' }],
  ['Bot, o que está fazendo?', { kind: 'status' }],
  ['Bot, what are you doing?', { kind: 'status' }],
  // come
  ['Bot, vem aqui', { kind: 'come' }],
  ['Bot, venha', { kind: 'come' }],
  ['Bot, come here', { kind: 'come' }],
  ['@Bot vem cá aqui', { kind: 'come' }],
  // unknown (owner + addressed, no rule matched)
  ['Bot, construa uma casa', { kind: 'unknown', text: 'Bot, construa uma casa' }],
  ['Bot, traga uma casa', { kind: 'unknown', text: 'Bot, traga uma casa' }],
  ['Bot, tudo bem?', { kind: 'unknown', text: 'Bot, tudo bem?' }],
  ['Bot, não pegue diamantes', { kind: 'unknown', text: 'Bot, não pegue diamantes' }],
  ["Bot, don't stop mining", { kind: 'unknown', text: "Bot, don't stop mining" }],
  ['Bot, pegue 0 diamantes', { kind: 'unknown', text: 'Bot, pegue 0 diamantes' }],
  ['Bot, pegue 99999 diamantes', { kind: 'unknown', text: 'Bot, pegue 99999 diamantes', reason: 'overcap' }],
  ['Bot', { kind: 'unknown', text: 'Bot' }],
]

for (const [text, expected] of CASES) {
  test(`chat: ${text}`, () => assert.deepStrictEqual(say(text), expected))
}

test('chat: ignores non-owners, unaddressed, spoofed text, bad input', () => {
  const ignored = [
    say('Bot, pegue diamantes', 'Stranger'),
    say('Bot, stop', 'Stranger'),
    say('<Owner> Bot, pegue diamantes', 'Stranger'),
    say('Owner: Bot, para', 'Stranger'),
    say('pegue diamantes'),
    say('stop'),
    say('Robot, pegue diamantes'),
    say('Botanist, stop'),
    say('oi pessoal'),
    say(''),
    say('Bot, pegue diamantes', null),
    parseChat({ ...base, sender: 'Owner', text: 42 }),
  ]
  for (const r of ignored) assert.deepStrictEqual(r, { kind: 'ignore' })
})

test('chat: owner and name match is case-insensitive; name anywhere', () => {
  assert.deepStrictEqual(say('Bot, pegue diamantes', 'owner'), goal('diamond', 'max'))
  assert.deepStrictEqual(say('pegue diamantes, BOT'), goal('diamond', 'max'))
  assert.deepStrictEqual(say('Bot, pegue diamantes', 'Boss', { owners: ['Owner', 'Boss'] }), goal('diamond', 'max'))
})

test('chat: rate limiter throttles per sender, never stop, unaddressed does not consume', () => {
  let t = 1000
  const limiter = createRateLimiter({ minIntervalMs: 2000, now: () => t })
  const owners = ['Owner', 'Boss']
  const run = (text, sender = 'Owner') => say(text, sender, { limiter, owners })
  assert.strictEqual(run('Bot, status').kind, 'status')
  assert.strictEqual(run('Bot, status').kind, 'ignore')
  assert.strictEqual(run('Bot, status', 'Boss').kind, 'status') // separate sender
  assert.strictEqual(run('Bot, stop').kind, 'stop') // stop bypasses
  t += 1999
  assert.strictEqual(run('Bot, status').kind, 'ignore')
  t += 1
  assert.strictEqual(run('Bot, status').kind, 'status')
  assert.strictEqual(run('ola pessoal').kind, 'ignore')
  assert.strictEqual(run('Bot, status').kind, 'ignore') // the earlier chatter did not reset the window wrongly
})

test('inherited object keys are not number words', () => {
  for (const t of ['bot pegue __proto__ diamante', 'bot pegue constructor diamantes', 'bot pegue toString diamante']) {
    const r = say(t)
    assert.equal(r.kind, 'goal', t)
    assert.ok(r.count === 'max' || Number.isInteger(r.count), t)
  }
  assert.deepEqual(say('bot pegue __proto__ diamante'), goal('diamond', 1))
})

test('isOwner predicate takes precedence over owners', () => {
  const isOwner = s => s === 'Real'
  assert.equal(say('bot stop', 'Owner', { isOwner }).kind, 'ignore') // in owners but fails predicate
  assert.equal(say('bot stop', 'Real', { isOwner }).kind, 'stop') // not in owners but passes
})

test('chat: over-cap order is flagged so the bot can answer (not silently ignored)', () => {
  assert.deepStrictEqual(say(`Bot, colete diamante ${MAX_COUNT + 1}`), { kind: 'unknown', text: `Bot, colete diamante ${MAX_COUNT + 1}`, reason: 'overcap' })
  assert.deepStrictEqual(say(`Bot, colete diamante ${MAX_COUNT}`), goal('diamond', MAX_COUNT))
})

test('chat: lines over the token cap are refused with a reason, stop still works', () => {
  const long = 'Bot, pegue ' + 'diamante '.repeat(MAX_TOKENS)
  assert.deepStrictEqual(say(long), { kind: 'unknown', text: long.trim(), reason: 'toolong' })
  assert.equal(TOO_LONG_REPLY, 'ordem longa demais, resuma')
  assert.equal(say('Bot, pare ' + 'x '.repeat(200)).kind, 'stop')
  const atCap = 'Bot, pegue ' + 'diamante '.repeat(MAX_TOKENS - 1)
  assert.notEqual(say(atCap).reason, 'toolong')
})

test('chat: 0 ordens em 50 frases neutras (PT e EN, sem verbo de comando)', () => {
  const neutral = [
    'Bot, eu colhi madeira ontem', 'Bot, hoje o dia estava bonito', 'Bot, eu fui para casa cedo',
    'Bot, a madeira da casa é de carvalho', 'Bot, minha picareta quebrou ontem', 'Bot, o servidor reiniciou de madrugada',
    'Bot, a noite foi muito longa', 'Bot, eu gosto de diamante bonito', 'Bot, ontem encontrei uma vaca perto do rio',
    'Bot, acho que vai chover amanhã', 'Bot, obrigado pela ajuda de ontem', 'Bot, tudo certo por aqui',
    'Bot, meu amigo chegou agora', 'Bot, a casa do vizinho tem janela azul', 'Bot, que legal esse seu projeto',
    'Bot, sim, eu concordo com você', 'Bot, a madeira molhada não queima', 'Bot, eu pensei em comprar pão',
    'Bot, o ferro do forno esfriou', 'Bot, ontem a gente jogou bola na praça', 'Bot, nossa equipe venceu o jogo',
    'Bot, a lua está linda hoje', 'Bot, eu li um livro interessante', 'Bot, o céu ficou roxo no fim da tarde',
    'Bot, bom dia pessoal',
    'Bot, I collected wood yesterday', 'Bot, the server restarted last night', 'Bot, I went to the store earlier',
    'Bot, that was a really long day', 'Bot, I think it will rain tomorrow', 'Bot, thanks for the help earlier',
    'Bot, we won the game last week', 'Bot, my pickaxe broke yesterday', 'Bot, the sky looks great today',
    'Bot, I read an interesting book', 'Bot, they built a house near the river', 'Bot, good morning everyone',
    'Bot, I love this weather', 'Bot, yesterday I saw a cow near the river', 'Bot, so the team finished early today',
    'Bot, nice work on the farm', 'Bot, the furnace was hot all day', 'Bot, I had lunch with friends',
    'Bot, honestly that was funny', 'Bot, sounds good to me', 'Bot, the diamonds in that museum are famous',
    'Bot, I always wanted a dog', 'Bot, lol that was wild', 'Bot, the weather is nice and warm',
    'Bot, hope you are doing well',
  ]
  assert.equal(neutral.length, 50)
  const orders = neutral.map(t => [t, say(t).kind]).filter(([, k]) => ['goal', 'stop', 'status', 'come'].includes(k))
  assert.deepStrictEqual(orders, [])
})
