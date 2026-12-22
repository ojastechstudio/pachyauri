import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import {
  DEFAULT_STORE_ADMIN_PERMISSIONS,
  type AdminPermissionsDto,
  type AdminRole,
  type AuthUserDto,
} from '@pachyauri/types';
import * as bcrypt from 'bcryptjs';
import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  MinLength,
} from 'class-validator';
import { Repository } from 'typeorm';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { resolveEffectivePermissions } from '../auth/jwt.strategy';
import { PermissionsGuard, SuperAdminOnly } from '../auth/permissions.guard';
import { AdminUserEntity } from '../database/entities';

class CreateAdminUserDto {
  @IsEmail()
  email: string;

  @IsString()
  name: string;

  @IsString()
  @MinLength(6)
  password: string;

  @IsOptional()
  @IsIn(['SUPERADMIN', 'STORE_ADMIN'])
  role?: AdminRole;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsObject()
  permissions?: AdminPermissionsDto;
}

class UpdateAdminUserDto {
  @IsOptional()
  @IsString()
  name?: string;

  @IsOptional()
  @IsString()
  @MinLength(6)
  password?: string;

  @IsOptional()
  @IsIn(['SUPERADMIN', 'STORE_ADMIN'])
  role?: AdminRole;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;

  @IsOptional()
  @IsObject()
  permissions?: AdminPermissionsDto;
}

@ApiTags('Admin Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, PermissionsGuard)
@SuperAdminOnly()
@Controller('admin/users')
export class UsersController {
  constructor(
    @InjectRepository(AdminUserEntity)
    private readonly adminRepo: Repository<AdminUserEntity>,
  ) {}

  private serialize(user: AdminUserEntity) {
    const { role, permissions } = resolveEffectivePermissions(
      user.role,
      user.permissionsJson,
    );
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      role,
      isActive: user.isActive,
      permissions,
      createdAt: user.createdAt,
    };
  }

  @Get()
  async findAll() {
    const users = await this.adminRepo.find({ order: { createdAt: 'ASC' } });
    return users.map((u) => this.serialize(u));
  }

  @Post()
  async create(@Body() dto: CreateAdminUserDto) {
    const email = dto.email.trim().toLowerCase();
    const exists = await this.adminRepo.findOne({ where: { email } });
    if (exists) {
      throw new ConflictException('An admin user with this email already exists.');
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);
    const role: AdminRole = dto.role === 'SUPERADMIN' ? 'SUPERADMIN' : 'STORE_ADMIN';
    const saved = await this.adminRepo.save(
      this.adminRepo.create({
        email,
        name: dto.name.trim(),
        passwordHash,
        role,
        isActive: dto.isActive ?? true,
        permissionsJson:
          role === 'SUPERADMIN'
            ? null
            : { ...DEFAULT_STORE_ADMIN_PERMISSIONS, ...(dto.permissions ?? {}) },
      }),
    );
    return this.serialize(saved);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateAdminUserDto,
    @Req() req: { user: AuthUserDto },
  ) {
    const user = await this.adminRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('Admin user not found');

    if (user.id === req.user.id && dto.isActive === false) {
      throw new BadRequestException('You cannot deactivate your own account.');
    }
    if (
      user.id === req.user.id &&
      dto.role === 'STORE_ADMIN' &&
      user.role === 'SUPERADMIN'
    ) {
      throw new BadRequestException('You cannot demote your own Superadmin role.');
    }

    if (dto.name !== undefined) user.name = dto.name.trim();
    if (dto.role !== undefined) user.role = dto.role;
    if (dto.isActive !== undefined) user.isActive = dto.isActive;
    if (dto.permissions !== undefined) {
      user.permissionsJson = {
        ...DEFAULT_STORE_ADMIN_PERMISSIONS,
        ...dto.permissions,
      };
    }
    if (dto.password?.trim()) {
      user.passwordHash = await bcrypt.hash(dto.password.trim(), 10);
    }

    const saved = await this.adminRepo.save(user);
    return this.serialize(saved);
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @Req() req: { user: AuthUserDto }) {
    if (id === req.user.id) {
      throw new BadRequestException('You cannot delete your own account.');
    }
    const user = await this.adminRepo.findOne({ where: { id } });
    if (!user) throw new NotFoundException('Admin user not found');

    if (user.role === 'SUPERADMIN') {
      const superCount = await this.adminRepo.count({
        where: { role: 'SUPERADMIN', isActive: true },
      });
      if (superCount <= 1) {
        throw new BadRequestException(
          'Cannot delete the last active Superadmin account.',
        );
      }
    }

    await this.adminRepo.remove(user);
    return { deleted: true, id };
  }
}
