// Запросы к серверным функциям /api/*. Возвращает данные или бросает Error с понятным текстом.
export async function api<T = any>(path: string, opts: { method?: string; body?: unknown; token?: string } = {}): Promise<T> {
  let r: Response
  try {
    r = await fetch(`/api/${path}`, {
      method: opts.method || (opts.body ? 'POST' : 'GET'),
      headers: {
        'content-type': 'application/json',
        ...(opts.token ? { authorization: `Bearer ${opts.token}` } : {})
      },
      body: opts.body ? JSON.stringify(opts.body) : undefined
    })
  } catch {
    throw new Error('Нет связи с сервером')
  }
  const data = await r.json().catch(() => null)
  if (!data) throw new Error('ИИ-функции работают только на версии сайта с сервером (Vercel или npm run dev)')
  if (!r.ok) throw new Error(data.error || `Ошибка ${r.status}`)
  return data as T
}

// Адрес урока из пути страницы: /lessons/05-trees/practice → 05-trees
export function slugFromPath(path: string): string | null {
  return path.match(/\/lessons\/([\w-]+)\//)?.[1] ?? path.match(/\/lessons\/([\w-]+)$/)?.[1] ?? null
}
