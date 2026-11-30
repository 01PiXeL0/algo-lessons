// Хранилище статистики и лимитов: Upstash Redis через REST.
// На Vercel подключается в Storage → Upstash for Redis, переменные KV_REST_API_URL и KV_REST_API_TOKEN
// появляются сами. Без них статистика живёт в памяти процесса и сбрасывается при перезапуске.
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN

export const persistent = Boolean(URL_ && TOKEN)

async function pipeline(commands) {
  const r = await fetch(`${URL_}/pipeline`, {
    method: 'POST',
    headers: { authorization: `Bearer ${TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify(commands)
  })
  if (!r.ok) throw new Error(`Redis ${r.status}`)
  return (await r.json()).map(x => x.result)
}

// Запасной вариант в памяти: поддерживает только нужные нам команды.
const mem = new Map()
function memRun([cmd, key, ...args]) {
  switch (cmd) {
    case 'INCR': { const v = (mem.get(key) || 0) + 1; mem.set(key, v); return v }
    case 'EXPIRE': return 1
    case 'HINCRBY': { const h = mem.get(key) || {}; h[args[0]] = (h[args[0]] || 0) + Number(args[1]); mem.set(key, h); return h[args[0]] }
    case 'HGETALL': { const h = mem.get(key) || {}; return Object.entries(h).flat().map(String) }
    case 'LPUSH': { const l = mem.get(key) || []; l.unshift(...args); mem.set(key, l); return l.length }
    case 'LTRIM': { const l = mem.get(key) || []; mem.set(key, l.slice(Number(args[0]), Number(args[1]) + 1)); return 'OK' }
    case 'LRANGE': { const l = mem.get(key) || []; return l.slice(Number(args[0]), Number(args[1]) + 1) }
    default: return null
  }
}

export async function run(commands) {
  if (persistent) return pipeline(commands)
  return commands.map(memRun)
}

export function hashToObject(arr) {
  const o = {}
  for (let i = 0; i + 1 < (arr || []).length; i += 2) o[arr[i]] = Number(arr[i + 1])
  return o
}

const day = () => new Date().toISOString().slice(0, 10)

// Не больше `limit` запросов к ИИ в минуту с одного адреса.
export async function rateLimit(ip, limit = Number(process.env.AI_RATE_LIMIT || 15)) {
  const key = `rl:${ip}:${Math.floor(Date.now() / 60000)}`
  const [count] = await run([['INCR', key], ['EXPIRE', key, 120]])
  return count <= limit
}

export async function recordUsage({ kind, slug, tokens, question }) {
  const d = day()
  const cmds = [
    ['HINCRBY', 'stats:total', 'requests', 1],
    ['HINCRBY', 'stats:total', 'tokens', tokens || 0],
    ['HINCRBY', `stats:day:${d}`, 'requests', 1],
    ['HINCRBY', `stats:day:${d}`, 'tokens', tokens || 0],
    ['EXPIRE', `stats:day:${d}`, 60 * 60 * 24 * 90],
    ['HINCRBY', 'stats:kind', kind, 1]
  ]
  if (slug) cmds.push(['HINCRBY', 'stats:lesson', slug, 1])
  if (question) {
    cmds.push(['LPUSH', 'stats:questions', JSON.stringify({ t: new Date().toISOString(), slug, q: question.slice(0, 300) })])
    cmds.push(['LTRIM', 'stats:questions', 0, 199])
  }
  try {
    await run(cmds)
  } catch (e) {
    console.error('Статистика не записана:', e.message)
  }
}
