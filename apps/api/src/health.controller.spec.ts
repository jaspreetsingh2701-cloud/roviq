import { Test, TestingModule } from '@nestjs/testing';
import { HealthController } from './health.controller';

describe('HealthController', () => {
  let controller: HealthController;

  beforeEach(async () => {
    // Create a focused Nest testing module with only the controller under test.
    // No database or HTTP server is required for this unit-level contract check.
    const module: TestingModule = await Test.createTestingModule({ controllers: [HealthController] }).compile();
    controller = module.get<HealthController>(HealthController);
  });

  it('returns an API health status', () => {
    // Assert stable response fields; the timestamp is intentionally dynamic.
    expect(controller.getHealth()).toEqual(expect.objectContaining({ status: 'ok', service: 'roviq-api' }));
  });
});
