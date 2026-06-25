import { NestFactory, Reflector } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { RolesGuard } from './common/guards/roles.guard';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // CORS
  const origin = process.env.CORS_ORIGIN ?? '*';
  app.enableCors({
    origin: origin === '*' ? true : origin.split(',').map((o) => o.trim()),
    credentials: true,
  });

  // Global validation — strips unknown fields, auto-transforms types
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Consistent error shape across all exceptions
  app.useGlobalFilters(new AllExceptionsFilter());

  // Swagger / OpenAPI served at /api/docs
  const config = new DocumentBuilder()
    .setTitle('TeamSync API')
    .setDescription(
      'REST API for TeamSync — a lightweight project & task tracking platform.\n\n' +
        '**Auth flow**: POST /auth/login → copy `accessToken` → click Authorize above → paste as Bearer token.',
    )
    .setVersion('1.0.0')
    .addBearerAuth()
    .addTag('Auth', 'Register, login, refresh, and profile')
    .addTag('Projects', 'Create and list projects')
    .addTag('Tasks', 'Create, filter, update tasks and comments')
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: { persistAuthorization: true },
  });

  const port = parseInt(process.env.PORT ?? '3000', 10);
  await app.listen(port, '0.0.0.0');

  console.log(`\n🚀  TeamSync API is running`);
  console.log(`   Local:   http://localhost:${port}`);
  console.log(`   Swagger: http://localhost:${port}/api/docs\n`);
}

bootstrap();
