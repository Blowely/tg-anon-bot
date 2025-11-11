# Быстрый старт

## Что нужно

1. Создать бота через @BotFather → получить `BOT_TOKEN`
2. Зарегистрировать приложение на https://my.telegram.org/apps → получить `API_ID` и `API_HASH`
3. Заполнить файл `.env` (уже создан в проекте)

## Запуск

### Вариант 1: Docker (рекомендуется)

```bash
npm run docker:up
```

При первом запуске в консоли Docker введите код из Telegram.

Просмотр логов:
```bash
npm run docker:logs
```

### Вариант 2: Локально

```bash
# Запустить PostgreSQL
docker-compose up -d postgres

# Запустить бота
npm run dev
```

## Использование

1. Найди своего бота в Telegram
2. Отправь `/start`
3. Отправь username или ссылку: `@username` или `https://t.me/username`
4. Выбери режим "Today"
5. Просматривай stories анонимно

## Структура .env

```env
BOT_TOKEN=123456:ABC-DEF...
API_ID=12345678
API_HASH=abcdef1234567890abcdef1234567890
PHONE_NUMBER=+1234567890
POSTGRES_HOST=localhost
POSTGRES_PORT=5432
POSTGRES_DB=tg_anon_bot
POSTGRES_USER=postgres
POSTGRES_PASSWORD=postgres
MAX_DAILY_VIEWS=10
```

## Остановка

```bash
npm run docker:down
```

## Troubleshooting

### Ошибка при авторизации Telegram
- Проверь правильность `API_ID`, `API_HASH`, `PHONE_NUMBER`
- Удали файл `sessions/session.txt` и попробуй снова

### База не подключается
- Проверь что PostgreSQL запущен: `docker-compose ps`
- Проверь логи: `docker-compose logs postgres`

### Бот не отвечает
- Проверь логи: `npm run docker:logs`
- Проверь что `BOT_TOKEN` правильный

