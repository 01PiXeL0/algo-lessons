<script setup lang="ts">
// Кнопка «Новый тест от ИИ»: ИИ составляет 5 свежих вопросов по лекции урока.
import { ref } from 'vue'
import { useRoute } from 'vitepress'
import { api, slugFromPath } from '../lib/api'
import Quiz from './Quiz.vue'

type Q = { q: string; options: string[]; answer: number; explain?: string }
const route = useRoute()
const questions = ref<Q[] | null>(null)
const busy = ref(false)
const error = ref('')

async function generate() {
  busy.value = true
  error.value = ''
  try {
    const r = await api<{ questions: Q[] }>('quiz', { body: { slug: slugFromPath(route.path) } })
    questions.value = r.questions
  } catch (e: any) {
    error.value = e.message
  } finally {
    busy.value = false
  }
}
</script>

<template>
  <div class="ai-quiz">
    <h2 id="ai-test">Новые вопросы от ИИ</h2>
    <p>ИИ составит 5 новых вопросов по лекции. Каждый раз вопросы будут другими.</p>
    <button :disabled="busy" @click="generate">{{ busy ? 'Составляю вопросы…' : questions ? '✦ Ещё вопросы' : '✦ Сгенерировать тест' }}</button>
    <p v-if="error" class="error">{{ error }}</p>
    <Quiz v-if="questions" :questions="questions" />
  </div>
</template>

<style scoped>
.ai-quiz { margin-top: 32px; }
button { background: var(--vp-c-brand-1); color: #fff; border-radius: 6px; padding: 6px 18px; font-weight: 500; }
button:disabled { opacity: .6; }
.error { color: var(--vp-c-danger-1); }
</style>
