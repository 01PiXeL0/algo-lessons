// GET /api/admin/stats → статистика использования ИИ
import { handle, json } from '../_lib/http.js'
import { requireAdmin } from '../_lib/auth.js'
import { run, hashToObject, persistent } from '../_lib/store.js'
import { MODEL } from '../_lib/openai.js'
import { localMode } from '../_lib/github.js'

export const GET = handle(async request => {
  requireAdmin(request)
  const days = Array.from({ length: 14 }, (_, i) => new Date(Date.now() - (13 - i) * 864e5).toISOString().slice(0, 10))
  const res = await run([
    ['HGETALL', 'stats:total'],
    ['HGETALL', 'stats:kind'],
    ['HGETALL', 'stats:lesson'],
    ['LRANGE', 'stats:questions', 0, 49],
    ...days.map(d => ['HGETALL', `stats:day:${d}`])
  ])
  const [total, kind, lesson, questions, ...perDay] = res
  return json({
    persistent,
    model: MODEL,
    aiConfigured: Boolean(process.env.OPENAI_API_KEY),
    githubConfigured: Boolean(process.env.GITHUB_TOKEN),
    localMode: localMode(),
    total: hashToObject(total),
    kind: hashToObject(kind),
    lesson: hashToObject(lesson),
    days: days.map((d, i) => ({ day: d, ...{ requests: 0, tokens: 0 }, ...hashToObject(perDay[i]) })),
    questions: (questions || []).map(q => {
      try { return JSON.parse(q) } catch { return null }
    }).filter(Boolean)
  })
})
