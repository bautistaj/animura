import { Component, computed, input, inject } from '@angular/core';
import { Idioma } from '../../../core/i18n/idioma';
import { RouterLink } from '@angular/router';
import { imageUrl, type Obra } from '@animura/shared';
import { Icono } from '../../../shared/ui/icono';
import { srcsetDe } from '../../../shared/imagenes';
import { lugarYMunicipio, portadaDe } from '../../../shared/texto';
import { creditos, type VistaPerfil } from '../perfil.vista';

/** Premium: una obra contada a fondo (foto a lo ancho, su historia y su cita). Puede repetirse. */
@Component({
  selector: 'app-p-destacada',
  imports: [RouterLink, Icono],
  host: { style: 'display: contents' },
  template: `
    @let o = obra();
    @let p = foto();
    <section class="p-seccion p-destacada" [id]="'obra-' + o.slug" [attr.aria-labelledby]="'t-obra-' + o.slug">
      @if (!compacto()) {
        <a class="p-destacada__foto" [routerLink]="idioma.ruta('m', o.slug)" tabindex="-1" aria-hidden="true">
          <img [src]="img(p.id)" [srcset]="srcset(p.id)" sizes="100vw" [alt]="p.alt" loading="lazy" />
        </a>
      }
      <div class="wrap p-destacada__texto">
        <div>
          <p class="p-kicker">{{ t().perfil.obraDestacada }}{{ o.anio ? ' · ' + o.anio : '' }}</p>
          <h2 [id]="'t-obra-' + o.slug">{{ o.titulo }}</h2>
          <p class="p-destacada__dato">
            @if (o.ubicacion; as u) { {{ lugar(u) }}, {{ u.estado }} }
            @if (o.autores.length > 1) { · {{ t().perfil.con(conQuien()) }} }
          </p>
        </div>
        <div>
          @if (o.cita) { <blockquote class="p-destacada__cita"><p>«{{ o.cita }}»</p></blockquote> }
          <p>{{ o.historia || o.descripcion }}</p>
          <div class="fila-botones">
            <a class="btn btn--contorno" [routerLink]="idioma.ruta('m', o.slug)">{{ t().comun.verObra }}</a>
            @if (o.ar) { <a class="p-link" [href]="idioma.url('m', o.slug, 'vivo')"><app-icono nombre="vivo" [tamano]="18" /> {{ t().comun.verlaCobrarVida }}</a> }
          </div>
        </div>
      </div>
    </section>
  `,
})
export class PDestacada {
  protected readonly t = inject(Idioma).textos;
  protected readonly idioma = inject(Idioma);
  readonly vista = input.required<VistaPerfil>();
  readonly obra = input.required<Obra>();
  /** Es la obra de la portada: sin repetir la foto */
  readonly compacto = input(false);
  protected readonly foto = computed(() => portadaDe(this.obra()));
  protected readonly conQuien = computed(() => creditos(this.obra(), this.vista(), false, this.t()));
  protected readonly lugar = lugarYMunicipio;
  protected readonly srcset = srcsetDe;
  protected img(id: string): string {
    return imageUrl(id, 1600);
  }
}
