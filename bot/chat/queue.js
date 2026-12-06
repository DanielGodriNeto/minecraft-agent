// Fila de ordens e limites de saída do chat (F4). Puro: sem I/O, relógio injetável.
const { normalize } = require('./normalize.js')

const RATE_MS = 5000 // 1 ordem aceita a cada 5 s por UUID
const MAX_PENDING = 3 // ordens na fila + ativa, por UUID
const OUT_INTERVAL_MS = 2000 // 1 mensagem de chat a cada 2 s

const secondsLeft = ms => Math.ceil(ms / 1000)

// Fila FIFO global com uma ordem ativa. Limite de taxa e teto de pendentes são por UUID.
// rateMs conta a partir da última ordem ACEITA (recusas não mudam a janela).
function createOrderQueue({ rateMs = RATE_MS, maxPending = MAX_PENDING, now = Date.now } = {}) {
  const lastAccepted = new Map() // uuid -> instante da última ordem aceita
  const pending = new Map() // uuid -> ordens na fila + ativa
  const queue = [] // { uuid, order, t }
  let active = null

  const count = uuid => pending.get(uuid) ?? 0

  return {
    enqueue(uuid, order, t = now()) {
      const last = lastAccepted.get(uuid)
      if (last !== undefined && t - last < rateMs) {
        return { ok: false, reason: `muito rápido, aguarde ${secondsLeft(rateMs - (t - last))} s` }
      }
      if (count(uuid) >= maxPending) return { ok: false, reason: 'fila cheia' }
      lastAccepted.set(uuid, t)
      pending.set(uuid, count(uuid) + 1)
      queue.push({ uuid, order, t })
      return { ok: true, reason: null }
    },

    // Torna ativa a próxima ordem da fila. Não faz nada se já houver uma ativa.
    next() {
      if (active || queue.length === 0) return null
      active = queue.shift()
      return active
    },

    // Conclui a ordem ativa e libera uma vaga de pendente do seu UUID.
    complete() {
      if (!active) return null
      const done = active
      active = null
      const n = count(done.uuid) - 1
      if (n > 0) pending.set(done.uuid, n)
      else pending.delete(done.uuid)
      return done
    },

    // !pare: aborta a ativa, limpa a fila e zera os pendentes.
    stopAll() {
      const aborted = active
      const cleared = queue.splice(0)
      active = null
      pending.clear()
      if (!aborted && cleared.length === 0) return { aborted: null, cleared, reason: 'Nada para parar.' }
      const parts = []
      if (aborted) parts.push('ordem ativa cancelada')
      if (cleared.length) parts.push(`${cleared.length} na fila removida${cleared.length > 1 ? 's' : ''}`)
      return { aborted, cleared, reason: `Parando: ${parts.join(', ')}.` }
    },

    snapshot() {
      return {
        active: active ? { uuid: active.uuid, order: active.order } : null,
        queue: queue.map(({ uuid, order }) => ({ uuid, order })),
        pending: Object.fromEntries(pending),
      }
    },
  }
}

// Saída global de chat: no máximo 1 mensagem a cada intervalo, sem repetir o texto seguido.
// offer() enfileira; poll(t) devolve o próximo texto quando o intervalo já passou (ou null).
function createChatOutput({ intervalMs = OUT_INTERVAL_MS, botName = '', now = Date.now } = {}) {
  const outbox = []
  const self = normalize(botName)
  let lastSent = null
  let lastText = null

  return {
    // Mensagens do próprio bot (eco do servidor) devem ser descartadas antes de parseChat.
    isOwn(sender) {
      return self !== '' && typeof sender === 'string' && normalize(sender) === self
    },

    offer(text, t = now()) {
      if (typeof text !== 'string' || !text.trim()) return { ok: false, reason: 'vazio' }
      if (text === lastText) return { ok: false, reason: 'repetida' }
      lastText = text
      outbox.push({ text, t })
      return { ok: true, reason: null }
    },

    poll(t = now()) {
      if (outbox.length === 0) return null
      if (lastSent !== null && t - lastSent < intervalMs) return null
      lastSent = t
      return outbox.shift().text
    },
  }
}

module.exports = { createOrderQueue, createChatOutput, RATE_MS, MAX_PENDING, OUT_INTERVAL_MS }
