import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { DataSource } from 'typeorm';

@Injectable()
export class SchemaSyncService implements OnModuleInit {
  private readonly logger = new Logger(SchemaSyncService.name);

  constructor(private readonly dataSource: DataSource) { }

  async onModuleInit() {
    const statements = [
      `ALTER TABLE products ADD COLUMN IF NOT EXISTS "status" varchar DEFAULT 'ACTIVE'`,
      `ALTER TABLE products ADD COLUMN IF NOT EXISTS "currency" varchar DEFAULT 'NPR'`,
      `ALTER TABLE products ADD COLUMN IF NOT EXISTS "unit" varchar`,
      `ALTER TABLE products ADD COLUMN IF NOT EXISTS "tags" jsonb`,
      `ALTER TABLE products ADD COLUMN IF NOT EXISTS "colorsJson" jsonb`,
      `ALTER TABLE products ADD COLUMN IF NOT EXISTS "variantsJson" jsonb`,
      `ALTER TABLE products ADD COLUMN IF NOT EXISTS "attributesJson" jsonb`,
      `ALTER TABLE products ADD COLUMN IF NOT EXISTS "showInCollections" boolean DEFAULT false`,
      `ALTER TABLE products ALTER COLUMN "sku" DROP NOT NULL`,
      `UPDATE products SET "status" = CASE WHEN "isActive" THEN 'ACTIVE' ELSE 'DRAFT' END WHERE "status" IS NULL`,
    ];

    for (const sql of statements) {
      try {
        await this.dataSource.query(sql);
      } catch (err) {
        this.logger.warn(
          `Schema sync skipped statement (${sql.slice(0, 48)}...): ${(err as Error).message}`,
        );
      }
    }
  }
}
