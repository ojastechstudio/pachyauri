import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PermissionsGuard, RequirePermission } from '../auth/permissions.guard';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';
import { ProductsService } from './products.service';

class OrderNumberItemDto {
  @IsString()
  id: string;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  displayOrder: number;
}

class ReorderDto {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  orderedIds?: string[];

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => OrderNumberItemDto)
  items?: OrderNumberItemDto[];
}

@ApiTags('Products')
@Controller()
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get('products/paginated')
  findAllPaginated(
    @Query('collection') collection?: string,
    @Query('signature') signature?: string,
    @Query('curated') curated?: string,
    @Query('search') search?: string,
    @Query('sort') sort?: string,
    @Query('priceSort') priceSort?: 'asc' | 'desc' | '',
    @Query('dateSort') dateSort?: 'newest' | 'oldest' | '',
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.productsService.findAllPaginated({
      collection,
      signature,
      curated,
      search,
      sort,
      priceSort,
      dateSort,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
    });
  }

  @Get('products')
  findAll(
    @Query('collection') collection?: string,
    @Query('signature') signature?: string,
    @Query('curated') curated?: string,
    @Query('search') search?: string,
    @Query('sort') sort?: string,
    @Query('priceSort') priceSort?: 'asc' | 'desc' | '',
    @Query('dateSort') dateSort?: 'newest' | 'oldest' | '',
  ) {
    return this.productsService.findAll({
      collection,
      signature,
      curated,
      search,
      sort,
      priceSort,
      dateSort,
    });
  }

  @Get('products/:slug')
  findBySlug(@Param('slug') slug: string) {
    return this.productsService.findBySlug(slug);
  }

  @Get('admin/products')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission('manageProducts')
  findAllAdmin(@Query('search') search?: string) {
    return this.productsService.findAll({ search, includeInactive: true });
  }

  @Patch('admin/products/reorder')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission('manageProducts')
  reorder(@Body() dto: ReorderDto) {
    if (dto.items && dto.items.length > 0) {
      return this.productsService.updateDisplayOrders(dto.items);
    }
    return this.productsService.reorder(dto.orderedIds ?? []);
  }

  @Post('admin/products')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission('manageProducts')
  create(@Body() dto: CreateProductDto) {
    return this.productsService.create(dto);
  }

  @Patch('admin/products/:id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission('manageProducts')
  update(@Param('id') id: string, @Body() dto: UpdateProductDto) {
    return this.productsService.update(id, dto);
  }

  @Delete('admin/products/:id')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  @RequirePermission('manageProducts')
  remove(@Param('id') id: string) {
    return this.productsService.remove(id);
  }
}
