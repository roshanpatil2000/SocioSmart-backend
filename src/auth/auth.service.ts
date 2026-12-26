import {
  Injectable,
  UnauthorizedException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service.js';
import type { ChangePasswordDto } from './dto/change-password.dto.js';
import type { LoginDto } from './dto/login.dto.js';
import type { UpdateProfileDto } from './dto/update-profile.dto.js';

export interface AuthUserPayload {
  sub: number;
  email: string;
  role: string;
  societyId: number | null;
}

export type PortalKey = 'admin' | 'society' | 'chairman' | 'resident';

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
    hasResidentUnits: boolean;
    hasBuildingAssignments: boolean;
    availablePortals: PortalKey[];
  };
}

const USER_PROFILE_INCLUDE = {
  role: true,
  society: true,
  residentUnits: {
    where: { status: 'active' },
    take: 1,
    select: { id: true },
  },
  buildingAssignments: {
    where: { status: 'active' },
    take: 1,
    select: { id: true },
  },
} as const;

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
      include: USER_PROFILE_INCLUDE,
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
      user: this.buildUserProfile(user),
    };
  }

  private buildUserProfile(user: {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    societyId: number | null;
    role: { name: string; displayName: string };
    society: { name: string } | null;
    residentUnits?: Array<{ id: number }>;
    buildingAssignments?: Array<{ id: number }>;
  }): LoginResponse['user'] {
    const hasResidentUnits = (user.residentUnits?.length ?? 0) > 0;
    const hasBuildingAssignments = (user.buildingAssignments?.length ?? 0) > 0;
    const role = user.role.name;

    const portals: PortalKey[] = [];
    if (role === 'super_admin') {
      portals.push('admin', 'society');
    } else if (role === 'society_admin' || role === 'committee_member') {
      portals.push('society');
    } else if (role === 'building_chairman' || role === 'chairman') {
      portals.push('chairman');
    } else if (role === 'resident') {
      portals.push('resident');
    }

    if (hasBuildingAssignments && !portals.includes('chairman')) {
      portals.push('chairman');
    }

    if (hasResidentUnits && !portals.includes('resident')) {
      portals.push('resident');
    }

    if (portals.length === 0) {
      portals.push('resident');
    }

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      role,
      roleTitle: user.role.displayName,
      societyId: user.societyId,
      societyName: user.society?.name ?? null,
      hasResidentUnits,
      hasBuildingAssignments,
      availablePortals: portals,
    };
  }

  async getProfile(userId: number): Promise<LoginResponse['user']> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: USER_PROFILE_INCLUDE,
    });

    if (!user || user.status !== 'active') {
      throw new UnauthorizedException('User account not found or inactive.');
    }

    return this.buildUserProfile(user);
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

  async updateProfile(
    userId: number,
    dto: UpdateProfileDto,
    ipAddress?: string,
  ): Promise<LoginResponse['user']> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: USER_PROFILE_INCLUDE,
    });

    if (!user || user.status !== 'active') {
      throw new UnauthorizedException('User account not found or inactive.');
    }

    const nextName = dto.name.trim();
    const nextEmail = dto.email.trim().toLowerCase();
    const nextPhone = dto.phone?.trim() || null;

    const emailChanged = nextEmail !== user.email.toLowerCase();
    const phoneChanged = (nextPhone ?? '') !== (user.phone ?? '');

    if (emailChanged || phoneChanged) {
      if (!dto.currentPassword) {
        throw new UnauthorizedException(
          'Current password is required to change email address or phone number.',
        );
      }

      const validPassword = await bcrypt.compare(
        dto.currentPassword,
        user.password,
      );
      if (!validPassword) {
        throw new UnauthorizedException(
          'Current password entered is incorrect. Profile update rejected.',
        );
      }

      if (emailChanged) {
        const duplicateEmail = await this.prisma.user.findFirst({
          where: { email: nextEmail, id: { not: userId } },
          select: { id: true },
        });
        if (duplicateEmail) {
          throw new ConflictException(
            'This email address is already registered to another account.',
          );
        }
      }

      if (phoneChanged && nextPhone) {
        const duplicatePhone = await this.prisma.user.findFirst({
          where: { phone: nextPhone, id: { not: userId } },
          select: { id: true },
        });
        if (duplicatePhone) {
          throw new ConflictException(
            'This phone number is already registered to another account.',
          );
        }
      }
    }

    const updated = await this.prisma.user.update({
      where: { id: userId },
      data: {
        name: nextName,
        email: nextEmail,
        phone: nextPhone,
      },
      include: USER_PROFILE_INCLUDE,
    });

    await this.prisma.activityLog.create({
      data: {
        societyId: updated.societyId,
        userId: updated.id,
        societyCode: updated.society?.code ?? null,
        societyName: updated.society?.name ?? null,
        actorEmail: updated.email,
        actorName: updated.name,
        action: 'Profile Updated',
        details: `${updated.role.displayName} (${updated.email}) updated account profile details.`,
        ipAddress: ipAddress ?? null,
      },
    });

    return this.buildUserProfile(updated);
  }

  async changePassword(
    userId: number,
    dto: ChangePasswordDto,
    ipAddress?: string,
  ): Promise<{ success: true; message: string }> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { role: true, society: true },
    });

    if (!user || user.status !== 'active') {
      throw new UnauthorizedException('User account not found or inactive.');
    }

    const validPassword = await bcrypt.compare(
      dto.currentPassword,
      user.password,
    );
    if (!validPassword) {
      throw new UnauthorizedException('Current password entered is incorrect.');
    }

    const passwordHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { password: passwordHash },
    });

    await this.prisma.activityLog.create({
      data: {
        societyId: user.societyId,
        userId: user.id,
        societyCode: user.society?.code ?? null,
        societyName: user.society?.name ?? null,
        actorEmail: user.email,
        actorName: user.name,
        action: 'Password Changed',
        details: `${user.role.displayName} (${user.email}) changed account password.`,
        ipAddress: ipAddress ?? null,
      },
    });

    return {
      success: true,
      message: 'Password changed successfully.',
    };
  }
}
