import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import helmet from 'helmet';
import { AppModule } from './app.module';

// Keep framework setup in one bootstrap entry point so security, routing, and validation
// defaults are applied consistently before the API starts accepting requests.
async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Apply baseline HTTP hardening; route-specific security policies can be added later.
  app.use(helmet());
  app.setGlobalPrefix('api');

  // Restrict browser access to the configured web origin. This is not a substitute
  // for authentication or resource-level authorisation, which are added in later milestones.
  app.enableCors({ origin: process.env.WEB_ORIGIN ?? 'http://localhost:3000', credentials: true });

  // Reject unknown DTO fields and transform validated payloads at the API boundary.
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true, forbidNonWhitelisted: true }));

  const port = Number(process.env.PORT ?? 4000);
  await app.listen(port);
}

void bootstrap();
