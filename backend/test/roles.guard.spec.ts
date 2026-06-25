import { Reflector } from '@nestjs/core';
import { ExecutionContext } from '@nestjs/common';
import { UserRole } from '@prisma/client';
import { RolesGuard } from '../src/common/guards/roles.guard';
import { ROLES_KEY } from '../src/common/decorators/roles.decorator';

// ── Test helpers ──────────────────────────────────────────────────────────────

function makeContext(userRole: string | undefined, requiredRoles: UserRole[] | undefined): ExecutionContext {
  return {
    switchToHttp: () => ({
      getRequest: () => ({
        user: userRole ? { sub: 'user-1', email: 'test@test.com', role: userRole } : undefined,
      }),
    }),
    getHandler: () => ({}),
    getClass: () => ({}),
  } as unknown as ExecutionContext;
}

function makeReflector(roles: UserRole[] | undefined): Reflector {
  return {
    getAllAndOverride: jest.fn().mockReturnValue(roles),
  } as unknown as Reflector;
}

// ── Tests ─────────────────────────────────────────────────────────────────────

describe('RolesGuard', () => {
  it('allows access when no @Roles() decorator is present (open route)', () => {
    const guard = new RolesGuard(makeReflector(undefined));
    const ctx = makeContext('MEMBER', undefined);
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('allows access when @Roles() is empty array', () => {
    const guard = new RolesGuard(makeReflector([]));
    const ctx = makeContext('MEMBER', []);
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('allows ADMIN when ADMIN is required', () => {
    const guard = new RolesGuard(makeReflector([UserRole.ADMIN]));
    const ctx = makeContext('ADMIN', [UserRole.ADMIN]);
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('allows MANAGER when route requires MANAGER or ADMIN', () => {
    const guard = new RolesGuard(makeReflector([UserRole.MANAGER, UserRole.ADMIN]));
    const ctx = makeContext('MANAGER', [UserRole.MANAGER, UserRole.ADMIN]);
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('allows ADMIN when route requires MANAGER or ADMIN', () => {
    const guard = new RolesGuard(makeReflector([UserRole.MANAGER, UserRole.ADMIN]));
    const ctx = makeContext('ADMIN', [UserRole.MANAGER, UserRole.ADMIN]);
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('denies MEMBER when route requires MANAGER', () => {
    const guard = new RolesGuard(makeReflector([UserRole.MANAGER]));
    const ctx = makeContext('MEMBER', [UserRole.MANAGER]);
    expect(guard.canActivate(ctx)).toBe(false);
  });

  it('denies MEMBER when route requires ADMIN', () => {
    const guard = new RolesGuard(makeReflector([UserRole.ADMIN]));
    const ctx = makeContext('MEMBER', [UserRole.ADMIN]);
    expect(guard.canActivate(ctx)).toBe(false);
  });

  it('denies MANAGER when route requires ADMIN only', () => {
    const guard = new RolesGuard(makeReflector([UserRole.ADMIN]));
    const ctx = makeContext('MANAGER', [UserRole.ADMIN]);
    expect(guard.canActivate(ctx)).toBe(false);
  });

  it('denies when user object is absent (unauthenticated)', () => {
    const guard = new RolesGuard(makeReflector([UserRole.ADMIN]));
    const ctx = makeContext(undefined, [UserRole.ADMIN]);
    expect(guard.canActivate(ctx)).toBe(false);
  });

  it('uses ROLES_KEY constant to read metadata', () => {
    const reflector = makeReflector([UserRole.ADMIN]);
    const guard = new RolesGuard(reflector);
    const ctx = makeContext('ADMIN', [UserRole.ADMIN]);
    guard.canActivate(ctx);

    expect(reflector.getAllAndOverride).toHaveBeenCalledWith(
      ROLES_KEY,
      expect.any(Array),
    );
  });
});
