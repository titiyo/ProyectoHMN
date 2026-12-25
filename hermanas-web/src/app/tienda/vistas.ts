import { Vista } from '../models';
import { recetaDe } from './dibujos/recetas';

// Productos que tienen imagen 3D, y el nombre de sus archivos en public/3d/:
//   <archivo>.webp      la imagen quieta
//   <archivo>-mov.webp  los cuadros del movimiento, todos en una sola imagen (4 × 4)
// Se busca por el nombre: si se renombra la variedad, se queda sin 3D y vuelve al dibujo.
const MODELOS: { categoria: RegExp; variedades: Record<string, string> }[] = [
  {
    categoria: /soja/,
    variedades: {
      '4 quesos': 'soja-4-quesos',
      brocoli: 'soja-brocoli',
      calabaza: 'soja-calabaza',
      'calabaza choclo y cebolla': 'soja-calabaza-choclo-y-cebolla',
    },
  },
  {
    categoria: /garbanzo/,
    variedades: {
      'batata y queso': 'garbanzo-batata-y-queso',
      'choclo y huevo': 'garbanzo-choclo-y-huevo',
    },
  },
  { categoria: /roll/, variedades: { 'calabaza choclo y cebolla': 'roll-calabaza-choclo-y-cebolla' } },
  { categoria: /tarta/, variedades: { 'calabaza choclo y cebolla': 'tarta-calabaza-choclo-y-cebolla' } },
  { categoria: /hamburguesa/, variedades: { 'arveja y calabaza': 'hamburguesa-arveja-y-calabaza' } },
];

// Minúsculas, sin acentos ni comas: "Calabaza, choclo y cebolla" → "calabaza choclo y cebolla".
const simple = (t: string) =>
  t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f,]/g, '').replace(/\s+/g, ' ').trim();

export function modelo3d(categoria: string, variedad: string): string | null {
  const grupo = MODELOS.find((m) => m.categoria.test(simple(categoria)));
  return grupo?.variedades[simple(variedad)] ?? null;
}

const ORDEN_NORMAL: Vista[] = ['foto', '3d', 'dibujo'];
export const NOMBRE_VISTA: Record<Vista, string> = { foto: 'Foto real', '3d': '3D', dibujo: 'Dibujo' };

interface Producto {
  nombre: string;
  foto: string | null;
  vistas?: Vista[] | null;
}

// Las que existen para este producto (una variedad sin foto cargada no tiene "foto").
export function vistasPosibles(p: Producto, categoria: { nombre: string; nota: string | null }): Vista[] {
  const hay: Record<Vista, boolean> = {
    foto: !!p.foto,
    '3d': modelo3d(categoria.nombre, p.nombre) !== null,
    dibujo: recetaDe(categoria.nombre, categoria.nota, p.nombre) !== null,
  };
  return ORDEN_NORMAL.filter((v) => hay[v]);
}

// Las que se muestran, en orden: lo que eligió la vendedora o, si no eligió nada, todas.
// Si lo elegido ya no existe (ej. borró la única foto), también todas: nunca queda vacía.
export function vistasDe(p: Producto, categoria: { nombre: string; nota: string | null }): Vista[] {
  const posibles = vistasPosibles(p, categoria);
  const elegidas = (p.vistas ?? []).filter((v) => posibles.includes(v));
  return elegidas.length > 0 ? elegidas : posibles;
}
