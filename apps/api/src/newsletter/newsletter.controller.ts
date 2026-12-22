import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { InjectRepository } from '@nestjs/typeorm';
import { IsEmail } from 'class-validator';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard, RequirePermission } from '../auth/permissions.guard';
import { NewsletterSubscriberEntity } from '../database/entities';

class SubscribeDto {
  @IsEmail()
  email: string;
}

@ApiTags('Newsletter')
@Controller()
export class NewsletterController {
  constructor(
    @InjectRepository(NewsletterSubscriberEntity)
    private readonly subscriberRepo: Repository<NewsletterSubscriberEntity>,
  ) {}

  @Post('newsletter/subscribe')
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  async subscribe(@Body() dto: SubscribeDto) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.subscriberRepo.findOne({ where: { email } });
    if (existing) {
      return {
        message: 'You are already subscribed to Letters from Pachhyauri.',
        subscriber: existing,
        alreadySubscribed: true,
      };
    }

    const subscriber = await this.subscriberRepo.save(
      this.subscriberRepo.create({ email, status: 'ACTIVE' }),
    );
    return {
      message: 'Welcome to Letters from Pachhyauri.',
      subscriber,
      alreadySubscribed: false,
    };
  }

  @Get('admin/subscribers')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission('manageSubscribers')
  findAllAdmin() {
    return this.subscriberRepo.find({ order: { subscribedAt: 'DESC' } });
  }
}
