import { Test, TestingModule } from '@nestjs/testing';
import { AppController } from './app.controller.js';

describe('AppController', () => {
  let controller: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
    }).compile();
    controller = app.get<AppController>(AppController);
  });

  it('GET /api/health responde ok', () => {
    expect(controller.health()).toEqual({ status: 'ok' });
  });
});
