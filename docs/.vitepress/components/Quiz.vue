<script setup lang="ts">
// Тест с выбором ответа. Вопросы берутся из frontmatter страницы (quiz: [...]) или из свойства questions.
// Формат вопроса: { q: 'текст', options: ['a', 'b'], answer: 0, explain: 'пояснение' }
import { computed, ref, watch } from 'vue'
import { useData } from 'vitepress'
import { renderMd } from '../lib/md'

type Q = { q: string; options: string[]; answer: number; explain?: string }
const props = defineProps<{ questions?: Q[] }>()
const { frontmatter } = useData()

const list = computed<Q[]>(() => props.questions || frontmatter.value.quiz || [])
const picked = ref<(number | null)[]>([])
const checked = ref(false)

watch(list, l => { picked.value = l.map(() => null); checked.value = false }, { immediate: true })

const score = computed(() => list.value.reduce((s, q, i) => s + (picked.value[i] === q.answer ? 1 : 0), 0))
const allAnswered = computed(() => picked.value.every(p => p !== null))
const md = (s: string) => renderMd(s).replace(/^<p>([\s\S]*)<\/p>$/, '$1')

function reset() {
  picked.value = list.value.map(() => null)
  checked.value = false
}
</script>

<template>
  <div class="quiz">
    <ol>
      <li v-for="(q, i) in list" :key="i" class="q">
        <div class="text" v-html="md(q.q)" />
        <label
          v-for="(o, j) in q.options"
          :key="j"
          :class="{ right: checked && j === q.answer, wrong: checked && picked[i] === j && j !== q.answer }"
        >
          <input v-model="picked[i]" type="radio" :name="`q${i}-${list.length}`" :value="j" :disabled="checked" />
          <span v-html="md(o)" />
        </label>
        <p v-if="checked && q.explain" class="explain" v-html="md(q.explain)" />
      </li>
    </ol>
    <div class="actions">
      <button v-if="!checked" :disabled="!allAnswered" @click="checked = true">Проверить ответы</button>
      <template v-else>
        <span class="score" :class="{ good: score / list.length >= 0.7 }">Результат: {{ score }} из {{ list.length }}</span>
        <button class="alt" @click="reset">Пройти заново</button>
      </template>
      <span v-if="!checked && !allAnswered" class="note">Ответьте на все вопросы</span>
    </div>
  </div>
</template>

<style scoped>
.quiz { margin: 16px 0; }
ol { padding-left: 22px; }
.q { margin-bottom: 18px; }
.text { font-weight: 500; margin-bottom: 6px; }
label { display: flex; gap: 8px; align-items: flex-start; padding: 5px 10px; border-radius: 6px; cursor: pointer; border: 1px solid transparent; }
label:hover { background: var(--vp-c-bg-soft); }
label input { margin-top: 5px; }
.right { border-color: #2e9d5b; background: rgba(46, 157, 91, .1); }
.wrong { border-color: #c9423f; background: rgba(201, 66, 63, .1); }
.explain { font-size: 14px; color: var(--vp-c-text-2); margin: 6px 0 0 10px; }
.actions { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; }
button { background: var(--vp-c-brand-1); color: #fff; border-radius: 6px; padding: 6px 18px; font-weight: 500; }
button:disabled { opacity: .5; }
button.alt { background: var(--vp-c-default-soft); color: var(--vp-c-text-1); }
.score { font-weight: 600; color: #c9423f; }
.score.good { color: #2e9d5b; }
.note { font-size: 13px; color: var(--vp-c-text-2); }
</style>
