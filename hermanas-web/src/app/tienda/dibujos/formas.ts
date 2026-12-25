import { azar, lineal, n1, SIMBOLOS_INGREDIENTES } from './ingredientes';
import { Base, Ingrediente, Receta } from './recetas';

// Cada producto son dos partes: "atrás" (muestra el relleno) y "adelante" (lo tapa).
// Al abrirse, la de adelante se corre y los pedacitos crecen hasta quedar por delante del queso.

type Punto = [number, number];
const linea = (p: Punto[]) => p.map((q) => `${n1(q[0])} ${n1(q[1])}`).join('L');

// ---------- Milanesa y hamburguesa: media luna de atrás + media luna de adelante ----------
interface Medallon { cx: number; cy: number; rx: number; ry: number; alto: number; onda: number }
const MILANESA: Medallon = { cx: 160, cy: 112, rx: 118, ry: 47, alto: 28, onda: 1 };
const HAMBURGUESA: Medallon = { cx: 160, cy: 110, rx: 106, ry: 48, alto: 30, onda: 0.5 };

function borde(m: Medallon, r: () => number, arriba: boolean): Punto[] {
  const f1 = r() * 6, f2 = r() * 6, puntos: Punto[] = [];
  for (let i = 0; i <= 60; i++) {
    const a = (Math.PI * i) / 60;
    const w = 1 + m.onda * Math.sqrt(Math.sin(a) + 1e-9) * (0.016 * Math.sin(5 * a + f1) + 0.009 * Math.sin(13 * a + f2));
    puntos.push([m.cx - m.rx * w * Math.cos(a), m.cy + (arriba ? -1 : 1) * m.ry * w * Math.sin(a)]);
  }
  return puntos;
}

// Granitos (pan rallado o pedacitos de verdura) repartidos sobre media tapa.
function granitos(m: Medallon, r: () => number, arriba: boolean, cuantos: number, colores: string[], tam: number) {
  let s = '';
  for (let i = 0; i < cuantos; i++) {
    const a = r() * Math.PI, d = Math.sqrt(r()) * 0.92;
    const x = n1(m.cx + m.rx * d * Math.cos(a)), y = n1(m.cy + (arriba ? -1 : 1) * (3 + (m.ry - 5) * d * Math.sin(a)));
    s += `<ellipse cx="${x}" cy="${y}" rx="${n1((1.3 + r() * 2.3) * tam)}" ry="${n1((0.9 + r() * 1.2) * tam)}" fill="${colores[i % colores.length]}" transform="rotate(${Math.round(r() * 90 - 45)} ${x} ${y})"/>`;
  }
  return s;
}

const caraDe = (m: Medallon) => {
  const i = m.cx - m.rx, d = m.cx + m.rx, b = m.cy + m.alto;
  return `M${i} ${m.cy}H${d}V${b - 9}Q${d - 1} ${b} ${d - 12} ${b}H${i + 12}Q${i + 1} ${b} ${i} ${b - 9}Z`;
};

interface Tono { arriba: [string, string]; abajo: [string, string]; lado: [string, string]; masa: [string, string]; corte: string; granos: string[]; cantidad: number; tam: number }

function medallon(id: string, m: Medallon, t: Tono, semilla: number, parrilla: boolean) {
  const r = azar(semilla), ar = borde(m, r, true), ab = borde(m, r, false), h = m.alto - 4;
  const lado = `M${linea(ab)}L${linea(ab.map((q): Punto => [q[0], q[1] + h]).reverse())}Z`;
  let puntos = '';
  for (let i = 0; i < 46; i++) {
    const a = r() * Math.PI;
    puntos += `<ellipse cx="${n1(m.cx - m.rx * 0.97 * Math.cos(a))}" cy="${n1(m.cy + m.ry * Math.sin(a) + 5 + r() * (m.alto - 13))}" rx="${n1(1.2 + r() * 1.8)}" ry="1.200" fill="${t.granos[i % t.granos.length]}" opacity=".8"/>`;
  }
  const marcas = (arriba: boolean) =>
    parrilla
      ? `<g stroke="#3d2412" stroke-width="5" stroke-linecap="round" opacity=".38">${[-54, -18, 18, 54]
          .map((x) => { const y = m.ry * Math.sqrt(1 - Math.pow((Math.abs(x) + 12) / m.rx, 2)) - 5; return arriba ? `<path d="M${m.cx + x + 8} ${n1(m.cy - y)}L${m.cx + x} ${m.cy - 3}"/>` : `<path d="M${m.cx + x} ${m.cy + 3}L${m.cx + x - 8} ${n1(m.cy + y)}"/>`; })
          .join('')}</g>`
      : '';
  return (
    lineal(id + 'a', ...t.arriba) + lineal(id + 'b', ...t.abajo) + lineal(id + 'l', ...t.lado) + lineal(id + 'm', ...t.masa) +
    `<g id="fmb-${id}-atras"><path d="M${linea(ar)}Z" fill="url(#fmg-${id}a)"/>${granitos(m, r, true, t.cantidad, t.granos, t.tam)}${marcas(true)}<path d="${caraDe(m)}" fill="${t.corte}"/><rect x="${m.cx - m.rx + 4}" y="${m.cy + 1.5}" width="${m.rx * 2 - 8}" height="${m.alto - 4.5}" rx="7" fill="url(#fmg-${id}m)"/></g>` +
    `<g id="fmb-${id}-adel"><path d="${lado}" fill="url(#fmg-${id}l)"/>${puntos}<path d="M${linea(ab)}Z" fill="url(#fmg-${id}b)"/>${granitos(m, r, false, t.cantidad, t.granos, t.tam)}${marcas(false)}</g>`
  );
}

const PAN = ['#f3c878', '#c9812f', '#fbe0a6', '#b56d24'];
const TONOS: Record<string, Tono> = {
  soja: { arriba: ['#c67f2e', '#e5a64e'], abajo: ['#e8aa52', '#cf8a35'], lado: ['#c07a2a', '#8f531a'], masa: ['#e5c48f', '#cda268'], corte: '#a9641f', granos: PAN, cantidad: 130, tam: 1 },
  garbanzo: { arriba: ['#d29a3a', '#f0c163'], abajo: ['#f2c668', '#dba445'], lado: ['#cf9838', '#a06c20'], masa: ['#f3dca4', '#dfbd78'], corte: '#b97f2a', granos: ['#fbe2a0', '#d69a3c', '#fff0c4', '#c08530'], cantidad: 190, tam: 0.75 },
  lenteja: { arriba: ['#74482a', '#98623a'], abajo: ['#9d673d', '#7e4f2d'], lado: ['#7a4b2a', '#4f2e18'], masa: ['#a9764a', '#8a5a35'], corte: '#5b351b', granos: ['#5a351d', '#e08a35', '#5f8f3c', '#b98553', '#7a4a28'], cantidad: 90, tam: 1.25 },
  garbanzoH: { arriba: ['#b9853a', '#d8a857'], abajo: ['#dcac5b', '#bf8a40'], lado: ['#b7823a', '#855620'], masa: ['#e8c785', '#cfa45c'], corte: '#94632a', granos: ['#f3d690', '#5f8f3c', '#a87430', '#fbe6b4', '#487c31'], cantidad: 90, tam: 1.25 },
  arveja: { arriba: ['#7d8a38', '#a3ab52'], abajo: ['#a8b057', '#87913f'], lado: ['#7f8a3a', '#535d22'], masa: ['#c0c674', '#9fa753'], corte: '#626c2a', granos: ['#5c7a2c', '#e99539', '#c9d47c', '#f0b05c', '#6f8f35'], cantidad: 90, tam: 1.25 },
};
const tonoHamburguesa = (r: Receta) => {
  const hay = (p: string) => r.relleno.some((i) => i.pieza === p);
  return hay('arveja') ? 'arveja' : hay('garbanzo') ? 'garbanzoH' : 'lenteja';
};

// ---------- Tarta: redonda, con una porción (un cuarto) que sale ----------
const T = { cx: 160, cy: 100, rx: 122, ry: 54, alto: 27 };
const enTarta = (grados: number, k = 1): Punto => {
  const a = (grados * Math.PI) / 180;
  return [T.cx + T.rx * k * Math.cos(a), T.cy + T.ry * k * Math.sin(a)];
};
const arco = (de: number, a: number, k = 1): Punto[] => Array.from({ length: 41 }, (_, i) => enTarta(de + ((a - de) * i) / 40, k));
const baja = (p: Punto[], y: number) => p.map((q): Punto => [q[0], q[1] + y]);

function tarta() {
  const r = azar(77);
  const lado = (de: number, a: number) => {
    const p = arco(de, a), abajo = baja(arco(de, a, 0.93), T.alto);
    let rayas = '';
    for (let g = de + 3; g < a; g += 6) { const x = enTarta(g), y = enTarta(g, 0.93); rayas += `M${n1(x[0])} ${n1(x[1] + 3)}L${n1(y[0])} ${n1(y[1] + T.alto - 2)}`; }
    return `<path d="M${linea(p)}L${linea(abajo.reverse())}Z" fill="url(#fmg-tal)"/><path d="${rayas}" stroke="#7d4a19" stroke-width="1.500" opacity=".45" fill="none"/>`;
  };
  const tapa = (de: number, a: number) => {
    const c = `L${T.cx} ${T.cy}Z`;
    let motas = '';
    for (let i = 0; i < (a - de) / 3; i++) { const p = enTarta(de + r() * (a - de), 0.94 + r() * 0.05); motas += `<circle cx="${n1(p[0])}" cy="${n1(p[1])}" r="${n1(0.7 + r())}" fill="${i % 2 ? '#8a5420' : '#f0cd8c'}"/>`; }
    for (let i = 0; i < (a - de) / 5; i++) { const p = enTarta(de + r() * (a - de), Math.sqrt(r()) * 0.8); motas += `<ellipse cx="${n1(p[0])}" cy="${n1(p[1])}" rx="${n1(2 + r() * 5)}" ry="${n1(1 + r() * 2)}" fill="${i % 3 ? '#e2a13d' : '#c97d27'}" opacity=".45"/>`; }
    return `<path d="M${linea(arco(de, a))}${c}" fill="url(#fmg-tab)"/><path d="M${linea(arco(de, a, 0.89))}${c}" fill="#a8671f"/><path d="M${linea(arco(de, a, 0.87))}${c}" fill="url(#fmg-tar)"/>${motas}`;
  };
  const corte = (g: number) => {
    const p = enTarta(g), q = enTarta(g, 0.93), i = enTarta(g, 0.89), b = T.alto;
    return `<path d="M${T.cx} ${T.cy}L${linea([p])}L${linea([[q[0], q[1] + b]])}L${T.cx} ${T.cy + b}Z" fill="#b87a33"/><path d="M${T.cx} ${T.cy + 1}L${linea([[i[0], i[1] + 1]])}L${linea([[i[0], i[1] + b - 5]])}L${T.cx} ${T.cy + b - 5}Z" fill="url(#fmg-tar)"/>`;
  };
  return (
    lineal('tal', '#cf9445', '#8d5820') + lineal('tab', '#d9a052', '#bd7f34') + lineal('tar', '#f9dc8c', '#eebc55') +
    `<g id="fmb-tarta-atras">${lado(135, 181)}${lado(-1, 45)}${tapa(135, 405)}${corte(135)}${corte(45)}</g>` +
    `<g id="fmb-tarta-adel">${lado(45, 135)}${tapa(45, 135)}</g>`
  );
}

// ---------- Roll: dos mitades de un cilindro; el corte mira a la izquierda ----------
const R = { cy: 118, x: 158, rx: 21, ry: 39 };
function roll() {
  const r = azar(55), { cy, x, rx, ry } = R;
  const cuerpo = (de: number, a: number, puntaIzq: boolean) => {
    // Derecha redondeada (masa cerrada) en la mitad de atrás; izquierda redondeada en la de adelante.
    const forma = puntaIzq
      ? `M${de + 26} ${cy - ry}H${a}A${rx} ${ry} 0 0 1 ${a} ${cy + ry}H${de + 26}C${de - 8} ${cy + ry} ${de - 8} ${cy - ry} ${de + 26} ${cy - ry}Z`
      : `M${de} ${cy - ry}H${a - 26}C${a + 8} ${cy - ry} ${a + 8} ${cy + ry} ${a - 26} ${cy + ry}H${de}Z`;
    let motas = '', cortes = '';
    for (let i = 0; i < 70; i++) {
      const px = de + 14 + r() * (a - de - 24), py = cy + (r() * 2 - 1) * (ry - 6);
      motas += `<ellipse cx="${n1(px)}" cy="${n1(py)}" rx="${n1(0.8 + r() * 1.5)}" ry="${n1(0.6 + r() * 0.6)}" fill="${i % 3 ? '#8f5a22' : '#fbe6b8'}" opacity=".75"/>`;
    }
    for (let k = de + 36; k < a - 16; k += 24) cortes += `M${k} ${cy - ry + 5}Q${k + 13} ${cy - 12} ${k + 7} ${cy + 10}`;
    return `<path d="${forma}" fill="url(#fmg-rod)"/>${motas}<path d="${cortes}" fill="none" stroke="#8a5118" stroke-width="3.500" stroke-linecap="round" opacity=".6"/><path d="${cortes}" transform="translate(2.500 .5)" fill="none" stroke="#fbdc9d" stroke-width="1.500" stroke-linecap="round" opacity=".8"/><path d="M${de + 24} ${cy - ry + 7}H${a - 24}" stroke="#ffe9bd" stroke-width="4" stroke-linecap="round" opacity=".55"/>`;
  };
  return (
    `<linearGradient id="fmg-rod" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e0a24c"/><stop offset=".3" stop-color="#eab662"/><stop offset=".7" stop-color="#c98635"/><stop offset="1" stop-color="#8f551c"/></linearGradient>` +
    `<g id="fmb-roll-atras">${cuerpo(x, 254, false)}<ellipse cx="${x}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#b0722b"/><ellipse cx="${x}" cy="${cy}" rx="${rx - 2.5}" ry="${ry - 3.5}" fill="#efcf97"/><ellipse cx="${x}" cy="${cy}" rx="${rx - 6}" ry="${ry - 9}" fill="#dfb777"/></g>` +
    `<g id="fmb-roll-adel">${cuerpo(62, x, true)}</g>`
  );
}

const PLATO =
  `<radialGradient id="fmg-plato" cx=".45" cy=".35" r=".85"><stop offset="0" stop-color="#fff"/><stop offset=".55" stop-color="#fffdf8"/><stop offset="1" stop-color="#eee7da"/></radialGradient>` +
  `<radialGradient id="fmg-centro" cx=".5" cy=".4" r=".85"><stop offset="0" stop-color="#eee6d8"/><stop offset=".55" stop-color="#f6f0e5"/><stop offset="1" stop-color="#fbf7ef"/></radialGradient>` +
  lineal('fund', '#ffe68e', '#f3c147') +
  `<g id="fmb-plato"><ellipse cx="160" cy="161" rx="150" ry="65" fill="#c5d2bb"/><ellipse cx="160" cy="154" rx="150" ry="65" fill="url(#fmg-plato)"/><ellipse cx="160" cy="154" rx="126" ry="52" fill="url(#fmg-centro)"/></g>`;

// Todo lo que se reutiliza. Va una sola vez en la página (lo pone TiendaLayout).
export function simbolos() {
  const medallones = Object.entries(TONOS)
    .map(([id, t], i) => (id === 'soja' || id === 'garbanzo' ? medallon(id, MILANESA, t, 21 + i, false) : medallon(id, HAMBURGUESA, t, 40 + i, true)))
    .join('');
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>${SIMBOLOS_INGREDIENTES}${PLATO}${medallones}${tarta()}${roll()}</defs></svg>`;
}

// ---------- Armar un producto ----------
const usa = (id: string, x: number, y: number, giro: number, esc: number, aplastar = 1) =>
  `<use href="#fmi-${id}" transform="translate(${n1(x)} ${n1(y)}) rotate(${Math.round(giro)}) scale(${n2(esc)} ${n2(esc * aplastar)})"/>`;
const n2 = (v: number) => v.toFixed(2);
// Pedacito que crece al abrirse (la escala la maneja el CSS, por eso va en un <g> aparte).
const pedacito = (i: Ingrediente, x: number, y: number, giro: number, k = 1) =>
  `<g transform="translate(${n1(x)} ${n1(y)})"><g class="fm-pza">${usa(i.pieza, 0, 0, giro, i.escala * k)}</g></g>`;

const FORMA: Record<Base, string> = { soja: 'medallon', garbanzo: 'medallon', hamburguesa: 'medallon', tarta: 'tarta', roll: 'roll' };

export function dibujar(receta: Receta, semilla: number, llamativa: boolean) {
  const r = azar(semilla * 131 + 7);
  const relleno = receta.relleno;
  const tieneQueso = relleno.some((i) => ['queso', 'cuatro', 'roque'].includes(i.pieza));
  // El queso ya se ve derretido; los cubitos solo se dibujan si no hay otra cosa.
  const sinQueso = relleno.filter((i) => i.pieza !== 'queso');
  const trozos = sinQueso.length ? sinQueso : relleno;
  const forma = FORMA[receta.base];
  let sufijo = receta.base as string, atras = '', encima = '';
  const caidas: Punto[] = [];

  if (forma === 'medallon') {
    const m = receta.base === 'hamburguesa' ? HAMBURGUESA : MILANESA;
    if (receta.base === 'hamburguesa') sufijo = tonoHamburguesa(receta);
    const izq = m.cx - m.rx, cy = m.cy;
    if (tieneQueso) {
      const d = izq + m.rx * 2 - 7, i = izq + 7;
      atras += `<path d="M${i} ${cy + 9}Q${i + 20} ${cy + 3} ${i + 40} ${cy + 6}T${i + 80} ${cy + 5}T${i + 120} ${cy + 7}T${i + 160} ${cy + 5}T${d} ${cy + 8}V${cy + 19}Q${i + 190} ${cy + 25} ${i + 160} ${cy + 20}T${i + 110} ${cy + 22}T${i + 60} ${cy + 20}T${i} ${cy + 20}Z" fill="url(#fmg-fund)"/>`;
      // Hilos de queso: van ANTES que los pedacitos, así quedan por detrás.
      atras += [[78, 5, 10], [114, 6, 12], [150, 4, 9], [186, 6, 12], [222, 5, 10], [250, 4, 8]]
        .map(([x, ancho, a]) => { const k = ancho / 2, y = cy + 14, z = cy + 34; return `<path class="fm-hilo" d="M${x - a} ${y}Q${x - k} ${y + 2} ${x - k} ${y + 9}V${z}H${x + k}V${y + 9}Q${x + k} ${y + 2} ${x + a} ${y}Z" fill="url(#fmg-fund)"/>`; })
        .join('');
    }
    const n = trozos.length === 1 ? 9 : 12, paso = (m.rx * 2 - 36) / (n - 1);
    for (let i = 0; i < n; i++) atras += pedacito(trozos[i % trozos.length], izq + 18 + i * paso, cy + 14 + (r() - 0.5) * 4, r() * 50 - 25, n === 9 ? 1 : 0.86);
    for (let i = 0; i < 7; i++) caidas.push([izq + 40 + (i * (m.rx * 2 - 80)) / 6, cy + 13]);
  } else if (forma === 'tarta') {
    const arriba = (de: number, a: number, cuantos: number) => {
      // Se ordenan de atrás para adelante, así los de adelante tapan a los de atrás.
      const p: Punto[] = Array.from({ length: cuantos }, (_, i) => enTarta(de + ((i + 0.3 + r() * 0.4) * (a - de)) / cuantos, i % 2 ? 0.7 : 0.42));
      return p.map((q, i) => ({ q, i })).sort((x, y) => x.q[1] - y.q[1]).map(({ q, i }) => usa(relleno[i % relleno.length].pieza, q[0], q[1] - 3, r() * 50 - 25, relleno[i % relleno.length].escala * 0.88, 0.8)).join('');
    };
    atras += arriba(142, 398, 17);
    for (const g of [135, 45]) for (const [j, k] of [0.24, 0.48, 0.72].entries()) { const p = enTarta(g, k); atras += pedacito(relleno[j % relleno.length], p[0], p[1] + 11, r() * 40 - 20, 0.62); }
    encima = arriba(56, 124, 4);
    for (const g of [160, 200, 240, 285, 330, 375]) caidas.push(enTarta(g, 0.55));
  } else {
    const lugares: Punto[] = [[0, -21], [-6, -9], [7, -11], [0, 2], [-7, 13], [7, 12], [0, 24]];
    lugares.forEach((p, i) => (atras += pedacito(relleno[i % relleno.length], R.x + p[0], R.cy + p[1], r() * 60 - 30, 0.66)));
    for (let i = 0; i < 6; i++) caidas.push([R.x - 8 + (i % 3) * 7, R.cy - 20 + i * 8]);
  }

  // Solo la llamativa: ingredientes que caen y miguitas que saltan.
  let caen = '', migas = '';
  if (llamativa) {
    caen = caidas.map((c, i) => { const que = relleno[i % relleno.length]; return `<g class="fm-cae" style="--i:${i}">${usa(que.pieza, c[0], c[1], i * 17 - 40, que.escala * (forma === 'roll' ? 0.75 : 0.95))}</g>`; }).join('');
    for (let i = 0; i < 16; i++) {
      const s = i % 2 ? 1 : -1;
      migas += `<circle class="fm-miga" style="--x:${Math.round(s * (18 + r() * 48))}px;--y:${Math.round(-8 - r() * 46)}px" cx="${Math.round(160 + s * (60 + r() * 42))}" cy="${Math.round(134 + r() * 18)}" r="${n1(1.6 + r() * 2)}" fill="#cf8a35"/>`;
    }
  }
  return (
    `<svg class="fm-dib fm-${forma}${llamativa ? ' fm-llamativa' : ''}" viewBox="0 0 320 240" aria-hidden="true" focusable="false">` +
    `<use class="fm-plato" href="#fmb-plato"/><ellipse class="fm-sombra" cx="160" ${forma === 'roll' ? 'cy="155" rx="128" ry="13"' : 'cy="172" rx="122" ry="34"'} fill="#7b6a48" opacity=".16"/>` +
    `<g class="fm-atras"><use href="#fmb-${sufijo}-atras"/>${atras}</g>${caen}` +
    `<g class="fm-adel"><use href="#fmb-${sufijo}-adel"/>${encima}</g>${migas}</svg>` +
    [0, 1, 2].map((i) => `<svg class="fm-vapor" style="--i:${i}" viewBox="0 0 16 48" aria-hidden="true" focusable="false"><path d="M8 45q-9 -11 0 -21t0 -20" fill="none" stroke="#fffdf8" stroke-width="5" stroke-linecap="round"/></svg>`).join('')
  );
}
