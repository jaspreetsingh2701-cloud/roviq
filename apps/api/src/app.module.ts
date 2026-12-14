import { Module } from '@nestjs/common';
import { HealthController } from './health.controller';
import { ResumesModule } from './resumes/resumes.module';

// Feature modules own their controllers and providers as the API grows.
@Module({
  imports: [ResumesModule],
  controllers: [HealthController],
})
export class AppModule {}
