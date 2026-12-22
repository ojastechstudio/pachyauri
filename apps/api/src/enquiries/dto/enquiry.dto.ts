import { Type } from 'class-transformer';
import {
  IsArray,
  IsEmail,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import type { EnquiryStatus, EnquiryType } from '@pachyauri/types';

export class EnquiryItemInputDto {
  @IsOptional()
  @IsString()
  productId?: string;

  @IsOptional()
  @IsString()
  slug?: string;

  @IsOptional()
  @IsString()
  productUrl?: string;

  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  sku?: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity: number;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  priceNpr: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  compareAtPriceNpr?: number | null;

  @IsOptional()
  @IsString()
  imageUrl?: string;
}

export class CreateEnquiryDto {
  @IsIn(['WHATSAPP_BOOKING', 'CONTACT'])
  type: EnquiryType;

  @IsString()
  customerName: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  subject?: string;

  @IsOptional()
  @IsString()
  message?: string;

  @IsOptional()
  @IsString()
  deliveryAddress?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => EnquiryItemInputDto)
  items?: EnquiryItemInputDto[];
}

export class UpdateEnquiryStatusDto {
  @IsOptional()
  @IsIn(['NEW', 'CONTACTED', 'CONFIRMED', 'COMPLETED', 'CANCELLED'])
  status?: EnquiryStatus;

  @IsOptional()
  @IsString()
  adminNotes?: string | null;
}
