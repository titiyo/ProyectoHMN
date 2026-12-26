import { Check, Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn, Unique } from 'typeorm';
import { Categoria } from '../../categorias/entities/categoria.entity';
import { Variedad } from '../../variedades/entities/variedad.entity';
import { Insumo } from './insumo.entity';

// Cuánto lleva de un insumo UNA unidad de stock (una milanesa, una porción).
//  - con categoría: lo llevan todas sus variedades.
//  - con variedad: solo esa. Si la categoría ya tenía ese insumo, este lo reemplaza
//    (cantidad 0 = "esta no lleva").
@Entity()
@Unique(['categoriaId', 'insumoId'])
@Unique(['variedadId', 'insumoId'])
@Check('("categoria_id" IS NULL) <> ("variedad_id" IS NULL)') // una de las dos, nunca ambas
export class RenglonReceta {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ name: 'categoria_id', type: 'int', nullable: true })
  categoriaId!: number | null;

  @ManyToOne(() => Categoria, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'categoria_id' })
  categoria!: Categoria | null;

  @Column({ name: 'variedad_id', type: 'int', nullable: true })
  variedadId!: number | null;

  @ManyToOne(() => Variedad, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'variedad_id' })
  variedad!: Variedad | null;

  @Column({ name: 'insumo_id' })
  insumoId!: number;

  // RESTRICT: no se puede borrar un insumo que está en una receta.
  @ManyToOne(() => Insumo, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'insumo_id' })
  insumo!: Insumo;

  @Column({ type: 'double precision' })
  desde!: number;

  // "Entre 100 y 150 g" → desde 100, hasta 150. null = cantidad exacta.
  @Column({ type: 'double precision', nullable: true })
  hasta!: number | null;
}
