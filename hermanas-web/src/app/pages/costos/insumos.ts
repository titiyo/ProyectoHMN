import { CurrencyPipe, NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { catchError, EMPTY, from, mergeMap, tap } from 'rxjs';
import { AvisosService } from '../../services/avisos.service';
import { CostosService } from '../../services/costos.service';
import { costoPorMedida, Insumo, Medida, UNIDADES } from './calculo';
import { redondear } from './formato';

interface Borrador {
  nombre: string;
  cantidad: number | null; // en la unidad elegida: 1 (kg)
  unidad: string; // "g:1000" = medida y cuántas medidas chicas vale
  precio: number | null;
  desperdicio: number | null;
}

const VACIO: Borrador = { nombre: '', cantidad: 1, unidad: 'g:1000', precio: null, desperdicio: 0 };

// Solapa 1: a cuánto se compra cada cosa.
@Component({
  selector: 'app-insumos',
  imports: [FormsModule, CurrencyPipe, NgTemplateOutlet],
  templateUrl: './insumos.html',
  styleUrl: './costos.scss',
})
export class Insumos {
  protected costos = inject(CostosService);
  private avisos = inject(AvisosService);

  protected unidades = (Object.keys(UNIDADES) as Medida[]).flatMap((m) =>
    UNIDADES[m].map((u) => ({ id: `${m}:${u.vale}`, nombre: u.nombre })),
  );
  protected nuevo = signal<Borrador>({ ...VACIO });
  protected borradores = signal<Record<number, Borrador>>({}); // solo las filas tocadas
  protected guardando = signal(false);
  protected cambiados = computed(() => Object.keys(this.borradores()).length);

  protected ver(i: Insumo): Borrador {
    return this.borradores()[i.id] ?? aBorrador(i);
  }

  // i = null → es la fila de "agregar".
  protected cambiar(i: Insumo | null, cambio: Partial<Borrador>) {
    if (!i) return this.nuevo.update((n) => ({ ...n, ...cambio }));
    const nuevo = { ...this.ver(i), ...cambio };
    this.borradores.update((b) => {
      const { [i.id]: _, ...resto } = b;
      // Si volvió a quedar como estaba, deja de contar como cambio.
      return JSON.stringify(nuevo) === JSON.stringify(aBorrador(i)) ? resto : { ...b, [i.id]: nuevo };
    });
  }

  protected usos(i: Insumo) {
    const n = this.costos.usos().get(i.id) ?? 0;
    return n === 0 ? 'sin usar en recetas' : n === 1 ? 'en 1 producto' : `en ${n} productos`;
  }

  // "100 g: $ 800" — en una cantidad fácil de imaginar según cómo se mide.
  protected ejemplo(b: Borrador): { texto: string; pesos: number } | null {
    const d = aDatos(b);
    if (!d || d.precio === null) return null;
    const cada = costoPorMedida({ id: 0, ...d });
    if (cada === null) return null;
    const cuanto = { g: 100, ml: 100, u: 1, min: 10 }[d.medida];
    const texto = { g: '100 g', ml: '100 ml', u: 'cada una', min: '10 minutos' }[d.medida];
    return { texto, pesos: cada * cuanto };
  }

  protected agregar() {
    const datos = aDatos(this.nuevo());
    if (!datos) return this.avisos.problema(ERROR_DATOS);
    this.costos.crearInsumos([datos]).subscribe({
      next: () => {
        this.avisos.exito(`"${datos.nombre}" agregado.`);
        this.nuevo.set({ ...VACIO });
      },
      error: (e) => this.avisos.error(e),
    });
  }

  // El huevo se cuenta; el resto arranca por kilo. Los dos se pueden cambiar.
  protected traerDelMenu() {
    const lista = this.costos.faltanDelMenu().map((nombre) =>
      nombre === 'Huevo' ? { nombre, medida: 'u' as const, compra: 12 } : { nombre },
    );
    this.costos.crearInsumos(lista).subscribe({
      next: (n) => this.avisos.exito(`Se agregaron ${n.length}. Ahora poneles el precio.`),
      error: (e) => this.avisos.error(e),
    });
  }

  // Guarda todas las filas tocadas. Las que fallan quedan como estaban, para corregirlas.
  protected guardar() {
    const lista = Object.entries(this.borradores()).map(([id, b]) => ({ id: Number(id), datos: aDatos(b) }));
    if (lista.some((x) => !x.datos)) return this.avisos.problema(ERROR_DATOS);
    let bien = 0;
    this.guardando.set(true);
    from(lista)
      .pipe(
        mergeMap(
          ({ id, datos }) =>
            this.costos.editarInsumo(id, datos!).pipe(
              tap(() => {
                bien++;
                this.borradores.update(({ [id]: _, ...resto }) => resto);
              }),
              catchError((e) => {
                this.avisos.error(e);
                return EMPTY;
              }),
            ),
          4, // de a 4 pedidos por vez
        ),
      )
      .subscribe({
        complete: () => {
          this.guardando.set(false);
          if (bien > 0) this.avisos.exito(bien === 1 ? 'Precio guardado.' : `${bien} precios guardados.`);
        },
      });
  }

  protected borrar(i: Insumo) {
    if (!confirm(`¿Eliminar "${i.nombre}"?`)) return;
    this.costos.borrarInsumo(i.id).subscribe({
      next: () => {
        this.borradores.update(({ [i.id]: _, ...resto }) => resto);
        this.avisos.exito(`"${i.nombre}" eliminado.`);
      },
      error: (e) => this.avisos.error(e),
    });
  }
}

const ERROR_DATOS = 'Revisá los datos: falta el nombre o la cantidad, o el precio no es un número entero mayor a 0.';

// Muestra la unidad grande cuando la cantidad llega: 1000 g → 1 kg; 500 g → 500 g.
function aBorrador(i: Insumo): Borrador {
  const u = UNIDADES[i.medida].find((x) => i.compra >= x.vale) ?? UNIDADES[i.medida].at(-1)!;
  return {
    nombre: i.nombre,
    cantidad: redondear(i.compra / u.vale),
    unidad: `${i.medida}:${u.vale}`,
    precio: i.precio,
    desperdicio: i.desperdicio,
  };
}

// null = hay algo mal cargado.
function aDatos(b: Borrador): Omit<Insumo, 'id'> | null {
  const [medida, vale] = b.unidad.split(':');
  const desperdicio = b.desperdicio ?? 0;
  if (!b.nombre.trim() || !b.cantidad || b.cantidad <= 0) return null;
  if (b.precio !== null && (!Number.isInteger(b.precio) || b.precio <= 0)) return null;
  if (!Number.isInteger(desperdicio) || desperdicio < 0 || desperdicio > 95) return null;
  return {
    nombre: b.nombre.trim(),
    medida: medida as Medida,
    compra: redondear(b.cantidad * Number(vale)),
    precio: b.precio,
    desperdicio,
  };
}
