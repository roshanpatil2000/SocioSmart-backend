import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuthModule } from './auth/auth.module.js';
import { ObserveModule } from './observe.js';
import { PrismaModule } from './prisma/prisma.module.js';

@Module({
  imports: [
    ObserveModule.forRoot({
      serviceId: 'societymanagement-backend',
      // Only activate telemetry when credentials are configured in the environment.
      enabled: Boolean(
        process.env.OBSERVE_APP_KEY && process.env.OBSERVE_APP_SECRET,
      ),
      appKey: process.env.OBSERVE_APP_KEY,
      appSecret: process.env.OBSERVE_APP_SECRET,
    }),
    PrismaModule,
    AuthModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
