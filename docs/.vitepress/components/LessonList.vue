<script setup lang="ts">
// Список уроков, строится из topics.json.
import { withBase } from 'vitepress'
import topics from '../topics.json'
</script>

<template>
  <div class="lessons">
    <a v-for="(t, i) in topics" :key="t.slug" class="card" :href="withBase(`/lessons/${t.slug}/`)">
      <span class="num">{{ i + 1 }}</span>
      <span class="title">{{ t.title }}</span>
      <span class="parts">лекция · практика · тест · видео</span>
    </a>
  </div>
</template>

<style scoped>
.lessons { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 12px; margin: 20px 0; }
.card { display: flex; flex-direction: column; gap: 4px; padding: 14px 16px; border: 1px solid var(--vp-c-divider); border-radius: 10px; background: var(--vp-c-bg-soft); text-decoration: none !important; color: var(--vp-c-text-1) !important; transition: border-color .2s; }
.card:hover { border-color: var(--vp-c-brand-1); }
.num { font-size: 13px; font-weight: 600; color: var(--vp-c-brand-1); }
.title { font-weight: 600; }
.parts { font-size: 12px; color: var(--vp-c-text-2); }
</style>
