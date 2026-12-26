import { Component, inject, OnInit, signal } from '@angular/core';
import { CostosService } from '../../services/costos.service';
import { AvisosService, avisarSiNo401 } from '../../services/avisos.service';
import { Ganancias } from './ganancias';
import { Insumos } from './insumos';
import { Recetas } from './recetas';

type Solapa = 'precios' | 'recetas' | 'ganancias';

// Costos: cuánto cuesta hacer cada producto y cuánto queda al venderlo.
// Las solapas se esconden con [hidden] en vez de @if: así no se pierde lo escrito sin guardar.
@Component({
  selector: 'app-costos',
  imports: [Insumos, Recetas, Ganancias],
  styleUrl: './costos.scss',
  template: `
    <h1 class="h3">Costos y ganancias</h1>
    <p class="ayuda mb-0">Cargás a cuánto comprás y cuánto lleva cada producto. El costo y la ganancia se calculan solos.</p>
    @if (costos.cargado()) {
      <div class="solapas" role="group" aria-label="Secciones de costos">
        @for (s of solapas; track s.id) {
          <button type="button" class="chip" [class.activo]="solapa() === s.id" [attr.aria-pressed]="solapa() === s.id" (click)="solapa.set(s.id)">{{ s.texto }}</button>
        }
      </div>
      <app-insumos [hidden]="solapa() !== 'precios'" />
      <app-recetas [hidden]="solapa() !== 'recetas'" />
      <app-ganancias [hidden]="solapa() !== 'ganancias'" />
    } @else {
      <p class="text-muted mt-3">Cargando…</p>
    }
  `,
  styles: `[hidden] { display: none !important; }`,
})
export class Costos implements OnInit {
  protected costos = inject(CostosService);
  private avisos = inject(AvisosService);

  protected solapas: { id: Solapa; texto: string }[] = [
    { id: 'precios', texto: '1. Precios de compra' },
    { id: 'recetas', texto: '2. Recetas' },
    { id: 'ganancias', texto: '3. Ganancias' },
  ];
  protected solapa = signal<Solapa>('precios');

  ngOnInit() {
    this.costos.cargar().subscribe({
      // Con recetas ya cargadas, lo que se viene a mirar son las ganancias.
      next: (t) => this.solapa.set(t.renglones.length > 0 ? 'ganancias' : 'precios'),
      error: avisarSiNo401(this.avisos),
    });
  }
}
