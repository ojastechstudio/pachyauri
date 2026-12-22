import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { PageContentEntity } from '../database/entities';
import { PagesController } from './pages.controller';

@Module({
  imports: [TypeOrmModule.forFeature([PageContentEntity])],
  controllers: [PagesController],
})
export class PagesModule {}
