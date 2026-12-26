import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

// En qué se mide un insumo. Todo se guarda en la medida más chica:
// 1 kg = 1000 g, 1 litro = 1000 ml, 1 hora = 60 min, una bandeja = 1 u.
export const MEDIDAS = ['g', 'ml', 'u', 'min'] as const;
export type Medida = (typeof MEDIDAS)[number];

// Algo que se compra (o se paga) para producir: queso, calabaza, bandejas, horas de trabajo.
// "Compro 1000 g a $ 8000" → compra = 1000, precio = 8000. El resto se calcula en el panel.
@Entity()
export class Insumo {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true })
  nombre!: string;

  @Column({ type: 'varchar', default: 'g' })
  medida!: Medida;

  // Cuánto trae lo que se compra, en la medida chica. Con decimales, por eso no es int.
  @Column({ type: 'double precision', default: 1000 })
  compra!: number;

  // Pesos que cuesta esa compra. null = todavía sin cargar.
  @Column({ type: 'int', nullable: true })
  precio!: number | null;

  // Porcentaje que se tira (cáscara, semillas): encarece lo que de verdad se usa.
  @Column({ type: 'int', default: 0 })
  desperdicio!: number;
}
