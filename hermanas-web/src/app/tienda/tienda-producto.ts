import { Component, computed, effect, inject, input, linkedSignal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Title } from '@angular/platform-browser';
import { Router, RouterLink } from '@angular/router';
import { environment } from '../../environments/environment';
import { AvisosService } from '../services/avisos.service';
import { CarritoService, MAX_CANTIDAD } from '../services/carrito.service';
import { CatalogoService, PrecioCatalogo, pesos } from '../services/catalogo.service';
import { recetaDe } from './dibujos/recetas';
import { ProductoCard } from './producto-card';
import { ProductoImagenes } from './producto-imagenes';

const PARECIDOS = 4;

// Página de un producto: /milanesas-de-soja-rellenas/brocoli.
// "slug" (categoría) y "producto" llegan de la dirección (withComponentInputBinding).
@Component({
  selector: 'app-tienda-producto',
  imports: [FormsModule, RouterLink, ProductoCard, ProductoImagenes],
  templateUrl: './tienda-producto.html',
  styleUrl: './tienda-producto.scss',
})
export class TiendaProducto {
  protected catalogo = inject(CatalogoService);
  private carrito = inject(CarritoService);
  private avisos = inject(AvisosService);
  private router = inject(Router);
  private titulo = inject(Title);

  readonly slug = input<string>();
  readonly producto = input<string>();

  protected max = MAX_CANTIDAD;
  protected pesos = pesos;

  protected categoria = computed(() => this.catalogo.categorias().find((c) => c.slug === this.slug()));
  protected item = computed(() =>
    this.categoria()?.variedades.find((v) => v.slug === this.producto() || String(v.id) === this.producto()),
  );

  // linkedSignal = se puede cambiar a mano, pero vuelve al valor inicial al pasar a otro producto.
  protected elegida = linkedSignal<number | undefined, number>({ source: () => this.item()?.id, computation: () => 0 });
  protected cantidad = linkedSignal<number | undefined, number | null>({ source: () => this.item()?.id, computation: () => 1 });

  protected precio = computed(() => this.item()?.precios[this.elegida()]);
  protected cantidadOk = computed(() => {
    const n = this.cantidad();
    return n !== null && Number.isInteger(n) && n >= 1 && n <= MAX_CANTIDAD;
  });
  protected subtotal = computed(() => {
    const precio = this.precio()?.precio;
    return precio != null && this.cantidadOk() ? precio * this.cantidad()! : null;
  });

  // Los que se deducen del nombre: es lo que dice el menú, no la lista completa.
  protected principales = computed(() => {
    const c = this.categoria();
    const it = this.item();
    const r = c && it ? recetaDe(c.nombre, c.nota, it.nombre) : null;
    return r ? [...(r.masa ? [r.masa] : []), ...r.relleno] : [];
  });

  protected parecidos = computed(() => {
    const otros = (this.categoria()?.variedades ?? []).filter((v) => v.id !== this.item()?.id);
    return this.catalogo.ordenar(otros).slice(0, PARECIDOS);
  });

  protected consulta = computed(() => {
    const texto = `Hola! Quería consultar por ${this.categoria()?.nombre}: ${this.item()?.nombre}.`;
    return `https://wa.me/${environment.whatsapp}?text=${encodeURIComponent(texto)}`;
  });

  constructor() {
    effect(() => {
      const [c, it] = [this.categoria(), this.item()];
      if (it && c) this.titulo.setTitle(`${it.nombre} · ${c.nombre} | Hermanas Emprendedoras`);
      // Un producto que ya no está (se ocultó o cambió de nombre) → a su categoría o a la portada.
      else if (this.catalogo.categorias().length > 0) this.router.navigate(['/', ...(c ? [c.slug] : [])], { replaceUrl: true });
    });
  }

  // "$ 817 por unidad" (o "por porción") cuando trae varias: para comparar docena contra unidad.
  protected cadaUna(p: PrecioCatalogo) {
    if (p.precio === null || p.unidades <= 1) return null;
    const suelta = this.item()?.precios.find((x) => x.unidades === 1)?.presentacion ?? 'unidad';
    return `${pesos(Math.round(p.precio / p.unidades))} por ${suelta}`;
  }

  protected sumar(delta: number) {
    const n = Math.floor(this.cantidad() ?? 0) + delta;
    this.cantidad.set(Math.min(Math.max(n, 1), MAX_CANTIDAD));
  }

  // Al salir del campo: vacío, cero o decimales se acomodan solos. Si puso de más NO se baja
  // sin avisar: queda el aviso con el máximo y el botón apagado.
  protected acomodar() {
    if ((this.cantidad() ?? 0) <= MAX_CANTIDAD) this.sumar(0);
  }

  protected agregar() {
    const it = this.item();
    const p = this.precio();
    if (!it || !p || !this.cantidadOk()) return;
    const n = this.cantidad()!;
    this.carrito.agregar(it.id, p.presentacionId, n);
    this.avisos.exito(`Agregaste ${n} × ${it.nombre} (${p.presentacion}).`);
    this.cantidad.set(1);
  }
}
