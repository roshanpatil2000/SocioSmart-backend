import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import {
  AuthService,
  type AuthUserPayload,
  type LoginResponse,
} from './auth.service.js';
import { CurrentUser } from './decorators/current-user.decorator.js';
import { LoginDto } from './dto/login.dto.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Authenticate using email or phone and password' })
  @ApiResponse({ status: 200, description: 'Returns JWT access token and user profile.' })
  @ApiResponse({ status: 401, description: 'Invalid credentials or inactive account.' })
  @ApiResponse({ status: 409, description: 'Multiple accounts match the provided identifier.' })
  async login(@Body() dto: LoginDto, @Req() req: Request): Promise<LoginResponse> {
    return this.authService.login(dto, req.ip);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get the currently authenticated user profile' })
  @ApiResponse({ status: 200, description: 'Returns the active user profile.' })
  @ApiResponse({ status: 401, description: 'Missing, invalid, or expired JWT.' })
  async getMe(
    @CurrentUser() user: AuthUserPayload,
  ): Promise<LoginResponse['user']> {
    return this.authService.getProfile(user.sub);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Log out the current user and record an audit log entry' })
  @ApiResponse({ status: 200, description: 'Logged out successfully. Client should clear its stored token.' })
  @ApiResponse({ status: 401, description: 'Missing, invalid, or expired JWT.' })
  async logout(
    @CurrentUser() user: AuthUserPayload,
    @Req() req: Request,
  ): Promise<{ success: true; message: string }> {
    return this.authService.logout(user.sub, req.ip);
  }
}
