import { Bot } from 'grammy';
import { config } from './config';
import { Database } from './database';
import { StoryClient } from './telegram/client';
import { setupHandlers } from './bot/handlers';

async function main() {
  console.log('🚀 Запуск Telegram бота...');

  // Инициализация базы данных
  const db = new Database();
  console.log('✅ База данных подключена');

  // Инициализация Telegram Client для stories
  const storyClient = new StoryClient();
  await storyClient.start();

  // Инициализация бота
  const bot = new Bot(config.bot.token);

  // Настройка обработчиков
  setupHandlers(bot, db, storyClient);

  // Обработка ошибок
  bot.catch((err) => {
    console.error('Ошибка в боте:', err);
  });

  // Запуск бота
  console.log('✅ Бот запущен и готов к работе');
  await bot.start();

  // Graceful shutdown
  process.once('SIGINT', async () => {
    console.log('\n⏸️  Остановка бота...');
    await bot.stop();
    await storyClient.stop();
    await db.close();
    console.log('✅ Бот остановлен');
    process.exit(0);
  });

  process.once('SIGTERM', async () => {
    console.log('\n⏸️  Остановка бота...');
    await bot.stop();
    await storyClient.stop();
    await db.close();
    console.log('✅ Бот остановлен');
    process.exit(0);
  });
}

main().catch((error) => {
  console.error('❌ Критическая ошибка:', error);
  process.exit(1);
});

