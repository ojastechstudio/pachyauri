import { PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Min,
  ValidateNested,
} from 'class-validator';

export class ProductColorOptionInputDto {
  @IsString()
  name: string;

  @IsString()
  @Matches(/^#([0-9A-Fa-f]{3}|[0-9A-Fa-f]{6})$/, {
    message: 'hex must be a valid hex color code (e.g., #7D1010)',
  })
  hex: string;

  @IsOptional()
  @IsIn(['display', 'link', 'photo'])
  mode?: 'display' | 'link' | 'photo';

  @IsOptional()
  @IsString()
  linkedProductId?: string | null;

  @IsOptional()
  @IsString()
  linkedProductSlug?: string | null;

  @IsOptional()
  @IsString()
  linkedProductName?: string | null;

  @IsOptional()
  @IsString()
  linkedProductImageUrl?: string | null;

  @IsOptional()
  @IsString()
  imageUrl?: string | null;
}

export class ProductVariantOptionInputDto {
  @IsString()
  name: string;

  @IsArray()
  @IsString({ each: true })
  values: string[];
}

export class ProductAttributeInputDto {
  @IsString()
  key: string;

  @IsString()
  value: string;
}

export class ProductImageInputDto {
  @IsString()
  url: string;

  @IsOptional()
  @IsString()
  cloudinaryPublicId?: string | null;

  @IsOptional()
  @IsString()
  altText?: string | null;

  @IsOptional()
  @IsInt()
  displayOrder?: number;
}

export class CreateProductDto {
  @IsString()
  slug: string;

  @IsOptional()
  @IsString()
  sku?: string | null;

  @IsString()
  name: string;

  @IsOptional()
  @IsString()
  nameNp?: string | null;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  priceNpr: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  compareAtPriceNpr?: number | null;

  @IsOptional()
  @IsIn(['ACTIVE', 'DRAFT', 'ARCHIVED'])
  status?: 'ACTIVE' | 'DRAFT' | 'ARCHIVED';

  @IsOptional()
  @IsString()
  currency?: string | null;

  @IsOptional()
  @IsString()
  unit?: string | null;

  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[] | null;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductColorOptionInputDto)
  colorsJson?: ProductColorOptionInputDto[] | null;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductVariantOptionInputDto)
  variantsJson?: ProductVariantOptionInputDto[] | null;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductAttributeInputDto)
  attributesJson?: ProductAttributeInputDto[] | null;

  @IsOptional()
  @IsString()
  shortDescription?: string | null;

  @IsOptional()
  @IsString()
  description?: string | null;

  @IsOptional()
  @IsString()
  material?: string | null;

  @IsOptional()
  @IsString()
  dimensions?: string | null;

  @IsOptional()
  @IsString()
  origin?: string | null;

  @IsOptional()
  @IsString()
  careInstructions?: string | null;

  @IsOptional()
  @IsString()
  colorway?: string | null;

  @IsOptional()
  @IsString()
  editionBadge?: string | null;

  @IsOptional()
  @IsBoolean()
  showInCollections?: boolean;

  @IsOptional()
  @IsBoolean()
  isSignature?: boolean;

  @IsOptional()
  @IsBoolean()
  isCurated?: boolean;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  stockCount?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  displayOrder?: number;

  @IsOptional()
  @IsString()
  collectionId?: string | null;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProductImageInputDto)
  images?: ProductImageInputDto[];

  @IsOptional()
  @IsString()
  metaTitle?: string | null;

  @IsOptional()
  @IsString()
  metaDescription?: string | null;

  @IsOptional()
  @IsString()
  ogImageUrl?: string | null;
}

export class UpdateProductDto extends PartialType(CreateProductDto) { }
