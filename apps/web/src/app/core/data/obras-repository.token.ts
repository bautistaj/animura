import { InjectionToken } from '@angular/core';
import type { ObrasRepository } from '@animura/shared';

/** Fase 1: JsonObrasRepository. Fase 2: HttpObrasRepository. Los componentes no se enteran. */
export const OBRAS_REPOSITORY = new InjectionToken<ObrasRepository>('OBRAS_REPOSITORY');
