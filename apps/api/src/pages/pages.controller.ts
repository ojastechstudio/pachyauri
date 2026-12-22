import {
  Body,
  Controller,
  Get,
  NotFoundException,
  Param,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard, RequirePermission } from '../auth/permissions.guard';
import { CacheService } from '../cache/cache.service';
import { PageContentEntity } from '../database/entities';
import { UpdatePageDto } from './dto/update-page.dto';

@ApiTags('Pages')
@Controller()
export class PagesController {
  constructor(
    @InjectRepository(PageContentEntity)
    private readonly pageRepo: Repository<PageContentEntity>,
    private readonly cache: CacheService,
  ) {}

  @Get('pages/:slug')
  async findBySlug(@Param('slug') slug: string) {
    return this.cache.wrap(`pages:${slug}`, async () => {
      const page = await this.pageRepo.findOne({ where: { slug } });
      if (!page) {
        throw new NotFoundException(`Page "${slug}" not found`);
      }
      return page;
    });
  }

  @Get('admin/pages')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission('managePages')
  findAllAdmin() {
    return this.pageRepo.find({ order: { slug: 'ASC' } });
  }

  @Patch('admin/pages/:slug')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission('managePages')
  async update(@Param('slug') slug: string, @Body() dto: UpdatePageDto) {
    const page = await this.pageRepo.findOne({ where: { slug } });
    if (!page) throw new NotFoundException(`Page "${slug}" not found`);
    Object.assign(page, dto);
    const saved = await this.pageRepo.save(page);
    await this.cache.del(`pages:${slug}`);
    return saved;
  }
}
