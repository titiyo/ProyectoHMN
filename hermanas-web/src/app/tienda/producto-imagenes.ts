import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CategoriaCatalogo, ItemCatalogo } from '../services/catalogo.service';
import { ProductoDibujo } from './dibujos/producto-dibujo';
import { recetaDe } from './dibujos/recetas';
import { Producto3d } from './producto-3d';
import { modelo3d, NOMBRE_VISTA, vistasDe } from './vistas';

const TEXTO_ESTADO = { disponible: 'Disponible', agotado: 'A preguntar', encargue: 'Por encargue' };

// Imágenes de un producto (foto real, 3D y dibujo, en el orden que eligió la vendedora).
//  - en la tarjeta: carrusel con puntitos; tocar la imagen lleva a la página del producto (enlace).
//  - en la página del producto: el mismo carrusel más grande y con miniaturas abajo.
@Component({
  selector: 'app-producto-imagenes',
  imports: [NgTemplateOutlet, RouterLink, ProductoDibujo, Producto3d],
  template: `
    @let it = item();
    <ng-template #imagen let-v>
      @switch (v) {
        @case ('foto') { <img class="foto" [src]="it.foto" [alt]="it.nombre" [attr.loading]="miniaturas() ? null : 'lazy'" /> }
        @case ('3d') { <app-producto-3d [archivo]="modelo()!" [alt]="it.nombre" /> }
        @case ('dibujo') { <app-producto-dibujo [receta]="receta()!" [semilla]="it.id" [llamativa]="destacado()" /> }
        @default {
          <div class="foto sin-foto">
            <svg width="38" height="38" viewBox="0 0 100 100" aria-hidden="true">
              <path d="M50 5C78 22 88 58 50 95 12 58 22 22 50 5Z" fill="none" stroke="currentColor" stroke-width="5" />
              <path d="M50 14V86" stroke="currentColor" stroke-width="5" />
            </svg>
            <span>FOTO PRÓXIMAMENTE</span>
          </div>
        }
      }
    </ng-template>

    <div class="marco">
      <div class="vistas" #tira (scroll)="alDeslizar()">
        @for (v of laminas(); track v) {
          @if (enlace(); as e) {
            <!-- Fuera del teclado y del lector: el nombre de la tarjeta ya es el mismo link. -->
            <a class="vista" [routerLink]="e" tabindex="-1" aria-hidden="true">
              <ng-container [ngTemplateOutlet]="imagen" [ngTemplateOutletContext]="{ $implicit: v }" />
            </a>
          } @else {
            <div class="vista"><ng-container [ngTemplateOutlet]="imagen" [ngTemplateOutletContext]="{ $implicit: v }" /></div>
          }
        }
      </div>
      <span class="estado {{ it.estado }} etiqueta">{{ textoEstado[it.estado] }}</span>
      @if (receta() && vistas()[actual()] !== 'foto') {
        <!-- Columna con el dibujo de cada ingrediente (los nombres van en el texto). -->
        <div class="ingredientes" [class.muchos]="ingredientes().length > 3" aria-hidden="true">
          @for (i of ingredientes(); track i.nombre) {
            <svg viewBox="-25 -25 50 50"><use [attr.href]="'#fmi-' + i.ficha" /></svg>
          }
        </div>
      }
      @if (vistas().length > 1 && !miniaturas()) {
        <button type="button" class="mover" (click)="irA(actual() + 1)"
                [attr.aria-label]="'Ver otra imagen de ' + it.nombre + ' (' + (actual() + 1) + ' de ' + vistas().length + ')'">
          @for (v of vistas(); track v; let i = $index) { <i [class.activo]="i === actual()"></i> }
          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
        </button>
      }
    </div>

    @if (miniaturas() && vistas().length > 1) {
      <div class="miniaturas" role="group" [attr.aria-label]="'Imágenes de ' + it.nombre">
        @for (v of vistas(); track v; let i = $index) {
          <button type="button" [class.activa]="i === actual()" [attr.aria-pressed]="i === actual()" (click)="irA(i)">
            <span class="mini" aria-hidden="true">
              @switch (v) {
                @case ('foto') { <img [src]="it.foto" alt="" /> }
                @case ('3d') { <img [src]="'/3d/' + modelo() + '.webp'" alt="" /> }
                @case ('dibujo') { <app-producto-dibujo [receta]="receta()!" [semilla]="it.id" /> }
              }
            </span>
            {{ nombreVista[v] }}
          </button>
        }
      </div>
    }
  `,
  styles: `
    :host { display: block; }
    .marco { position: relative; overflow: hidden; border-radius: inherit; }
    /* Se desliza con el dedo; "snap" hace que siempre frene en una imagen entera. */
    .vistas { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; }
    .vistas::-webkit-scrollbar { display: none; }
    .vista { flex: 0 0 100%; min-width: 0; scroll-snap-align: start; scroll-snap-stop: always; color: inherit; text-decoration: none; }
    .mover {
      position: absolute; right: 8px; bottom: 0; min-height: 44px; padding: 0 4px; border: 0; background: none;
      display: flex; align-items: center; gap: 5px; color: var(--verde-oscuro);
      &::before { content: ''; position: absolute; inset: 10px -4px; border-radius: 99px; background: #fffdf8; box-shadow: 0 1px 4px #0002; }
      i { position: relative; width: 7px; height: 7px; border-radius: 50%; border: 1.5px solid currentColor; }
      i.activo { background: currentColor; }
      svg { position: relative; }
    }
    .foto { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; display: block; }
    .sin-foto {
      background: var(--salvia-claro); color: var(--verde-oscuro);
      display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
      font-size: .72rem; font-weight: 800; letter-spacing: .14em;
    }
    .etiqueta { position: absolute; top: 12px; left: 12px; box-shadow: 0 1px 4px #0002; }
    .etiqueta.disponible { background: var(--verde-oscuro); color: #fff; }
    .ingredientes {
      position: absolute; top: 10px; right: 10px; display: flex; flex-direction: column; gap: 4px; pointer-events: none;
      svg { width: 32px; height: 32px; border-radius: 50%; background: #fffdf8; border: 1px solid #d5dccb; }
      &.muchos { gap: 2px; svg { width: 23px; height: 23px; } } /* que entren 5 sin quedar debajo del botón */
    }
    @container tarjeta (max-width: 215px) {
      .etiqueta { top: 8px; left: 8px; font-size: .6rem; padding: .2rem .45rem; }
      .ingredientes { top: 8px; right: 8px; gap: 2px; svg { width: 23px; height: 23px; } }
      .ingredientes.muchos svg { width: 18px; height: 18px; }
      .mover { right: 11px; svg { display: none; } }
    }
    .miniaturas {
      display: flex; gap: 10px; margin-top: 12px;
      button {
        border: 0; background: none; padding: 0; width: 92px; font-size: .8rem; font-weight: 700; color: var(--texto-suave);
      }
      .mini {
        display: block; margin-bottom: 4px; border-radius: 12px; overflow: hidden; border: 2px solid var(--borde); pointer-events: none;
        img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; display: block; }
      }
      .activa { color: var(--verde-oscuro); .mini { border-color: var(--verde-oscuro); } }
    }
  `,
})
export class ProductoImagenes {
  readonly item = input.required<ItemCatalogo>();
  readonly categoria = input.required<CategoriaCatalogo>();
  readonly destacado = input(false); // dibujo con la animación llamativa
  readonly enlace = input<string[] | null>(null);
  readonly miniaturas = input(false);

  private tira = viewChild.required<ElementRef<HTMLElement>>('tira');

  protected textoEstado = TEXTO_ESTADO;
  protected nombreVista = NOMBRE_VISTA;
  protected receta = computed(() => recetaDe(this.categoria().nombre, this.categoria().nota, this.item().nombre));
  protected modelo = computed(() => modelo3d(this.categoria().nombre, this.item().nombre));
  protected vistas = computed(() => vistasDe(this.item(), this.categoria()));
  protected laminas = computed(() => (this.vistas().length > 0 ? this.vistas() : ['nada']));
  protected actual = signal(0); // qué imagen se está viendo
  protected ingredientes = computed(() => {
    const r = this.receta();
    return r ? [...(r.masa ? [r.masa] : []), ...r.relleno] : [];
  });

  protected alDeslizar() {
    const t = this.tira().nativeElement;
    this.actual.set(Math.round(t.scrollLeft / t.clientWidth));
  }

  // Después de la última vuelve a la primera.
  protected irA(i: number) {
    const t = this.tira().nativeElement;
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    t.scrollTo({ left: (i % this.vistas().length) * t.clientWidth, behavior: quieto ? 'auto' : 'smooth' });
  }
}
