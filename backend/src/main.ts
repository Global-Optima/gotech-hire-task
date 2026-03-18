import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe, Logger } from '@nestjs/common';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const logger = new Logger('Bootstrap');

  app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,   
    transform: true,   
  }),
);
  app.enableShutdownHooks();

  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  app.enableCors({ origin: frontendUrl });

  await app.listen(3000);
  logger.log('Server running on port 3000');
}
bootstrap();
