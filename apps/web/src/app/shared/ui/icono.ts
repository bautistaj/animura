import { Component, input } from '@angular/core';

export type NombreIcono = 'vivo' | 'volver' | 'compartir' | 'llegar' | 'instagram' | 'cerrar' | 'externo' | 'mapa' | 'sol' | 'luna';

/** Íconos de trazo, decorativos: el texto o aria-label va en el botón o enlace que los contiene. */
@Component({
  selector: 'app-icono',
  host: { style: 'display: contents' },
  template: `
    <svg aria-hidden="true" [attr.width]="tamano()" [attr.height]="tamano()" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
      @switch (nombre()) {
        @case ('vivo') {
          <path d="M3 8V5a2 2 0 0 1 2-2h3M16 3h3a2 2 0 0 1 2 2v3M21 16v3a2 2 0 0 1-2 2h-3M8 21H5a2 2 0 0 1-2-2v-3" />
          <circle cx="12" cy="12" r="3.5" />
        }
        @case ('volver') { <path d="M15 5l-7 7 7 7" /> }
        @case ('compartir') { <path d="M12 3v12M7 8l5-5 5 5M5 14v6h14v-6" /> }
        @case ('llegar') { <path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.5" /> }
        @case ('instagram') { <rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><path d="M17.5 6.5h.01" /> }
        @case ('cerrar') { <path d="M6 6l12 12M18 6L6 18" /> }
        @case ('externo') { <path d="M7 17L17 7M9 7h8v8" /> }
        @case ('sol') { <circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /> }
        @case ('luna') { <path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" /> }
        @case ('mapa') { <path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14" /> }
      }
    </svg>
  `,
})
export class Icono {
  readonly nombre = input.required<NombreIcono>();
  readonly tamano = input(20);
}
