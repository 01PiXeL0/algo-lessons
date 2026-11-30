// Общие помощники для серверных функций (формат Vercel: export function POST(request)).
export class HttpError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  })
}

export async function readJson(request, maxBytes = 200_000) {
  const text = await request.text()
  if (text.length > maxBytes) throw new HttpError(413, 'Слишком большой запрос')
  try {
    return text ? JSON.parse(text) : {}
  } catch {
    throw new HttpError(400, 'Тело запроса должно быть JSON')
  }
}

// Оборачивает обработчик: ошибки превращаются в JSON { error }.
export function handle(fn) {
  return async request => {
    try {
      return await fn(request)
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message }, e.status)
      console.error(e)
      return json({ error: 'Внутренняя ошибка сервера' }, 500)
    }
  }
}

export function clientIp(request) {
  const fwd = request.headers.get('x-forwarded-for')
  return (fwd ? fwd.split(',')[0] : request.headers.get('x-real-ip')) || 'local'
}

export function str(value, name, max) {
  if (typeof value !== 'string' || !value.trim()) throw new HttpError(400, `Не заполнено поле ${name}`)
  if (value.length > max) throw new HttpError(400, `Поле ${name} длиннее ${max} символов`)
  return value
}
