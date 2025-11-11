# Telegram Anonymous Story Bot

Бот для анонимного просмотра и скачивания stories пользователей в Telegram.

## Технологии

- **TypeScript** - основной язык
- **Grammy** - фреймворк для Telegram ботов
- **Telegram MTProto** - для получения stories
- **PostgreSQL** - база данных
- **Docker** - контейнеризация

## Быстрый старт

### 1. Настройка окружения

```bash
# Заполните .env файл (уже создан)
# Нужны: BOT_TOKEN, API_ID, API_HASH, PHONE_NUMBER
```

### 2. Запуск через Docker (рекомендуется)

```bash
# Сборка и запуск всех сервисов
npm run docker:up

# Просмотр логов
npm run docker:logs

# Остановка
npm run docker:down
```

### 3. Запуск в dev режиме

```bash
# Установить зависимости (уже установлено)
npm install

# Запустить только БД
docker-compose up -d postgres

# Запустить бота
npm run dev
```

## Структура проекта

```
src/
├── bot/              # Логика бота
│   ├── handlers.ts   # Обработчики команд и сообщений
│   └── keyboards.ts  # Inline клавиатуры
├── config/           # Конфигурация из .env
├── database/         # PostgreSQL
│   ├── schema.sql    # SQL схема таблиц
│   └── index.ts      # Методы работы с БД
├── telegram/         # Telegram Client
│   └── client.ts     # Получение stories через MTProto
└── index.ts          # Точка входа
```

## Функционал

✅ Парсинг username из разных форматов (@username, t.me/username)
✅ Анонимное получение stories через MTProto API
✅ Режимы: Today (активные), Archive, Archive Plus
✅ Навигация между stories
✅ Автоматическое скачивание и отправка (фото/видео)
✅ Лимиты: 10 просмотров/день на пользователя
✅ База данных PostgreSQL с статистикой

## Команды бота

- `/start` - Начать работу
- `/help` - Справка
- `/mystats` - Статистика просмотров

## Команды разработки

```bash
npm run build         # Компиляция TypeScript
npm run dev           # Режим разработки с hot-reload
npm start             # Production запуск
npm run docker:build  # Сборка Docker образа
npm run docker:up     # Запуск в Docker
npm run docker:down   # Остановка Docker
npm run docker:logs   # Просмотр логов
```

## Первый запуск

При первом запуске Telegram Client попросит:
1. Код подтверждения из Telegram (отправится на PHONE_NUMBER)
2. Пароль 2FA (если включен)

Сессия сохранится в `sessions/session.txt`

## Docker services

- `postgres` - PostgreSQL 16
- `bot` - Telegram бот (Node.js 20)

## Переменные окружения

```env
BOT_TOKEN=...              # От @BotFather
API_ID=...                 # С my.telegram.org
API_HASH=...               # С my.telegram.org
PHONE_NUMBER=+...          # Телефон в международном формате
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=tg_anon_bot
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
MAX_DAILY_VIEWS=10
```

## База данных

Схема автоматически создается при запуске Docker:

- `users` - пользователи бота
- `user_stats` - статистика просмотров по дням

## Лицензия

MIT

