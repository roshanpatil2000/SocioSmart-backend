import { type MiddlewareConsumer, Module, type NestModule } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { AuditLogsModule } from './audit-logs/audit-logs.module.js';
import { AuthModule } from './auth/auth.module.js';
import { BillingModule } from './billing/billing.module.js';
import { BuildingAssignmentsModule } from './building-assignments/building-assignments.module.js';
import { BuildingsModule } from './buildings/buildings.module.js';
import { RequestLoggerMiddleware } from './common/middleware/request-logger.middleware.js';
import { ComplaintsModule } from './complaints/complaints.module.js';
import { DemoRequestsModule } from './demo-requests/demo-requests.module.js';
import { MailModule } from './mail/mail.module.js';
import { NoticesModule } from './notices/notices.module.js';
import { ObserveModule } from './observe.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { ResidentsModule } from './residents/residents.module.js';
import { SocietiesModule } from './societies/societies.module.js';
import { SubscriptionPlansModule } from './subscription-plans/subscription-plans.module.js';
import { SystemSettingsModule } from './system-settings/system-settings.module.js';
import { UnitsModule } from './units/units.module.js';
import { UsersModule } from './users/users.module.js';
import { WingsModule } from './wings/wings.module.js';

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
    ThrottlerModule.forRoot([
      {
        ttl: 3_600_000,
        limit: 5,
      },
    ]),
    MailModule,
    PrismaModule,
    AuthModule,
    DemoRequestsModule,
    SocietiesModule,
    AuditLogsModule,
    BuildingsModule,
    WingsModule,
    UnitsModule,
    ResidentsModule,
    BuildingAssignmentsModule,
    UsersModule,
    NoticesModule,
    ComplaintsModule,
    SubscriptionPlansModule,
    SystemSettingsModule,
    BillingModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(RequestLoggerMiddleware).forRoutes('*');
  }
}
