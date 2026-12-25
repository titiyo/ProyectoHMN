// Qué se dibuja para cada producto. Se deduce del NOMBRE de la categoría y de la variedad:
// así una variedad nueva cargada desde Configuración ("Brócoli y tomate") ya sale dibujada.
// OJO: es lo que dice el menú, no la lista completa de ingredientes (no sirve para alergias).

export type Base = 'soja' | 'garbanzo' | 'roll' | 'tarta' | 'hamburguesa';

export interface Ingrediente {
  nombre: string;
  pieza: string; // dibujo del pedacito que va adentro
  ficha: string; // dibujo para la columna de la derecha
  escala: number; // tamaño del pedacito
}
export interface Receta {
  base: Base;
  masa: Ingrediente | null; // soja, garbanzo o masa integral (en la hamburguesa, nada)
  relleno: Ingrediente[];
}

const ing = (nombre: string, pieza: string, escala = 0.95, ficha = pieza): Ingrediente => ({ nombre, pieza, ficha, escala });

const QUESO = ing('Queso', 'queso', 0.9, 'horma');
const QUESOS = ['queso', 'roque', 'cuatro'];

// Cada palabra encontrada en el nombre suma su ingrediente.
const PALABRAS: [RegExp, Ingrediente[]][] = [
  [/brocoli/, [ing('Brócoli', 'broc', 0.85)]],
  [/calabaza|zapallo\b/, [ing('Calabaza', 'cala', 0.9, 'tajada')]],
  [/choclo|humita/, [ing('Choclo', 'choc', 0.9, 'mazorca')]],
  [/cebolla caramelizada/, [ing('Cebolla caramelizada', 'cebcar', 0.95, 'bulboCar')]],
  [/cebolla(?! caramelizada)/, [ing('Cebolla', 'ceb', 0.85, 'bulbo')]],
  [/espinaca/, [ing('Espinaca', 'verdura')]],
  [/acelga/, [ing('Acelga', 'verdura')]],
  [/\bverduras?\b/, [ing('Verdura', 'verdura')]],
  [/chop suey|vegetales/, [ing('Vegetales', 'vegetales', 0.95)]],
  [/ricota/, [ing('Ricota', 'ricota')]],
  [/apio/, [ing('Apio', 'apio')]],
  [/jamon/, [ing('Jamón', 'jamon')]],
  [/ciboulette/, [ing('Ciboulette', 'cibou')]],
  [/zapallitos?/, [ing('Zapallitos', 'zapallito')]],
  [/caprese/, [ing('Tomate', 'tomate', 0.9), ing('Albahaca', 'albahaca')]],
  [/tomate/, [ing('Tomate', 'tomate', 0.9)]],
  [/albahaca/, [ing('Albahaca', 'albahaca')]],
  [/hongos?|champi/, [ing('Hongos', 'hongo')]],
  [/palta/, [ing('Palta', 'palta', 0.9)]],
  [/puerros?/, [ing('Puerros', 'puerro')]],
  [/batata/, [ing('Batata', 'batata', 0.9)]],
  [/remolacha/, [ing('Remolacha', 'remolacha', 0.9)]],
  [/huevo/, [ing('Huevo', 'huevo', 0.9)]],
  [/pollo/, [ing('Pollo', 'pollo', 1, 'pata')]],
  [/lentejas?/, [ing('Lenteja', 'lenteja')]],
  [/garbanzos?/, [ing('Garbanzo', 'garbanzo', 0.9)]],
  [/zanahoria/, [ing('Zanahoria', 'zanahoria', 0.85, 'zanaEntera')]],
  [/arvejas?/, [ing('Arveja', 'arveja', 0.9, 'chaucha')]],
  [/morron/, [ing('Morrón', 'morron')]],
  [/\broque/, [ing('Roquefort', 'roque', 0.9)]],
  [/nuez|nueces/, [ing('Nuez', 'nuez', 0.85)]],
  [/(4|cuatro) quesos/, [ing('4 quesos', 'cuatro', 0.95)]],
  [/\bqueso\b/, [QUESO]],
];

const MASAS: Record<Base, Ingrediente | null> = {
  soja: ing('Soja', 'soja'),
  garbanzo: ing('Garbanzo', 'garbanzo'),
  roll: ing('Masa integral', 'espiga'),
  tarta: ing('Masa integral', 'espiga'),
  hamburguesa: null,
};

// Minúsculas y sin tildes: "Brócoli" → "brocoli".
const limpiar = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function baseDe(categoria: string): Base | null {
  const c = limpiar(categoria);
  if (/hamburguesa/.test(c)) return 'hamburguesa';
  if (/roll/.test(c)) return 'roll';
  if (/tarta/.test(c)) return 'tarta';
  if (/milanesa/.test(c)) return /garbanzo/.test(c) ? 'garbanzo' : 'soja';
  return null;
}

// null = no sabemos dibujarlo: la tarjeta muestra "Foto próximamente".
export function recetaDe(categoria: string, nota: string | null, variedad: string): Receta | null {
  const base = baseDe(categoria);
  if (!base) return null;
  const nombre = limpiar(variedad);
  const relleno: Ingrediente[] = [];
  // En el orden en que aparecen en el nombre: "Palta y tomate" → palta, tomate.
  const encontrados = PALABRAS.map(([palabra, ingredientes]) => ({ lugar: nombre.search(palabra), ingredientes }))
    .filter((e) => e.lugar >= 0)
    .sort((a, b) => a.lugar - b.lugar);
  for (const { ingredientes } of encontrados)
    for (const i of ingredientes) if (!relleno.some((x) => x.nombre === i.nombre)) relleno.push(i);
  if (relleno.length === 0) return null;
  // La nota de la categoría dice "Todas contienen queso".
  if (/contienen queso/.test(limpiar(nota ?? '')) && !relleno.some((i) => QUESOS.includes(i.pieza))) relleno.push(QUESO);
  return { base, masa: MASAS[base], relleno };
}

// "Con soja, brócoli y queso"
export function textoReceta(r: Receta) {
  const nombres = [...(r.masa ? [r.masa] : []), ...r.relleno].map((i) => i.nombre.toLowerCase());
  const ultimo = nombres.pop();
  const texto = nombres.length ? `${nombres.join(', ')} y ${ultimo}` : ultimo!;
  return 'Con ' + texto;
}
