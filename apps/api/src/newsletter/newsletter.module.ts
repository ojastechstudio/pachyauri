import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { NewsletterSubscriberEntity } from '../database/entities';
import { NewsletterController } from './newsletter.controller';

@Module({
  imports: [TypeOrmModule.forFeature([NewsletterSubscriberEntity])],
  controllers: [NewsletterController],
})
export class NewsletterModule {}
