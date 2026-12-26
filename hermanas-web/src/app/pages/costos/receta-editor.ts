import { CurrencyPipe, NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, input, linkedSignal, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AvisosService } from '../../services/avisos.service';
import { CostosService, nombra } from '../../services/costos.service';
import { calcularCosto, Insumo, Renglon } from './calculo';
import { cantidad, corta, redondear } from './formato';

let contador = 0;

interface Fila { insumoId: number; desde: number | null; hasta: number | null }

// Edita una receta: la de una categoría ("todas llevan") o los cambios de una variedad.
// Las cantidades se guardan por unidad; "factor" deja escribirlas por docena o por tarta entera.
@Component({
  selector: 'app-receta-editor',
  imports: [FormsModule, CurrencyPipe, NgTemplateOutlet],
  templateUrl: './receta-editor.html',
  styleUrl: './costos.scss',
})
export class RecetaEditor {
  protected costos = inject(CostosService);
  private avisos = inject(AvisosService);

  readonly propia = input.required<Renglon[]>(); // lo guardado de esta categoría o variedad
  readonly base = input<Renglon[]>([]); // lo que llevan todas (solo al editar una variedad)
  readonly sugeridos = input<string[]>([]);
  readonly factor = input(1);
  readonly para = input('1 unidad');
  readonly guardando = input(false);
  readonly guardar = output<Renglon[]>();

  // Se compara como texto: así, si se guarda OTRA receta y llega la lista de nuevo con los
  // mismos datos, este borrador no se pierde.
  private guardada = computed(() => JSON.stringify(this.propia().map(({ insumoId, desde, hasta }) => ({ insumoId, desde, hasta }))));
  protected filas = linkedSignal<string, Fila[]>({ source: this.guardada, computation: (t) => JSON.parse(t) });
  protected cambio = computed(() => JSON.stringify(this.filas()) !== this.guardada());
  protected texto = signal(''); // lo que se escribe en "sumar ingrediente"

  // Los de "todas llevan", con el cambio de esta variedad si lo tiene.
  protected deTodas = computed(() =>
    this.base().map((r) => ({ base: r, insumo: this.insumo(r.insumoId), fila: this.filas().find((f) => f.insumoId === r.insumoId) })),
  );
  protected propias = computed(() =>
    this.filas()
      .filter((f) => !this.base().some((b) => b.insumoId === f.insumoId))
      .map((fila) => ({ fila, insumo: this.insumo(fila.insumoId) })),
  );

  protected costo = computed(() =>
    calcularCosto(this.base(), this.filas().map((f) => ({ ...f, desde: f.desde ?? 0 })), this.costos.porId()),
  );
  protected faltan = computed(() => this.costo().sinPrecio.map((i) => i.nombre).join(', '));

  // Ideas para sumar, sacando lo que ya está en la receta.
  protected ideas = computed(() => this.sugeridos().filter((n) => !this.costos.insumos().some((i) => nombra(i.nombre, n) && this.tiene(i.id))));
  protected paraSumar = computed(() => this.costos.insumos().filter((i) => !this.tiene(i.id)));

  protected corta = corta;
  protected lista = `insumos-${++contador}`; // id propio: puede haber dos editores abiertos

  private insumo(id: number): Insumo | undefined {
    return this.costos.porId().get(id);
  }

  private tiene(id: number | undefined) {
    return this.filas().some((f) => f.insumoId === id) || this.base().some((b) => b.insumoId === id);
  }

  protected cuanto(i: Insumo | undefined, r: Renglon) {
    const f = this.factor();
    return i ? cantidad(i.medida, redondear(r.desde * f), r.hasta === null ? null : redondear(r.hasta * f)) : '';
  }

  protected mostrar(n: number | null) {
    return n === null ? null : redondear(n * this.factor());
  }

  // Precio del renglón, para ver al lado de cada ingrediente.
  protected pesos(id: number) {
    return (this.costo().renglones.find((r) => r.insumo.id === id)?.medio ?? 0) * this.factor();
  }

  protected escribir(id: number, campo: 'desde' | 'hasta', valor: number | null) {
    const guardado = valor === null ? null : valor / this.factor();
    this.filas.update((l) => l.map((f) => (f.insumoId === id ? { ...f, [campo]: guardado } : f)));
  }

  protected cambiar(r: Renglon) {
    this.filas.update((l) => [...l, { insumoId: r.insumoId, desde: r.desde, hasta: r.hasta }]);
  }

  protected noLleva(id: number) {
    this.filas.update((l) => [...l.filter((f) => f.insumoId !== id), { insumoId: id, desde: 0, hasta: null }]);
  }

  protected quitar(id: number) {
    this.filas.update((l) => l.filter((f) => f.insumoId !== id));
  }

  // Si el ingrediente no existe, lo crea (sin precio) y lo suma.
  protected sumar(nombre: string) {
    if (!nombre.trim()) return;
    const existente = this.costos.buscar(nombre);
    if (existente) {
      if (this.tiene(existente.id)) this.avisos.problema(`"${existente.nombre}" ya está en la receta.`);
      else this.poner(existente);
      return;
    }
    const nuevo = nombre.trim() === 'Huevo' ? { nombre: 'Huevo', medida: 'u' as const, compra: 12 } : { nombre: nombre.trim() };
    this.costos.crearInsumos([nuevo]).subscribe({
      next: ([i]) => {
        this.poner(i);
        this.avisos.exito(`"${i.nombre}" es nuevo: acordate de ponerle el precio en "Precios de compra".`);
      },
      error: (e) => this.avisos.error(e),
    });
  }

  private poner(i: Insumo) {
    this.filas.update((l) => [...l, { insumoId: i.id, desde: null, hasta: null }]);
    this.texto.set('');
  }

  protected descartar() {
    this.filas.set(JSON.parse(this.guardada()));
  }

  protected enviar() {
    for (const f of this.filas()) {
      const nombre = this.insumo(f.insumoId)?.nombre;
      const enTodas = this.base().some((b) => b.insumoId === f.insumoId);
      // Solo tiene sentido 0 para sacar algo que llevan todas.
      if (f.desde === null || f.desde < 0 || (f.desde === 0 && !enTodas)) {
        return this.avisos.problema(`Falta cuánto lleva de ${nombre}.`);
      }
      if (f.hasta !== null && f.hasta < f.desde) {
        return this.avisos.problema(`${nombre}: el segundo número tiene que ser el más grande.`);
      }
    }
    this.guardar.emit(this.filas() as Renglon[]);
  }
}
