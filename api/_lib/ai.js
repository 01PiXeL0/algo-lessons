// Общая часть запросов студентов к ИИ: лимит, вызов модели, учёт в статистике.
import { HttpError, clientIp } from './http.js'
import { chat } from './openai.js'
import { rateLimit, recordUsage } from './store.js'

export const COURSE = 'онлайн-курс «Алгоритмы и структуры данных» (примеры на Python, уровень магистратуры, язык ответа русский)'

export async function askAi(request, { kind, slug, question, messages, json, maxTokens }) {
  if (!(await rateLimit(clientIp(request)))) {
    throw new HttpError(429, 'Слишком много запросов к ИИ. Подождите минуту.')
  }
  const result = await chat(messages, { json, maxTokens })
  await recordUsage({ kind, slug, tokens: result.tokens, question })
  return result
}

// Проверяет и нормализует тест из ответа модели.
export function parseQuiz(text, expected) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new HttpError(502, 'ИИ вернул тест в неверном формате, попробуйте ещё раз')
  }
  const questions = (data.questions || [])
    .filter(q => typeof q.q === 'string' && Array.isArray(q.options) && q.options.length >= 2 && q.options.length <= 6)
    .map(q => ({
      q: q.q,
      options: q.options.map(String),
      answer: Math.min(Math.max(Number(q.answer) || 0, 0), q.options.length - 1),
      explain: typeof q.explain === 'string' ? q.explain : ''
    }))
    .slice(0, expected)
  if (!questions.length) throw new HttpError(502, 'ИИ не смог составить вопросы, попробуйте ещё раз')
  return questions
}

export const QUIZ_FORMAT =
  'Верни JSON вида {"questions":[{"q":"вопрос","options":["вариант 1","вариант 2","вариант 3","вариант 4"],"answer":0,"explain":"почему верен этот ответ"}]}. ' +
  'answer — индекс верного варианта с нуля. Ровно один верный вариант. Верные ответы распредели по разным позициям. ' +
  'Варианты ответов короткие (до 15 слов), без многострочного кода; код в вопросах и ответах — одной строкой в `обратных кавычках`. ' +
  'Перед ответом мысленно проверь каждый вопрос: верный вариант действительно верен, остальные — однозначно неверны. Сомнительные вопросы не включай.'
