import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { imageUrl, type Obra } from '@animura/shared';
import { Icono } from '../../../shared/ui/icono';
import { srcsetDe } from '../../../shared/imagenes';
import { lugarYMunicipio, portadaDe } from '../../../shared/texto';
import type { VistaPerfil } from '../perfil.vista';

/** Portada: frase del artista y su obra destacada a lo ancho. */
@Component({
  selector: 'app-p-portada',
  imports: [RouterLink, Icono],
  host: { style: 'display: contents' },
  template: `
    @let v = vista();
    <section class="p-portada" id="inicio" aria-labelledby="t-portada">
      <div class="wrap">
        @if (v.artista.ciudad) { <p class="p-kicker">{{ v.oficio }} · {{ v.artista.ciudad }}</p> }
        <h1 id="t-portada">{{ v.frase }}</h1>
        @if (v.subtitulo) { <p class="p-portada__sub">{{ v.subtitulo }}</p> }
      </div>
      @if (obra(); as d) {
        @let p = foto()!;
        <figure class="p-portada__foto">
          <a [routerLink]="['/m', d.slug]">
            <img [src]="img(p.id)" [srcset]="srcset(p.id)" sizes="100vw" [alt]="p.alt" fetchpriority="high" />
          </a>
          <figcaption class="wrap">
            <span><b>{{ d.titulo }}</b>@if (d.ubicacion; as u) { · {{ lugar(u) }} }</span>
            @if (d.ar) { <a class="p-link" [href]="'/m/' + d.slug + '/vivo'"><app-icono nombre="vivo" [tamano]="18" /> Verla cobrar vida</a> }
          </figcaption>
        </figure>
      }
    </section>
  `,
})
export class PPortada {
  readonly vista = input.required<VistaPerfil>();
  readonly obra = input<Obra | null>(null);
  protected readonly foto = computed(() => {
    const o = this.obra();
    return o ? portadaDe(o) : null;
  });
  protected readonly lugar = lugarYMunicipio;
  protected readonly srcset = srcsetDe;
  protected img(id: string): string {
    return imageUrl(id, 1600);
  }
}
