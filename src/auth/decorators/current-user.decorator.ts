import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { AuthUserPayload } from '../auth.service.js';

/**
 * Extracts the authenticated user payload attached by JwtAuthGuard.
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUserPayload => {
    const request = ctx
      .switchToHttp()
      .getRequest<{ user: AuthUserPayload }>();
    return request.user;
  },
);
