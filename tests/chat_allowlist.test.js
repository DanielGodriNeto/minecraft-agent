const { test } = require('node:test')
const assert = require('node:assert')
const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { loadAllowlist, parseAllowlist, can, createOrderLogger, DEFAULT_PATH, DEFAULT_LOG_DIR } = require('../bot/chat/allowlist.js')

const U1 = '11111111-1111-1111-1111-111111111111'
const U2 = '22222222-2222-2222-2222-222222222222'
const U3 = '33333333-3333-3333-3333-333333333333'
const dir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'allow-'))
function write(obj) {
  const f = path.join(dir(), 'allowlist.json')
  fs.writeFileSync(f, typeof obj === 'string' ? obj : JSON.stringify(obj))
  return f
}

test('F3.1 arquivo ausente = lista vazia', () => {
  assert.deepEqual(loadAllowlist(path.join(dir(), 'nao-existe.json')), [])
})

test('F3.1 carrega papéis por UUID (normaliza para minúsculas)', () => {
  const list = loadAllowlist(write({ players: [{ uuid: U1.toUpperCase(), name: 'Dono', role: 'owner' }, { uuid: U2, role: 'player' }] }))
  assert.deepEqual(list.map(e => [e.uuid, e.role]), [[U1, 'owner'], [U2, 'player']])
  assert.equal(list[0].name, 'Dono')
  assert.equal(list[1].name, null)
})

test('F3.1 rejeita UUID inválido com erro claro', () => {
  assert.throws(() => loadAllowlist(write({ players: [{ uuid: 'steve', role: 'owner' }] })), /uuid inválido/)
  assert.throws(() => loadAllowlist(write({ players: [{ role: 'owner' }] })), /uuid inválido/)
})

test('F3.1 rejeita papel desconhecido com erro claro', () => {
  assert.throws(() => loadAllowlist(write({ players: [{ uuid: U1, role: 'admin' }] })), /papel desconhecido "admin"/)
})

test('F3.1 rejeita uuid duplicado, JSON inválido e formato errado', () => {
  assert.throws(() => loadAllowlist(write({ players: [{ uuid: U1, role: 'owner' }, { uuid: U1, role: 'player' }] })), /duplicado/)
  assert.throws(() => loadAllowlist(write('{ isto não é json')), /JSON inválido/)
  assert.throws(() => loadAllowlist(write([{ uuid: U1, role: 'owner' }])), /formato esperado/)
  assert.throws(() => parseAllowlist({ players: [null] }), /objeto/)
})

test('F3.1 allowlist.example.json: UUIDs claramente falsos, válido, e allowlist.json fora do git', () => {
  const root = path.join(__dirname, '..')
  const list = loadAllowlist(path.join(root, 'allowlist.example.json'))
  assert.deepEqual(list.map(e => e.role), ['owner', 'operator', 'player'])
  for (const e of list) assert.match(e.uuid, /^00000000-0000-0000-0000-00000000000[1-9]$/)
  assert.ok(fs.readFileSync(path.join(root, '.gitignore'), 'utf8').split(/\r?\n/).includes('allowlist.json'))
  assert.equal(path.basename(DEFAULT_PATH), 'allowlist.json')
  assert.ok(DEFAULT_LOG_DIR.endsWith(path.join('bot', 'logs')))
})

test('F3 can(): owner e operator podem tudo, inclusive !pare de qualquer ordem', () => {
  assert.equal(can('owner', 'stop', U2, U1), true)
  assert.equal(can('operator', 'stop', U2, U3), true) // !pare de ordem alheia
  assert.equal(can('operator', 'order', U2, U3), true)
  assert.equal(can('operator', 'status', null, U3), true)
})

test('F3 can(): player só controla as próprias ordens', () => {
  assert.equal(can('player', 'stop', U1, U1), true)
  assert.equal(can('player', 'stop', U2, U1), false)
  assert.equal(can('player', 'stop', null, U1), false) // sem ordem ativa, nada para parar
  assert.equal(can('player', 'order', null, U1), true) // sem ordem ativa, pode pedir
  assert.equal(can('player', 'order', U1, U1), true) // substitui a própria
  assert.equal(can('player', 'order', U2, U1), false) // ordem de outro
  assert.equal(can('player', 'status', U2, U1), true)
})

test('F3 can(): papel, ação ou uuid inválidos negam', () => {
  assert.equal(can('hacker', 'status', null, U1), false)
  assert.equal(can('player', 'explodir', null, U1), false)
  assert.equal(can('player', 'order', null, undefined), false)
  assert.equal(can('owner', 'stop', U1, undefined), true) // owner não depende do uuid da ordem
})

test('F3.6 logger jsonl: aceitas e recusadas, relógio injetado, campos fixos', () => {
  const d = path.join(dir(), 'logs')
  let t = 1_700_000_000_000
  const log = createOrderLogger({ dir: d, now: () => t })
  assert.equal(log({ decision: 'accepted', name: 'Alice', uuid: U1, role: 'owner', action: 'stop', text: 'pare' }), true)
  t += 1000
  assert.equal(log({ decision: 'rejected', name: 'Bob', uuid: U2, role: 'player', action: 'stop', reason: 'não é dono da ordem', text: 'pare', token: 'SEGREDO' }), true)
  const lines = fs.readFileSync(path.join(d, 'orders.jsonl'), 'utf8').trim().split('\n').map(JSON.parse)
  assert.equal(lines.length, 2)
  assert.equal(lines[0].t, new Date(1_700_000_000_000).toISOString())
  assert.equal(lines[1].decision, 'rejected')
  assert.equal(lines[1].reason, 'não é dono da ordem')
  assert.deepEqual(Object.keys(lines[1]).sort(), ['action', 'decision', 'name', 'reason', 't', 'text', 'role', 'uuid'].sort())
  assert.ok(!fs.readFileSync(path.join(d, 'orders.jsonl'), 'utf8').includes('SEGREDO'))
})

test('F3.6 logger nunca grava o código de pareamento nem texto longo demais', () => {
  const d = path.join(dir(), 'logs')
  const log = createOrderLogger({ dir: d, now: () => 0 })
  log({ decision: 'rejected', name: 'Bob', uuid: U2, text: 'pair 123456', reason: 'x' })
  log({ decision: 'accepted', name: 'Alice', uuid: U1, role: 'owner', action: 'order', text: 'colete diamante '.repeat(20) })
  const raw = fs.readFileSync(path.join(d, 'orders.jsonl'), 'utf8')
  assert.ok(!raw.includes('123456'))
  const [first, second] = raw.trim().split('\n').map(JSON.parse)
  assert.equal(first.text, 'pair <redigido>')
  assert.ok(second.text.length <= 120)
})

test('F3.6 logger: decisão inválida é ignorada; falha de disco não lança', () => {
  const d = dir()
  const log = createOrderLogger({ dir: path.join(d, 'logs'), now: () => 0 })
  assert.equal(log({ decision: 'ignorar', name: 'Bob', uuid: U2 }), false)
  assert.equal(fs.existsSync(path.join(d, 'logs')), false)
  const blocked = path.join(d, 'arquivo')
  fs.writeFileSync(blocked, 'x') // diretório impossível: é um arquivo
  assert.equal(createOrderLogger({ dir: blocked, now: () => 0 })({ decision: 'accepted', name: 'A', uuid: U1 }), false)
})
