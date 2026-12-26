import { afterNextRender, Component, DestroyRef, ElementRef, inject, input, viewChild } from '@angular/core';

const LADO = 4; // la tira de movimiento es de 4 × 4 cuadros
const CUADROS = LADO * LADO; // el 0 está cerrado, el último abierto
const DURACION = 2200;

// Imagen 3D de un producto con un movimiento corto: se cierra un poco y se vuelve a abrir.
// Empieza y termina en el mismo lugar que la imagen quieta, así nunca pega un salto.
// La tira de cuadros pesa más que la imagen: se baja recién cuando la tarjeta aparece en pantalla.
@Component({
  selector: 'app-producto-3d',
  template: `
    <img [src]="'/3d/' + archivo() + '.webp'" [alt]="alt()" width="800" height="600" loading="lazy" />
    <canvas #lienzo width="480" height="360" aria-hidden="true"></canvas>
    <span class="aclaracion">Imagen ilustrativa</span>
  `,
  styles: `
    :host { display: block; position: relative; aspect-ratio: 4 / 3; background: #ebe8d5; }
    img, canvas { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
    canvas { opacity: 0; transition: opacity .25s; pointer-events: none; }
    canvas.andando { opacity: 1; }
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
  private lienzo = viewChild.required<ElementRef<HTMLCanvasElement>>('lienzo');

  private tira?: Promise<ImageBitmap>;
  private andando = false;
  private destruido = false;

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
    inject(DestroyRef).onDestroy(() => {
      this.destruido = true;
      observador?.disconnect();
      this.tira?.then((t) => t.close()).catch(() => {}); // libera la memoria al salir de la página
    });
  }

  protected async mover() {
    // Quien pidió menos movimiento en su sistema ve solo la imagen quieta.
    if (this.andando || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    this.andando = true;
    try {
      const tira = await (this.tira ??= this.cargar());
      if (!this.destruido) this.animar(tira);
    } catch {
      this.tira = undefined; // no bajó: queda la quieta y se reintenta la próxima
      this.andando = false;
    }
  }

  private async cargar() {
    const img = new Image();
    img.src = `/3d/${this.archivo()}-mov.webp`;
    await img.decode();
    // ImageBitmap = la imagen ya descomprimida. Con el <img> directo, algunos navegadores la
    // vuelven a descomprimir en cada cuadro y la animación se traba.
    return createImageBitmap(img);
  }

  private animar(tira: ImageBitmap) {
    const c = this.lienzo().nativeElement;
    const ctx = c.getContext('2d')!;
    const [w, h] = [tira.width / LADO, tira.height / LADO];
    const cuadro = (n: number, opacidad: number) => {
      ctx.globalAlpha = opacidad;
      ctx.drawImage(tira, (n % LADO) * w, Math.floor(n / LADO) * h, w, h, 0, 0, c.width, c.height);
    };
    let inicio = 0;
    const paso = (ahora: number) => {
      if (this.destruido) return; // se fue de la página: la tira ya se liberó
      inicio ||= ahora;
      const t = Math.min((ahora - inicio) / DURACION, 1);
      // Va de abierto (0) a cerrado (1) y vuelve, frenando en las puntas.
      const cerrado = (1 - Math.cos(2 * Math.PI * t)) / 2;
      const pos = (CUADROS - 1) * (1 - cerrado);
      // Entre un cuadro y el siguiente se funden los dos: con 16 alcanza para verse fluido.
      const n = Math.floor(pos);
      cuadro(n, 1);
      if (n < CUADROS - 1) cuadro(n + 1, pos - n);
      if (t < 1) {
        c.classList.add('andando');
        requestAnimationFrame(paso);
      } else {
        c.classList.remove('andando');
        this.andando = false;
      }
    };
    requestAnimationFrame(paso);
  }
}
