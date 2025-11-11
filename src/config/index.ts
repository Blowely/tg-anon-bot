import dotenv from 'dotenv';

dotenv.config();

export const config = {
  bot: {
    token: process.env.BOT_TOKEN || '',
  },
  telegram: {
    apiId: parseInt(process.env.API_ID || '0'),
    apiHash: process.env.API_HASH || '',
    phoneNumber: process.env.PHONE_NUMBER || '',
  },
  database: {
    host: process.env.POSTGRES_HOST || 'localhost',
    port: parseInt(process.env.POSTGRES_PORT || '5432'),
    database: process.env.POSTGRES_DB || 'tg_anon_bot',
    user: process.env.POSTGRES_USER || 'postgres',
    password: process.env.POSTGRES_PASSWORD || 'postgres',
  },
  app: {
    maxDailyViews: parseInt(process.env.MAX_DAILY_VIEWS || '10'),
    nodeEnv: process.env.NODE_ENV || 'development',
  },
};

// Валидация обязательных переменных
if (!config.bot.token) {
  throw new Error('BOT_TOKEN не установлен');
}

if (!config.telegram.apiId || !config.telegram.apiHash) {
  throw new Error('API_ID и API_HASH должны быть установлены');
}

