import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { WingsController } from './wings.controller.js';
import { WingsService } from './wings.service.js';

@Module({
  imports: [AuthModule],
  controllers: [WingsController],
  providers: [WingsService],
})
export class WingsModule {}
