<script setup lang="ts">
// Интерактивная анимация сортировок: пузырьком, вставками, выбором, слиянием, быстрая.
// Алгоритм заранее записывает шаги (сравнение, обмен, запись), анимация их проигрывает.
import { computed, onBeforeUnmount, ref } from 'vue'

type Step = { a: number[]; cmp?: number[]; swap?: number[]; sorted?: number[]; note: string }
const ALGOS: Record<string, string> = {
  bubble: 'Пузырьком',
  insertion: 'Вставками',
  selection: 'Выбором',
  merge: 'Слиянием',
  quick: 'Быстрая (Хоара/Ломуто)'
}

const algo = ref('bubble')
const size = ref(12)
const speed = ref(4)
const data = ref<number[]>(randomArray(12))
const steps = ref<Step[]>([])
const pos = ref(0)
const playing = ref(false)
let timer: ReturnType<typeof setInterval> | undefined

function randomArray(n: number) {
  return Array.from({ length: n }, () => 5 + Math.floor(Math.random() * 95))
}

function record(kind: string, input: number[]): Step[] {
  const a = [...input]
  const out: Step[] = [{ a: [...a], note: 'Исходный массив' }]
  const sorted = new Set<number>()
  const push = (s: Omit<Step, 'a' | 'sorted'>) => out.push({ ...s, a: [...a], sorted: [...sorted] })
  let cmps = 0, writes = 0

  if (kind === 'bubble') {
    for (let i = 0; i < a.length; i++) {
      let swapped = false
      for (let j = 0; j < a.length - 1 - i; j++) {
        cmps++
        push({ cmp: [j, j + 1], note: `Сравниваем ${a[j]} и ${a[j + 1]}` })
        if (a[j] > a[j + 1]) {
          ;[a[j], a[j + 1]] = [a[j + 1], a[j]]; writes++
          push({ swap: [j, j + 1], note: `Меняем местами: ${a[j + 1]} > ${a[j]}` })
          swapped = true
        }
      }
      sorted.add(a.length - 1 - i)
      if (!swapped) { a.forEach((_, k) => sorted.add(k)); push({ note: 'За проход не было обменов: массив отсортирован' }); break }
    }
  } else if (kind === 'insertion') {
    sorted.add(0)
    for (let i = 1; i < a.length; i++) {
      let j = i
      while (j > 0) {
        cmps++
        push({ cmp: [j - 1, j], note: `Вставляем ${a[j]}: сравниваем с ${a[j - 1]}` })
        if (a[j - 1] <= a[j]) break
        ;[a[j - 1], a[j]] = [a[j], a[j - 1]]; writes++
        push({ swap: [j - 1, j], note: `Сдвигаем ${a[j]} вправо` })
        j--
      }
      for (let k = 0; k <= i; k++) sorted.add(k)
    }
  } else if (kind === 'selection') {
    for (let i = 0; i < a.length; i++) {
      let m = i
      for (let j = i + 1; j < a.length; j++) {
        cmps++
        push({ cmp: [m, j], note: `Ищем минимум: ${a[j]} < ${a[m]}?` })
        if (a[j] < a[m]) m = j
      }
      if (m !== i) { ;[a[i], a[m]] = [a[m], a[i]]; writes++; push({ swap: [i, m], note: `Ставим минимум ${a[i]} на позицию ${i}` }) }
      sorted.add(i)
    }
  } else if (kind === 'merge') {
    const sort = (lo: number, hi: number) => {
      if (hi - lo < 1) return
      const mid = (lo + hi) >> 1
      sort(lo, mid); sort(mid + 1, hi)
      const left = a.slice(lo, mid + 1), right = a.slice(mid + 1, hi + 1)
      let i = 0, j = 0, k = lo
      while (i < left.length && j < right.length) {
        cmps++
        push({ cmp: [lo + i, mid + 1 + j], note: `Слияние [${lo}..${hi}]: сравниваем ${left[i]} и ${right[j]}` })
        a[k++] = left[i] <= right[j] ? left[i++] : right[j++]; writes++
      }
      while (i < left.length) { a[k++] = left[i++]; writes++ }
      while (j < right.length) { a[k++] = right[j++]; writes++ }
      push({ swap: Array.from({ length: hi - lo + 1 }, (_, t) => lo + t), note: `Отрезок [${lo}..${hi}] слит` })
    }
    sort(0, a.length - 1)
  } else {
    const quick = (lo: number, hi: number) => {
      if (lo >= hi) { if (lo === hi) sorted.add(lo); return }
      const pivot = a[hi]
      let i = lo
      for (let j = lo; j < hi; j++) {
        cmps++
        push({ cmp: [j, hi], note: `Опорный ${pivot}: ${a[j]} < ${pivot}?` })
        if (a[j] < pivot) { ;[a[i], a[j]] = [a[j], a[i]]; writes++; if (i !== j) push({ swap: [i, j], note: `${a[i]} уходит в левую часть` }); i++ }
      }
      ;[a[i], a[hi]] = [a[hi], a[i]]; writes++
      sorted.add(i)
      push({ swap: [i, hi], note: `Опорный ${pivot} встал на своё место ${i}` })
      quick(lo, i - 1); quick(i + 1, hi)
    }
    quick(0, a.length - 1)
  }
  a.forEach((_, k) => sorted.add(k))
  out.push({ a: [...a], sorted: [...sorted], note: `Готово. Сравнений: ${cmps}, перестановок и записей: ${writes}` })
  return out
}

function prepare() {
  stop()
  steps.value = record(algo.value, data.value)
  pos.value = 0
}
function shuffle() {
  data.value = randomArray(size.value)
  prepare()
}
function play() {
  if (pos.value >= steps.value.length - 1) pos.value = 0
  playing.value = true
  timer = setInterval(() => {
    if (pos.value < steps.value.length - 1) pos.value++
    else stop()
  }, 900 / speed.value)
}
function stop() {
  playing.value = false
  clearInterval(timer)
}
function restartTimer() { if (playing.value) { stop(); play() } }

const cur = computed(() => steps.value[pos.value] || { a: data.value, note: '' })
const max = computed(() => Math.max(...cur.value.a))
function cls(i: number) {
  const s = cur.value
  if (s.swap?.includes(i)) return 'swap'
  if (s.cmp?.includes(i)) return 'cmp'
  if (s.sorted?.includes(i)) return 'done'
  return ''
}

prepare()
onBeforeUnmount(stop)
</script>

<template>
  <div class="viz">
    <div class="controls">
      <label>Алгоритм
        <select v-model="algo" @change="prepare">
          <option v-for="(name, k) in ALGOS" :key="k" :value="k">{{ name }}</option>
        </select>
      </label>
      <label>Размер {{ size }}<input v-model.number="size" type="range" min="5" max="30" @change="shuffle" /></label>
      <label>Скорость<input v-model.number="speed" type="range" min="1" max="20" @change="restartTimer" /></label>
    </div>
    <div class="bars" :style="{ gap: size > 20 ? '2px' : '4px' }">
      <div v-for="(v, i) in cur.a" :key="i" :class="['b', cls(i)]" :style="{ height: `${(v / max) * 100}%` }">
        <span v-if="size <= 16">{{ v }}</span>
      </div>
    </div>
    <p class="note">{{ cur.note }}</p>
    <div class="controls">
      <button @click="playing ? stop() : play()">{{ playing ? '⏸ Пауза' : '▶ Запуск' }}</button>
      <button class="alt" :disabled="playing || pos === 0" @click="pos--">← Шаг</button>
      <button class="alt" :disabled="playing || pos >= steps.length - 1" @click="pos++">Шаг →</button>
      <button class="alt" @click="shuffle">Новый массив</button>
      <span class="count">шаг {{ pos }} из {{ steps.length - 1 }}</span>
    </div>
    <div class="legend">
      <span><i class="cmp" /> сравнение</span>
      <span><i class="swap" /> перестановка или запись</span>
      <span><i class="done" /> на своём месте</span>
    </div>
  </div>
</template>

<style scoped>
.viz { border: 1px solid var(--vp-c-divider); border-radius: 10px; padding: 16px; margin: 20px 0; background: var(--vp-c-bg-soft); }
.controls { display: flex; flex-wrap: wrap; gap: 14px; align-items: center; font-size: 14px; }
label { display: flex; gap: 6px; align-items: center; }
select { border: 1px solid var(--vp-c-divider); border-radius: 6px; padding: 2px 6px; background: var(--vp-c-bg); }
.bars { height: 220px; display: flex; align-items: flex-end; margin: 16px 0 8px; }
.b { flex: 1; background: var(--vp-c-gray-1); border-radius: 4px 4px 0 0; position: relative; transition: height .15s; min-height: 4px; }
.b span { position: absolute; top: -18px; left: 0; right: 0; text-align: center; font-size: 11px; color: var(--vp-c-text-2); }
.b.cmp, i.cmp { background: #d08a1c; }
.b.swap, i.swap { background: #c9423f; }
.b.done, i.done { background: #2e9d5b; }
.note { min-height: 24px; margin: 4px 0 10px; font-size: 14px; }
button { background: var(--vp-c-brand-1); color: #fff; border-radius: 6px; padding: 4px 14px; font-weight: 500; }
button.alt { background: var(--vp-c-default-soft); color: var(--vp-c-text-1); }
button:disabled { opacity: .45; }
.count { color: var(--vp-c-text-2); font-size: 13px; }
.legend { display: flex; flex-wrap: wrap; gap: 14px; margin-top: 10px; font-size: 13px; color: var(--vp-c-text-2); }
.legend i { display: inline-block; width: 12px; height: 12px; border-radius: 3px; vertical-align: -1px; margin-right: 4px; }
</style>
