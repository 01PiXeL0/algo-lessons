// POST /api/check { slug, task, answer } → { feedback }
// ИИ проверяет решение студента по задаче из practice.md.
import { handle, json, readJson, str } from './_lib/http.js'
import { lesson, extractTask } from './_lib/lessons.js'
import { askAi, COURSE } from './_lib/ai.js'

export const POST = handle(async request => {
  const body = await readJson(request)
  const answer = str(body.answer, 'answer', 6000)
  const { topic, text } = await lesson(body.slug, 'practice')
  const task = extractTask(text, body.task)

  const system =
    `Ты проверяешь решения студентов, ${COURSE}. Тема: «${topic.title}».\n` +
    'Структура ответа:\n' +
    '1. Первая строка: **Верно**, **Частично верно** или **Неверно**.\n' +
    '2. Что сделано правильно.\n' +
    '3. Ошибки и пограничные случаи, которые не учтены (пустой ввод, один элемент, повторы и т. п.).\n' +
    '4. Временная и пространственная сложность решения студента в O-нотации.\n' +
    '5. Одна подсказка, как улучшить.\n' +
    'Не переписывай за студента всё решение целиком и не показывай эталон дословно. Пиши кратко, на русском, в Markdown.'

  const user =
    `Задача ${body.task}${task.title ? ` «${task.title}»` : ''}.\n\nУсловие:\n${task.condition}\n\n` +
    (task.solution ? `Эталонное решение (только для тебя):\n${task.solution}\n\n` : '') +
    `Решение студента:\n${answer}`

  const { text: feedback } = await askAi(request, {
    kind: 'check',
    slug: body.slug,
    messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
    maxTokens: 1500
  })
  return json({ feedback })
})
