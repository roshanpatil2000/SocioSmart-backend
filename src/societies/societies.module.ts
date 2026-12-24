import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { SocietiesController } from './societies.controller.js';
import { SocietiesService } from './societies.service.js';

@Module({
  imports: [AuthModule],
  controllers: [SocietiesController],
  providers: [SocietiesService],
})
export class SocietiesModule {}
