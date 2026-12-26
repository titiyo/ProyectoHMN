import { Component, computed, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { cadaUna, CategoriaCatalogo, enlaceProducto, ItemCatalogo, pesos } from '../services/catalogo.service';
import { CarritoService } from '../services/carrito.service';
import { AvisosService } from '../services/avisos.service';
import { recetaDe, textoReceta } from './dibujos/recetas';
import { ProductoImagenes } from './producto-imagenes';

// Tarjeta de un producto: imágenes, estado, precios, presentación y Agregar.
// Toda la tarjeta lleva a su página, menos los botones.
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
        <div class="opciones" role="group" [attr.aria-label]="'Presentación de ' + it.nombre">
          @for (p of it.precios; track p.presentacionId; let i = $index) {
            <button type="button" class="chip" [class.activo]="i === elegida()" [attr.aria-pressed]="i === elegida()"
                    (click)="elegida.set(i)">{{ p.presentacion }}</button>
          }
        </div>
        <!-- El precio de la presentación elegida -->
        <p class="precio num">
          @if (precio(); as p) {
            @if (p.precio === null) { <strong class="consultar">Consultar precio</strong> }
            @else { <strong>{{ pesos(p.precio) }}</strong> }
            @if (cadaUna(p, it); as u) { <span>{{ u }}</span> }
          }
        </p>
        <button type="button" class="btn btn-terra btn-pill w-100" (click)="agregar()">
          Agregar
        </button>
      </div>
    </article>
  `,
  styles: `
    :host { display: block; height: 100%; container: tarjeta / inline-size; }
    .tarjeta {
      isolation: isolate; /* las capas (z-index) de adentro no salen: si no, tapan las flechas del carrusel */
      position: relative; background: var(--papel); border-radius: 18px; overflow: hidden; height: 100%;
      display: flex; flex-direction: column; box-shadow: var(--sombra);
      transition: transform .18s ease, box-shadow .18s ease;
    }
    .tarjeta:hover { transform: translateY(-3px); box-shadow: var(--sombra-alta); }
    .cuerpo { padding: 14px 16px 16px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
    h3 { margin: 0; font-size: 1.05rem; line-height: 1.25; color: var(--tinta); font-weight: 800; }
    h3 a { color: inherit; text-decoration: none; }
    /* El link del nombre se estira y tapa toda la tarjeta: así se abre tocando en cualquier lado.
       Arriba de él quedan los botones y las imágenes (que son otro link y se deslizan con el dedo). */
    h3 a::after { content: ''; position: absolute; inset: 0; z-index: 1; border-radius: inherit; }
    app-producto-imagenes, .chip, .btn { position: relative; z-index: 2; }
    .tarjeta:hover h3 a { color: var(--verde-oscuro); text-decoration: underline; }
    h3 a:focus-visible { outline: none; }
    h3 a:focus-visible::after { outline: 3px solid var(--verde-oscuro); outline-offset: -3px; border-radius: 18px; }
    .lleva { margin: -4px 0 0; color: var(--texto-suave); font-size: .84rem; line-height: 1.35; }
    .opciones { margin-top: auto; display: flex; gap: 6px; flex-wrap: wrap; }
    .precio {
      margin: 0; display: flex; flex-wrap: wrap; align-items: baseline; gap: 0 8px; min-height: 2.1rem;
      strong { font-size: 1.45rem; font-weight: 800; color: var(--verde-oscuro); }
      .consultar { font-size: 1.05rem; }
      span { font-size: .8rem; font-weight: 600; color: var(--texto-suave); }
    }
    /* Tarjeta angosta (dos por fila en el celular). Mira el ancho de la tarjeta, no el de la pantalla. */
    @container tarjeta (max-width: 215px) {
      .cuerpo { padding: 10px 10px 12px; gap: 6px; }
      h3 { font-size: .98rem; }
      .lleva { font-size: .78rem; }
      .chip { padding: .3rem .6rem; font-size: .8rem; }
      .precio strong { font-size: 1.25rem; }
      .precio { flex-direction: column; min-height: 2.7rem; justify-content: flex-end; }
    }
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

  protected precio = computed(() => this.item().precios[this.elegida()]);
  protected pesos = pesos;
  protected cadaUna = cadaUna;

  agregar() {
    const p = this.item().precios[this.elegida()];
    this.carrito.agregar(this.item().id, p.presentacionId);
    this.avisos.exito(`Agregaste ${this.item().nombre} (${p.presentacion}).`);
  }
}
