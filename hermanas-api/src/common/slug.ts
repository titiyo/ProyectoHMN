// "Milanesas de soja rellenas" → "milanesas-de-soja-rellenas" (para la dirección de la página).
export function slug(texto: string) {
  return texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '') // saca tildes
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

// Direcciones que ya usa la web: una categoría con ese nombre no se podría abrir.
export const SLUGS_RESERVADOS = ['panel', 'login'];
