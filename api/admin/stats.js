// GET /api/admin/stats → статистика использования ИИ
import { handle, json } from '../_lib/http.js'
import { requireAdmin } from '../_lib/auth.js'
import { readStats, persistent, backend } from '../_lib/store.js'
import { MODEL } from '../_lib/openai.js'
import { localMode } from '../_lib/github.js'

export const GET = handle(async request => {
  requireAdmin(request)
  return json({
    persistent,
    backend,
    model: MODEL,
    aiConfigured: Boolean(process.env.OPENAI_API_KEY),
    githubConfigured: Boolean(process.env.GITHUB_TOKEN),
    localMode: localMode(),
    ...(await readStats(14))
  })
})
