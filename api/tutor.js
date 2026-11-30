// POST /api/tutor { slug, messages: [{ role: 'user'|'assistant', content }] } → { reply }
// Чат-помощник по текущему уроку.
import { handle, json, readJson, HttpError } from './_lib/http.js'
import { lesson } from './_lib/lessons.js'
import { askAi, COURSE } from './_lib/ai.js'

export const POST = handle(async request => {
  const { slug, messages } = await readJson(request)
  if (!Array.isArray(messages) || !messages.length) throw new HttpError(400, 'Нет сообщений')

  const history = messages
    .slice(-10)
    .filter(m => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map(m => ({ role: m.role, content: m.content.slice(0, 2000) }))
  const last = history.at(-1)
  if (!last || last.role !== 'user') throw new HttpError(400, 'Последнее сообщение должно быть от студента')

  const { topic, text } = await lesson(slug, 'index')
  const system =
    `Ты преподаватель-помощник, ${COURSE}. Сейчас студент изучает тему «${topic.title}». ` +
    'Отвечай коротко и понятно, по шагам, с небольшими примерами на Python, если они помогают. ' +
    'Если студент просит решить задачу из практики целиком, не давай готовое решение: дай наводящие вопросы и подсказки. ' +
    'Отвечай только на вопросы об алгоритмах, структурах данных и программировании; на остальное вежливо откажи. ' +
    'Используй Markdown: **жирный**, `код`, блоки ```python```.\n\nТекст лекции:\n' + text

  const { text: reply } = await askAi(request, {
    kind: 'tutor',
    slug,
    question: last.content,
    messages: [{ role: 'system', content: system }, ...history],
    maxTokens: 1500
  })
  return json({ reply })
})
