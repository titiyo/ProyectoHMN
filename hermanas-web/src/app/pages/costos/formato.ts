import { Medida, UNIDADES } from './calculo';

const numero = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 2 });
const CORTAS: Record<Medida, string> = { g: 'g', ml: 'ml', u: 'u', min: 'min' };
export const corta = (m: Medida) => CORTAS[m];

// 1500 g → "1,5 kg"; 100 a 150 g → "100 a 150 g".
export function cantidad(medida: Medida, desde: number, hasta: number | null = null): string {
  const grande = UNIDADES[medida][0];
  const usa = desde >= grande.vale && grande.vale > 1 ? { vale: grande.vale, nombre: grande.nombre } : { vale: 1, nombre: corta(medida) };
  const n = (x: number) => numero.format(x / usa.vale);
  return `${n(desde)}${hasta === null ? '' : ' a ' + n(hasta)} ${usa.nombre}`;
}

// Saca la basurita de los decimales al pasar de "por docena" a "por unidad" y volver.
export const redondear = (n: number) => Number(n.toFixed(3));
