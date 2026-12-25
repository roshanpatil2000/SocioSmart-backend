import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { BuildingAssignmentsController } from './building-assignments.controller.js';
import { BuildingAssignmentsService } from './building-assignments.service.js';

@Module({
  imports: [AuthModule],
  controllers: [BuildingAssignmentsController],
  providers: [BuildingAssignmentsService],
})
export class BuildingAssignmentsModule {}
