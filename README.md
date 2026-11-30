# Алгоритмы и структуры данных: онлайн-курс с ИИ-помощником

Учебный сайт на [VitePress](https://vitepress.dev): 9 тем, у каждой лекция, практика, тест и видео. ИИ на базе OpenAI отвечает на вопросы по уроку, проверяет решения задач и составляет новые тесты. Автор редактирует курс в админ-панели `/admin`.

## Локальный запуск

Нужно: [Node.js](https://nodejs.org) 18 или новее и git.

```bash
git clone https://github.com/01PiXeL0/algo-lessons.git
cd algo-lessons
npm install
cp .env.example .env    # и заполнить OPENAI_API_KEY и ADMIN_PASSWORD
npm run dev             # http://localhost:5173
```

Серверные функции из папки `api/` при `npm run dev` работают сами, отдельный сервер не нужен. Без `GITHUB_TOKEN` админка сохраняет правки прямо в файлы проекта.

## Публикация на Vercel

1. Войти на [vercel.com](https://vercel.com) через GitHub → **Add New → Project** → выбрать репозиторий `algo-lessons` → **Deploy**. Настройки сборки берутся из `vercel.json`.
2. **Settings → Environment Variables**, добавить:
   - `OPENAI_API_KEY` — ключ OpenAI;
   - `ADMIN_PASSWORD` — пароль админки;
   - `GITHUB_TOKEN` — fine-grained токен GitHub с доступом только к этому репозиторию и правом **Contents: Read and write**;
   - по желанию `OPENAI_MODEL` (по умолчанию `gpt-4o-mini`).
3. **Storage → Create Database → Upstash for Redis** → подключить к проекту. Переменные `KV_REST_API_URL` и `KV_REST_API_TOKEN` добавятся сами. Без Redis статистика ИИ не сохраняется между перезапусками.
4. **Deployments → Redeploy**, чтобы применить переменные.

После этого каждый пуш в `main` и каждое сохранение в админке публикуют сайт заново (1–2 минуты).

## Структура

```
api/                      серверные функции (Vercel Functions)
  tutor.js                чат-помощник по уроку
  check.js                проверка решения задачи
  quiz.js                 генерация теста
  admin/                  вход, файлы, новый урок, черновики от ИИ, статистика
  _lib/                   общий код: OpenAI, GitHub, Redis, авторизация
docs/
  index.md, program.md, about.md, admin.md
  lessons/<тема>/         index.md (лекция), practice.md, test.md, videos.md
  public/img/             картинки
  .vitepress/
    topics.json           список тем, из него строятся меню и список уроков
    config.mts            настройки сайта
    devApi.mts            запуск api/ при npm run dev
    components/           Task, Quiz, AiQuiz, AiTutor, Video, SortViz, LessonList, Admin
материалы/                документы к сдаче (на сайт не попадают)
```

## Как добавить урок

Проще всего через админку: вкладка «Новый урок». Вручную: строка в `docs/.vitepress/topics.json` и папка `docs/lessons/<slug>/` с четырьмя файлами (скопировать существующую).

## Разметка в уроках

```md
<Task n="1" title="Название" level="easy">

Условие.

<template #hint>Подсказка</template>
<template #solution>Решение</template>
</Task>

<Video url="https://www.youtube.com/watch?v=XXXXXXXXXXX" title="Название" />
```

Тест (`test.md`): вопросы в блоке `quiz` в начале файла, затем `<Quiz />` и `<AiQuiz />`.

```yaml
---
quiz:
  - q: "Вопрос"
    options: ["A", "B", "C"]
    answer: 0          # номер верного варианта с нуля
    explain: "Пояснение"
---
```

## Безопасность

- Ключ OpenAI и токен GitHub есть только на сервере, в браузер они не попадают.
- Запросы к ИИ ограничены по числу в минуту с одного адреса (`AI_RATE_LIMIT`), попытки входа в админку — пятью в минуту.
- Админка правит только `docs/**/*.md` и `docs/.vitepress/topics.json`.
