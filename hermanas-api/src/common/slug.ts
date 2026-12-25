// "Milanesas de soja rellenas" → "milanesas-de-soja-rellenas" (para la dirección de la página).
export function slug(texto: string) {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // saca tildes
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// Direcciones de una lista de productos. Si dos quedan iguales ("Pollo" y "¡Pollo!"), o si el
// nombre no tiene letras ni números, se le suma el id: cada página tiene que ser única.
export function slugsUnicos(items: { id: number; nombre: string }[]) {
  const slugs = items.map((i) => slug(i.nombre));
  return items.map((i, n) => {
    const repetido = slugs.filter((s) => s === slugs[n]).length > 1;
    return repetido || slugs[n] === '' ? `${slugs[n] || 'producto'}-${i.id}` : slugs[n];
  });
}

// Direcciones que ya usa la web: una categoría con ese nombre no se podría abrir.
export const SLUGS_RESERVADOS = ['panel', 'login'];
