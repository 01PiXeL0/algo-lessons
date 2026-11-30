<script setup lang="ts">
// Админ-панель: вход по паролю, редактирование и создание уроков, черновики от ИИ, статистика ИИ.
// Правки сохраняются коммитом в GitHub, после чего Vercel пересобирает сайт.
import { computed, onMounted, ref, watch } from 'vue'
import { withBase } from 'vitepress'
import { api } from '../lib/api'

type Topic = { slug: string; title: string }
type Page = { file: string; label: string }

const TOKEN_KEY = 'algo-admin-token'
const token = ref('')
const password = ref('')
const loginError = ref('')
const tab = ref<'edit' | 'new' | 'stats'>('edit')

const topics = ref<Topic[]>([])
const pages = ref<Page[]>([])
const GENERAL = [
  { path: 'docs/index.md', label: 'Главная' },
  { path: 'docs/program.md', label: 'Программа курса' },
  { path: 'docs/about.md', label: 'О проекте' },
  { path: 'docs/lessons/index.md', label: 'Список уроков' },
  { path: 'docs/.vitepress/topics.json', label: 'Список тем (JSON)' }
]

const current = ref<{ path: string; label: string; slug?: string; file?: string } | null>(null)
const content = ref('')
const saved = ref('')
const sha = ref<string | null>(null)
const busy = ref('')
const message = ref('')
const error = ref('')

const dirty = computed(() => content.value !== saved.value)

async function call<T = any>(path: string, opts: { method?: string; body?: unknown } = {}) {
  try {
    return await api<T>(path, { ...opts, token: token.value })
  } catch (e: any) {
    if (/войти|Сессия/.test(e.message)) logout()
    throw e
  }
}

async function login() {
  loginError.value = ''
  try {
    const r = await api<{ token: string }>('admin/login', { body: { password: password.value } })
    token.value = r.token
    sessionStorage.setItem(TOKEN_KEY, r.token)
    password.value = ''
    await loadTopics()
  } catch (e: any) {
    loginError.value = e.message
  }
}

function logout() {
  token.value = ''
  sessionStorage.removeItem(TOKEN_KEY)
}

async function loadTopics() {
  const r = await call<{ topics: Topic[]; pages: Page[] }>('admin/lessons')
  topics.value = r.topics
  pages.value = r.pages
}

async function open(path: string, label: string, slug?: string, file?: string) {
  if (dirty.value && !confirm('Есть несохранённые изменения. Открыть другой файл?')) return
  busy.value = 'load'
  error.value = message.value = ''
  try {
    const r = await call<{ content: string; sha: string | null }>(`admin/file?path=${encodeURIComponent(path)}`)
    current.value = { path, label, slug, file }
    content.value = saved.value = r.content
    sha.value = r.sha
  } catch (e: any) {
    error.value = e.message
  } finally {
    busy.value = ''
  }
}

async function save() {
  if (!current.value) return
  busy.value = 'save'
  error.value = message.value = ''
  try {
    const r = await call<{ sha: string }>('admin/file', { method: 'PUT', body: { path: current.value.path, content: content.value, sha: sha.value } })
    sha.value = r.sha
    saved.value = content.value
    message.value = 'Сохранено. Сайт обновится через 1–2 минуты.'
    if (current.value.path.endsWith('topics.json')) await loadTopics()
  } catch (e: any) {
    error.value = e.message
  } finally {
    busy.value = ''
  }
}

// Черновик от ИИ
const draftKind = computed(() => ({ index: 'lecture', practice: 'practice', test: 'test' } as Record<string, string>)[current.value?.file || ''])
const notes = ref('')
const improve = ref(true)
async function draft() {
  if (!current.value || !draftKind.value) return
  const topic = topics.value.find(t => t.slug === current.value!.slug)
  busy.value = 'draft'
  error.value = message.value = ''
  try {
    const r = await call<{ content: string }>('admin/draft', {
      body: { kind: draftKind.value, title: topic?.title || '', notes: notes.value, current: improve.value ? content.value : '' }
    })
    content.value = r.content
    message.value = 'Черновик от ИИ вставлен в редактор. Проверьте его и нажмите «Сохранить». «Отменить» вернёт сохранённую версию.'
  } catch (e: any) {
    error.value = e.message
  } finally {
    busy.value = ''
  }
}

// Новый урок
const newTitle = ref('')
const newSlug = ref('')
watch(newTitle, t => {
  const map: Record<string, string> = { а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'c',ч:'ch',ш:'sh',щ:'sch',ы:'y',э:'e',ю:'yu',я:'ya' }
  const n = String(topics.value.length + 1).padStart(2, '0')
  const base = t.toLowerCase().split('').map(c => map[c] ?? c).join('').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 30)
  newSlug.value = base ? `${n}-${base}` : ''
})
async function createLesson() {
  busy.value = 'new'
  error.value = message.value = ''
  try {
    const r = await call<{ topics: Topic[] }>('admin/lessons', { body: { title: newTitle.value, slug: newSlug.value } })
    topics.value = r.topics
    message.value = `Урок «${newTitle.value}» создан. Заполните его страницы во вкладке «Уроки».`
    newTitle.value = ''
    tab.value = 'edit'
  } catch (e: any) {
    error.value = e.message
  } finally {
    busy.value = ''
  }
}

// Статистика
type Stats = {
  persistent: boolean; backend: string; model: string; aiConfigured: boolean; githubConfigured: boolean; localMode: boolean
  total: Record<string, number>; kind: Record<string, number>; lesson: Record<string, number>
  days: { day: string; requests: number; tokens: number }[]
  questions: { t: string; slug: string; q: string }[]
}
const stats = ref<Stats | null>(null)
const KIND_LABELS: Record<string, string> = { tutor: 'Чат-помощник', check: 'Проверка решений', quiz: 'Генерация тестов', draft: 'Черновики в админке' }
async function loadStats() {
  busy.value = 'stats'
  error.value = ''
  try {
    stats.value = await call<Stats>('admin/stats')
  } catch (e: any) {
    error.value = e.message
  } finally {
    busy.value = ''
  }
}
const maxDay = computed(() => Math.max(1, ...(stats.value?.days || []).map(d => d.requests)))
const topicTitle = (slug: string) => topics.value.find(t => t.slug === slug)?.title || slug
const hover = ref<number | null>(null)
const fmt = (n: number) => (n || 0).toLocaleString('ru-RU')
const shortDay = (d: string) => d.slice(8, 10) + '.' + d.slice(5, 7)

watch(tab, t => t === 'stats' && loadStats())

const siteUrl = computed(() => {
  const c = current.value
  if (!c) return ''
  if (c.slug) return withBase(`/lessons/${c.slug}/${c.file === 'index' ? '' : c.file}`)
  const page = ({ 'docs/index.md': '/', 'docs/program.md': '/program', 'docs/about.md': '/about', 'docs/lessons/index.md': '/lessons/' } as Record<string, string>)[c.path]
  return page ? withBase(page) : ''
})

onMounted(async () => {
  token.value = sessionStorage.getItem(TOKEN_KEY) || ''
  if (token.value) await loadTopics().catch(() => logout())
})
</script>

<template>
  <div class="admin">
    <form v-if="!token" class="login" @submit.prevent="login">
      <h1>Админ-панель</h1>
      <p>Вход только для автора курса.</p>
      <input v-model="password" type="password" placeholder="Пароль" autocomplete="current-password" autofocus />
      <button type="submit" :disabled="!password">Войти</button>
      <p v-if="loginError" class="error">{{ loginError }}</p>
    </form>

    <template v-else>
      <div class="top">
        <h1>Админ-панель</h1>
        <nav>
          <button :class="{ on: tab === 'edit' }" @click="tab = 'edit'">Уроки</button>
          <button :class="{ on: tab === 'new' }" @click="tab = 'new'">Новый урок</button>
          <button :class="{ on: tab === 'stats' }" @click="tab = 'stats'">Статистика ИИ</button>
          <button class="exit" @click="logout">Выйти</button>
        </nav>
      </div>
      <p v-if="message" class="ok">{{ message }}</p>
      <p v-if="error" class="error">{{ error }}</p>

      <!-- Редактор -->
      <div v-if="tab === 'edit'" class="editor-layout">
        <aside>
          <h3>Уроки</h3>
          <div v-for="(t, i) in topics" :key="t.slug" class="lesson">
            <div class="lt">{{ i + 1 }}. {{ t.title }}</div>
            <div class="pages">
              <button
                v-for="p in pages"
                :key="p.file"
                :class="{ on: current?.path === `docs/lessons/${t.slug}/${p.file}.md` }"
                @click="open(`docs/lessons/${t.slug}/${p.file}.md`, `${t.title} — ${p.label}`, t.slug, p.file)"
              >{{ p.label }}</button>
            </div>
          </div>
          <h3>Общие страницы</h3>
          <div class="pages col">
            <button v-for="g in GENERAL" :key="g.path" :class="{ on: current?.path === g.path }" @click="open(g.path, g.label)">{{ g.label }}</button>
          </div>
        </aside>

        <section v-if="current" class="editor">
          <div class="bar">
            <div>
              <strong>{{ current.label }}</strong>
              <code>{{ current.path }}</code>
              <span v-if="dirty" class="dirty">● не сохранено</span>
            </div>
            <div class="btns">
              <a v-if="siteUrl" :href="siteUrl" target="_blank">Открыть на сайте ↗</a>
              <button class="alt" :disabled="!dirty" @click="content = saved">Отменить</button>
              <button :disabled="!dirty || !!busy" @click="save">{{ busy === 'save' ? 'Сохраняю…' : 'Сохранить' }}</button>
            </div>
          </div>
          <textarea v-model="content" spellcheck="false" :disabled="busy === 'load'" />
          <div v-if="draftKind" class="ai-box">
            <strong>✦ Черновик от ИИ</strong>
            <input v-model="notes" placeholder="Пожелания: например, «добавь пример с очередью в банке» или «больше задач уровня hard»" />
            <label><input v-model="improve" type="checkbox" /> улучшить текущий текст, а не писать с нуля</label>
            <button :disabled="!!busy" @click="draft">{{ busy === 'draft' ? 'ИИ пишет… (до минуты)' : 'Сгенерировать' }}</button>
          </div>
          <details class="help">
            <summary>Шпаргалка по разметке</summary>
            <pre>## Заголовок        **жирный**   `код`
::: tip Совет
Текст
:::
&lt;Task n="1" title="Название" level="easy|medium|hard"&gt;

Условие задачи.

&lt;template #hint&gt;Подсказка&lt;/template&gt;
&lt;template #solution&gt;Решение&lt;/template&gt;
&lt;/Task&gt;

&lt;Video url="https://www.youtube.com/watch?v=..." title="Название" /&gt;

Тест: вопросы в начале файла, в блоке quiz между ---:
  - q: "Вопрос"
    options: ["A", "B", "C"]
    answer: 0          # номер верного варианта с нуля
    explain: "Пояснение"</pre>
          </details>
        </section>
        <section v-else class="empty">Выберите страницу слева.</section>
      </div>

      <!-- Новый урок -->
      <form v-if="tab === 'new'" class="new" @submit.prevent="createLesson">
        <label>Название темы<input v-model="newTitle" placeholder="Например: Жадные алгоритмы" maxlength="80" /></label>
        <label>Адрес (латиница)<input v-model="newSlug" placeholder="10-greedy" maxlength="40" /></label>
        <p class="note">Будут созданы четыре страницы (лекция, практика, тест, видео) с заготовками, тема появится в меню. Заполнить их можно вручную или черновиком от ИИ.</p>
        <button type="submit" :disabled="!newTitle || !newSlug || !!busy">{{ busy === 'new' ? 'Создаю…' : 'Создать урок' }}</button>
      </form>

      <!-- Статистика -->
      <div v-if="tab === 'stats'" class="stats">
        <p v-if="busy === 'stats'">Загрузка…</p>
        <template v-if="stats">
          <div class="tiles">
            <div class="tile"><span>Запросов к ИИ</span><b>{{ fmt(stats.total.requests) }}</b></div>
            <div class="tile"><span>Израсходовано токенов</span><b>{{ fmt(stats.total.tokens) }}</b></div>
            <div class="tile"><span>Модель</span><b class="small">{{ stats.model }}</b></div>
          </div>
          <ul class="checks">
            <li :class="stats.aiConfigured ? 'y' : 'n'">{{ stats.aiConfigured ? '✓' : '✗' }} Ключ OpenAI {{ stats.aiConfigured ? 'задан' : 'не задан' }}</li>
            <li v-if="stats.localMode" class="n">! Локальный режим: правки сохраняются в файлы на этом компьютере, без коммита в GitHub</li>
            <li v-else :class="stats.githubConfigured ? 'y' : 'n'">{{ stats.githubConfigured ? '✓' : '✗' }} Токен GitHub {{ stats.githubConfigured ? 'задан' : 'не задан: сохранение не работает' }}</li>
            <li :class="stats.persistent ? 'y' : 'n'">{{ stats.persistent ? '✓' : '!' }} {{ stats.persistent ? `Статистика хранится в базе (${stats.backend === 'postgres' ? 'Postgres' : 'Redis'})` : 'База не подключена: статистика сбрасывается при перезапуске' }}</li>
          </ul>

          <h3>Запросы к ИИ за 14 дней</h3>
          <div class="chart" role="img" :aria-label="`Запросы к ИИ по дням, максимум ${maxDay}`">
            <div class="plot">
              <div
                v-for="(d, i) in stats.days"
                :key="d.day"
                class="col"
                @mouseenter="hover = i"
                @mouseleave="hover = null"
              >
                <div class="bar-v" :style="{ height: `${(d.requests / maxDay) * 100}%` }" />
                <div v-if="hover === i" class="tip">{{ shortDay(d.day) }}: {{ d.requests }} запр., {{ fmt(d.tokens) }} ток.</div>
              </div>
            </div>
            <div class="axis"><span v-for="d in stats.days" :key="d.day">{{ shortDay(d.day) }}</span></div>
          </div>

          <div class="two">
            <div>
              <h3>По функциям</h3>
              <table>
                <tr v-for="(label, k) in KIND_LABELS" :key="k"><td>{{ label }}</td><td class="num">{{ fmt(stats.kind[k]) }}</td></tr>
              </table>
            </div>
            <div>
              <h3>По урокам</h3>
              <table>
                <tr v-for="t in topics" :key="t.slug"><td>{{ t.title }}</td><td class="num">{{ fmt(stats.lesson[t.slug]) }}</td></tr>
              </table>
            </div>
          </div>

          <h3>Последние вопросы студентов</h3>
          <p v-if="!stats.questions.length" class="note">Пока вопросов нет.</p>
          <table v-else class="qs">
            <tr><th>Когда</th><th>Урок</th><th>Вопрос</th></tr>
            <tr v-for="(q, i) in stats.questions" :key="i">
              <td class="when">{{ new Date(q.t).toLocaleString('ru-RU', { dateStyle: 'short', timeStyle: 'short' }) }}</td>
              <td>{{ topicTitle(q.slug) }}</td>
              <td>{{ q.q }}</td>
            </tr>
          </table>
          <button class="alt" @click="loadStats">Обновить</button>
        </template>
      </div>
    </template>
  </div>
</template>

<style scoped>
.admin { max-width: 1280px; margin: 0 auto; padding: 24px; }
h1 { font-size: 26px; font-weight: 700; margin: 0; }
h3 { font-size: 15px; font-weight: 600; margin: 18px 0 8px; }
button { background: var(--vp-c-brand-1); color: #fff; border-radius: 6px; padding: 5px 14px; font-weight: 500; font-size: 14px; }
button:disabled { opacity: .45; cursor: default; }
button.alt { background: var(--vp-c-default-soft); color: var(--vp-c-text-1); }
input, textarea { border: 1px solid var(--vp-c-divider); border-radius: 6px; padding: 6px 10px; background: var(--vp-c-bg); font: inherit; }
input:focus, textarea:focus { outline: none; border-color: var(--vp-c-brand-1); }
.error { color: var(--vp-c-danger-1); }
.ok { color: #2e9d5b; }
.note { color: var(--vp-c-text-2); font-size: 14px; }

.login { max-width: 340px; margin: 80px auto; display: flex; flex-direction: column; gap: 12px; }
.top { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 12px; }
nav { display: flex; gap: 6px; }
nav button { background: var(--vp-c-default-soft); color: var(--vp-c-text-1); }
nav button.on { background: var(--vp-c-brand-1); color: #fff; }
nav .exit { background: none; color: var(--vp-c-text-2); }

.editor-layout { display: grid; grid-template-columns: 290px 1fr; gap: 20px; align-items: start; }
aside { max-height: calc(100vh - 160px); overflow-y: auto; padding-right: 6px; }
.lesson { margin-bottom: 10px; }
.lt { font-size: 14px; font-weight: 500; }
.pages { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 3px; }
.pages.col { flex-direction: column; align-items: flex-start; }
.pages button { background: none; color: var(--vp-c-text-2); border: 1px solid var(--vp-c-divider); padding: 1px 8px; font-size: 12.5px; font-weight: 400; }
.pages button:hover { color: var(--vp-c-brand-1); border-color: var(--vp-c-brand-1); }
.pages button.on { background: var(--vp-c-brand-1); color: #fff; border-color: var(--vp-c-brand-1); }
.editor { display: flex; flex-direction: column; gap: 10px; min-width: 0; }
.bar { display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
.bar code { margin-left: 8px; font-size: 12px; color: var(--vp-c-text-2); }
.dirty { margin-left: 8px; color: #b8780f; font-size: 13px; }
.btns { display: flex; gap: 8px; align-items: center; }
.btns a { font-size: 14px; margin-right: 6px; }
textarea { min-height: 58vh; font-family: var(--vp-font-family-mono); font-size: 13px; line-height: 1.55; resize: vertical; }
.ai-box { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; padding: 10px 12px; border: 1px dashed var(--vp-c-brand-1); border-radius: 8px; }
.ai-box input:not([type]) { flex: 1 1 320px; }
.ai-box label { font-size: 13px; display: flex; gap: 4px; align-items: center; }
.help summary { cursor: pointer; font-size: 14px; color: var(--vp-c-text-2); }
.help pre { font-size: 12px; background: var(--vp-c-bg-soft); padding: 10px; border-radius: 6px; overflow-x: auto; }
.empty { color: var(--vp-c-text-2); padding: 40px; text-align: center; border: 1px dashed var(--vp-c-divider); border-radius: 8px; }

.new { max-width: 520px; display: flex; flex-direction: column; gap: 12px; }
.new label { display: flex; flex-direction: column; gap: 4px; font-size: 14px; font-weight: 500; }
.new button { align-self: flex-start; }

.tiles { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 12px; }
.tile { padding: 14px 16px; border: 1px solid var(--vp-c-divider); border-radius: 10px; }
.tile span { display: block; font-size: 13px; color: var(--vp-c-text-2); }
.tile b { font-size: 28px; font-weight: 700; font-variant-numeric: tabular-nums; }
.tile b.small { font-size: 18px; }
.checks { list-style: none; padding: 0; font-size: 14px; }
.checks .y { color: var(--vp-c-text-1); } .checks .n { color: #b8780f; }
.chart { max-width: 760px; }
.plot { height: 160px; display: flex; align-items: flex-end; gap: 2px; border-bottom: 1px solid var(--vp-c-divider); }
.col { flex: 1; height: 100%; display: flex; align-items: flex-end; position: relative; cursor: default; }
.col:hover { background: var(--vp-c-bg-soft); }
.bar-v { width: 100%; max-width: 32px; margin: 0 auto; background: var(--vp-c-brand-1); border-radius: 4px 4px 0 0; min-height: 0; }
.tip { position: absolute; bottom: calc(100% + 4px); left: 50%; transform: translateX(-50%); white-space: nowrap; background: var(--vp-c-bg); border: 1px solid var(--vp-c-divider); border-radius: 6px; padding: 3px 8px; font-size: 12px; box-shadow: 0 4px 12px rgba(0,0,0,.12); z-index: 2; }
.axis { display: flex; gap: 2px; font-size: 11px; color: var(--vp-c-text-2); }
.axis span { flex: 1; text-align: center; }
.two { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
table { width: 100%; border-collapse: collapse; font-size: 14px; display: table; margin: 0 0 12px; }
td, th { padding: 4px 8px; border: none; border-bottom: 1px solid var(--vp-c-divider); text-align: left; }
tr { background: none !important; }
.num { text-align: right; font-variant-numeric: tabular-nums; }
.when { white-space: nowrap; color: var(--vp-c-text-2); }
@media (max-width: 820px) { .editor-layout, .two { grid-template-columns: 1fr; } }
</style>
