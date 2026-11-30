<script setup lang="ts">
// Плавающий чат с ИИ-помощником на страницах уроков. Знает текст лекции текущего урока.
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute } from 'vitepress'
import { api, slugFromPath } from '../lib/api'
import { renderMd } from '../lib/md'
import topics from '../topics.json'

type Msg = { role: 'user' | 'assistant'; content: string }

const route = useRoute()
const slug = computed(() => slugFromPath(route.path))
const topic = computed(() => topics.find(t => t.slug === slug.value))
const open = ref(false)
const input = ref('')
const busy = ref(false)
const error = ref('')
const chats = ref<Record<string, Msg[]>>({})
const box = ref<HTMLElement>()

// У каждого урока своя история чата
const messages = computed<Msg[]>(() => (slug.value && chats.value[slug.value]) || [])

const suggestions = ['Объясни тему простыми словами', 'Дай пример из жизни', 'Какие ошибки часто делают?']

async function send(text = input.value) {
  const q = text.trim()
  if (!q || busy.value || !slug.value) return
  error.value = ''
  if (!chats.value[slug.value]) chats.value[slug.value] = []
  messages.value.push({ role: 'user', content: q })
  input.value = ''
  busy.value = true
  scroll()
  try {
    const { reply } = await api<{ reply: string }>('tutor', { body: { slug: slug.value, messages: messages.value } })
    messages.value.push({ role: 'assistant', content: reply })
  } catch (e: any) {
    error.value = e.message
    messages.value.pop()
    input.value = q
  } finally {
    busy.value = false
    scroll()
  }
}

function scroll() {
  nextTick(() => box.value?.scrollTo({ top: box.value.scrollHeight, behavior: 'smooth' }))
}

function onKey(e: KeyboardEvent) {
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    send()
  }
}

watch(open, v => v && scroll())
</script>

<template>
  <div v-if="topic" class="tutor">
    <button v-if="!open" class="fab" title="Спросить ИИ-помощника" @click="open = true">
      <span aria-hidden="true">✦</span> Спросить ИИ
    </button>
    <section v-else class="panel" role="dialog" aria-label="ИИ-помощник">
      <header>
        <div>
          <strong>ИИ-помощник</strong>
          <small>{{ topic.title }}</small>
        </div>
        <button class="close" aria-label="Закрыть" @click="open = false">×</button>
      </header>
      <div ref="box" class="log">
        <p v-if="!messages.length" class="hint">
          Задайте вопрос по теме урока. Помощник объясняет и подсказывает, но не решает задачи практики за вас.
        </p>
        <div v-if="!messages.length" class="chips">
          <button v-for="s in suggestions" :key="s" @click="send(s)">{{ s }}</button>
        </div>
        <div v-for="(m, i) in messages" :key="i" :class="['msg', m.role]">
          <div v-if="m.role === 'assistant'" class="md" v-html="renderMd(m.content)" />
          <div v-else>{{ m.content }}</div>
        </div>
        <div v-if="busy" class="msg assistant typing">Думаю…</div>
        <p v-if="error" class="error">{{ error }}</p>
      </div>
      <form @submit.prevent="send()">
        <textarea v-model="input" rows="2" placeholder="Ваш вопрос… (Enter — отправить)" maxlength="2000" @keydown="onKey" />
        <button type="submit" :disabled="busy || !input.trim()">➤</button>
      </form>
    </section>
  </div>
</template>

<style scoped>
.tutor { position: fixed; right: 20px; bottom: 20px; z-index: 50; }
.fab { background: var(--vp-c-brand-1); color: #fff; border-radius: 24px; padding: 10px 18px; font-weight: 600; box-shadow: 0 6px 20px rgba(0,0,0,.2); }
.fab:hover { background: var(--vp-c-brand-2); }
.panel { width: min(400px, calc(100vw - 40px)); height: min(560px, calc(100vh - 120px)); display: flex; flex-direction: column; background: var(--vp-c-bg); border: 1px solid var(--vp-c-divider); border-radius: 14px; box-shadow: 0 12px 40px rgba(0,0,0,.25); overflow: hidden; }
header { display: flex; justify-content: space-between; align-items: center; padding: 10px 14px; background: var(--vp-c-bg-soft); border-bottom: 1px solid var(--vp-c-divider); }
header small { display: block; color: var(--vp-c-text-2); font-size: 12px; }
.close { font-size: 22px; line-height: 1; padding: 0 6px; color: var(--vp-c-text-2); }
.log { flex: 1; overflow-y: auto; padding: 12px; display: flex; flex-direction: column; gap: 8px; font-size: 14px; }
.hint { color: var(--vp-c-text-2); margin: 0; }
.chips { display: flex; flex-wrap: wrap; gap: 6px; }
.chips button { border: 1px solid var(--vp-c-divider); border-radius: 14px; padding: 3px 10px; font-size: 13px; }
.chips button:hover { border-color: var(--vp-c-brand-1); color: var(--vp-c-brand-1); }
.msg { max-width: 90%; padding: 8px 12px; border-radius: 12px; line-height: 1.5; overflow-wrap: anywhere; }
.msg.user { align-self: flex-end; background: var(--vp-c-brand-soft); white-space: pre-wrap; }
.msg.assistant { align-self: flex-start; background: var(--vp-c-bg-soft); }
.typing { color: var(--vp-c-text-2); font-style: italic; }
.md :deep(p) { margin: 4px 0; }
.md :deep(ul), .md :deep(ol) { margin: 4px 0; padding-left: 20px; }
.md :deep(pre) { background: var(--vp-code-block-bg); padding: 8px; border-radius: 6px; overflow-x: auto; font-size: 12px; margin: 6px 0; }
.md :deep(code) { font-size: 12.5px; background: var(--vp-code-bg); padding: 1px 4px; border-radius: 4px; }
.md :deep(pre code) { background: none; padding: 0; }
.error { color: var(--vp-c-danger-1); font-size: 13px; margin: 0; }
form { display: flex; gap: 6px; padding: 8px; border-top: 1px solid var(--vp-c-divider); }
textarea { flex: 1; resize: none; border: 1px solid var(--vp-c-divider); border-radius: 8px; padding: 6px 8px; font: inherit; font-size: 14px; background: var(--vp-c-bg); }
textarea:focus { outline: none; border-color: var(--vp-c-brand-1); }
form button { background: var(--vp-c-brand-1); color: #fff; border-radius: 8px; padding: 0 14px; }
form button:disabled { opacity: .5; }
</style>
