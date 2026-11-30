<script setup lang="ts">
// Использование:
// <Task n="1" title="Название" level="easy">
//
//   Условие (markdown)
//
// <template #hint>Подсказка</template>
// <template #solution>Решение</template>
// </Task>
// Внизу задачи есть проверка решения с помощью ИИ.
import { ref } from 'vue'
import { useRoute } from 'vitepress'
import { api, slugFromPath } from '../lib/api'
import { renderMd } from '../lib/md'

const props = defineProps<{ n?: string | number; title?: string; level?: 'easy' | 'medium' | 'hard' }>()
const labels = { easy: 'лёгкая', medium: 'средняя', hard: 'сложная' }

const route = useRoute()
const answer = ref('')
const feedback = ref('')
const error = ref('')
const busy = ref(false)

async function check() {
  const slug = slugFromPath(route.path)
  if (!answer.value.trim() || !slug) return
  busy.value = true
  error.value = ''
  feedback.value = ''
  try {
    const r = await api<{ feedback: string }>('check', { body: { slug, task: String(props.n), answer: answer.value } })
    feedback.value = r.feedback
  } catch (e: any) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <section class="task">
    <header>
      <strong>Задача {{ n }}<template v-if="title">. {{ title }}</template></strong>
      <span v-if="level" :class="['badge', level]">{{ labels[level] }}</span>
    </header>
    <div class="body"><slot /></div>
    <details v-if="$slots.hint"><summary>Подсказка</summary><div class="inner"><slot name="hint" /></div></details>
    <details v-if="$slots.solution"><summary>Решение</summary><div class="inner"><slot name="solution" /></div></details>
    <details v-if="n" class="ai">
      <summary>✦ Проверить моё решение с ИИ</summary>
      <div class="inner">
        <textarea v-model="answer" rows="7" placeholder="Вставьте код на Python или опишите решение словами" maxlength="6000" spellcheck="false" />
        <button :disabled="busy || !answer.trim()" @click="check">{{ busy ? 'Проверяю…' : 'Проверить' }}</button>
        <p v-if="error" class="error">{{ error }}</p>
        <div v-if="feedback" class="feedback" v-html="renderMd(feedback)" />
      </div>
    </details>
  </section>
</template>

<style scoped>
.task { border: 1px solid var(--vp-c-divider); border-radius: 8px; padding: 14px 18px; margin: 18px 0; background: var(--vp-c-bg-soft); }
header { display: flex; gap: 10px; align-items: center; margin-bottom: 8px; }
.badge { font-size: 0.75em; padding: 1px 8px; border-radius: 10px; color: #fff; }
.easy { background: #2e9d5b; } .medium { background: #b8780f; } .hard { background: #c9423f; }
details { margin-top: 8px; }
summary { cursor: pointer; color: var(--vp-c-brand-1); font-weight: 500; }
.inner { padding: 4px 0 0 14px; }
.ai summary { color: var(--vp-c-text-1); }
textarea { width: 100%; font-family: var(--vp-font-family-mono); font-size: 13px; border: 1px solid var(--vp-c-divider); border-radius: 6px; padding: 8px; background: var(--vp-c-bg); margin-top: 6px; }
textarea:focus { outline: none; border-color: var(--vp-c-brand-1); }
button { margin-top: 6px; background: var(--vp-c-brand-1); color: #fff; border-radius: 6px; padding: 4px 16px; font-weight: 500; }
button:disabled { opacity: .5; }
.error { color: var(--vp-c-danger-1); font-size: 14px; }
.feedback { margin-top: 10px; padding: 10px 14px; border-left: 3px solid var(--vp-c-brand-1); background: var(--vp-c-bg); border-radius: 0 6px 6px 0; font-size: 14px; }
.feedback :deep(p) { margin: 4px 0; }
.feedback :deep(pre) { background: var(--vp-code-block-bg); padding: 8px; border-radius: 6px; overflow-x: auto; }
</style>
