import { IsArray, IsOptional, IsString } from 'class-validator';
import type { CollageImageDto, ReelItemDto } from '@pachyauri/types';

export class UpdatePageDto {
  @IsOptional()
  @IsString()
  title?: string;

  @IsOptional()
  @IsString()
  eyebrow?: string | null;

  @IsOptional()
  @IsString()
  subtitle?: string | null;

  @IsOptional()
  @IsString()
  bodyMarkdown?: string;

  @IsOptional()
  @IsString()
  heroImageUrl?: string | null;

  @IsOptional()
  @IsArray()
  collageImagesJson?: CollageImageDto[] | null;

  @IsOptional()
  @IsArray()
  reelsJson?: ReelItemDto[] | null;

  @IsOptional()
  @IsString()
  metaTitle?: string | null;

  @IsOptional()
  @IsString()
  metaDescription?: string | null;
}
