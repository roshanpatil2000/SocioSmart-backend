import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service.js';
import type { LoginDto } from './dto/login.dto.js';

export interface AuthUserPayload {
  sub: number;
  email: string;
  role: string;
  societyId: number | null;
}

export interface LoginResponse {
  accessToken: string;
  user: {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    role: string;
    roleTitle: string;
    societyId: number | null;
    societyName: string | null;
  };
}

/**
 * Handles user authentication against the societymanagement_db database.
 * Supports login by email address or phone number with strict ambiguity checks.
 */
@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async login(dto: LoginDto, ipAddress?: string): Promise<LoginResponse> {
    const identifier = dto.identifier.trim();
    const isEmail = identifier.includes('@');

    const matches = await this.prisma.user.findMany({
      where: isEmail
        ? { email: identifier.toLowerCase() }
        : { phone: identifier },
      include: {
        role: true,
        society: true,
      },
    });

    if (matches.length > 1) {
      throw new ConflictException(
        'Multiple accounts match these credentials. Please contact your administrator.',
      );
    }

    const user = matches[0];
    if (!user) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    const isPasswordValid = await bcrypt.compare(dto.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Invalid credentials.');
    }

    if (user.status !== 'active') {
      throw new UnauthorizedException(
        'This account is not active. Please contact your administrator.',
      );
    }

    if (user.society && user.society.status !== 'active') {
      throw new UnauthorizedException(
        'Your society account is currently inactive.',
      );
    }

    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() },
    });

    // Store snapshot fields so audit attribution survives future deletions.
    await this.prisma.activityLog.create({
      data: {
        societyId: user.societyId,
        userId: user.id,
        societyCode: user.society?.code ?? null,
        societyName: user.society?.name ?? null,
        actorEmail: user.email,
        actorName: user.name,
        action: 'User Login',
        details: `Signed in using ${isEmail ? 'email' : 'phone'}.`,
        ipAddress: ipAddress ?? null,
      },
    });

    const payload: AuthUserPayload = {
      sub: user.id,
      email: user.email,
      role: user.role.name,
      societyId: user.societyId,
    };

    const accessToken = await this.jwtService.signAsync(payload);

    return {
      accessToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role.name,
        roleTitle: user.role.displayName,
        societyId: user.societyId,
        societyName: user.society?.name ?? null,
      },
    };
  }

  async getProfile(userId: number): Promise<LoginResponse['user']> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        role: true,
        society: true,
      },
    });

    if (!user || user.status !== 'active') {
      throw new UnauthorizedException('User account not found or inactive.');
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role: user.role.name,
      roleTitle: user.role.displayName,
      societyId: user.societyId,
      societyName: user.society?.name ?? null,
    };
  }

  async logout(
    userId: number,
    ipAddress?: string,
  ): Promise<{ success: true; message: string }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { society: true },
    });

    if (user) {
      await this.prisma.activityLog.create({
        data: {
          societyId: user.societyId,
          userId: user.id,
          societyCode: user.society?.code ?? null,
          societyName: user.society?.name ?? null,
          actorEmail: user.email,
          actorName: user.name,
          action: 'User Logout',
          details: 'Signed out of session.',
          ipAddress: ipAddress ?? null,
        },
      });
    }

    return {
      success: true,
      message: 'Logged out successfully.',
    };
  }
}
