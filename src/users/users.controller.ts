import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthUserPayload } from '../auth/auth.service.js';
import { CurrentUser } from '../auth/decorators/current-user.decorator.js';
import { Roles } from '../auth/decorators/roles.decorator.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { RolesGuard } from '../auth/guards/roles.guard.js';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UsersService } from './users.service.js';

@ApiTags('Users')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get('roles')
  @Roles('super_admin', 'society_admin')
  @ApiOperation({ summary: 'List assignable user roles' })
  @ApiResponse({ status: 200, description: 'Returns available roles.' })
  listRoles(@CurrentUser() user: AuthUserPayload) {
    return this.usersService.listRoles(user);
  }

  @Get()
  @Roles('super_admin', 'society_admin', 'committee_member')
  @ApiOperation({ summary: 'List users (tenant-scoped for non-super-admins)' })
  @ApiQuery({ name: 'societyId', required: false, type: Number })
  @ApiQuery({ name: 'role', required: false, type: String })
  @ApiQuery({ name: 'status', required: false, type: String })
  @ApiResponse({ status: 200, description: 'Returns users without passwords.' })
  findAll(
    @CurrentUser() user: AuthUserPayload,
    @Query('societyId', new ParseIntPipe({ optional: true })) societyId?: number,
    @Query('role') role?: string,
    @Query('status') status?: string,
  ) {
    return this.usersService.findAll(user, societyId, role, status);
  }

  @Post()
  @Roles('super_admin', 'society_admin')
  @ApiOperation({ summary: 'Create a new user account' })
  @ApiResponse({ status: 201, description: 'User created.' })
  @ApiResponse({ status: 409, description: 'Email already exists in scope.' })
  create(@CurrentUser() user: AuthUserPayload, @Body() dto: CreateUserDto) {
    return this.usersService.create(user, dto);
  }

  @Patch(':id')
  @Roles('super_admin', 'society_admin')
  @ApiOperation({ summary: 'Update a user account' })
  @ApiResponse({ status: 200, description: 'User updated.' })
  @ApiResponse({ status: 404, description: 'User not found.' })
  update(
    @CurrentUser() user: AuthUserPayload,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserDto,
  ) {
    return this.usersService.update(user, id, dto);
  }

  @Delete(':id')
  @Roles('super_admin', 'society_admin')
  @ApiOperation({ summary: 'Delete a user account' })
  @ApiResponse({ status: 200, description: 'User deleted.' })
  @ApiResponse({ status: 400, description: 'Cannot delete own account.' })
  @ApiResponse({ status: 404, description: 'User not found.' })
  remove(
    @CurrentUser() user: AuthUserPayload,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.usersService.remove(user, id);
  }
}
