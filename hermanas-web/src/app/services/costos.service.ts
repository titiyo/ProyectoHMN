import { computed, inject, Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { map, switchMap, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Variedad } from '../models';
import { calcularCosto, Insumo, recetaCompleta, Renglon } from '../pages/costos/calculo';
import { recetaDe } from '../tienda/dibujos/recetas';
import { StockService } from './stock.service';

// Un renglón guardado: además de la cantidad, de quién es (de una categoría o de una variedad).
export interface RenglonGuardado extends Renglon {
  id: number;
  categoriaId: number | null;
  variedadId: number | null;
}

type Todo = { insumos: Insumo[]; renglones: RenglonGuardado[]; margen: number };

@Injectable({ providedIn: 'root' })
export class CostosService {
  private http = inject(HttpClient);
  private stock = inject(StockService);
  private url = `${environment.apiUrl}/costos`;

  readonly insumos = signal<Insumo[]>([]);
  readonly renglones = signal<RenglonGuardado[]>([]);
  readonly margen = signal(50); // de cada $100, cuántos quiere que le queden
  readonly cargado = signal(false);

  readonly porId = computed(() => new Map(this.insumos().map((i) => [i.id, i])));

  // En cuántas variedades se usa cada insumo.
  readonly usos = computed(() => {
    const usos = new Map<number, number>();
    for (const v of this.stock.variedades()) {
      for (const { renglon: r } of recetaCompleta(this.deCategoria(v.categoriaId), this.deVariedad(v.id))) {
        usos.set(r.insumoId, (usos.get(r.insumoId) ?? 0) + 1);
      }
    }
    return usos;
  });

  // Ingredientes que nombra el menú y todavía no están cargados.
  readonly faltanDelMenu = computed(() => {
    const hay = new Set(this.insumos().map((i) => clave(i.nombre)));
    const nombres = new Set(this.stock.variedades().flatMap((v) => this.sugeridos(v)));
    return [...nombres].filter((n) => !hay.has(clave(n))).sort((a, b) => a.localeCompare(b));
  });

  deCategoria(id: number) {
    return this.renglones().filter((r) => r.categoriaId === id);
  }

  deVariedad(id: number) {
    return this.renglones().filter((r) => r.variedadId === id);
  }

  // Si a "Calabaza" todavía no le cargaron nada propio y ningún ingrediente se llama calabaza,
  // la cuenta no está completa: parecería la más barata solo porque le falta el relleno.
  costoDe(v: Variedad, aumentos: Record<number, number> = {}) {
    const propia = this.deVariedad(v.id);
    const costo = calcularCosto(this.deCategoria(v.categoriaId), propia, this.porId(), aumentos);
    const faltaRelleno =
      propia.length === 0 && costo.renglones.length > 0
        ? (this.recetaDelNombre(v)?.relleno ?? []).map((i) => i.nombre).filter((n) => !costo.renglones.some((r) => nombra(r.insumo.nombre, n)))
        : [];
    return { ...costo, faltaRelleno, completo: costo.completo && faltaRelleno.length === 0 };
  }

  private recetaDelNombre(v: Variedad) {
    const categoria = this.stock.categorias().find((c) => c.id === v.categoriaId);
    return categoria ? recetaDe(categoria.nombre, categoria.nota, v.nombre) : null;
  }

  // Lo que dice el nombre: "Calabaza y roquefort" → Soja, Calabaza, Roquefort.
  sugeridos(v: Variedad): string[] {
    const receta = this.recetaDelNombre(v);
    return receta ? [...(receta.masa ? [receta.masa] : []), ...receta.relleno].map((i) => i.nombre) : [];
  }

  buscar(nombre: string) {
    return this.insumos().find((i) => clave(i.nombre) === clave(nombre));
  }

  cargar() {
    return this.http.get<Todo>(this.url).pipe(
      tap((t) => {
        this.insumos.set(t.insumos);
        this.renglones.set(t.renglones);
        this.margen.set(t.margen);
        this.cargado.set(true);
      }),
    );
  }

  crearInsumos(insumos: Partial<Insumo>[]) {
    return this.http
      .post<Insumo[]>(`${this.url}/insumos`, { insumos })
      .pipe(tap((n) => this.insumos.update((l) => [...l, ...n].sort((a, b) => a.nombre.localeCompare(b.nombre)))));
  }

  editarInsumo(id: number, datos: Partial<Insumo>) {
    return this.http
      .patch<Insumo>(`${this.url}/insumos/${id}`, datos)
      .pipe(tap((n) => this.insumos.update((l) => l.map((i) => (i.id === id ? n : i)))));
  }

  borrarInsumo(id: number) {
    return this.http
      .delete(`${this.url}/insumos/${id}`)
      .pipe(tap(() => this.insumos.update((l) => l.filter((i) => i.id !== id))));
  }

  guardarReceta(duenio: 'categoria' | 'variedad', id: number, renglones: Renglon[]) {
    return this.http
      .put(`${this.url}/recetas/${duenio}/${id}`, { renglones })
      .pipe(switchMap(() => this.cargar()), map(() => undefined));
  }

  guardarMargen(margen: number) {
    return this.http.put(`${this.url}/margen`, { margen }).pipe(tap(() => this.margen.set(margen)));
  }
}

// "Brócoli" y "brocoli " son el mismo.
const clave = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();

// ¿"Queso cremoso" sirve como "Queso"?
export const nombra = (insumo: string, ingrediente: string) => clave(insumo).includes(clave(ingrediente));
