import { TelegramClient } from 'telegram';
import { StringSession } from 'telegram/sessions';
import { Api } from 'telegram/tl';
import { config } from '../config';
import * as fs from 'fs';
import * as path from 'path';
import * as readline from 'readline';

export interface StoryInfo {
  id: number;
  date: number;
  expireDate?: number;
  media: any;
  views?: number;
}

export interface UserStoriesResult {
  success: boolean;
  error?: string;
  user?: {
    id: string;
    username?: string;
    firstName?: string;
    lastName?: string;
  };
  stories?: StoryInfo[];
  storiesCount?: number;
}

export class StoryClient {
  private client: TelegramClient;
  private sessionPath: string;
  private isConnected: boolean = false;

  constructor() {
    this.sessionPath = path.join(process.cwd(), 'sessions', 'session.txt');
    
    // Создаем директорию для сессий
    const sessionsDir = path.dirname(this.sessionPath);
    if (!fs.existsSync(sessionsDir)) {
      fs.mkdirSync(sessionsDir, { recursive: true });
    }

    // Загружаем сессию если есть
    let session = '';
    if (fs.existsSync(this.sessionPath)) {
      session = fs.readFileSync(this.sessionPath, 'utf-8');
    }

    this.client = new TelegramClient(
      new StringSession(session),
      config.telegram.apiId,
      config.telegram.apiHash,
      {
        connectionRetries: 5,
      }
    );
  }

  async start(): Promise<void> {
    console.log('Запуск Telegram Client...');
    
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    const question = (prompt: string): Promise<string> => {
      return new Promise((resolve) => {
        rl.question(prompt, (answer) => {
          resolve(answer);
        });
      });
    };
    
    await this.client.start({
      phoneNumber: async () => config.telegram.phoneNumber,
      password: async () => await question('Введите пароль 2FA (если есть): '),
      phoneCode: async () => await question('Введите код из Telegram: '),
      onError: (err) => console.error('Ошибка авторизации:', err),
    });

    rl.close();

    // Сохраняем сессию
    const session = this.client.session.save() as unknown as string;
    fs.writeFileSync(this.sessionPath, session);
    
    this.isConnected = true;
    console.log('Telegram Client запущен успешно');
  }

  async stop(): Promise<void> {
    if (this.isConnected) {
      await this.client.disconnect();
      this.isConnected = false;
      console.log('Telegram Client остановлен');
    }
  }

  // Парсинг username из разных форматов
  private parseUsername(input: string): string {
    input = input.trim();
    
    // Убираем префиксы URL
    input = input
      .replace(/^https?:\/\/(www\.)?t\.me\//, '')
      .replace(/^t\.me\//, '')
      .replace(/^@/, '');
    
    return input;
  }

  // Получение entity пользователя
  async getUserEntity(username: string): Promise<Api.User | null> {
    try {
      const cleanUsername = this.parseUsername(username);
      const entity = await this.client.getEntity(cleanUsername);
      
      if (entity instanceof Api.User) {
        return entity;
      }
      return null;
    } catch (error) {
      console.error('Ошибка получения пользователя:', error);
      return null;
    }
  }

  // Получение stories пользователя
  async getUserStories(username: string): Promise<UserStoriesResult> {
    try {
      const user = await this.getUserEntity(username);
      
      if (!user) {
        return {
          success: false,
          error: 'Пользователь не найден',
        };
      }

      // Получаем stories через API
      const result = await this.client.invoke(
        new Api.stories.GetPeerStories({
          peer: user,
        })
      );

      const stories: StoryInfo[] = [];

      if (result.stories && result.stories.stories) {
        for (const story of result.stories.stories) {
          if (story instanceof Api.StoryItem) {
            stories.push({
              id: story.id,
              date: story.date,
              expireDate: story.expireDate,
              media: story.media,
              views: story.views?.viewsCount,
            });
          }
        }
      }

      return {
        success: true,
        user: {
          id: user.id.toString(),
          username: user.username,
          firstName: user.firstName,
          lastName: user.lastName,
        },
        stories,
        storiesCount: stories.length,
      };
    } catch (error: any) {
      console.error('Ошибка получения stories:', error);
      return {
        success: false,
        error: `Не удалось получить stories: ${error.message}`,
      };
    }
  }

  // Скачивание story
  async downloadStory(
    username: string,
    storyId: number,
    outputPath: string
  ): Promise<boolean> {
    try {
      const user = await this.getUserEntity(username);
      if (!user) return false;

      const result = await this.client.invoke(
        new Api.stories.GetPeerStories({
          peer: user,
        })
      );

      if (result.stories && result.stories.stories) {
        for (const story of result.stories.stories) {
          if (story instanceof Api.StoryItem && story.id === storyId) {
            if (story.media) {
              // Скачиваем файл
              await this.client.downloadMedia(story.media, {
                outputFile: outputPath,
              });
              return true;
            }
          }
        }
      }

      return false;
    } catch (error) {
      console.error('Ошибка скачивания story:', error);
      return false;
    }
  }
}

