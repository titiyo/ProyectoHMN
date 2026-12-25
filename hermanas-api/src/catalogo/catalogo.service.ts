import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Categoria } from '../categorias/entities/categoria.entity';
import { esPorEncargue, precioEfectivo } from '../common/precios';
import { slug, slugsUnicos } from '../common/slug';

export type EstadoCatalogo = 'disponible' | 'agotado' | 'encargue';

// Lo que ve el público. Es una "vista" armada a mano: se elige campo por campo qué sale,
// así el stock exacto o las variedades ocultas nunca se filtran. Los ids sí salen:
// el carrito los necesita para mandar el pedido, y no dicen nada sensible.
@Injectable()
export class CatalogoService {
  constructor(
    @InjectRepository(Categoria)
    private readonly categoriasRepository: Repository<Categoria>,
  ) {}

  async obtener() {
    const categorias = await this.categoriasRepository.find({
      relations: { presentaciones: true, variedades: { precios: true } },
      order: {
        id: 'ASC',
        presentaciones: { orden: 'ASC', unidades: 'ASC' },
        variedades: { nombre: 'ASC' },
      },
    });

    return categorias
      .map((categoria) => {
        const visibles = categoria.variedades.filter((v) => v.visible);
        return { categoria, visibles, slugs: slugsUnicos(visibles) };
      })
      .map(({ categoria, visibles, slugs }) => ({
        id: categoria.id,
        slug: slug(categoria.nombre),
        nombre: categoria.nombre,
        nota: categoria.nota,
        preparacion: categoria.preparacion,
        conservacion: categoria.conservacion,
        variedades: visibles.map((v, i) => {
            // esPorEncargue necesita la categoría colgada de la variedad.
            const variedad = { ...v, categoria };
            return {
              id: v.id,
              slug: slugs[i],
              nombre: v.nombre,
              descripcion: v.descripcion,
              ingredientes: v.ingredientes,
              foto: v.foto,
              vistas: v.vistas,
              // Precio efectivo de cada presentación; null = "consultar".
              precios: categoria.presentaciones.map((p) => ({
                presentacionId: p.id,
                presentacion: p.nombre,
                unidades: p.unidades,
                precio: precioEfectivo(variedad, p),
              })),
              estado: (esPorEncargue(variedad)
                ? 'encargue'
                : v.stock > 0
                  ? 'disponible'
                  : 'agotado') as EstadoCatalogo,
            };
          }),
      }))
      .filter((c) => c.variedades.length > 0); // categorías vacías no se muestran
  }
}
