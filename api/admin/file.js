// GET /api/admin/file?path=docs/... → { content, sha }
// PUT /api/admin/file { path, content, sha } → сохраняет файл коммитом
import { handle, json, readJson, HttpError } from '../_lib/http.js'
import { requireAdmin } from '../_lib/auth.js'
import { getFile, commitFiles } from '../_lib/github.js'
import { checkPath, TOPICS_PATH } from '../_lib/admin.js'

export const GET = handle(async request => {
  requireAdmin(request)
  const path = checkPath(new URL(request.url).searchParams.get('path'))
  const f = await getFile(path)
  return json(f || { content: '', sha: null })
})

export const PUT = handle(async request => {
  requireAdmin(request)
  const body = await readJson(request, 400_000)
  const path = checkPath(body.path)
  if (typeof body.content !== 'string') throw new HttpError(400, 'Нет содержимого')
  if (path === TOPICS_PATH) {
    try {
      const t = JSON.parse(body.content)
      if (!Array.isArray(t) || t.some(x => !x.slug || !x.title)) throw new Error()
    } catch {
      throw new HttpError(400, 'Список тем должен быть JSON-массивом { slug, title }')
    }
  }
  const content = body.content.endsWith('\n') ? body.content : body.content + '\n'
  const commit = await commitFiles([{ path, content }], `Админка: правка ${path}`, { [path]: body.sha || null })
  const fresh = await getFile(path)
  return json({ ok: true, commit, sha: fresh?.sha })
})
