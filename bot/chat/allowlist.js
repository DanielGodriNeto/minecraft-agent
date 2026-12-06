// F3 autorização multiusuário: allowlist por UUID com papéis, tabela de permissões e log jsonl de ordens.
// Funções puras, exceto loadAllowlist (lê um arquivo) e createOrderLogger (grava no diretório injetado).
const fs = require('node:fs')
const path = require('node:path')

const ROLES = Object.freeze(['owner', 'operator', 'player'])
const ACTIONS = Object.freeze(['status', 'order', 'stop'])
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/
const DEFAULT_PATH = path.join(__dirname, '..', '..', 'allowlist.json') // raiz do repo, ignorado pelo git
const DEFAULT_LOG_DIR = path.join(__dirname, '..', 'logs') // bot/logs, ignorado pelo git (igual ao owner.json)
const LOG_FILE = 'orders.jsonl'
const MAX_TEXT = 120
const PAIR_RE = /^\s*(?:parear|pair)\b/i

const normUuid = u => (typeof u === 'string' ? u.trim().toLowerCase() : null)

// Valida o conteúdo já lido. Lança erro com mensagem clara; retorna a lista normalizada.
function parseAllowlist(data, source = 'allowlist') {
  if (!data || typeof data !== 'object' || Array.isArray(data) || !Array.isArray(data.players)) {
    throw new Error(`${source}: formato esperado {"players": [{"uuid", "role", "name"?}]}`)
  }
  const seen = new Set()
  return data.players.map((e, i) => {
    const where = `${source}: players[${i}]`
    if (!e || typeof e !== 'object') throw new Error(`${where}: entrada deve ser um objeto`)
    const uuid = normUuid(e.uuid)
    if (!uuid || !UUID_RE.test(uuid)) throw new Error(`${where}: uuid inválido (${JSON.stringify(e.uuid)})`)
    if (!ROLES.includes(e.role)) throw new Error(`${where}: papel desconhecido ${JSON.stringify(e.role)} (use owner, operator ou player)`)
    if (e.name !== undefined && typeof e.name !== 'string') throw new Error(`${where}: name deve ser texto`)
    if (seen.has(uuid)) throw new Error(`${where}: uuid duplicado ${uuid}`)
    seen.add(uuid)
    return { uuid, role: e.role, name: e.name ?? null }
  })
}

// Arquivo ausente = lista vazia (nenhum sender autorizado). Erro de JSON/validação é lançado.
function loadAllowlist(file = DEFAULT_PATH) {
  let raw
  try { raw = fs.readFileSync(file, 'utf8') } catch (e) {
    if (e.code === 'ENOENT') return []
    throw e
  }
  let data
  try { data = JSON.parse(raw) } catch (e) { throw new Error(`${file}: JSON inválido (${e.message})`) }
  return parseAllowlist(data, file)
}

// Tabela de permissões. owner e operator podem tudo (inclusive !pare de qualquer ordem).
// player: status livre; order só se não há ordem ativa ou a ativa é dele; stop só na própria ordem.
function can(role, action, ownerOfOrder, uuid) {
  if (!ROLES.includes(role) || !ACTIONS.includes(action)) return false
  if (role === 'owner' || role === 'operator') return true
  if (action === 'status') return true
  const me = normUuid(uuid)
  if (!me) return false
  const owner = normUuid(ownerOfOrder)
  if (action === 'order') return owner === null || owner === me
  return owner === me // stop
}

// Texto de comando de pareamento nunca vai para o log.
function sanitizeText(text) {
  if (typeof text !== 'string') return null
  if (PAIR_RE.test(text)) return 'pair <redigido>'
  return text.slice(0, MAX_TEXT)
}

// decision: 'accepted' | 'rejected'. Grava só campos fixos (nunca tokens). Não lança: falha de disco retorna false.
function createOrderLogger({ dir = DEFAULT_LOG_DIR, now = Date.now, fsImpl = fs } = {}) {
  const file = path.join(dir, LOG_FILE)
  return function logOrder({ decision, name, uuid, role, action, reason, text } = {}) {
    if (decision !== 'accepted' && decision !== 'rejected') return false
    const rec = {
      t: new Date(now()).toISOString(),
      decision,
      name: typeof name === 'string' ? name.slice(0, 32) : null,
      uuid: normUuid(uuid),
      role: ROLES.includes(role) ? role : null,
      action: ACTIONS.includes(action) ? action : null,
      reason: typeof reason === 'string' ? reason.slice(0, 200) : null,
      text: sanitizeText(text),
    }
    try {
      fsImpl.mkdirSync(dir, { recursive: true })
      fsImpl.appendFileSync(file, JSON.stringify(rec) + '\n')
      return true
    } catch { return false }
  }
}

module.exports = { ROLES, ACTIONS, UUID_RE, normUuid, DEFAULT_PATH, DEFAULT_LOG_DIR, parseAllowlist, loadAllowlist, can, createOrderLogger }
