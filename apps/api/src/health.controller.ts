import { Controller, Get } from '@nestjs/common';

// A lightweight liveness endpoint for local development and deployment health checks.
// It deliberately does not depend on the database or third-party services.
@Controller('health')
export class HealthController {
  @Get()
  getHealth() {
    return { status: 'ok', service: 'roviq-api', timestamp: new Date().toISOString() };
  }
}
