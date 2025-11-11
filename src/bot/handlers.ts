import { Bot, Context } from 'grammy';
import { Database } from '../database';
import { StoryClient, StoryInfo } from '../telegram/client';
import { getModeSelectionKeyboard, getStoryNavigationKeyboard } from './keyboards';
import { config } from '../config';
import * as fs from 'fs';
import * as path from 'path';
import { InputFile } from 'grammy';

// Временное хранилище для данных пользователей
const userTempData = new Map<
  number,
  {
    username: string;
    userInfo: any;
    stories: StoryInfo[];
  }
>();

export function setupHandlers(bot: Bot, db: Database, storyClient: StoryClient) {
  // Команда /start
  bot.command('start', async (ctx) => {
    const user = ctx.from;
    if (!user) return;

    await db.upsertUser(user.id, user.username, user.first_name, user.last_name);

    const stats = await db.getUserStats(user.id);

    const remainingViews = Math.max(0, config.app.maxDailyViews - stats.todayViews);
    
    const welcomeText = `🎭 Привет! Я помогу тебе анонимно просматривать и скачивать истории пользователей в Telegram. Никто не узнает, что ты смотрел их stories.

<b>Давай попробуем?</b>
Отправь мне ссылку на пользователя или никнейм
Например: https://t.me/username или @username

📊 Доступно просмотров сегодня: <b>${remainingViews}/${config.app.maxDailyViews}</b>

Используй /help чтобы увидеть список команд или отправить отзыв.`;

    await ctx.reply(welcomeText, { parse_mode: 'HTML' });
  });

  // Команда /help
  bot.command('help', async (ctx) => {
    const helpText = `<b>📋 Список команд:</b>

/start - Начать работу с ботом
/help - Показать это сообщение
/mystats - Посмотреть свою статистику

<b>Как пользоваться:</b>
1. Отправь username или ссылку на пользователя
2. Выбери режим просмотра (Today/Archive/Archive Plus)
3. Просматривай и скачивай stories анонимно

<b>Режимы:</b>
📅 <b>Today</b> - Последние активные stories
📦 <b>Archive</b> - Архивные stories (требуется подписка)
💎 <b>Archive Plus</b> - Полный архив (требуется подписка)`;

    await ctx.reply(helpText, { parse_mode: 'HTML' });
  });

  // Команда /mystats
  bot.command('mystats', async (ctx) => {
    const user = ctx.from;
    if (!user) return;

    const stats = await db.getUserStats(user.id);

    const statsText = `📊 <b>Твоя статистика</b>

Просмотров сегодня: ${stats.todayViews}/${config.app.maxDailyViews}
Всего просмотров: ${stats.totalViews}
Осталось просмотров: ${Math.max(0, config.app.maxDailyViews - stats.todayViews)}`;

    await ctx.reply(statsText, { parse_mode: 'HTML' });
  });

  // Обработка текстовых сообщений с username
  bot.on('message:text', async (ctx) => {
    const user = ctx.from;
    if (!user) return;

    const text = ctx.message.text;

    // Проверяем лимит
    const stats = await db.getUserStats(user.id);
    if (stats.todayViews >= config.app.maxDailyViews) {
      await ctx.reply(
        `⚠️ Ты достиг лимита просмотров на сегодня (${config.app.maxDailyViews}).\nПриходи завтра или оформи подписку для безлимитного доступа.`
      );
      return;
    }

    const loadingMsg = await ctx.reply('⏳ Загружаю информацию о пользователе...');

    const result = await storyClient.getUserStories(text);

    if (!result.success) {
      await ctx.api.editMessageText(
        ctx.chat.id,
        loadingMsg.message_id,
        `❌ ${result.error || 'Не удалось получить stories'}`
      );
      return;
    }

    const userInfo = result.user!;
    const storiesCount = result.storiesCount || 0;

    let infoText = `👤 <b>${userInfo.firstName || ''}</b>`;
    if (userInfo.lastName) {
      infoText += ` ${userInfo.lastName}`;
    }
    if (userInfo.username) {
      infoText += `\n@${userInfo.username}`;
    }

    const remainingViews = Math.max(0, config.app.maxDailyViews - stats.todayViews - 1); // -1 потому что текущий просмотр будет засчитан
    infoText += `\n\n📊 После этого просмотра останется: <b>${remainingViews}/${config.app.maxDailyViews}</b>`;
    infoText += `\n\n<b>Выбери режим</b>`;

    if (storiesCount === 0) {
      await ctx.api.editMessageText(
        ctx.chat.id,
        loadingMsg.message_id,
        infoText + '\n\n❌ У этого пользователя нет активных stories',
        { parse_mode: 'HTML' }
      );
      return;
    }

    // Сохраняем данные
    userTempData.set(user.id, {
      username: text,
      userInfo,
      stories: result.stories || [],
    });

    // Увеличиваем счетчик
    await db.incrementViews(user.id);

    await ctx.api.editMessageText(ctx.chat.id, loadingMsg.message_id, infoText, {
      parse_mode: 'HTML',
      reply_markup: getModeSelectionKeyboard(),
    });
  });

  // Обработка выбора режима
  bot.callbackQuery(/^mode:/, async (ctx) => {
    const mode = ctx.callbackQuery.data.split(':')[1];
    const userId = ctx.from.id;

    const tempData = userTempData.get(userId);
    if (!tempData) {
      await ctx.answerCallbackQuery({
        text: '❌ Данные устарели. Отправь username заново.',
        show_alert: true,
      });
      return;
    }

    if (mode === 'archive' || mode === 'archive_plus') {
      await ctx.answerCallbackQuery({
        text: '💎 Эта функция доступна только по подписке.\nОбратитесь к @support для оформления.',
        show_alert: true,
      });
      return;
    }

    // Режим Today
    const stories = tempData.stories;
    const username = tempData.username;

    if (!stories || stories.length === 0) {
      await ctx.editMessageText('❌ Нет доступных stories');
      return;
    }

    await ctx.answerCallbackQuery({ text: '⏳ Загружаю stories...' });

    // Отправляем первую story
    await sendStory(ctx, storyClient, username, stories, 0);
  });

  // Навигация по stories
  bot.callbackQuery(/^story:/, async (ctx) => {
    const parts = ctx.callbackQuery.data.split(':');

    if (parts[1] === 'info') {
      await ctx.answerCallbackQuery({ text: 'ℹ️ Информация о текущей story' });
      return;
    }

    const username = parts[1];
    const index = parseInt(parts[2]);
    const userId = ctx.from.id;

    const tempData = userTempData.get(userId);
    if (!tempData) {
      await ctx.answerCallbackQuery({
        text: '❌ Данные устарели. Отправь username заново.',
        show_alert: true,
      });
      return;
    }

    await ctx.answerCallbackQuery({ text: '⏳ Загружаю...' });

    await sendStory(ctx, storyClient, username, tempData.stories, index);
  });

  // Обработка скачивания
  bot.callbackQuery(/^download:/, async (ctx) => {
    await ctx.answerCallbackQuery({
      text: '✅ Story уже скачана и отправлена тебе!',
      show_alert: true,
    });
  });
}

// Функция отправки story
async function sendStory(
  ctx: Context,
  storyClient: StoryClient,
  username: string,
  stories: StoryInfo[],
  index: number
) {
  if (index < 0 || index >= stories.length) {
    await ctx.reply('❌ Story не найдена');
    return;
  }

  const story = stories[index];

  // Получаем chat_id безопасно
  const chatId = ctx.chat?.id || ctx.callbackQuery?.message?.chat.id;
  if (!chatId) {
    await ctx.reply('❌ Ошибка: не удалось определить чат');
    return;
  }

  // Создаем временную директорию
  const tempDir = path.join(process.cwd(), 'temp');
  if (!fs.existsSync(tempDir)) {
    fs.mkdirSync(tempDir, { recursive: true });
  }

  const filePath = path.join(tempDir, `story_${story.id}`);

  try {
    // Отправляем новое сообщение вместо редактирования
    const loadingMsg = await ctx.reply('⏳ Скачиваю story...');

    const success = await storyClient.downloadStory(username, story.id, filePath);

    if (!success || !fs.existsSync(filePath)) {
      await ctx.api.editMessageText(
        chatId,
        loadingMsg.message_id,
        '❌ Не удалось скачать story'
      );
      return;
    }

    const storyDate = new Date(story.date * 1000);
    const caption = `Пользователь: ${username}
Время: ${storyDate.toLocaleString('ru-RU')}

Скачано с помощью @hide_my_view_bot`;

    // Определяем тип файла по содержимому
    const fileBuffer = fs.readFileSync(filePath);
    const isVideo = fileBuffer[0] === 0x00 && fileBuffer[1] === 0x00 && fileBuffer[2] === 0x00;

    // Пробуем отправить как видео
    try {
      if (isVideo || filePath.includes('.mp4')) {
        await ctx.replyWithVideo(new InputFile(filePath), {
          caption,
          reply_markup: getStoryNavigationKeyboard(index, stories.length, username),
          supports_streaming: true,
        });
      } else {
        // Отправляем как фото
        await ctx.replyWithPhoto(new InputFile(filePath), {
          caption,
          reply_markup: getStoryNavigationKeyboard(index, stories.length, username),
        });
      }
      
      // Удаляем сообщение "Скачиваю..."
      await ctx.api.deleteMessage(chatId, loadingMsg.message_id);
      
      // Ждем немного перед удалением файла
      setTimeout(() => {
        try {
          if (fs.existsSync(filePath)) {
            fs.unlinkSync(filePath);
          }
        } catch (e) {
          console.error('Ошибка удаления файла:', e);
        }
      }, 5000);
    } catch (error) {
      console.error('Ошибка отправки:', error);
      // Пробуем альтернативный метод - отправка как документ
      try {
        await ctx.replyWithDocument(new InputFile(filePath), {
          caption,
          reply_markup: getStoryNavigationKeyboard(index, stories.length, username),
        });
        await ctx.api.deleteMessage(chatId, loadingMsg.message_id);
        setTimeout(() => {
          if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        }, 5000);
      } catch (error2) {
        await ctx.api.editMessageText(
          chatId,
          loadingMsg.message_id,
          `❌ Ошибка отправки story: ${error2}`
        );
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      }
    }
  } catch (error) {
    console.error('Ошибка при отправке story:', error);
    await ctx.reply(`❌ Ошибка: ${error}`);
  }
}

