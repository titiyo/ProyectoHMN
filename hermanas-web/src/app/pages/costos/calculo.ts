// Las cuentas de costos, sin nada de pantalla. Se prueban con:
//   node --test src/app/pages/costos/calculo.spec.ts

export type Medida = 'g' | 'ml' | 'u' | 'min';

export interface Insumo {
  id: number;
  nombre: string;
  medida: Medida;
  compra: number; // cuánto trae lo que se compra, en la medida chica (1 kg = 1000)
  precio: number | null; // pesos por esa compra; null = sin cargar
  desperdicio: number; // % que se tira (cáscara, semillas)
}

// Lo que lleva UNA unidad (una milanesa, una porción). hasta = null → cantidad exacta.
export interface Renglon {
  insumoId: number;
  desde: number;
  hasta: number | null;
}

export interface CostoRenglon {
  insumo: Insumo;
  renglon: Renglon;
  propio: boolean; // cambiado en esta variedad (no viene de "todas llevan")
  min: number;
  max: number;
  medio: number;
}

export interface Costo {
  renglones: CostoRenglon[];
  sinPrecio: Insumo[]; // con alguno acá, el costo está incompleto
  min: number;
  max: number;
  medio: number;
  completo: boolean;
}

// Las unidades en las que se escribe cada medida: [nombre, cuántas medidas chicas son].
export const UNIDADES: Record<Medida, { nombre: string; vale: number }[]> = {
  g: [{ nombre: 'kg', vale: 1000 }, { nombre: 'g', vale: 1 }],
  ml: [{ nombre: 'litros', vale: 1000 }, { nombre: 'ml', vale: 1 }],
  u: [{ nombre: 'unidades', vale: 1 }],
  min: [{ nombre: 'horas', vale: 60 }, { nombre: 'minutos', vale: 1 }],
};

// Lo que cuesta de verdad una medida chica (1 g). Si de 1 kg se tira el 20%, los $ que
// costó el kilo se reparten en los 800 g que quedan.
export function costoPorMedida(i: Insumo, aumento = 0): number | null {
  if (i.precio === null || i.compra <= 0) return null;
  return (i.precio * (1 + aumento / 100)) / (i.compra * (1 - i.desperdicio / 100));
}

// La receta de una variedad: la de la categoría, con sus propios renglones encima.
// Un renglón propio reemplaza al de la categoría; con cantidad 0, lo saca.
export function recetaCompleta(base: Renglon[], propia: Renglon[]) {
  const pisados = new Map(propia.map((r) => [r.insumoId, r]));
  const deBase = base.map((r) => ({ renglon: pisados.get(r.insumoId) ?? r, propio: pisados.has(r.insumoId) }));
  const agregados = propia
    .filter((r) => !base.some((b) => b.insumoId === r.insumoId))
    .map((renglon) => ({ renglon, propio: true }));
  return [...deBase, ...agregados].filter(({ renglon }) => (renglon.hasta ?? renglon.desde) > 0);
}

// "aumentos" simula subas: { idInsumo: porcentaje }.
export function calcularCosto(
  base: Renglon[],
  propia: Renglon[],
  insumos: Map<number, Insumo>,
  aumentos: Record<number, number> = {},
): Costo {
  const renglones: CostoRenglon[] = [];
  const sinPrecio: Insumo[] = [];
  for (const { renglon, propio } of recetaCompleta(base, propia)) {
    const insumo = insumos.get(renglon.insumoId);
    if (!insumo) continue;
    const cada = costoPorMedida(insumo, aumentos[insumo.id]);
    if (cada === null) sinPrecio.push(insumo);
    const min = renglon.desde * (cada ?? 0);
    const max = (renglon.hasta ?? renglon.desde) * (cada ?? 0);
    renglones.push({ insumo, renglon, propio, min, max, medio: (min + max) / 2 });
  }
  const suma = (c: 'min' | 'max' | 'medio') => renglones.reduce((s, r) => s + r[c], 0);
  return {
    renglones,
    sinPrecio,
    min: suma('min'),
    max: suma('max'),
    medio: suma('medio'),
    completo: renglones.length > 0 && sinPrecio.length === 0,
  };
}

// De cada $100 que se cobran, cuántos quedan. Negativo = se vende perdiendo.
export function margen(precio: number, costo: number): number {
  return ((precio - costo) / precio) * 100;
}

// El precio que deja ese margen, redondeado para arriba a $100.
// El toFixed evita que 2000,0000001 (error de los decimales) suba a 2100.
export function precioSugerido(costo: number, margenDeseado: number): number {
  return Math.ceil(Number((costo / (1 - margenDeseado / 100) / 100).toFixed(6))) * 100;
}
