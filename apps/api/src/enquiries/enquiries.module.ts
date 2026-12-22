import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EnquiryEntity, SiteConfigEntity } from '../database/entities';
import { EnquiriesController } from './enquiries.controller';

@Module({
  imports: [TypeOrmModule.forFeature([EnquiryEntity, SiteConfigEntity])],
  controllers: [EnquiriesController],
})
export class EnquiriesModule {}
