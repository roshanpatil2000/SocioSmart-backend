import { ForbiddenException, type ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { RolesGuard } from './roles.guard.js';

function createContext(role?: string): ExecutionContext {
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => ({
        user: role ? { sub: 1, email: 'a@b.com', role, societyId: null } : undefined,
      }),
    }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  it('allows access when no roles metadata is set', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(undefined),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(createContext('resident'))).toBe(true);
  });

  it('always allows super_admin', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(['society_admin']),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(createContext('super_admin'))).toBe(true);
  });

  it('allows a user whose role matches', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(['society_admin', 'committee_member']),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(createContext('society_admin'))).toBe(true);
  });

  it('throws ForbiddenException when role does not match', () => {
    const reflector = {
      getAllAndOverride: vi.fn().mockReturnValue(['society_admin']),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(() => guard.canActivate(createContext('resident'))).toThrow(
      ForbiddenException,
    );
  });
});
