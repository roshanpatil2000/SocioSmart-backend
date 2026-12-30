import { ConsoleLogger, ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { json, urlencoded } from 'express';
import { AppModule } from './app.module.js';
import { ObserveInstrument } from './observe.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    instrument: ObserveInstrument,
    // logger: false
  });

  // Allow base64 notice attachments (up to 5MB raw / ~7MB encoded).
  app.use(json({ limit: '10mb' }));
  app.use(urlencoded({ extended: true, limit: '10mb' }));

  // Versioned global prefix so future breaking changes can ship under /api/v2.
  app.setGlobalPrefix('api/v1');

  app.enableCors({
    origin: process.env.FRONTEND_URL ?? 'http://localhost:3000',
    credentials: true,
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Swagger documentation available at /api/v1/docs
  const swaggerConfig = new DocumentBuilder()
    .setTitle('SocietyManagement API')
    .setDescription('Multi-tenant society management REST API (v1)')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('api/v1/docs', app, document, {
    swaggerOptions: {
      // Persist the Bearer token in localStorage across Swagger UI refreshes.
      persistAuthorization: true,
    },
  });

  await app.listen(process.env.PORT ?? 3001);

}
await bootstrap();
