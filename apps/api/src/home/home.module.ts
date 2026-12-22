import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import {
  CollectionEntity,
  CraftsmanshipStepEntity,
  HeroSectionEntity,
  ProductEntity,
  SiteConfigEntity,
} from '../database/entities';
import { HomeController } from './home.controller';
import { HomeService } from './home.service';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      SiteConfigEntity,
      HeroSectionEntity,
      CraftsmanshipStepEntity,
      CollectionEntity,
      ProductEntity,
    ]),
  ],
  controllers: [HomeController],
  providers: [HomeService],
})
export class HomeModule {}
