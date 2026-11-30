// Вход в админ-панель: пароль из ADMIN_PASSWORD, в ответ подписанный токен на 12 часов.
import { createHmac, timingSafeEqual } from 'node:crypto'
import { HttpError } from './http.js'

const TTL_MS = 12 * 60 * 60 * 1000

function secret() {
  const s = process.env.ADMIN_SECRET || process.env.ADMIN_PASSWORD
  if (!s) throw new HttpError(503, 'Админ-панель не настроена: нет ADMIN_PASSWORD')
  return s
}

const sign = payload => createHmac('sha256', secret()).update(payload).digest('base64url')

function safeEqual(a, b) {
  const x = Buffer.from(String(a))
  const y = Buffer.from(String(b))
  return x.length === y.length && timingSafeEqual(x, y)
}

export function checkPassword(password) {
  secret()
  if (!safeEqual(password, process.env.ADMIN_PASSWORD)) throw new HttpError(401, 'Неверный пароль')
  const payload = String(Date.now() + TTL_MS)
  return `${payload}.${sign(payload)}`
}

export function requireAdmin(request) {
  const token = (request.headers.get('authorization') || '').replace(/^Bearer\s+/i, '')
  const [payload, signature] = token.split('.')
  if (!payload || !signature || !safeEqual(signature, sign(payload))) throw new HttpError(401, 'Нужно войти')
  if (Number(payload) < Date.now()) throw new HttpError(401, 'Сессия истекла, войдите снова')
}
