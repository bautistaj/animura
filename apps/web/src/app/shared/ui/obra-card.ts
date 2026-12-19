import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { imageUrl, type Artista, type Obra } from '@animura/shared';

@Component({
  selector: 'app-obra-card',
  imports: [RouterLink],
  template: `
    <a class="obra-card" [routerLink]="['/m', obra().slug]">
      <img
        class="obra-card__img"
        [src]="src()"
        [srcset]="srcset()"
        sizes="(min-width: 720px) 33vw, 100vw"
        [alt]="portada().alt"
        loading="lazy"
      />
      <span class="obra-card__meta">{{ obra().categoria }}@if (obra().esFotomontaje) { · Fotomontaje }</span>
      <strong class="obra-card__titulo">{{ obra().titulo }}</strong>
      @if (obra().ubicacion; as u) {
        <span class="obra-card__lugar">{{ u.lugar }}, {{ u.municipio }}</span>
      }
      @if (coautores()) {
        <span class="obra-card__lugar">Con {{ coautores() }}</span>
      }
    </a>
  `,
})
export class ObraCard {
  readonly obra = input.required<Obra>();
  readonly artistas = input<Artista[]>([]);
  /** Handle del dueño del portafolio, para no repetirlo en "Con …" */
  readonly duenio = input<string>();

  protected readonly portada = computed(() => this.obra().media.find((m) => m.esPortada) ?? this.obra().media[0]);
  protected readonly src = computed(() => imageUrl(this.portada().id, 960));
  protected readonly srcset = computed(
    () => `${imageUrl(this.portada().id, 480)} 480w, ${imageUrl(this.portada().id, 960)} 960w`,
  );
  protected readonly coautores = computed(() =>
    this.obra()
      .autores.filter((a) => a.handle !== this.duenio())
      .map((a) => this.artistas().find((x) => x.handle === a.handle)?.nombre ?? a.handle)
      .join(' y '),
  );
}
