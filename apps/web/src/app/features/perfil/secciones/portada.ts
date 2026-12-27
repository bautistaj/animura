import { Component, computed, input, inject } from '@angular/core';
import { Idioma } from '../../../core/i18n/idioma';
import { RouterLink } from '@angular/router';
import { imageUrl, type EstiloPortada, type Obra } from '@animura/shared';
import { Icono } from '../../../shared/ui/icono';
import { srcsetDe } from '../../../shared/imagenes';
import { lugarYMunicipio, portadaDe } from '../../../shared/texto';
import type { VistaPerfil } from '../perfil.vista';

/**
 * Portada: frase del artista y su obra destacada.
 * El marcado es el mismo para todos los estilos; la composición cambia solo con CSS (perfil.css):
 * - standard: frase arriba, foto a lo ancho debajo.
 * - foto-completa (Premium): foto a toda la pantalla con la frase encima.
 * - dividida (Premium): frase y foto lado a lado.
 * - tipografica (Premium): la frase manda; la foto queda como franja.
 */
@Component({
  selector: 'app-p-portada',
  imports: [RouterLink, Icono],
  host: { style: 'display: contents' },
  template: `
    @let v = vista();
    <section class="p-portada" [class]="'p-portada--' + estilo()" [class.p-portada--sin-foto]="!obra()" id="inicio" aria-labelledby="t-portada">
      <div class="wrap p-portada__texto">
        @if (v.artista.ciudad) { <p class="p-kicker">{{ v.oficio }} · {{ v.artista.ciudad }}</p> }
        <h1 id="t-portada">{{ v.frase }}</h1>
        @if (v.subtitulo) { <p class="p-portada__sub">{{ v.subtitulo }}</p> }
      </div>
      @if (obra(); as d) {
        @let p = foto()!;
        <figure class="p-portada__foto">
          <a [routerLink]="idioma.ruta('m', d.slug)">
            <img [src]="img(p.id)" [srcset]="srcset(p.id)" [attr.sizes]="estilo() === 'dividida' ? '(min-width: 900px) 50vw, 100vw' : '100vw'" [alt]="p.alt" fetchpriority="high" />
          </a>
          <figcaption class="wrap">
            <span><b>{{ d.titulo }}</b>@if (d.ubicacion; as u) { · {{ lugar(u) }} }</span>
            @if (d.ar) { <a class="p-link" [href]="idioma.url('m', d.slug, 'vivo')"><app-icono nombre="vivo" [tamano]="18" /> {{ t().comun.verlaCobrarVida }}</a> }
          </figcaption>
        </figure>
      }
    </section>
  `,
})
export class PPortada {
  protected readonly t = inject(Idioma).textos;
  protected readonly idioma = inject(Idioma);
  readonly vista = input.required<VistaPerfil>();
  readonly obra = input<Obra | null>(null);
  readonly estilo = input<EstiloPortada | 'standard'>('standard');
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
