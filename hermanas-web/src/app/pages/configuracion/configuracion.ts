import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { StockService } from '../../services/stock.service';
import { AvisosService } from '../../services/avisos.service';
import { Categoria, Presentacion, Variedad, Vista } from '../../models';
import { NOMBRE_VISTA, vistasDe, vistasPosibles } from '../../tienda/vistas';

// "hereda" = usa lo de la categoría (porEncargue null en la base).
type ModoVenta = 'hereda' | 'stock' | 'encargue';

interface BorradorCategoria { nombre: string; porEncargue: boolean; nota: string; preparacion: string; conservacion: string }
interface BorradorPresentacion { nombre: string; unidades: number; precio: number | null }
interface BorradorVariedad {
  nombre: string;
  categoriaId: number;
  modo: ModoVenta;
  visible: boolean;
  descripcion: string;
  ingredientes: string;
  precios: Record<number, number | null>; // presentacionId → precio propio (null = el de la categoría)
}

// Configuración: una tarjeta por categoría con sus presentaciones y variedades.
// Cada fila se edita sobre un "borrador" (una copia): lo que se tipea no toca la lista
// real hasta apretar Guardar, y si la API devuelve error la lista sigue como estaba.
@Component({
  selector: 'app-configuracion',
  imports: [FormsModule],
  templateUrl: './configuracion.html',
  styleUrl: './configuracion.scss',
})
export class Configuracion {
  private stock = inject(StockService);
  private avisos = inject(AvisosService);

  protected categorias = this.stock.categorias;
  protected grupos = this.stock.porCategoria;

  private bCat: Record<number, BorradorCategoria> = {};
  private bPres: Record<number, BorradorPresentacion> = {};
  private bVar: Record<number, BorradorVariedad> = {};
  // Filas de "agregar" de cada categoría.
  private nPres: Record<number, BorradorPresentacion> = {};
  private nVar: Record<number, { nombre: string; stock: number }> = {};

  protected nuevaCategoria = this.categoriaVacia();
  protected subiendo = signal<number | null>(null); // id de la variedad cuya foto se está subiendo

  // ---- Borradores: ??= crea la copia la primera vez y después devuelve la misma ----

  borradorCat(c: Categoria) {
    return (this.bCat[c.id] ??= {
      nombre: c.nombre,
      porEncargue: c.porEncargue,
      nota: c.nota ?? '',
      preparacion: c.preparacion ?? '',
      conservacion: c.conservacion ?? '',
    });
  }

  borradorPres(p: Presentacion) {
    return (this.bPres[p.id] ??= { nombre: p.nombre, unidades: p.unidades, precio: p.precio });
  }

  borradorVar(v: Variedad) {
    return (this.bVar[v.id] ??= {
      nombre: v.nombre,
      categoriaId: v.categoriaId,
      modo: v.porEncargue === null ? 'hereda' : v.porEncargue ? 'encargue' : 'stock',
      visible: v.visible,
      descripcion: v.descripcion ?? '',
      ingredientes: v.ingredientes ?? '',
      precios: Object.fromEntries(v.precios.map((p) => [p.presentacionId, p.precio])),
    });
  }

  nuevaPres(categoriaId: number) {
    return (this.nPres[categoriaId] ??= { nombre: '', unidades: 1, precio: null });
  }

  nuevaVar(categoriaId: number) {
    return (this.nVar[categoriaId] ??= { nombre: '', stock: 0 });
  }

  // ---- Categorías ----

  guardarCategoria(c: Categoria) {
    const b = this.borradorCat(c);
    this.stock.editarCategoria(c.id, {
        nombre: b.nombre,
        porEncargue: b.porEncargue,
        nota: b.nota || null,
        preparacion: b.preparacion || null,
        conservacion: b.conservacion || null,
      })
      .subscribe(this.alTerminar(`Categoría "${b.nombre}" guardada.`, () => delete this.bCat[c.id]));
  }

  eliminarCategoria(c: Categoria) {
    if (!confirm(`¿Eliminar la categoría "${c.nombre}"?`)) return;
    this.stock.eliminarCategoria(c.id).subscribe(this.alTerminar('Categoría eliminada.'));
  }

  // Una categoría sin presentaciones no se puede vender: se crea junto con la primera,
  // en un solo pedido (el backend guarda las dos cosas en una transacción).
  crearCategoria() {
    const n = this.nuevaCategoria;
    this.stock
      .crearCategoria({
        nombre: n.nombre,
        porEncargue: n.porEncargue,
        nota: n.nota || null,
        presentaciones: [{ nombre: n.presentacion, unidades: n.unidades, precio: null }],
      })
      .subscribe(this.alTerminar(`Categoría "${n.nombre}" creada.`, () => (this.nuevaCategoria = this.categoriaVacia())));
  }

  // ---- Presentaciones ----

  guardarPresentacion(p: Presentacion) {
    this.stock.editarPresentacion(p.id, this.borradorPres(p))
      .subscribe(this.alTerminar(`Presentación guardada.`, () => delete this.bPres[p.id]));
  }

  eliminarPresentacion(p: Presentacion) {
    if (!confirm(`¿Eliminar la presentación "${p.nombre}"?`)) return;
    this.stock.eliminarPresentacion(p.id).subscribe(this.alTerminar('Presentación eliminada.'));
  }

  crearPresentacion(c: Categoria) {
    const n = this.nuevaPres(c.id);
    this.stock.crearPresentacion({ ...n, categoriaId: c.id, orden: c.presentaciones.length })
      .subscribe(this.alTerminar(`Presentación "${n.nombre}" agregada.`, () => delete this.nPres[c.id]));
  }

  // ---- Variedades ----

  guardarVariedad(v: Variedad) {
    const b = this.borradorVar(v);
    const cambiaCategoria = b.categoriaId !== v.categoriaId;
    this.stock
      .editarVariedad(v.id, {
        nombre: b.nombre,
        categoriaId: b.categoriaId,
        porEncargue: b.modo === 'hereda' ? null : b.modo === 'encargue',
        visible: b.visible,
        descripcion: b.descripcion || null,
        ingredientes: b.ingredientes || null,
        // Si se muda de categoría, sus precios propios no aplican (el back los borra).
        // Si no, mando uno por presentación: vacío = null = usar el de la categoría.
        ...(cambiaCategoria
          ? {}
          : {
              precios: this.stock.presentacionesDe(v.categoriaId).map((p) => ({
                presentacionId: p.id,
                precio: b.precios[p.id] ?? null,
              })),
            }),
      } as Partial<Variedad>)
      .subscribe(this.alTerminar(`"${b.nombre}" guardada.`, () => delete this.bVar[v.id]));
  }

  // Qué variedad tiene abierta la fila con los textos de su página.
  protected editandoTextos = signal<number | null>(null);

  protected alternarTextos(v: Variedad) {
    this.editandoTextos.set(this.editandoTextos() === v.id ? null : v.id);
  }

  protected faltanTextos(v: Variedad) {
    return !v.descripcion || !v.ingredientes;
  }

  // ---- Fotos ----

  subirFoto(v: Variedad, evento: Event) {
    const input = evento.target as HTMLInputElement;
    const archivo = input.files?.[0];
    input.value = ''; // permite volver a elegir el mismo archivo
    if (!archivo) return;
    // El back igual lo frena; acá se avisa antes de gastar tiempo subiendo.
    if (archivo.size > 5 * 1024 * 1024) {
      this.avisos.error(
        new HttpErrorResponse({ status: 400, error: { message: 'La foto no puede pesar más de 5 MB.' } }),
      );
      return;
    }
    this.subiendo.set(v.id);
    this.stock.subirFoto(v.id, archivo).subscribe({
      next: () => {
        this.subiendo.set(null);
        this.avisos.exito(`Foto de "${v.nombre}" guardada.`);
      },
      error: (err) => {
        this.subiendo.set(null);
        this.avisos.error(err);
      },
    });
  }

  quitarFoto(v: Variedad) {
    if (!confirm(`¿Quitar la foto de "${v.nombre}"?`)) return;
    this.stock.quitarFoto(v.id).subscribe(this.alTerminar(`Se quitó la foto de "${v.nombre}".`));
  }

  // ---- Imágenes en la tienda (se guardan al tocarlas, como la foto) ----

  protected nombreVista = NOMBRE_VISTA;
  protected puestas = vistasDe;
  protected guardandoVistas = signal<number | null>(null);

  // Primero las que se muestran, en su orden; al final las apagadas.
  protected opcionesVista(v: Variedad, c: Categoria) {
    const puestas = vistasDe(v, c);
    const apagadas = vistasPosibles(v, c).filter((x) => !puestas.includes(x));
    return [
      ...puestas.map((vista) => ({ vista, puesta: true })),
      ...apagadas.map((vista) => ({ vista, puesta: false })),
    ];
  }

  protected alternarVista(v: Variedad, c: Categoria, vista: Vista) {
    const puestas = vistasDe(v, c);
    this.guardarVistas(v, puestas.includes(vista) ? puestas.filter((x) => x !== vista) : [...puestas, vista]);
  }

  protected adelantarVista(v: Variedad, c: Categoria, vista: Vista) {
    const orden = [...vistasDe(v, c)];
    const i = orden.indexOf(vista);
    [orden[i - 1], orden[i]] = [orden[i], orden[i - 1]];
    this.guardarVistas(v, orden);
  }

  private guardarVistas(v: Variedad, vistas: Vista[]) {
    this.guardandoVistas.set(v.id);
    this.stock.editarVariedad(v.id, { vistas }).subscribe({
      next: () => {
        this.guardandoVistas.set(null);
        this.avisos.exito(`"${v.nombre}" en la tienda: ${vistas.map((x) => NOMBRE_VISTA[x]).join(', ')}.`);
      },
      error: (err) => {
        this.guardandoVistas.set(null);
        this.avisos.error(err);
      },
    });
  }

  // Si ya tiene ventas o encargues la API responde 409 con el consejo de ocultarla.
  eliminarVariedad(v: Variedad) {
    if (!confirm(`¿Eliminar "${v.nombre}"?`)) return;
    this.stock.eliminarVariedad(v.id).subscribe(this.alTerminar('Variedad eliminada.'));
  }

  crearVariedad(c: Categoria) {
    const n = this.nuevaVar(c.id);
    this.stock.crearVariedad({ nombre: n.nombre, categoriaId: c.id, stock: n.stock || 0 })
      .subscribe(this.alTerminar(`"${n.nombre}" agregada.`, () => delete this.nVar[c.id]));
  }

  // Lo mismo para todos los guardados: aviso de éxito + limpiar borrador, o aviso de error.
  private alTerminar(mensaje: string, limpiar?: () => void) {
    return {
      next: () => {
        limpiar?.();
        this.avisos.exito(mensaje);
      },
      error: (err: unknown) => this.avisos.error(err),
    };
  }

  private categoriaVacia() {
    return { nombre: '', porEncargue: false, nota: '', presentacion: 'unidad', unidades: 1 };
  }
}
