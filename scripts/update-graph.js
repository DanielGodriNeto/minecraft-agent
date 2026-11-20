#!/usr/bin/env node
// Regenera o bloco AUTO-GRAPH de docs/GRAPH.md: grafo de modulos, tabela de arquivos e skills.
// Uso: node scripts/update-graph.js   (sem dependencias externas; idempotente; sem data/hora no texto)
'use strict'

const fs = require('node:fs')
const path = require('node:path')

const ROOT = path.resolve(__dirname, '..')
const DOC = path.join(ROOT, 'docs', 'GRAPH.md')
const START = '<!-- AUTO-GRAPH:START -->'
const END = '<!-- AUTO-GRAPH:END -->'
const SKIP_NAMES = new Set(['node_modules', '.git', '.venv'])
const SKIP_TOP = new Set(['server', 'logs', 'graphify-out', '.claude'])

// Responsabilidades escritas a mao para arquivos conhecidos. Os demais usam o 1o comentario do arquivo.
const RESP = {
  'bot/bot.js': 'Entrada do bot: liga o mineflayer e despacha comandos do dono',
  'bot/commands.js': 'Parser dos comandos do chat do jogo e checagem de dono por UUID',
  'bot/agent.js': 'Loop do objetivo (runObjective): observa, pede acao ao planner, executa skill, recupera falhas',
  'bot/planner.js': 'Politica de decisao (nextAction) e parametros; SOURCES e GROUPS definem os blocos-alvo',
  'bot/skills.js': 'Skills de baixo nivel e o registro SKILLS',
  'bot/telemetry.js': 'Campos de telemetria, leitura de itens e encantos',
  'bot/physicsfix.js': 'Correcoes de fisica/hitbox e patch de encantos do mineflayer',
  'bot/longrun.js': 'Estado de execucao longa: travamentos, mortes, armadura e snapshot de equipamento',
  'bot/gift.js': 'Presentes e equipamento iniciais para o harness de avaliacao (PRESETS)',
  'bot/scenario.js': 'Cenarios fixos (SCENARIOS) aplicados aos bots no eval',
  'bot/pregen.js': 'Gera a espiral de chunks para pre-geracao do mundo',
  'bot/metrics.js': 'Sumario estatistico (summarize, bootstrapCI, mulberry32)',
  'bot/eval.js': 'Harness A/B: roda bots nos slots e grava logs/eval.jsonl',
  'bot/worker.js': 'Processos filhos e medidor de TPS usados pelo eval',
  'bot/server.js': 'Servidor Paper de teste: start, snapshot/restore do mundo, disco e RAM',
  'bot/bench.js': 'Benchmark de contagem de bots (logs/bench.jsonl)',
  'bot/chat/parse.js': 'Parser de chat em linguagem natural e rate limiter (nao ligado ao bot.js)',
  'bot/chat/auth.js': 'Pareamento do dono por whisper e lista de donos (nao ligado ao bot.js)',
  'bot/goals/expand.js': 'Expande metas de goals.json (usado por chat/parse.js)',
}

const cmp = (a, b) => (a < b ? -1 : a > b ? 1 : 0)
const rel = (p) => path.relative(ROOT, p).split(path.sep).join('/')
const mdCell = (s) => String(s).replace(/\|/g, '\\|')
const REQ_RE = /(?:require\(\s*|\bfrom\s+|\bimport\(\s*|\bimport\s+)['"]([^'"\n]+)['"]/g

function walk(dir, out) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, ent.name)
    if (ent.isDirectory()) {
      if (SKIP_NAMES.has(ent.name)) continue
      if (dir === ROOT && SKIP_TOP.has(ent.name)) continue
      walk(full, out)
    } else if (ent.isFile() && ent.name.endsWith('.js')) {
      out.push(full)
    }
  }
}

// Resolve require/import relativos (./x, ./x.js, ./x.json, ./dir/index.js). Pacotes externos ficam de fora.
function resolveSpec(fromAbs, spec) {
  if (!spec.startsWith('.')) return null
  const base = path.resolve(path.dirname(fromAbs), spec)
  for (const c of [base, `${base}.js`, `${base}.json`, path.join(base, 'index.js')]) {
    if (fs.existsSync(c) && fs.statSync(c).isFile()) {
      const r = rel(c)
      return r.split('/').includes('node_modules') ? null : r // pacote externo: fora do grafo
    }
  }
  return null
}

function exportsOf(text) {
  const names = new Set()
  for (const m of text.matchAll(/module\.exports\s*=\s*\{([\s\S]*?)\}/g)) {
    for (const part of m[1].split(',')) {
      const id = part.trim().split(/[:\s]/)[0]
      if (/^[A-Za-z_$][\w$]*$/.test(id)) names.add(id)
    }
  }
  for (const m of text.matchAll(/module\.exports\.([A-Za-z_$][\w$]*)\s*=/g)) names.add(m[1])
  for (const m of text.matchAll(/^exports\.([A-Za-z_$][\w$]*)\s*=/gm)) names.add(m[1])
  for (const m of text.matchAll(/^export\s+(?:async\s+)?(?:function|const|let|class)\s+([A-Za-z_$][\w$]*)/gm)) names.add(m[1])
  return [...names].sort(cmp)
}

// Chaves do objeto SKILLS (bot/skills.js): cada skill registrada e um item do bloco.
function skillNames(text) {
  const m = text.match(/^const SKILLS = \{([\s\S]*?)\n\}/m)
  if (!m) return []
  return m[1]
    .split(',')
    .map((p) => p.split(':')[0].trim())
    .filter((id) => /^[A-Za-z_$][\w$]*$/.test(id))
}

function firstComment(text) {
  for (const line of text.split(/\r?\n/).slice(0, 12)) {
    const t = line.trim()
    if (!t || t.startsWith('#!')) continue
    const m = t.match(/^(?:\/\/+|\/\*+|\*)\s?(.*?)\s*(?:\*\/)?$/)
    return m && m[1] ? m[1].slice(0, 110) : '-'
  }
  return '-'
}

function build() {
  const files = []
  walk(ROOT, files)
  files.sort((a, b) => cmp(rel(a), rel(b)))

  const info = new Map()
  const edges = new Set()
  for (const abs of files) {
    const text = fs.readFileSync(abs, 'utf8')
    const from = rel(abs)
    const lines = text.split('\n').length - (text.endsWith('\n') ? 1 : 0)
    info.set(from, {
      lines,
      exports: exportsOf(text),
      skills: from === 'bot/skills.js' ? skillNames(text) : [],
      resp: RESP[from] ?? firstComment(text),
    })
    for (const m of text.matchAll(REQ_RE)) {
      const to = resolveSpec(abs, m[1])
      if (to && to !== from) edges.add(`${from}\t${to}`)
    }
  }

  const edgeList = [...edges].map((e) => e.split('\t')).sort((a, b) => cmp(a[0], b[0]) || cmp(a[1], b[1]))
  const involved = new Set()
  for (const [a, b] of edgeList) { involved.add(a); involved.add(b) }
  const diagNodes = [...new Set([...info.keys(), ...involved])]
    .filter((n) => n.startsWith('bot/') || involved.has(n))
    .sort(cmp)

  const groups = new Map()
  for (const n of diagNodes) {
    const d = path.posix.dirname(n)
    if (!groups.has(d)) groups.set(d, [])
    groups.get(d).push(n)
  }
  const nid = (n) => `N_${n.replace(/[^A-Za-z0-9]/g, '_')}`
  const gid = (d) => `G_${d.replace(/[^A-Za-z0-9]/g, '_')}`
  const mermaid = ['graph LR']
  for (const d of [...groups.keys()].sort(cmp)) {
    mermaid.push(`  subgraph ${gid(d)}["${d === '.' ? 'raiz' : d}"]`)
    for (const n of groups.get(d)) mermaid.push(`    ${nid(n)}["${path.posix.basename(n)}"]`)
    mermaid.push('  end')
  }
  for (const [a, b] of edgeList) mermaid.push(`  ${nid(a)} --> ${nid(b)}`)

  const table = ['| Arquivo | Responsabilidade | Exports principais | Linhas |', '|---|---|---|---:|']
  for (const f of [...info.keys()].sort(cmp)) {
    const i = info.get(f)
    const ex = i.exports.length
      ? i.exports.slice(0, 8).join(', ') + (i.exports.length > 8 ? ` (+${i.exports.length - 8})` : '')
      : '-'
    table.push(`| \`${f}\` | ${mdCell(i.resp)} | ${mdCell(ex)} | ${i.lines} |`)
  }

  const sk = info.get('bot/skills.js')?.skills ?? []
  const out = [
    `Gerado por \`node scripts/update-graph.js\` (${info.size} arquivos .js, ${edgeList.length} dependencias internas). Nao edite este bloco: ele e sobrescrito.`,
    '',
    '### Dependencias entre modulos',
    '',
    '```mermaid',
    ...mermaid,
    '```',
    '',
    '### Arquivos',
    '',
    ...table,
    '',
    '### Skills registradas (`bot/skills.js`, objeto SKILLS)',
    '',
    sk.length ? sk.map((s) => `\`${s}\``).join(', ') : '-',
  ]
  return out.join('\n')
}

function main() {
  if (!fs.existsSync(DOC)) throw new Error('docs/GRAPH.md nao existe; crie-o com os marcadores AUTO-GRAPH')
  const doc = fs.readFileSync(DOC, 'utf8')
  const a = doc.indexOf(START)
  const b = doc.indexOf(END)
  if (a < 0 || b < a) throw new Error('marcadores AUTO-GRAPH ausentes ou fora de ordem em docs/GRAPH.md')
  const next = `${doc.slice(0, a + START.length)}\n${build()}\n${doc.slice(b)}`
  if (next === doc) {
    console.log('docs/GRAPH.md ja esta atualizado (nenhuma mudanca).')
    return
  }
  fs.writeFileSync(DOC, next)
  console.log('docs/GRAPH.md atualizado.')
}

try {
  main()
} catch (e) {
  console.error(e.message)
  process.exit(1)
}
