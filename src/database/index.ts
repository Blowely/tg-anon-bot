import { Pool, PoolClient } from 'pg';
import { config } from '../config';

export class Database {
  private pool: Pool;

  constructor() {
    this.pool = new Pool({
      host: config.database.host,
      port: config.database.port,
      database: config.database.database,
      user: config.database.user,
      password: config.database.password,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 2000,
    });
  }

  async query(text: string, params?: any[]) {
    const start = Date.now();
    const res = await this.pool.query(text, params);
    const duration = Date.now() - start;
    console.log('Executed query', { text, duration, rows: res.rowCount });
    return res;
  }

  async getClient(): Promise<PoolClient> {
    return await this.pool.connect();
  }

  async close(): Promise<void> {
    await this.pool.end();
  }

  // Добавление или обновление пользователя
  async upsertUser(
    userId: number,
    username?: string,
    firstName?: string,
    lastName?: string
  ): Promise<void> {
    await this.query(
      `INSERT INTO users (user_id, username, first_name, last_name)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id) 
       DO UPDATE SET 
         username = EXCLUDED.username,
         first_name = EXCLUDED.first_name,
         last_name = EXCLUDED.last_name,
         updated_at = CURRENT_TIMESTAMP`,
      [userId, username, firstName, lastName]
    );
  }

  // Получение количества просмотров за сегодня
  async getDailyViews(userId: number): Promise<number> {
    const result = await this.query(
      `SELECT views_count FROM user_stats
       WHERE user_id = $1 AND date = CURRENT_DATE`,
      [userId]
    );
    return result.rows[0]?.views_count || 0;
  }

  // Увеличение счетчика просмотров
  async incrementViews(userId: number): Promise<void> {
    await this.query(
      `INSERT INTO user_stats (user_id, date, views_count)
       VALUES ($1, CURRENT_DATE, 1)
       ON CONFLICT (user_id, date)
       DO UPDATE SET views_count = user_stats.views_count + 1`,
      [userId]
    );
  }

  // Получение статистики пользователя
  async getUserStats(userId: number): Promise<{
    totalViews: number;
    todayViews: number;
  }> {
    const todayViews = await this.getDailyViews(userId);
    
    const totalResult = await this.query(
      `SELECT COALESCE(SUM(views_count), 0) as total
       FROM user_stats
       WHERE user_id = $1`,
      [userId]
    );
    
    return {
      totalViews: parseInt(totalResult.rows[0]?.total || '0'),
      todayViews,
    };
  }
}

