import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { AdminPermissionsDto, AuthUserDto } from '@pachyauri/types';

export const PERMISSION_KEY = 'required_permission';
export const SUPERADMIN_KEY = 'superadmin_only';

export const RequirePermission = (permission: keyof AdminPermissionsDto) =>
  SetMetadata(PERMISSION_KEY, permission);

export const SuperAdminOnly = () => SetMetadata(SUPERADMIN_KEY, true);

@Injectable()
export class PermissionsGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const superAdminOnly = this.reflector.getAllAndOverride<boolean>(
      SUPERADMIN_KEY,
      [context.getHandler(), context.getClass()],
    );
    const requiredPermission = this.reflector.getAllAndOverride<
      keyof AdminPermissionsDto | undefined
    >(PERMISSION_KEY, [context.getHandler(), context.getClass()]);

    if (!superAdminOnly && !requiredPermission) {
      return true;
    }

    const req = context.switchToHttp().getRequest<{ user?: AuthUserDto }>();
    const user = req.user;
    if (!user || !user.isActive) {
      throw new ForbiddenException('Account is inactive or unauthorized.');
    }

    // Superadmin always has full access
    if (user.role === 'SUPERADMIN') {
      return true;
    }

    if (superAdminOnly) {
      throw new ForbiddenException('Superadmin access required.');
    }

    if (requiredPermission && !user.permissions?.[requiredPermission]) {
      throw new ForbiddenException(
        `Missing required permission: ${requiredPermission}`,
      );
    }

    return true;
  }
}
