import { afterNextRender, Component, DestroyRef, ElementRef, inject, input, viewChild } from '@angular/core';

// Imagen 3D de un producto con un movimiento corto: se cierra un poco y se vuelve a abrir.
// El movimiento es un video sin sonido de 60 cuadros por segundo. Empieza y termina en el mismo
// lugar que la imagen quieta, que queda siempre abajo: si el video no anda, se ve esa.
// preload="none": el video se baja recién cuando la tarjeta aparece en pantalla.
@Component({
  selector: 'app-producto-3d',
  template: `
    <img [src]="'/3d/' + archivo() + '.webp'" [alt]="alt()" width="800" height="600" loading="lazy" />
    <video #video [src]="'/3d/' + archivo() + '-mov.mp4'" [muted]="true" playsinline disablepictureinpicture
           preload="none" width="640" height="480" tabindex="-1" aria-hidden="true"
           (playing)="video.classList.add('andando')" (ended)="video.classList.remove('andando')"></video>
    <span class="aclaracion">Imagen ilustrativa</span>
  `,
  styles: `
    :host { display: block; position: relative; aspect-ratio: 4 / 3; background: #ebe8d5; }
    img, video { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    video { opacity: 0; transition: opacity .25s; pointer-events: none; }
    video.andando { opacity: 1; }
    .aclaracion {
      position: absolute; left: 8px; bottom: 8px; padding: 1px 8px; border-radius: 99px; background: #fffdf8d9;
      font-size: .64rem; font-weight: 600; color: #4a463f; pointer-events: none;
    }
    @container tarjeta (max-width: 215px) { .aclaracion { left: 6px; bottom: 6px; padding: 0 6px; font-size: .56rem; } }
  `,
  host: { '(mouseenter)': 'mover()', '(click)': 'mover()' },
})
export class Producto3d {
  readonly archivo = input.required<string>();
  readonly alt = input('');
  private video = viewChild.required<ElementRef<HTMLVideoElement>>('video');

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    let observador: IntersectionObserver | undefined;
    afterNextRender(() => {
      observador = new IntersectionObserver(
        (e) => {
          if (!e[e.length - 1].isIntersecting) return;
          observador?.disconnect(); // solo la primera vez; después, con el mouse o tocándola
          this.mover();
        },
        { threshold: 0.6 },
      );
      observador.observe(el);
    });
    inject(DestroyRef).onDestroy(() => observador?.disconnect());
  }

  protected mover() {
    // Quien pidió menos movimiento en su sistema ve solo la imagen quieta.
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    // Si ya está andando, play() no hace nada; si terminó, arranca de nuevo.
    // Puede negarse (sin conexión, o iPhone en modo ahorro de batería): queda la quieta.
    this.video().nativeElement.play().catch(() => {});
  }
}
