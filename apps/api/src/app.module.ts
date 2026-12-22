import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminModule } from './admin/admin.module';
import { AuthModule } from './auth/auth.module';
import { CacheModule } from './cache/cache.module';
import { CollectionsModule } from './collections/collections.module';
import { ALL_ENTITIES } from './database/entities';
import { SchemaSyncService } from './database/schema-sync.service';
import { SeedService } from './database/seed.service';
import { EnquiriesModule } from './enquiries/enquiries.module';
import { HealthModule } from './health/health.module';
import { HomeModule } from './home/home.module';
import { MediaModule } from './media/media.module';
import { NewsletterModule } from './newsletter/newsletter.module';
import { PagesModule } from './pages/pages.module';
import { ProductsModule } from './products/products.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ['.env', '../../.env'],
    }),
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 120,
      },
    ]),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const databaseUrl = config.get<string>(
          'DATABASE_URL',
          'postgresql://pachyauri:pachyauri_secret@localhost:5432/pachyauri',
        );
        const useSsl = config.get<string>('DATABASE_SSL', 'false') === 'true';
        const isVercel = config.get<string>('VERCEL') === '1';
        const synchronize = isVercel
          ? false
          : config.get<string>('DATABASE_SYNC', 'true') !== 'false';

        return {
          type: 'postgres' as const,
          url: databaseUrl,
          entities: ALL_ENTITIES,
          synchronize,
          ssl: useSsl ? { rejectUnauthorized: false } : false,
          retryAttempts: isVercel ? 3 : 8,
          retryDelay: isVercel ? 500 : 2500,
          extra: isVercel
            ? {
                max: 1,
                idleTimeoutMillis: 30000,
                connectionTimeoutMillis: 10000,
                keepAlive: true,
                keepAliveInitialDelayMillis: 10000,
              }
            : undefined,
        };
      },
    }),
    TypeOrmModule.forFeature(ALL_ENTITIES),
    CacheModule,
    AuthModule,
    HealthModule,
    MediaModule,
    HomeModule,
    CollectionsModule,
    ProductsModule,
    PagesModule,
    EnquiriesModule,
    NewsletterModule,
    AdminModule,
    UsersModule,
  ],
  providers: [
    SchemaSyncService,
    SeedService,
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
