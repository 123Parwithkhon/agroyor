# Онлайн-версия AgroYor: Vercel + Neon

Полная версия: вход, регистрация, бронирование, ввод цен, складчина, AgroYor AI, загрузка фото.
Всё бесплатно на старте (Hobby-план Vercel, Free-план Neon). Время — около 15 минут.

Демо на GitHub Pages (https://123parwithkhon.github.io/agroyor/) продолжает работать как раньше, онлайн-версия ему не мешает.

## 1. Проект на Vercel

1. Зайдите на https://vercel.com и войдите через GitHub.
2. **Add New → Project**, выберите репозиторий `agroyor`, нажмите **Import**.
   Framework определится сам (Next.js). Ничего не меняйте и пока **не нажимайте Deploy** —
   сначала база и переменные (иначе первая сборка остановится с понятной ошибкой, это не страшно).

## 2. База данных (Neon) и хранилище фото (Blob)

В проекте Vercel: **Storage**.

1. **Create Database → Neon (Serverless Postgres)** → регион **Frankfurt (eu-central-1)** → Connect to project.
   Vercel сам добавит `DATABASE_URL` и `DATABASE_URL_UNPOOLED`.
2. **Create → Blob** → Connect to project. Vercel сам добавит `BLOB_READ_WRITE_TOKEN` (фото техники).

## 3. Переменные окружения

**Settings → Environment Variables** (окружения Production и Preview):

| Переменная | Значение | Обязательно |
|---|---|---|
| `AUTH_SECRET` | случайная строка: `node -e "console.log(crypto.randomBytes(32).toString('base64url'))"` | да |
| `ADMIN_PHONE` | ваш телефон, `+992…` | да |
| `ADMIN_PASSWORD` | надёжный пароль админа (от 8 символов) | да |
| `ADMIN_EMAIL` | почта админа | нет |
| `APP_URL` | адрес сайта, например `https://agroyor.vercel.app` | да (для ссылок в письмах) |
| `SEED_DEMO` | `1` — заполнить сайт демо-техникой, бронями и ценами (для выставки) | нет |
| `GEMINI_API_KEY` | ключ https://aistudio.google.com/apikey — «умный» AgroYor AI | нет |
| `GROQ_API_KEY` | ключ https://console.groq.com/keys — резерв и голос | нет |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | почта (Gmail: пароль приложения, `smtp.gmail.com`, `465`) | нет |

Без ключей ИИ помощник работает на встроенном движке. Без SMTP письма не отправляются,
но регистрация и вход работают.

## 4. Деплой

**Deployments → Deploy** (или любой push в `main`). При каждой сборке `npm run vercel-build` сам:

1. применяет новые миграции базы (`scripts/migrate.mjs`);
2. добавляет рынки, продукты, уроки школы и админа (`scripts/seed.mjs`), с `SEED_DEMO=1` — и демо-данные;
3. собирает сайт.

Повторные сборки ничего не дублируют. Проверка: `https://<ваш-адрес>/api/health` → `{"ok":true,...}`.

## 5. После запуска

- Войдите как админ (телефон и пароль из шага 3) → `/admin`.
- Свой адрес (например, `agroyor.tj`): **Settings → Domains**, затем поменяйте `APP_URL`.
- Демо-цены обновляются до сегодняшней даты при каждой сборке. На выставке перед показом нажмите
  **Redeploy**, а в реальной работе цены вводят репортёры (`/reporter`).

## Перед настоящим запуском (не для выставки)

Демо-аккаунты (`farmer1@example.com` … `farmer18@example.com`, пароль `demo1234`) и их объявления видны всем,
а войти под ними может любой. Перед приглашением настоящих пользователей уберите `SEED_DEMO`
и подключите новую чистую базу Neon (шаг 2), затем Redeploy.
Телефоны демо-пользователей (`+99290000000N`) выдуманные и могут совпасть с чьими-то настоящими номерами.

## Если что-то пошло не так

| Сообщение в логе сборки | Что сделать |
|---|---|
| `DATABASE_URL не задан` | шаг 2: подключить Neon к проекту |
| `AUTH_SECRET не задан` | шаг 3 |
| `Задайте ADMIN_PHONE … ADMIN_PASSWORD` | шаг 3, пароль от 8 символов |
| `ADMIN_PASSWORD всё ещё из .env.example` | задать свой пароль, а не `change-me-please` |
| Фото не загружаются (`storage`) | шаг 2: подключить Blob |
| Ссылки в письмах ведут не туда | задать `APP_URL` |
