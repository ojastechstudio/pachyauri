import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  CollectionEntity,
  CraftsmanshipStepEntity,
  EnquiryEntity,
  HeroSectionEntity,
  NewsletterSubscriberEntity,
  ProductEntity,
  SiteConfigEntity,
} from '../database/entities';
import { AdminController } from './admin.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ProductEntity,
      CollectionEntity,
      CraftsmanshipStepEntity,
      EnquiryEntity,
      NewsletterSubscriberEntity,
      SiteConfigEntity,
      HeroSectionEntity,
    ]),
  ],
  controllers: [AdminController],
})
export class AdminModule {}
