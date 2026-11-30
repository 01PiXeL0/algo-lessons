// POST /api/admin/draft { kind: 'lecture'|'practice'|'test', title, notes, current } → { content }
// ИИ пишет черновик страницы урока в формате сайта. Автор проверяет и правит перед сохранением.
import { handle, json, readJson, str, HttpError } from '../_lib/http.js'
import { requireAdmin } from '../_lib/auth.js'
import { chat } from '../_lib/openai.js'
import { recordUsage } from '../_lib/store.js'
import { COURSE, QUIZ_FORMAT, parseQuiz } from '../_lib/ai.js'
import { quizFrontmatter } from '../_lib/admin.js'

const FORMATS = {
  lecture:
    'Напиши лекцию в Markdown. Заголовок первого уровня: «<Тема>: лекция». Разделы: «Цели темы» (3–4 пункта), теория по подразделам ' +
    'с примерами кода на Python, таблица сложности операций, блоки VitePress `::: tip` / `::: warning` для важного, «Итоги» и «Вопросы для самопроверки». Объём 900–1500 слов.',
  practice:
    'Напиши страницу практики в Markdown. Заголовок: «<Тема>: практика». 4–5 задач в компонентах строго такого вида:\n' +
    '<Task n="1" title="Название" level="easy">\n\nУсловие (Markdown, с примером ввода и вывода).\n\n' +
    '<template #hint>Подсказка.</template>\n<template #solution>\n\nРешение с кодом на Python и оценкой сложности.\n\n</template>\n</Task>\n' +
    'level: easy, medium или hard; от лёгких к сложным. Пустая строка после открывающего тега обязательна.'
}

export const POST = handle(async request => {
  requireAdmin(request)
  const body = await readJson(request)
  const title = str(body.title, 'title', 100)
  const notes = typeof body.notes === 'string' ? body.notes.slice(0, 3000) : ''
  const current = typeof body.current === 'string' ? body.current.slice(0, 12000) : ''

  if (body.kind === 'test') {
    const { text, tokens } = await chat(
      [
        { role: 'system', content: `Ты составляешь тест для самопроверки, ${COURSE}. Составь 8 вопросов по теме «${title}». ${QUIZ_FORMAT}` },
        { role: 'user', content: (notes ? `Пожелания автора: ${notes}\n\n` : '') + (current ? `Текущая страница теста:\n${current}` : '') || 'Составь тест.' }
      ],
      { json: true, maxTokens: 4000 }
    )
    await recordUsage({ kind: 'draft', tokens })
    const questions = parseQuiz(text, 8)
    return json({ content: `${quizFrontmatter(questions)}\n# ${title}: тест\n\n<Quiz />\n\n<AiQuiz />\n` })
  }

  const format = FORMATS[body.kind]
  if (!format) throw new HttpError(400, 'Неизвестный вид черновика')
  const { text, tokens } = await chat(
    [
      { role: 'system', content: `Ты автор учебных материалов, ${COURSE}. ${format} Верни только Markdown страницы, без пояснений и без обёртки в \`\`\`.` },
      {
        role: 'user',
        content: `Тема: «${title}».` + (notes ? `\nПожелания автора: ${notes}` : '') + (current ? `\n\nТекущий текст (улучши и дополни его):\n${current}` : '')
      }
    ],
    { maxTokens: 6000 }
  )
  await recordUsage({ kind: 'draft', tokens })
  return json({ content: text.replace(/^```(?:markdown|md)?\n([\s\S]*)\n```$/, '$1') })
})
