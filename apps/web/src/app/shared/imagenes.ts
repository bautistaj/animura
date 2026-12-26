import { imageUrl } from '@animura/shared';

/** srcset con los tres tamaños que genera scripts/optimize-images.mjs. */
export function srcsetDe(id: string): string {
  return `${imageUrl(id, 480)} 480w, ${imageUrl(id, 960)} 960w, ${imageUrl(id, 1600)} 1600w`;
}
