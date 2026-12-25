import { Vista } from '../entities/variedad.entity';

// Precio propio para una presentación. precio null = borrar el propio (usar el de la categoría).
export class PrecioPropioDto {
  presentacionId!: number;
  precio!: number | null;
}

export class CreateVariedadDto {
  vistas?: Vista[] | null; // null = todas, en el orden normal
  nombre!: string;
  categoriaId!: number;
  porEncargue?: boolean | null; // null = hereda de la categoría
  stock?: number;
  visible?: boolean;
  precios?: PrecioPropioDto[];
  descripcion?: string | null;
  ingredientes?: string | null;
}
