import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { InjectRepository } from '@nestjs/typeorm';
import {
  buildWhatsAppBookingMessage,
  buildWhatsAppUrl,
} from '@pachyauri/types';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard, RequirePermission } from '../auth/permissions.guard';
import { EnquiryEntity, SiteConfigEntity } from '../database/entities';
import { CreateEnquiryDto, UpdateEnquiryStatusDto } from './dto/enquiry.dto';

@ApiTags('Enquiries')
@Controller()
export class EnquiriesController {
  constructor(
    @InjectRepository(EnquiryEntity)
    private readonly enquiryRepo: Repository<EnquiryEntity>,
    @InjectRepository(SiteConfigEntity)
    private readonly siteConfigRepo: Repository<SiteConfigEntity>,
    private readonly configService: ConfigService,
  ) {}

  @Post('enquiries')
  @Throttle({ default: { limit: 15, ttl: 60000 } })
  async create(@Body() dto: CreateEnquiryDto) {
    const config = await this.siteConfigRepo.findOne({ where: {} });
    const whatsappNumber = config?.whatsappNumber || '9779800000000';
    const siteUrl = this.configService
      .get<string>('NEXT_PUBLIC_SITE_URL', 'http://localhost:3000')
      .replace(/\/$/, '');

    const items = (dto.items ?? []).map((item) => ({
      ...item,
      productUrl:
        item.productUrl ||
        (item.slug ? `${siteUrl}/products/${item.slug}` : undefined),
    }));

    const totalNpr = items.reduce(
      (sum, item) => sum + Number(item.priceNpr) * Math.max(1, item.quantity),
      0,
    );

    const entity = this.enquiryRepo.create({
      type: dto.type,
      customerName: dto.customerName.trim(),
      phone: dto.phone?.trim() || null,
      email: dto.email?.trim() || null,
      subject: dto.subject?.trim() || null,
      message: dto.message?.trim() || null,
      deliveryAddress: dto.deliveryAddress?.trim() || null,
      itemsJson: items.length > 0 ? items : null,
      totalNpr: items.length > 0 ? totalNpr : null,
      status: 'NEW',
    });

    const saved = await this.enquiryRepo.save(entity);
    saved.orderCode = `PCH-${saved.id.slice(0, 8).toUpperCase()}`;

    let waMessage: string;
    if (dto.type === 'WHATSAPP_BOOKING' && items.length > 0) {
      waMessage = buildWhatsAppBookingMessage({
        orderCode: saved.orderCode,
        enquiryId: saved.id,
        siteUrl,
        items,
        customerName: saved.customerName,
        phone: saved.phone ?? undefined,
        deliveryAddress: saved.deliveryAddress ?? undefined,
        note: saved.message ?? undefined,
      });
    } else {
      waMessage = [
        'Namaste Pachhyauri,',
        '',
        `*Enquiry Ref:* ${saved.orderCode}`,
        `*Name:* ${saved.customerName}`,
        saved.phone ? `*Phone:* ${saved.phone}` : null,
        saved.email ? `*Email:* ${saved.email}` : null,
        saved.subject ? `*Subject:* ${saved.subject}` : null,
        saved.message ? `\n${saved.message}` : null,
      ]
        .filter(Boolean)
        .join('\n');
    }

    saved.whatsappUrl = buildWhatsAppUrl(whatsappNumber, waMessage);
    return this.enquiryRepo.save(saved);
  }

  @Get('admin/enquiries')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission('manageEnquiries')
  findAllAdmin() {
    return this.enquiryRepo.find({ order: { createdAt: 'DESC' } });
  }

  @Patch('admin/enquiries/:id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission('manageEnquiries')
  async updateStatus(
    @Param('id') id: string,
    @Body() dto: UpdateEnquiryStatusDto,
  ) {
    const enquiry = await this.enquiryRepo.findOne({ where: { id } });
    if (!enquiry) throw new NotFoundException('Enquiry not found');
    if (dto.status !== undefined) enquiry.status = dto.status;
    if (dto.adminNotes !== undefined) enquiry.adminNotes = dto.adminNotes;
    return this.enquiryRepo.save(enquiry);
  }

  @Delete('admin/enquiries/:id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission('manageEnquiries')
  async remove(@Param('id') id: string) {
    const enquiry = await this.enquiryRepo.findOne({ where: { id } });
    if (!enquiry) throw new NotFoundException('Enquiry not found');
    await this.enquiryRepo.remove(enquiry);
    return { deleted: true, id };
  }
}
