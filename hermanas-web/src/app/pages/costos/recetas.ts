import { CurrencyPipe } from '@angular/common';
import { Component, computed, inject, linkedSignal, signal } from '@angular/core';
import { AvisosService } from '../../services/avisos.service';
import { CostosService } from '../../services/costos.service';
import { StockService } from '../../services/stock.service';
import { Renglon } from './calculo';
import { RecetaEditor } from './receta-editor';

// Solapa 2: qué lleva cada producto. Primero lo que llevan todas las de la categoría
// y después, variedad por variedad, solo lo que cambia.
@Component({
  selector: 'app-recetas',
  imports: [RecetaEditor, CurrencyPipe],
  styleUrl: './costos.scss',
  template: `
    <div class="d-flex flex-wrap gap-2 mb-3" role="group" aria-label="Categoría">
      @for (c of stock.categorias(); track c.id) {
        <button type="button" class="chip" [class.activo]="c.id === categoria()?.id" (click)="elegida.set(c.id)">{{ c.nombre }}</button>
      }
    </div>
    @if (categoria(); as c) {
      @if (c.presentaciones.length > 1) {
        <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
          <span class="dato">Escribir las cantidades para:</span>
          @for (p of c.presentaciones; track p.id) {
            <button type="button" class="chip" [class.activo]="p.id === presentacion()?.id" (click)="tamanio.set(p.id)">1 {{ p.nombre }}</button>
          }
        </div>
      }
      <section class="panel mb-3" style="height: auto">
        <h2 class="h5">Todas llevan</h2>
        <p class="ayuda mb-1">Lo que comparten las de {{ c.nombre }}: la masa, el queso, la bandeja. Se escribe una sola vez.</p>
        @for (unica of [c.id]; track unica) {
          <app-receta-editor [propia]="costos.deCategoria(c.id)" [factor]="factor()" [para]="para()" [guardando]="guardando()"
                             (guardar)="guardar('categoria', c.id, $event)" />
        }
      </section>
      <section class="panel" style="height: auto">
        <h2 class="h5">Lo propio de cada una</h2>
        <p class="ayuda">Abrí una para sumarle lo suyo, o para cambiar cuánto usa de lo que llevan todas.</p>
        @for (v of variedades(); track v.id) {
          <div>
            <button type="button" class="fila w-100 text-start bg-transparent border-start-0 border-end-0 border-bottom-0" style="min-height: 44px"
                    [attr.aria-expanded]="abierta() === v.id" (click)="abierta.set(abierta() === v.id ? null : v.id)">
              <span class="nombre">{{ abierta() === v.id ? '▾' : '▸' }} {{ v.nombre }}</span>
              @if (v.costo.renglones.length === 0) {
                <span class="falta">Sin receta</span>
              } @else if (v.costo.faltaRelleno.length > 0) {
                <span class="falta">Falta cargar: {{ v.costo.faltaRelleno.join(', ').toLowerCase() }}</span>
              } @else if (!v.costo.completo) {
                <span class="falta">Falta un precio</span>
              } @else {
                <span class="num">{{ v.costo.medio * factor() | currency:'ARS':'symbol-narrow':'1.0-0' }}</span>
              }
            </button>
            @if (abierta() === v.id) {
              <div class="ps-md-4 pb-3">
                <app-receta-editor [propia]="costos.deVariedad(v.id)" [base]="costos.deCategoria(c.id)" [sugeridos]="v.sugeridos"
                                   [factor]="factor()" [para]="para()" [guardando]="guardando()" (guardar)="guardar('variedad', v.id, $event)" />
              </div>
            }
          </div>
        }
      </section>
    }
  `,
})
export class Recetas {
  protected costos = inject(CostosService);
  protected stock = inject(StockService);
  private avisos = inject(AvisosService);

  protected elegida = signal<number | null>(null);
  protected categoria = computed(() => {
    const todas = this.stock.categorias();
    return todas.find((c) => c.id === this.elegida()) ?? todas[0];
  });
  // Al cambiar de categoría, vuelven a su valor inicial.
  protected tamanio = linkedSignal<number | undefined, number | null>({ source: () => this.categoria()?.id, computation: () => null });
  protected abierta = linkedSignal<number | undefined, number | null>({ source: () => this.categoria()?.id, computation: () => null });
  protected guardando = signal(false);

  protected presentacion = computed(() => {
    const lista = this.categoria()?.presentaciones ?? [];
    return lista.find((p) => p.id === this.tamanio()) ?? lista[0];
  });
  protected factor = computed(() => this.presentacion()?.unidades ?? 1);
  protected para = computed(() => `1 ${this.presentacion()?.nombre ?? 'unidad'}`);

  protected variedades = computed(() =>
    this.stock.variedades()
      .filter((v) => v.categoriaId === this.categoria()?.id)
      .map((v) => ({ id: v.id, nombre: v.nombre, costo: this.costos.costoDe(v), sugeridos: this.costos.sugeridos(v) })),
  );

  protected guardar(duenio: 'categoria' | 'variedad', id: number, renglones: Renglon[]) {
    this.guardando.set(true);
    this.costos.guardarReceta(duenio, id, renglones).subscribe({
      next: () => {
        this.guardando.set(false);
        this.avisos.exito('Receta guardada.');
      },
      error: (e) => {
        this.guardando.set(false);
        this.avisos.error(e);
      },
    });
  }
}
