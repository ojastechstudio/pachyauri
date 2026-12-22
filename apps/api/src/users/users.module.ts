import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AdminUserEntity } from '../database/entities';
import { UsersController } from './users.controller';

@Module({
  imports: [TypeOrmModule.forFeature([AdminUserEntity])],
  controllers: [UsersController],
})
export class UsersModule {}
