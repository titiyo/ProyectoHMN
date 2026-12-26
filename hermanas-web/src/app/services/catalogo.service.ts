import { inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../environments/environment';
import { mensajeDeError } from './avisos.service';
import { Vista } from '../models';

export type EstadoCatalogo = 'disponible' | 'agotado' | 'encargue';

export interface PrecioCatalogo {
  presentacionId: number;
  presentacion: string; // "unidad", "docena", "entera"...
  unidades: number;
  precio: number | null; // null = consultar
}

export interface ItemCatalogo {
  id: number;
  slug?: string; // para la dirección: /tartas-integrales/pollo
  nombre: string;
  descripcion?: string | null;
  ingredientes?: string | null;
  foto: string | null;
  vistas?: Vista[] | null; // qué mostrar y en qué orden (null = todo)
  estado: EstadoCatalogo;
  precios: PrecioCatalogo[];
}

export interface CategoriaCatalogo {
  id: number;
  slug: string; // para la dirección: /milanesas-de-soja-rellenas
  nombre: string;
  nota: string | null; // aclaración editable desde Configuración
  preparacion?: string | null;
  conservacion?: string | null;
  variedades: ItemCatalogo[];
}

// Solo lectura y sin login: usa el endpoint público /catalogo, que nunca manda el stock.
// Lo carga una vez y lo comparten la portada, las páginas de categoría y el carrito.
@Injectable({ providedIn: 'root' })
export class CatalogoService {
  private http = inject(HttpClient);

  readonly categorias = signal<CategoriaCatalogo[]>([]);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);
  private cargado = false;

  cargar(forzar = false) {
    if ((this.cargado && !forzar) || this.cargando()) return;
    this.cargando.set(true);
    this.error.set(null);
    this.http.get<CategoriaCatalogo[]>(`${environment.apiUrl}/catalogo`).subscribe({
      next: (c) => {
        this.categorias.set(c);
        this.cargado = true;
        this.cargando.set(false);
      },
      error: (err) => {
        this.error.set(mensajeDeError(err));
        this.cargando.set(false);
      },
    });
  }

  // Disponibles primero, después a encargar, al final las agotadas ("a preguntar").
  ordenar(items: ItemCatalogo[]) {
    const peso: Record<EstadoCatalogo, number> = { disponible: 0, encargue: 1, agotado: 2 };
    return [...items].sort((a, b) => peso[a.estado] - peso[b.estado]);
  }
}

// Dirección de la página de un producto. Con el id también se encuentra, por si falta el slug.
export function enlaceProducto(c: CategoriaCatalogo, it: ItemCatalogo) {
  return ['/', c.slug, it.slug ?? String(it.id)];
}

// "$ 817 por unidad" (o "por porción") cuando trae varias: para comparar docena contra unidad.
export function cadaUna(p: PrecioCatalogo, it: ItemCatalogo) {
  if (p.precio === null || p.unidades <= 1) return null;
  const suelta = it.precios.find((x) => x.unidades === 1)?.presentacion ?? 'unidad';
  return `${pesos(Math.round(p.precio / p.unidades))} por ${suelta}`;
}

// "Por unidad, media docena o docena".
export function seVendePor(c: CategoriaCatalogo) {
  const nombres = c.variedades[0]?.precios.map((p) => p.presentacion) ?? [];
  if (nombres.length === 0) return '';
  const ultimo = nombres[nombres.length - 1];
  return 'Por ' + (nombres.length > 1 ? `${nombres.slice(0, -1).join(', ')} o ${ultimo}` : ultimo);
}

// Precio en pesos para mostrar: "$ 9.800". El espacio es "duro" (\u00a0): nunca se corta ahí.
export function pesos(n: number) {
  return '$\u00a0' + n.toLocaleString('es-AR');
}
