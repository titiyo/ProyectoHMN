import { Component, computed, DestroyRef, ElementRef, inject, input, signal, ViewEncapsulation, afterNextRender } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { dibujar, simbolos } from './formas';
import { Receta } from './recetas';

// Las piezas que comparten todos los dibujos. Va una sola vez, en TiendaLayout.
// bypassSecurityTrustHtml: Angular borra los SVG de un innerHTML por seguridad. Acá es seguro
// porque el texto lo arma SOLO nuestro código; nada de lo que viene de la API entra en él
// (el nombre de la variedad se usa para elegir el dibujo, nunca se escribe adentro).
@Component({ selector: 'app-dibujos-base', template: `<div [innerHTML]="html"></div>`, styles: `:host { position: absolute; width: 0; height: 0; overflow: hidden; }` })
export class DibujosBase {
  protected html = inject(DomSanitizer).bypassSecurityTrustHtml(simbolos());
}

// Dibujo animado de un producto.
//  - suave: cerrado y con vapor; se abre al pasar el mouse o tocarlo.
//  - llamativa: se arma cuando aparece en pantalla (una vez) y queda abierto.
@Component({
  selector: 'app-producto-dibujo',
  template: `<div class="fm" [class.fm-visto]="visto()" [class.fm-mirando]="mirando()" [class.fm-centro]="alCentro()" [class.fm-abierto]="abierto()" (click)="abierto.set(!abierto())" [innerHTML]="html()"></div>`,
  // None: los estilos tienen que llegar al SVG que entra por innerHTML. Por eso todo empieza con "fm-".
  encapsulation: ViewEncapsulation.None,
  styleUrl: './producto-dibujo.scss',
})
export class ProductoDibujo {
  private sanitizer = inject(DomSanitizer);

  readonly receta = input.required<Receta>();
  readonly semilla = input(1); // el id de la variedad: cada una sale un poquito distinta
  readonly llamativa = input(false);

  protected html = computed(() =>
    this.sanitizer.bypassSecurityTrustHtml(dibujar(this.receta(), this.semilla(), this.llamativa())),
  );
  protected visto = signal(false); // ya apareció una vez → dispara la llamativa
  protected mirando = signal(false); // está en pantalla ahora → si no, el vapor se pausa
  protected alCentro = signal(false); // en celulares (sin mouse) se abre al pasar por el medio
  protected abierto = signal(false);

  constructor() {
    const el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const observadores: IntersectionObserver[] = [];
    afterNextRender(() => {
      const mirar = (hacer: (dentro: boolean) => void, opciones: IntersectionObserverInit) => {
        const o = new IntersectionObserver((e) => hacer(e[e.length - 1].isIntersecting), opciones);
        o.observe(el);
        observadores.push(o);
      };
      mirar((d) => { this.mirando.set(d); }, {});
      mirar((d) => { if (d) this.visto.set(true); }, { threshold: 0.6 });
      mirar((d) => { this.alCentro.set(d); }, { rootMargin: '-30% 0px -30% 0px', threshold: 0.6 });
    });
    inject(DestroyRef).onDestroy(() => observadores.forEach((o) => o.disconnect()));
  }
}
