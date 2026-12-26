import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, In, Repository } from 'typeorm';
import { Ajuste } from '../pedidos-web/entities/ajuste.entity';
import { Categoria } from '../categorias/entities/categoria.entity';
import { Variedad } from '../variedades/entities/variedad.entity';
import { MAX_INT, normalizar } from '../common/validaciones';
import { Insumo } from './entities/insumo.entity';
import { RenglonReceta } from './entities/renglon-receta.entity';

export type DatosInsumo = Partial<Omit<Insumo, 'id'>>;
export type DatosRenglon = Pick<RenglonReceta, 'insumoId' | 'desde' | 'hasta'>;
export type DuenioReceta = 'categoria' | 'variedad';

const CLAVE_MARGEN = 'margenDeseado';
const MARGEN_INICIAL = 50;

// Guarda precios de compra y recetas. Las cuentas (costo, ganancia) las hace el panel:
// así cambian mientras se escribe, sin ir y volver al servidor.
@Injectable()
export class CostosService {
  constructor(
    @InjectRepository(Insumo) private readonly insumos: Repository<Insumo>,
    @InjectRepository(RenglonReceta) private readonly renglones: Repository<RenglonReceta>,
    private readonly dataSource: DataSource,
  ) {}

  async todo() {
    const [insumos, renglones, margen] = await Promise.all([
      this.insumos.find({ order: { nombre: 'ASC' } }),
      this.renglones.find({ order: { id: 'ASC' } }),
      this.dataSource.getRepository(Ajuste).findOneBy({ clave: CLAVE_MARGEN }),
    ]);
    return { insumos, renglones, margen: margen ? Number(margen.valor) : MARGEN_INICIAL };
  }

  private async buscar(id: number) {
    const insumo = id > MAX_INT ? null : await this.insumos.findOneBy({ id });
    if (!insumo) throw new NotFoundException(`El ingrediente con ID ${id} no existe.`);
    return insumo;
  }

  private async verificarNombreLibre(nombre: string, idActual?: number) {
    const repetido = (await this.insumos.find()).find(
      (i) => normalizar(i.nombre) === normalizar(nombre) && i.id !== idActual,
    );
    if (repetido) throw new ConflictException(`Ya está cargado "${repetido.nombre}".`);
  }

  // Alta de varios juntos ("traer los del menú"). Los que ya están se saltean.
  async crearInsumos(lista: DatosInsumo[]) {
    const usados = new Set((await this.insumos.find()).map((i) => normalizar(i.nombre)));
    const nuevos = lista.filter((d) => {
      const clave = normalizar(d.nombre!);
      return !usados.has(clave) && usados.add(clave);
    });
    if (lista.length === 1 && nuevos.length === 0) await this.verificarNombreLibre(lista[0].nombre!);
    return this.insumos.save(nuevos.map((d) => this.insumos.create(d)));
  }

  async editarInsumo(id: number, datos: DatosInsumo) {
    const actual = await this.buscar(id);
    if (datos.nombre !== undefined) await this.verificarNombreLibre(datos.nombre, id);
    // De gramos a unidades, "100 g" pasaría a ser "100 huevos" en todas las recetas.
    if (datos.medida !== undefined && datos.medida !== actual.medida) {
      const usos = await this.renglones.countBy({ insumoId: id });
      if (usos > 0) {
        throw new ConflictException(
          `"${actual.nombre}" ya está en recetas: sacalo de ahí antes de cambiar cómo se mide.`,
        );
      }
    }
    await this.insumos.update(id, datos);
    return this.buscar(id);
  }

  async borrarInsumo(id: number) {
    const insumo = await this.buscar(id);
    const usos = await this.renglones.countBy({ insumoId: id });
    if (usos > 0) {
      throw new ConflictException(`"${insumo.nombre}" está en ${usos} receta(s): sacalo de ahí primero.`);
    }
    await this.insumos.delete(id);
    return { message: `"${insumo.nombre}" fue eliminado.` };
  }

  // Reemplaza la receta entera: lo que no viene en la lista se borra.
  async guardarReceta(duenio: DuenioReceta, id: number, lista: DatosRenglon[]) {
    const entidad = duenio === 'categoria' ? Categoria : Variedad;
    if (id > MAX_INT || !(await this.dataSource.getRepository(entidad).existsBy({ id }))) {
      throw new NotFoundException(`No existe la ${duenio} con ID ${id}.`);
    }
    const ids = lista.map((r) => r.insumoId);
    if ((await this.insumos.countBy({ id: In(ids) })) !== ids.length) {
      throw new BadRequestException('Hay un ingrediente que ya no existe: recargá la página.');
    }
    const de = duenio === 'categoria' ? { categoriaId: id } : { variedadId: id };
    return this.dataSource.transaction(async (manager) => {
      await manager.delete(RenglonReceta, de);
      return manager.save(RenglonReceta, lista.map((r) => ({ ...r, ...de })));
    });
  }

  async guardarMargen(margen: number) {
    await this.dataSource.getRepository(Ajuste).save({ clave: CLAVE_MARGEN, valor: String(margen) });
    return { margen };
  }
}
