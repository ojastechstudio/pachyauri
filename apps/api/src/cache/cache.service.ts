import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis as UpstashRedis } from '@upstash/redis';
import IORedis from 'ioredis';

@Injectable()
export class CacheService implements OnModuleDestroy {
  private readonly logger = new Logger(CacheService.name);
  private readonly upstash: UpstashRedis | null = null;
  private readonly ioredis: IORedis | null = null;
  private readonly defaultTtl: number;
  readonly provider: 'upstash' | 'redis' | 'none';

  constructor(private readonly config: ConfigService) {
    this.defaultTtl = Number(this.config.get<string>('CACHE_TTL_SECONDS', '300')) || 300;
    const upstashUrl = this.config.get<string>('UPSTASH_REDIS_REST_URL', '').trim();
    const upstashToken = this.config.get<string>('UPSTASH_REDIS_REST_TOKEN', '').trim();
    const redisUrl = this.config.get<string>('REDIS_URL', '').trim();

    if (upstashUrl && upstashToken) {
      this.upstash = new UpstashRedis({ url: upstashUrl, token: upstashToken });
      this.provider = 'upstash';
      this.logger.log('Cache initialized using Upstash Redis REST.');
    } else if (redisUrl) {
      if (this.config.get<string>('VERCEL') === '1') {
        this.provider = 'none';
        this.logger.warn(
          'REDIS_URL is not used on Vercel; configure UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN.',
        );
        return;
      }
      this.ioredis = new IORedis(redisUrl, {
        maxRetriesPerRequest: 2,
        lazyConnect: true,
        retryStrategy: (times) => (times > 5 ? null : Math.min(times * 250, 2000)),
      });
      this.ioredis.on('error', (err) => {
        this.logger.warn(`Redis error (falling back to DB): ${err.message}`);
      });
      this.ioredis.connect().catch((err) => {
        this.logger.warn(`Redis initial connection failed: ${err.message}`);
      });
      this.provider = 'redis';
      this.logger.log('Cache initialized using ioredis.');
    } else {
      this.provider = 'none';
      this.logger.warn('No Redis credentials configured; caching disabled.');
    }
  }

  async get<T>(key: string): Promise<T | null> {
    try {
      if (this.upstash) {
        const val = await this.upstash.get<T>(key);
        return val ?? null;
      }
      if (this.ioredis && this.ioredis.status === 'ready') {
        const raw = await this.ioredis.get(key);
        return raw ? (JSON.parse(raw) as T) : null;
      }
    } catch (err) {
      this.logger.warn(`Cache GET failed for "${key}": ${(err as Error).message}`);
    }
    return null;
  }

  async set<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
    const ttl = ttlSeconds ?? this.defaultTtl;
    try {
      if (this.upstash) {
        await this.upstash.set(key, value, { ex: ttl });
        return;
      }
      if (this.ioredis && this.ioredis.status === 'ready') {
        await this.ioredis.set(key, JSON.stringify(value), 'EX', ttl);
      }
    } catch (err) {
      this.logger.warn(`Cache SET failed for "${key}": ${(err as Error).message}`);
    }
  }

  async del(...keys: string[]): Promise<void> {
    if (!keys.length) return;
    try {
      if (this.upstash) {
        await this.upstash.del(...keys);
        return;
      }
      if (this.ioredis && this.ioredis.status === 'ready') {
        await this.ioredis.del(...keys);
      }
    } catch (err) {
      this.logger.warn(`Cache DEL failed: ${(err as Error).message}`);
    }
  }

  async delByPrefix(prefix: string): Promise<void> {
    try {
      if (this.upstash) {
        const keys = await this.upstash.keys(`${prefix}*`);
        if (keys.length > 0) {
          await this.upstash.del(...keys);
        }
        return;
      }
      if (this.ioredis && this.ioredis.status === 'ready') {
        const keys = await this.ioredis.keys(`${prefix}*`);
        if (keys.length > 0) {
          await this.ioredis.del(...keys);
        }
      }
    } catch (err) {
      this.logger.warn(`Cache delByPrefix("${prefix}") failed: ${(err as Error).message}`);
    }
  }

  async wrap<T>(key: string, loader: () => Promise<T>, ttlSeconds?: number): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null) {
      return cached;
    }
    const fresh = await loader();
    await this.set(key, fresh, ttlSeconds);
    return fresh;
  }

  async ping(): Promise<{ ok: boolean; provider: string }> {
    try {
      if (this.upstash) {
        await this.upstash.ping();
        return { ok: true, provider: 'upstash' };
      }
      if (this.ioredis && this.ioredis.status === 'ready') {
        const res = await this.ioredis.ping();
        return { ok: res === 'PONG', provider: 'redis' };
      }
      return { ok: false, provider: this.provider };
    } catch {
      return { ok: false, provider: this.provider };
    }
  }

  async onModuleDestroy() {
    if (this.ioredis) {
      await this.ioredis.quit().catch(() => undefined);
    }
  }
}
