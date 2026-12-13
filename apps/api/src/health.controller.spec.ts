import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  let controller: HealthController;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({ controllers: [HealthController] }).compile();
    controller = module.get<HealthController>(HealthController);
  });

  it('returns an API health status', () => {
    // Assert the stable contract while allowing the timestamp to vary per request.
    expect(controller.getHealth()).toEqual(expect.objectContaining({ status: 'ok', service: 'roviq-api' }));
  });
});
