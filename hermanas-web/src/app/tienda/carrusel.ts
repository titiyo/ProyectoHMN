import { afterNextRender, Component, DestroyRef, ElementRef, inject, input, signal, viewChild } from '@angular/core';

// Fila de tarjetas que se desliza de costado: con el dedo en el celular, con flechas en la compu.
// Las tarjetas van adentro: <app-carrusel nombre="Tartas"> ... </app-carrusel>
@Component({
  selector: 'app-carrusel',
  template: `
    <div class="fila" #fila role="list" [attr.aria-label]="nombre()" (scroll)="medir()"><ng-content /></div>
    @if (hayAntes()) {
      <button type="button" class="flecha antes" [attr.aria-label]="'Ver anteriores de ' + nombre()" (click)="mover(-1)">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m15 5-7 7 7 7" /></svg>
      </button>
    }
    @if (hayMas()) {
      <button type="button" class="flecha mas" [attr.aria-label]="'Ver más de ' + nombre()" (click)="mover(1)">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m9 5 7 7-7 7" /></svg>
      </button>
    }
  `,
  styles: `
    :host { display: block; position: relative; }
    .fila {
      display: grid; grid-auto-flow: column; grid-auto-columns: min(250px, 72%); gap: 20px;
      overflow-x: auto; scroll-snap-type: x mandatory; padding: 6px 0 22px; scrollbar-width: none;
    }
    .fila::-webkit-scrollbar { display: none; }
    /* En la compu entran 4 justas (3 en pantallas medianas): ninguna queda cortada. */
    @media (min-width: 761px) { .fila { grid-auto-columns: calc((100% - 40px) / 3); } }
    @media (min-width: 1000px) { .fila { grid-auto-columns: calc((100% - 60px) / 4); } }
    /* A la altura del precio y casi afuera: entra 16px en la tarjeta, justo su margen, y no tapa nada. */
    .flecha {
      position: absolute; bottom: 84px; width: 40px; height: 40px; border-radius: 50%; border: 0;
      display: none; align-items: center; justify-content: center;
      background: #fff; color: var(--verde-oscuro); box-shadow: var(--sombra-alta);
    }
    .flecha:hover { background: var(--verde-oscuro); color: #fff; }
    .antes { left: -24px; }
    .mas { right: -24px; }
    @media (max-width: 760px) { .antes { left: -16px; } .mas { right: -16px; } } /* el margen de la página es menor */
    @media (hover: hover) { .flecha { display: flex; } }
  `,
})
export class Carrusel {
  readonly nombre = input.required<string>();
  private fila = viewChild.required<ElementRef<HTMLElement>>('fila');
  protected hayAntes = signal(false);
  protected hayMas = signal(false);

  constructor() {
    let observador: ResizeObserver | undefined;
    afterNextRender(() => {
      // Avisa al medirse por primera vez y cada vez que cambia el ancho de la ventana.
      observador = new ResizeObserver(() => this.medir());
      observador.observe(this.fila().nativeElement);
    });
    inject(DestroyRef).onDestroy(() => observador?.disconnect());
  }

  protected medir() {
    const f = this.fila().nativeElement;
    this.hayAntes.set(f.scrollLeft > 4);
    this.hayMas.set(f.scrollLeft + f.clientWidth < f.scrollWidth - 4);
  }

  protected mover(sentido: number) {
    const f = this.fila().nativeElement;
    const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
    f.scrollBy({ left: sentido * f.clientWidth * 0.8, behavior: quieto ? 'auto' : 'smooth' });
  }
}
