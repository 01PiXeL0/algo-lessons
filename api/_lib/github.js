// Правки из админ-панели сохраняются коммитом в репозиторий через GitHub API.
// После коммита Vercel сам пересобирает сайт (1–2 минуты).
// При локальном запуске без GITHUB_TOKEN файлы читаются и пишутся прямо на диск.
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import nodePath from 'node:path'
import { HttpError } from './http.js'

const REPO = process.env.GITHUB_REPO || '01PiXeL0/algo-lessons'
const BRANCH = process.env.GITHUB_BRANCH || 'main'

export const localMode = () => !process.env.GITHUB_TOKEN && !process.env.VERCEL
const sha1 = s => createHash('sha1').update(s).digest('hex')

async function localGet(path) {
  try {
    const content = await readFile(nodePath.join(process.cwd(), path), 'utf8')
    return { content, sha: sha1(content) }
  } catch {
    return null
  }
}

async function localCommit(files, expected) {
  for (const [path, sha] of Object.entries(expected)) {
    if (((await localGet(path))?.sha || null) !== (sha || null)) throw new HttpError(409, `Файл ${path} изменился на диске. Откройте его заново.`)
  }
  for (const f of files) {
    const full = nodePath.join(process.cwd(), f.path)
    await mkdir(nodePath.dirname(full), { recursive: true })
    await writeFile(full, f.content, 'utf8')
  }
  return 'local'
}

async function gh(method, url, body) {
  const token = process.env.GITHUB_TOKEN
  if (!token) throw new HttpError(503, 'Сохранение не настроено: нет GITHUB_TOKEN')
  const r = await fetch(`https://api.github.com/repos/${REPO}${url}`, {
    method,
    headers: {
      authorization: `Bearer ${token}`,
      accept: 'application/vnd.github+json',
      'x-github-api-version': '2022-11-28',
      'user-agent': 'algo-lessons-admin'
    },
    body: body ? JSON.stringify(body) : undefined
  })
  if (r.status === 404) return null
  const data = await r.json().catch(() => ({}))
  if (!r.ok) {
    console.error('GitHub', r.status, data.message)
    throw new HttpError(502, `GitHub: ${data.message || r.status}`)
  }
  return data
}

const enc = p => p.split('/').map(encodeURIComponent).join('/')

export async function getFile(path) {
  if (localMode()) return localGet(path)
  const data = await gh('GET', `/contents/${enc(path)}?ref=${BRANCH}`)
  if (!data) return null
  return { content: Buffer.from(data.content, 'base64').toString('utf8'), sha: data.sha }
}

// Один коммит с несколькими файлами. expected: { path: sha } для проверки, что файл не изменил кто-то другой.
export async function commitFiles(files, message, expected = {}) {
  if (localMode()) return localCommit(files, expected)
  for (const [path, sha] of Object.entries(expected)) {
    const cur = await getFile(path)
    if ((cur?.sha || null) !== (sha || null)) {
      throw new HttpError(409, `Файл ${path} уже изменён на GitHub. Откройте его заново.`)
    }
  }
  const ref = await gh('GET', `/git/ref/heads/${BRANCH}`)
  const head = await gh('GET', `/git/commits/${ref.object.sha}`)
  const tree = await gh('POST', '/git/trees', {
    base_tree: head.tree.sha,
    tree: files.map(f => ({ path: f.path, mode: '100644', type: 'blob', content: f.content }))
  })
  const commit = await gh('POST', '/git/commits', { message, tree: tree.sha, parents: [head.sha] })
  await gh('PATCH', `/git/refs/heads/${BRANCH}`, { sha: commit.sha })
  return commit.sha
}
