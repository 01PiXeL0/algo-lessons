import { defineConfig } from 'vitepress'
import topics from './topics.json'
import { devApi } from './devApi.mts'

export default defineConfig({
  lang: 'ru-RU',
  title: 'Алгоритмы и структуры данных',
  description: 'Онлайн-курс: лекции, практика, тесты, видео и ИИ-помощник',
  // base задаёт GitHub Actions для копии на GitHub Pages; на Vercel и локально это '/'
  base: process.env.BASE || '/',
  cleanUrls: true,
  lastUpdated: true,
  head: [['meta', { name: 'theme-color', content: '#3451b2' }]],
  vite: { plugins: [devApi()] },
  markdown: { lineNumbers: false },
  themeConfig: {
    nav: [
      { text: 'Главная', link: '/' },
      { text: 'Программа курса', link: '/program' },
      { text: 'Уроки', link: '/lessons/' },
      { text: 'О проекте', link: '/about' }
    ],
    sidebar: {
      '/lessons/': [
        { text: 'Все уроки', link: '/lessons/' },
        ...topics.map((t, i) => ({
          text: `${i + 1}. ${t.title}`,
          collapsed: true,
          items: [
            { text: 'Лекция', link: `/lessons/${t.slug}/` },
            { text: 'Практика', link: `/lessons/${t.slug}/practice` },
            { text: 'Тест', link: `/lessons/${t.slug}/test` },
            { text: 'Видео и ссылки', link: `/lessons/${t.slug}/videos` }
          ]
        }))
      ]
    },
    search: {
      provider: 'local',
      options: {
        translations: {
          button: { buttonText: 'Поиск', buttonAriaLabel: 'Поиск' },
          modal: {
            displayDetails: 'Подробнее',
            resetButtonTitle: 'Сбросить',
            backButtonTitle: 'Закрыть',
            noResultsText: 'Ничего не найдено по запросу',
            footer: { selectText: 'выбрать', navigateText: 'перейти', closeText: 'закрыть' }
          }
        }
      }
    },
    outline: { label: 'На этой странице', level: [2, 3] },
    docFooter: { prev: 'Назад', next: 'Дальше' },
    lastUpdated: { text: 'Обновлено' },
    darkModeSwitchLabel: 'Тема',
    lightModeSwitchTitle: 'Светлая тема',
    darkModeSwitchTitle: 'Тёмная тема',
    sidebarMenuLabel: 'Меню',
    returnToTopLabel: 'Наверх',
    notFound: { title: 'Страница не найдена', quote: 'Проверьте адрес или вернитесь на главную.', linkText: 'На главную' }
  }
})
