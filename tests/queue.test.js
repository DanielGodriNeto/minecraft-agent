const { test } = require('node:test')
const assert = require('node:assert')
const { createOrderQueue, createChatOutput } = require('../bot/chat/queue.js')

const tenIn1s = q => Array.from({ length: 10 }, (_, i) => q.enqueue('u1', `o${i}`, i * 100))

test('F4.1 padrao 5 s: 10 ordens do mesmo UUID em 1 s -> 1 aceita, 9 "muito rapido"', () => {
  const q = createOrderQueue({ now: () => 0 })
  const res = tenIn1s(q)
  assert.equal(res.filter(r => r.ok).length, 1)
  for (const r of res.slice(1)) assert.match(r.reason, /^muito rápido, aguarde \d+ s$/)
  assert.equal(res[1].reason, 'muito rápido, aguarde 5 s')
})

test('F4.1 janela conta da ultima ordem ACEITA e libera depois de 5 s', () => {
  const q = createOrderQueue({ now: () => 0 })
  assert.equal(q.enqueue('u1', 'a', 0).ok, true)
  assert.equal(q.enqueue('u1', 'b', 4999).ok, false)
  assert.equal(q.enqueue('u1', 'c', 5000).ok, true)
})

test('F4.1 UUIDs diferentes nao se limitam entre si', () => {
  const q = createOrderQueue({})
  assert.equal(q.enqueue('a', 'x', 0).ok, true)
  assert.equal(q.enqueue('b', 'x', 0).ok, true)
  assert.equal(q.enqueue('c', 'x', 0).ok, true)
})

test('F4.2 com rateMs=0: 10 ordens em 1 s -> 3 aceitas e 7 "fila cheia"', () => {
  const q = createOrderQueue({ rateMs: 0 })
  const res = tenIn1s(q)
  assert.equal(res.filter(r => r.ok).length, 3)
  assert.deepEqual(res.slice(3).map(r => r.reason), Array(7).fill('fila cheia'))
})

test('F4.2 concluir uma ordem libera vaga; limite e por UUID', () => {
  const q = createOrderQueue({ rateMs: 0 })
  for (const o of ['a', 'b', 'c']) assert.equal(q.enqueue('u1', o, 0).ok, true)
  assert.equal(q.enqueue('u1', 'd', 0).reason, 'fila cheia')
  assert.equal(q.enqueue('u2', 'x', 0).ok, true)
  q.next()
  q.complete()
  assert.equal(q.enqueue('u1', 'd', 0).ok, true)
})

test('F4.3 FIFO global com uma ativa por vez', () => {
  const q = createOrderQueue({ rateMs: 0 })
  q.enqueue('u1', 'a1', 0)
  q.enqueue('u2', 'b1', 0)
  q.enqueue('u1', 'a2', 0)
  assert.deepEqual(q.next(), { uuid: 'u1', order: 'a1', t: 0 })
  assert.equal(q.next(), null, 'nao ativa outra enquanto ha ativa')
  assert.equal(q.complete().order, 'a1')
  assert.equal(q.next().order, 'b1')
  q.complete()
  assert.equal(q.next().order, 'a2')
  q.complete()
  assert.equal(q.next(), null)
  assert.equal(q.complete(), null)
})

test('F4.3 snapshot mostra ativa, fila e pendentes', () => {
  const q = createOrderQueue({ rateMs: 0 })
  q.enqueue('u1', 'a', 0)
  q.enqueue('u2', 'b', 0)
  q.next()
  assert.deepEqual(q.snapshot(), {
    active: { uuid: 'u1', order: 'a' },
    queue: [{ uuid: 'u2', order: 'b' }],
    pending: { u1: 1, u2: 1 },
  })
})

test('F4.5 stopAll aborta ativa, limpa fila, zera pendentes e devolve motivo em PT', () => {
  const q = createOrderQueue({ rateMs: 0 })
  q.enqueue('u1', 'a', 0)
  q.enqueue('u1', 'b', 0)
  q.enqueue('u1', 'c', 0)
  q.next()
  const r = q.stopAll()
  assert.equal(r.aborted.order, 'a')
  assert.equal(r.cleared.length, 2)
  assert.equal(r.reason, 'Parando: ordem ativa cancelada, 2 na fila removidas.')
  assert.deepEqual(q.snapshot(), { active: null, queue: [], pending: {} })
  assert.equal(q.enqueue('u1', 'd', 0).ok, true)
})

test('F4.5 stopAll sem nada pendente', () => {
  const r = createOrderQueue({}).stopAll()
  assert.equal(r.aborted, null)
  assert.equal(r.reason, 'Nada para parar.')
})

test('F4.4 saida: intervalo minimo de 2 s entre mensagens, medido com relogio falso', () => {
  let clock = 0
  const out = createChatOutput({ now: () => clock })
  for (let i = 0; i < 20; i++) assert.equal(out.offer(`msg ${i}`).ok, true)
  const sent = []
  for (clock = 0; clock <= 60000; clock += 100) {
    const text = out.poll()
    if (text !== null) sent.push({ text, t: clock })
  }
  assert.equal(sent.length, 20)
  assert.equal(sent[0].t, 0)
  assert.deepEqual(sent.map(s => s.text), Array.from({ length: 20 }, (_, i) => `msg ${i}`))
  for (let i = 1; i < sent.length; i++) assert.ok(sent[i].t - sent[i - 1].t >= 2000, `gap ${i}`)
})

test('F4.4 saida: nao repete o mesmo texto seguido, mas aceita volta depois de outro', () => {
  const out = createChatOutput({})
  assert.equal(out.offer('oi').ok, true)
  assert.equal(out.offer('oi').reason, 'repetida')
  assert.equal(out.offer('x').ok, true)
  assert.equal(out.offer('oi').ok, true)
})

test('F4.4 saida: ignora as proprias mensagens do bot (nome sem caixa)', () => {
  const out = createChatOutput({ botName: 'Bot' })
  assert.equal(out.isOwn('bot'), true)
  assert.equal(out.isOwn('Dono'), false)
  assert.equal(createChatOutput({ botName: '' }).isOwn(''), false)
})
