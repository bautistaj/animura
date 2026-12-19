import { Module } from '@nestjs/common';
import { AppController } from './app.controller.js';

/**
 * Fase 1: solo /api/health.
 * Fase 2: módulos auth, artistas, obras y media (ver PLAN.md, sección 4).
 */
@Module({
  controllers: [AppController],
})
export class AppModule {}
