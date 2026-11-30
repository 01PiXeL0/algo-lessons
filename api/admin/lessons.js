// GET  /api/admin/lessons → { topics, pages }  (список тем берётся из GitHub, чтобы видеть свежие правки)
// POST /api/admin/lessons { slug, title } → создаёт новый урок одним коммитом
import { handle, json, readJson, str, HttpError } from '../_lib/http.js'
import { requireAdmin } from '../_lib/auth.js'
import { getFile, commitFiles } from '../_lib/github.js'
import { TOPICS_PATH, PAGES, lessonTemplates } from '../_lib/admin.js'

async function loadTopics() {
  const f = await getFile(TOPICS_PATH)
  if (!f) throw new HttpError(500, 'Не найден список тем в репозитории')
  return { topics: JSON.parse(f.content), sha: f.sha }
}

export const GET = handle(async request => {
  requireAdmin(request)
  const { topics } = await loadTopics()
  return json({ topics, pages: PAGES })
})

export const POST = handle(async request => {
  requireAdmin(request)
  const body = await readJson(request)
  const title = str(body.title, 'title', 80).trim()
  const slug = str(body.slug, 'slug', 40).trim()
  if (!/^[a-z0-9][a-z0-9-]*$/.test(slug)) throw new HttpError(400, 'Адрес урока: только латинские буквы, цифры и дефис')

  const { topics, sha } = await loadTopics()
  if (topics.some(t => t.slug === slug)) throw new HttpError(409, 'Урок с таким адресом уже есть')
  topics.push({ slug, title })

  const tpl = lessonTemplates(title)
  const files = [
    { path: TOPICS_PATH, content: JSON.stringify(topics, null, 2) + '\n' },
    ...PAGES.map(p => ({ path: `docs/lessons/${slug}/${p.file}.md`, content: tpl[p.file] }))
  ]
  const commit = await commitFiles(files, `Новый урок: ${title}`, { [TOPICS_PATH]: sha })
  return json({ ok: true, commit, topics })
})
