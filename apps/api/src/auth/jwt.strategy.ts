import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { InjectRepository } from '@nestjs/typeorm';
import {
  ALL_PERMISSIONS_TRUE,
  DEFAULT_STORE_ADMIN_PERMISSIONS,
  type AdminPermissionsDto,
  type AdminRole,
} from '@pachyauri/types';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { Repository } from 'typeorm';
import { AdminUserEntity } from '../database/entities';

export function resolveEffectivePermissions(
  role: string,
  permissionsJson: AdminPermissionsDto | null,
): { role: AdminRole; permissions: AdminPermissionsDto } {
  const normalizedRole: AdminRole =
    role === 'SUPERADMIN' ? 'SUPERADMIN' : 'STORE_ADMIN';
  if (normalizedRole === 'SUPERADMIN') {
    return { role: normalizedRole, permissions: { ...ALL_PERMISSIONS_TRUE } };
  }
  return {
    role: normalizedRole,
    permissions: {
      ...DEFAULT_STORE_ADMIN_PERMISSIONS,
      ...(permissionsJson ?? {}),
    },
  };
}

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    config: ConfigService,
    @InjectRepository(AdminUserEntity)
    private readonly adminRepo: Repository<AdminUserEntity>,
  ) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.get<string>(
        'JWT_SECRET',
        'change-this-super-secret-jwt-key-in-production',
      ),
    });
  }

  async validate(payload: { sub: string; email: string }) {
    const user = await this.adminRepo.findOne({ where: { id: payload.sub } });
    if (!user || !user.isActive) {
      throw new UnauthorizedException('Invalid or deactivated account');
    }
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
    };
  }
}
