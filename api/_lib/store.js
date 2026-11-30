// Хранилище статистики ИИ и лимитов запросов. Три варианта, выбираются сами по переменным окружения:
// 1. Postgres (Supabase через интеграцию Vercel): переменная POSTGRES_URL (или с префиксом, *_POSTGRES_URL).
//    Таблицы создаются автоматически при первом обращении.
// 2. Upstash Redis через REST: KV_REST_API_URL и KV_REST_API_TOKEN.
// 3. Память процесса: если ничего не задано. Сбрасывается при перезапуске.
import postgres from 'postgres'

const env = process.env
const findEnv = suffix => env[suffix] || Object.entries(env).find(([k, v]) => k.endsWith(`_${suffix}`) && v)?.[1]

const PG_URL = findEnv('POSTGRES_URL')
const REDIS_URL = env.KV_REST_API_URL || env.UPSTASH_REDIS_REST_URL
const REDIS_TOKEN = env.KV_REST_API_TOKEN || env.UPSTASH_REDIS_REST_TOKEN

export const backend = PG_URL ? 'postgres' : REDIS_URL && REDIS_TOKEN ? 'redis' : 'memory'
export const persistent = backend !== 'memory'

const day = () => new Date().toISOString().slice(0, 10)
const lastDays = n => Array.from({ length: n }, (_, i) => new Date(Date.now() - (n - 1 - i) * 864e5).toISOString().slice(0, 10))

// ---------- Postgres ----------
let sql
let ready
function pg() {
  if (!sql) {
    // Параметры из строки подключения (sslmode, supa и др.) убираем: пулер Supabase их не понимает
    sql = postgres(PG_URL.split('?')[0], { ssl: 'require', prepare: false, max: 1, idle_timeout: 20, connect_timeout: 10 })
  }
  ready ||= sql`
    create table if not exists ai_counters (
      key text primary key,
      value bigint not null default 0,
      expires_at timestamptz
    )`.then(() => sql`
    create table if not exists ai_questions (
      id bigserial primary key,
      t timestamptz not null default now(),
      slug text,
      q text not null
    )`).catch(e => { ready = null; throw e })
  return ready.then(() => sql)
}

async function pgIncr(db, key, by, ttlSeconds) {
  const exp = ttlSeconds ? new Date(Date.now() + ttlSeconds * 1000) : null
  const [row] = await db`
    insert into ai_counters (key, value, expires_at) values (${key}, ${by}, ${exp})
    on conflict (key) do update set
      value = case when ai_counters.expires_at is not null and ai_counters.expires_at < now()
                   then excluded.value else ai_counters.value + excluded.value end,
      expires_at = coalesce(excluded.expires_at, ai_counters.expires_at)
    returning value`
  return Number(row.value)
}

// ---------- Redis ----------
async function redis(commands) {
  const r = await fetch(`${REDIS_URL}/pipeline`, {
    method: 'POST',
    headers: { authorization: `Bearer ${REDIS_TOKEN}`, 'content-type': 'application/json' },
    body: JSON.stringify(commands)
  })
  if (!r.ok) throw new Error(`Redis ${r.status}`)
  return (await r.json()).map(x => x.result)
}
const hashToObject = arr => {
  const o = {}
  for (let i = 0; i + 1 < (arr || []).length; i += 2) o[arr[i]] = Number(arr[i + 1])
  return o
}

// ---------- Память ----------
const mem = { counters: new Map(), questions: [] }
function memIncr(key, by, ttlSeconds) {
  const cur = mem.counters.get(key)
  const alive = cur && (!cur.exp || cur.exp > Date.now())
  const value = (alive ? cur.value : 0) + by
  mem.counters.set(key, { value, exp: ttlSeconds ? (alive && cur.exp) || Date.now() + ttlSeconds * 1000 : null })
  return value
}

// ---------- Общий интерфейс ----------

// Не больше `limit` запросов в минуту с одного адреса.
export async function rateLimit(ip, limit = Number(env.AI_RATE_LIMIT || 15)) {
  const key = `rl:${ip}:${Math.floor(Date.now() / 60000)}`
  try {
    if (backend === 'postgres') {
      const db = await pg()
      if (Math.random() < 0.02) await db`delete from ai_counters where expires_at < now()`
      return (await pgIncr(db, key, 1, 120)) <= limit
    }
    if (backend === 'redis') return (await redis([['INCR', key], ['EXPIRE', key, 120]]))[0] <= limit
  } catch (e) {
    console.error('Лимит не проверен:', e.message)
  }
  return memIncr(key, 1, 120) <= limit
}

export async function recordUsage({ kind, slug, tokens = 0, question }) {
  const d = day()
  const counters = [
    ['total:requests', 1], ['total:tokens', tokens],
    [`day:${d}:requests`, 1], [`day:${d}:tokens`, tokens],
    [`kind:${kind}`, 1]
  ]
  if (slug) counters.push([`lesson:${slug}`, 1])
  const q = question ? question.slice(0, 300) : null
  try {
    if (backend === 'postgres') {
      const db = await pg()
      for (const [k, v] of counters) await pgIncr(db, k, v)
      if (q) await db`insert into ai_questions (slug, q) values (${slug || null}, ${q})`
      return
    }
    if (backend === 'redis') {
      const cmds = [
        ['HINCRBY', 'stats:total', 'requests', 1], ['HINCRBY', 'stats:total', 'tokens', tokens],
        ['HINCRBY', `stats:day:${d}`, 'requests', 1], ['HINCRBY', `stats:day:${d}`, 'tokens', tokens],
        ['EXPIRE', `stats:day:${d}`, 60 * 60 * 24 * 90], ['HINCRBY', 'stats:kind', kind, 1]
      ]
      if (slug) cmds.push(['HINCRBY', 'stats:lesson', slug, 1])
      if (q) cmds.push(['LPUSH', 'stats:questions', JSON.stringify({ t: new Date().toISOString(), slug, q })], ['LTRIM', 'stats:questions', 0, 199])
      await redis(cmds)
      return
    }
  } catch (e) {
    console.error('Статистика не записана:', e.message)
    return
  }
  for (const [k, v] of counters) memIncr(k, v)
  if (q) mem.questions.unshift({ t: new Date().toISOString(), slug, q })
  mem.questions.length = Math.min(mem.questions.length, 200)
}

// Сводка для админки: итоги, по функциям, по урокам, по дням, последние вопросы.
export async function readStats(nDays = 14) {
  const days = lastDays(nDays)
  const out = { total: {}, kind: {}, lesson: {}, days: days.map(day => ({ day, requests: 0, tokens: 0 })), questions: [] }
  const byDay = Object.fromEntries(out.days.map(d => [d.day, d]))
  const put = (key, value) => {
    const [a, b, c] = key.split(':')
    if (a === 'total') out.total[b] = value
    else if (a === 'kind') out.kind[b] = value
    else if (a === 'lesson') out.lesson[b] = value
    else if (a === 'day' && byDay[b]) byDay[b][c] = value
  }

  if (backend === 'postgres') {
    const db = await pg()
    const rows = await db`select key, value from ai_counters where expires_at is null`
    rows.forEach(r => put(r.key, Number(r.value)))
    out.questions = (await db`select t, slug, q from ai_questions order by id desc limit 50`).map(r => ({ t: r.t.toISOString(), slug: r.slug, q: r.q }))
  } else if (backend === 'redis') {
    const [total, kind, lesson, questions, ...perDay] = await redis([
      ['HGETALL', 'stats:total'], ['HGETALL', 'stats:kind'], ['HGETALL', 'stats:lesson'], ['LRANGE', 'stats:questions', 0, 49],
      ...days.map(d => ['HGETALL', `stats:day:${d}`])
    ])
    out.total = hashToObject(total)
    out.kind = hashToObject(kind)
    out.lesson = hashToObject(lesson)
    days.forEach((d, i) => Object.assign(byDay[d], hashToObject(perDay[i])))
    out.questions = (questions || []).map(s => { try { return JSON.parse(s) } catch { return null } }).filter(Boolean)
  } else {
    for (const [k, v] of mem.counters) if (!v.exp) put(k, v.value)
    out.questions = mem.questions.slice(0, 50)
  }
  return out
}
