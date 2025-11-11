# Инструкция по запуску бота

## Предварительные требования

- Node.js 20+
- Docker и Docker Compose
- Telegram аккаунт

## Быстрый старт

### 1. Установка зависимостей

```bash
npm install
```

### 2. Настройка окружения

Создайте файл `.env`:

```bash
cp .env.example .env
```

Заполните переменные:

- `BOT_TOKEN` - получите у @BotFather (команда `/newbot`)
- `API_ID` и `API_HASH` - получите на https://my.telegram.org/apps
- `PHONE_NUMBER` - номер телефона в международном формате (+1234567890)

### 3. Запуск через Docker

```bash
# Сборка и запуск
npm run docker:up

# Просмотр логов
npm run docker:logs

# Остановка
npm run docker:down
```

При первом запуске введите код подтверждения из Telegram в консоли.

### 4. Запуск в dev режиме (без Docker)

```bash
# Запустить PostgreSQL
docker-compose up -d postgres

# Запустить бота в dev режиме
npm run dev
```

## Структура проекта

```
├── src/
│   ├── bot/               # Логика бота
│   │   ├── handlers.ts    # Обработчики команд
│   │   └── keyboards.ts   # Клавиатуры
│   ├── config/            # Конфигурация
│   ├── database/          # БД
│   │   ├── schema.sql     # SQL схема
│   │   └── index.ts       # Работа с БД
│   ├── telegram/          # Telegram Client
│   │   └── client.ts      # Получение stories
│   └── index.ts           # Точка входа
├── docker-compose.yml     # Docker конфигурация
├── Dockerfile             # Docker образ
└── package.json           # Зависимости

```

## Команды

- `npm run dev` - Запуск в режиме разработки
- `npm run build` - Сборка TypeScript
- `npm start` - Запуск production версии
- `npm run docker:up` - Запуск в Docker
- `npm run docker:down` - Остановка Docker
- `npm run docker:logs` - Просмотр логов

## Использование бота

1. Отправь боту username или ссылку: `@username` или `https://t.me/username`
2. Выбери режим: Today (активные stories)
3. Просматривай и скачивай stories анонимно

## Лимиты

- Бесплатно: 10 просмотров в день
- Archive/Archive Plus - требуют подписки (не реализовано)

