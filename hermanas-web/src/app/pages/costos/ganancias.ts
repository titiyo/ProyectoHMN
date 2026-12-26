import { CurrencyPipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { precioEfectivo, Venta } from '../../models';
import { AvisosService, avisarSiNo401 } from '../../services/avisos.service';
import { CostosService } from '../../services/costos.service';
import { StockService } from '../../services/stock.service';
import { hoy, VentasService } from '../../services/ventas.service';
import { margen, precioSugerido } from './calculo';
import { cantidad } from './formato';

// Solapa 3: cuánto queda por producto, precio sugerido, simulador y lo que dejaron las ventas.
@Component({
  selector: 'app-ganancias',
  imports: [FormsModule, CurrencyPipe, DecimalPipe],
  templateUrl: './ganancias.html',
  styleUrl: './costos.scss',
})
export class Ganancias implements OnInit {
  protected costos = inject(CostosService);
  private stock = inject(StockService);
  private ventasService = inject(VentasService);
  private avisos = inject(AvisosService);

  protected cantidad = cantidad;
  protected abierta = signal<number | null>(null);
  protected elegidas = signal<Record<number, number>>({}); // categoría → presentación que se mira

  // "¿Y si sube...?"
  protected subeId = signal<number | null>(null);
  protected subePorc = signal<number | null>(20);
  private aumentos = computed<Record<number, number>>(() => {
    const id = this.subeId();
    return id === null ? {} : { [id]: Math.max(this.subePorc() ?? 0, -100) };
  });
  protected simulando = computed(() => this.subeId() !== null && !!this.subePorc());

  protected grupos = computed(() =>
    this.stock.porCategoria()
      .filter((g) => g.variedades.length > 0 && g.categoria.presentaciones.length > 0)
      .map(({ categoria, variedades }) => {
        const pres = categoria.presentaciones.find((p) => p.id === this.elegidas()[categoria.id]) ?? categoria.presentaciones[0];
        const filas = variedades.map((v) => {
          const costo = this.costos.costoDe(v, this.aumentos());
          const precio = precioEfectivo(v, pres);
          const cuesta = costo.medio * pres.unidades;
          const listo = costo.completo && precio !== null;
          return {
            id: v.id, nombre: v.nombre, costo, precio, cuesta, unidades: pres.unidades,
            gana: listo ? precio! - cuesta : null,
            margen: listo ? margen(precio!, cuesta) : null,
            sugerido: costo.completo ? precioSugerido(cuesta, this.costos.margen()) : null,
          };
        });
        return { categoria, pres, filas };
      }),
  );

  protected resumen = computed(() => {
    const todas = this.grupos().flatMap((g) => g.filas);
    const listas = todas.filter((f) => f.margen !== null).sort((a, b) => b.margen! - a.margen!);
    return {
      total: todas.length,
      listas: listas.length,
      promedio: listas.length ? listas.reduce((s, f) => s + f.margen!, 0) / listas.length : 0,
      mejor: listas[0],
      peor: listas.at(-1),
      perdiendo: listas.filter((f) => f.margen! < 0).length,
      bajas: listas.filter((f) => f.margen! < this.costos.margen()).length,
    };
  });

  // ---- Ventas del período, con los costos de hoy ----
  protected dias = signal(30);
  private ventas = signal<Venta[]>([]);
  protected periodo = computed(() => {
    const porId = new Map(this.stock.variedades().map((v) => [v.id, v]));
    const productos = new Map<number, { nombre: string; vendido: number; costo: number }>();
    let afuera = 0; // vendido de productos sin receta completa
    for (const d of this.ventas().flatMap((v) => v.detalles)) {
      const v = porId.get(d.variedadId);
      const costo = v && this.costos.costoDe(v);
      if (!costo?.completo) {
        afuera += d.subtotal;
        continue;
      }
      const p = productos.get(d.variedadId) ?? { nombre: `${v!.nombre} (${v!.categoria.nombre})`, vendido: 0, costo: 0 };
      p.vendido += d.subtotal;
      p.costo += costo.medio * d.cantidad; // "cantidad" ya viene en unidades sueltas
      productos.set(d.variedadId, p);
    }
    const lista = [...productos.values()].map((p) => ({ ...p, queda: p.vendido - p.costo })).sort((a, b) => b.queda - a.queda);
    const suma = (c: 'vendido' | 'costo' | 'queda') => lista.reduce((s, p) => s + p[c], 0);
    return { afuera, vendido: suma('vendido'), costo: suma('costo'), queda: suma('queda'), mejores: lista.slice(0, 5) };
  });

  ngOnInit() {
    this.verDias(30);
  }

  protected verDias(dias: number) {
    this.dias.set(dias);
    const desde = new Date();
    desde.setDate(desde.getDate() - dias + 1); // contando hoy
    this.ventasService.listar(hoy(desde), hoy()).subscribe({
      // Si mientras tanto se eligió otro período, esta respuesta ya no sirve.
      next: (v) => { if (this.dias() === dias) this.ventas.set(v); },
      error: avisarSiNo401(this.avisos),
    });
  }

  protected elegir(categoriaId: number, presentacionId: number) {
    this.elegidas.update((e) => ({ ...e, [categoriaId]: presentacionId }));
  }

  protected guardarMargen(campo: HTMLInputElement) {
    const n = campo.valueAsNumber;
    if (!Number.isInteger(n) || n < 0 || n > 95) {
      campo.value = String(this.costos.margen());
      return this.avisos.problema('Poné un número entero entre 0 y 95.');
    }
    this.costos.guardarMargen(n).subscribe({ error: (e) => this.avisos.error(e) });
  }
}
