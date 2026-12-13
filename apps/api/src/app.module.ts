import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';

// The root module is intentionally minimal in M0. Feature modules will be registered
// here as parsing, analysis, identity, and persistence capabilities are introduced.
@Module({ controllers: [HealthController] })
export class AppModule {}
