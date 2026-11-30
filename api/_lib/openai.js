// Вызов OpenAI Chat Completions. Ключ берётся только из переменной окружения OPENAI_API_KEY.
import { HttpError } from './http.js'

export const MODEL = process.env.OPENAI_MODEL || 'gpt-4o-mini'

export async function chat(messages, { json = false, maxTokens = 2000 } = {}) {
  const key = process.env.OPENAI_API_KEY
  if (!key) throw new HttpError(503, 'ИИ не настроен: на сервере нет OPENAI_API_KEY')

  const body = { model: MODEL, messages, max_completion_tokens: maxTokens }
  if (json) body.response_format = { type: 'json_object' }

  const base = (process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/$/, '')
  const r = await fetch(`${base}/chat/completions`, {
    method: 'POST',
    headers: { authorization: `Bearer ${key}`, 'content-type': 'application/json' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(55_000)
  })
  const data = await r.json().catch(() => ({}))
  if (!r.ok) {
    console.error('OpenAI', r.status, data?.error?.message)
    if (r.status === 401) throw new HttpError(502, 'OpenAI отклонил ключ (401)')
    if (r.status === 429) throw new HttpError(503, 'OpenAI: превышен лимит или закончились средства (429)')
    throw new HttpError(502, `OpenAI вернул ошибку ${r.status}`)
  }
  const text = data.choices?.[0]?.message?.content?.trim() || ''
  if (!text) throw new HttpError(502, 'ИИ вернул пустой ответ, попробуйте ещё раз')
  return { text, tokens: data.usage?.total_tokens || 0 }
}
