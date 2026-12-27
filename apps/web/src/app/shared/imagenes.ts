import { TAMANOS_IMAGEN, imageUrl } from '@animura/shared';

/** srcset con todos los anchos que genera scripts/optimize-images.mjs. */
export function srcsetDe(id: string): string {
  return TAMANOS_IMAGEN.map((w) => `${imageUrl(id, w)} ${w}w`).join(', ');
}
