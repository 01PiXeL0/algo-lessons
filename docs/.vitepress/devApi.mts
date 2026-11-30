// Локальный запуск серверных функций из папки api/ вместе с `npm run dev`.
// На Vercel этот файл не используется: там функции запускает сама платформа.
// Переменные окружения берутся из файла .env в корне проекта (образец: .env.example).
import { existsSync } from 'node:fs'
import path from 'node:path'
import { loadEnv, type Plugin } from 'vite'

export function devApi(): Plugin {
  const root = process.cwd()
  return {
    name: 'dev-api',
    apply: 'serve',
    configureServer(server) {
      Object.assign(process.env, loadEnv('development', root, ''))
      server.middlewares.use('/api', async (req, res) => {
        try {
          const url = new URL(req.originalUrl || req.url || '/', 'http://localhost')
          const rel = url.pathname.replace(/^\/api\//, '').replace(/\/$/, '')
          const file = path.join(root, 'api', `${rel}.js`)
          if (!/^[\w/-]+$/.test(rel) || rel.split('/').some(p => p.startsWith('_')) || !existsSync(file)) {
            res.statusCode = 404
            return res.end('{"error":"Нет такой функции"}')
          }
          // ssrLoadModule сам перечитывает файл и его зависимости после правок
          const mod = await server.ssrLoadModule(file)
          const handler = mod[req.method || 'GET']
          if (!handler) {
            res.statusCode = 405
            return res.end('{"error":"Метод не поддерживается"}')
          }
          const chunks: Buffer[] = []
          for await (const c of req) chunks.push(c as Buffer)
          const headers = new Headers()
          for (const [k, v] of Object.entries(req.headers)) if (typeof v === 'string') headers.set(k, v)
          const request = new Request(url, {
            method: req.method,
            headers,
            body: ['GET', 'HEAD'].includes(req.method || 'GET') ? undefined : Buffer.concat(chunks)
          })
          const response: Response = await handler(request)
          res.statusCode = response.status
          response.headers.forEach((v, k) => res.setHeader(k, v))
          res.end(Buffer.from(await response.arrayBuffer()))
        } catch (e) {
          console.error(e)
          res.statusCode = 500
          res.end('{"error":"Ошибка локального API"}')
        }
      })
    }
  }
}
