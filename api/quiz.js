// POST /api/quiz { slug } → { questions }
// ИИ составляет новый тест по лекции урока.
import { handle, json, readJson } from './_lib/http.js'
import { lesson } from './_lib/lessons.js'
import { askAi, parseQuiz, COURSE, QUIZ_FORMAT } from './_lib/ai.js'

const COUNT = 5

export const POST = handle(async request => {
  const { slug } = await readJson(request)
  const { topic, text } = await lesson(slug, 'index')

  const system =
    `Ты составляешь тесты для самопроверки, ${COURSE}. ` +
    `Составь ${COUNT} новых вопросов с выбором ответа по теме «${topic.title}» на основе лекции. ` +
    'Вопросы на понимание, а не на запоминание: оценка сложности фрагмента кода, выбор структуры под задачу, что выведет код, где ошибка. ' +
    'Сложность разная: 2 лёгких, 2 средних, 1 трудный. ' +
    QUIZ_FORMAT

  const { text: raw } = await askAi(request, {
    kind: 'quiz',
    slug,
    json: true,
    messages: [
      { role: 'system', content: system },
      { role: 'user', content: `Лекция:\n${text}\n\nСлучайное зерно для разнообразия: ${Math.random().toString(36).slice(2, 8)}` }
    ],
    maxTokens: 3000
  })
  return json({ questions: parseQuiz(raw, COUNT) })
})
