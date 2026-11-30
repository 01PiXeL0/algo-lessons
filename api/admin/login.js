// POST /api/admin/login { password } → { token }
import { handle, json, readJson, clientIp, HttpError } from '../_lib/http.js'
import { checkPassword } from '../_lib/auth.js'
import { rateLimit } from '../_lib/store.js'

export const POST = handle(async request => {
  if (!(await rateLimit(`login:${clientIp(request)}`, 5))) throw new HttpError(429, 'Слишком много попыток, подождите минуту')
  const { password } = await readJson(request)
  return json({ token: checkPassword(password || '') })
})
