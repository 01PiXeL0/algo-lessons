// Чтение материалов урока с диска (на Vercel файлы попадают в функцию через includeFiles в vercel.json).
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { HttpError } from './http.js'

const root = process.cwd()

export async function topics() {
  return JSON.parse(await readFile(path.join(root, 'docs/.vitepress/topics.json'), 'utf8'))
}

export async function lesson(slug, file = 'index') {
  const list = await topics()
  const topic = list.find(t => t.slug === slug)
  if (!topic) throw new HttpError(404, 'Урок не найден')
  try {
    const text = await readFile(path.join(root, 'docs/lessons', slug, `${file}.md`), 'utf8')
    return { topic, text: clean(text) }
  } catch {
    return { topic, text: '' }
  }
}

// Убирает frontmatter и разметку компонентов, которая ИИ не нужна.
function clean(md) {
  return md
    .replace(/^---[\s\S]*?\n---\n/, '')
    .replace(/<Video[^>]*\/>/g, '')
    .slice(0, 14000)
}

// Достаёт условие и эталонное решение задачи n из practice.md.
export function extractTask(practiceRaw, n) {
  const re = /<Task\s+([^>]*)>([\s\S]*?)<\/Task>/g
  for (const m of practiceRaw.matchAll(re)) {
    const num = m[1].match(/n="([^"]+)"/)?.[1]
    if (num !== String(n)) continue
    const title = m[1].match(/title="([^"]+)"/)?.[1] || ''
    const body = m[2]
    const solution = body.match(/<template #solution>([\s\S]*?)<\/template>/)?.[1]?.trim() || ''
    const condition = body.replace(/<template[\s\S]*?<\/template>/g, '').trim()
    return { title, condition, solution }
  }
  throw new HttpError(404, 'Задача не найдена')
}
