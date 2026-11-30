// Общее для функций админ-панели.
import { HttpError } from './http.js'

export const TOPICS_PATH = 'docs/.vitepress/topics.json'

// Админка может править только страницы сайта и список тем.
export function checkPath(path) {
  const ok =
    typeof path === 'string' &&
    !path.includes('..') &&
    !path.includes('\\') &&
    ((/^docs\/[\w\-/]+\.md$/.test(path) && !path.startsWith('docs/.vitepress/')) || path === TOPICS_PATH)
  if (!ok) throw new HttpError(400, 'Этот файл нельзя редактировать из админки')
  return path
}

export const PAGES = [
  { file: 'index', label: 'Лекция' },
  { file: 'practice', label: 'Практика' },
  { file: 'test', label: 'Тест' },
  { file: 'videos', label: 'Видео и ссылки' }
]

export function quizFrontmatter(questions) {
  const body = JSON.stringify(questions, null, 2).replace(/^/gm, '  ')
  return `---\nquiz:\n${body}\n---\n`
}

export function lessonTemplates(title) {
  return {
    index: `# ${title}: лекция\n\n## Цели темы\n\n- …\n\n## Теория\n\n…\n`,
    practice:
      `# ${title}: практика\n\n<Task n="1" title="Название задачи" level="easy">\n\nУсловие задачи.\n\n` +
      `<template #hint>Подсказка.</template>\n<template #solution>Решение.</template>\n</Task>\n`,
    test:
      quizFrontmatter([{ q: 'Вопрос', options: ['Вариант 1', 'Вариант 2'], answer: 0, explain: 'Пояснение' }]) +
      `\n# ${title}: тест\n\n<Quiz />\n\n<AiQuiz />\n`,
    videos: `# ${title}: видео и ссылки\n\n<Video url="https://www.youtube.com/watch?v=XXXXXXXXXXX" title="Название" />\n\n## Литература\n\n- …\n`
  }
}
