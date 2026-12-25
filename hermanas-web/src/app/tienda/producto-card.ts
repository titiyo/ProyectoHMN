import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CategoriaCatalogo, enlaceProducto, ItemCatalogo, pesos } from '../services/catalogo.service';
import { CarritoService } from '../services/carrito.service';
import { AvisosService } from '../services/avisos.service';
import { recetaDe, textoReceta } from './dibujos/recetas';
import { ProductoImagenes } from './producto-imagenes';

// Tarjeta de un producto: imágenes, estado, precios, presentación y Agregar.
// La imagen y el nombre llevan a su página.
// Se usa en el carrusel de la portada y en la grilla de cada categoría.
@Component({
  selector: 'app-producto-card',
  imports: [RouterLink, ProductoImagenes],
  template: `
    @let it = item();
    <article class="tarjeta">
      <app-producto-imagenes [item]="it" [categoria]="categoria()" [destacado]="destacado()" [enlace]="enlace()" />
      <div class="cuerpo">
        <h3><a [routerLink]="enlace()">{{ it.nombre }}</a></h3>
        @if (receta(); as r) { <p class="lleva">{{ textoReceta(r) }}</p> }
        <p class="precios num">{{ precios() }}</p>
        <div class="opciones" role="group" [attr.aria-label]="'Presentación de ' + it.nombre">
          @for (p of it.precios; track p.presentacionId; let i = $index) {
            <button type="button" class="chip" [class.activo]="i === elegida()" [attr.aria-pressed]="i === elegida()"
                    (click)="elegida.set(i)">{{ p.presentacion }}</button>
          }
        </div>
        <button type="button" class="btn btn-terra btn-pill w-100" (click)="agregar()">
          {{ it.estado === 'agotado' ? 'Agregar (a preguntar)' : 'Agregar' }}
        </button>
      </div>
    </article>
  `,
  styles: `
    :host { display: block; height: 100%; }
    .tarjeta {
      background: var(--papel); border-radius: 18px; overflow: hidden; height: 100%;
      display: flex; flex-direction: column; box-shadow: var(--sombra);
      transition: transform .18s ease, box-shadow .18s ease;
    }
    .tarjeta:hover { transform: translateY(-3px); box-shadow: var(--sombra-alta); }
    .cuerpo { padding: 14px 16px 16px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
    h3 { margin: 0; font-size: 1.05rem; line-height: 1.25; color: var(--tinta); font-weight: 800; }
    h3 a { color: inherit; text-decoration: none; }
    h3 a:hover { color: var(--verde-oscuro); text-decoration: underline; }
    .lleva { margin: -4px 0 0; color: var(--texto-suave); font-size: .84rem; line-height: 1.35; }
    .precios { margin: 0; color: var(--texto-suave); font-size: .88rem; font-weight: 600; }
    .opciones { margin-top: auto; display: flex; gap: 6px; flex-wrap: wrap; }
  `,
})
export class ProductoCard {
  private carrito = inject(CarritoService);
  private avisos = inject(AvisosService);

  readonly item = input.required<ItemCatalogo>();
  readonly categoria = input.required<CategoriaCatalogo>();

  readonly destacado = input(false); // el primero de cada franja de la portada: animación llamativa

  protected enlace = computed(() => enlaceProducto(this.categoria(), this.item()));
  protected textoReceta = textoReceta;
  protected receta = computed(() => recetaDe(this.categoria().nombre, this.categoria().nota, this.item().nombre));
  protected elegida = signal(0); // índice de la presentación elegida

  // "unidad $ 900 · docena $ 9.800" (o "Consultar precio" si no hay ninguno cargado).
  protected precios = computed(() => {
    const conPrecio = this.item().precios.filter((p) => p.precio !== null);
    if (conPrecio.length === 0) return 'Consultar precio';
    return conPrecio.map((p) => `${p.presentacion} ${pesos(p.precio!)}`).join(' · ');
  });

  agregar() {
    const p = this.item().precios[this.elegida()];
    this.carrito.agregar(this.item().id, p.presentacionId);
    this.avisos.exito(`Agregaste ${this.item().nombre} (${p.presentacion}).`);
  }
}
