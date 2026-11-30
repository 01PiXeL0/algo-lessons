import { h } from 'vue'
import DefaultTheme from 'vitepress/theme'
import type { Theme } from 'vitepress'
import Video from '../components/Video.vue'
import Task from '../components/Task.vue'
import Quiz from '../components/Quiz.vue'
import AiQuiz from '../components/AiQuiz.vue'
import AiTutor from '../components/AiTutor.vue'
import LessonList from '../components/LessonList.vue'
import SortViz from '../components/SortViz.vue'
import Admin from '../components/Admin.vue'
import './style.css'

export default {
  extends: DefaultTheme,
  // Чат с ИИ-помощником показывается на всех страницах уроков
  Layout: () => h(DefaultTheme.Layout, null, { 'layout-bottom': () => h(AiTutor) }),
  enhanceApp({ app }) {
    app.component('Video', Video)
    app.component('Task', Task)
    app.component('Quiz', Quiz)
    app.component('AiQuiz', AiQuiz)
    app.component('LessonList', LessonList)
    app.component('SortViz', SortViz)
    app.component('Admin', Admin)
  }
} satisfies Theme
