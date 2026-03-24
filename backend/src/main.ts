import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';

// Точка входа backend-приложения NestJS.
async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // CORS открыт для удобства локальной разработки и фронтенда на отдельном порту.
  app.enableCors({ origin: '*' });

  // Глобальная валидация автоматически проверяет DTO и отбрасывает лишние поля.
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Приложение слушает стандартный backend-порт, используемый фронтендом и docker-compose.
  await app.listen(3000);
  console.log('Server running on port 3000');
}

// Bootstrap запускается сразу при старте процесса Node.js.
bootstrap();
