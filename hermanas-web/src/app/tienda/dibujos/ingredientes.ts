// Dibujos (SVG) de los ingredientes. Cada uno se define UNA vez como símbolo y después se
// reutiliza con <use href="#fmi-...">: así 18 tarjetas no repiten 18 veces el mismo dibujo.
// Todos están centrados en 0,0 y miden más o menos 26 de ancho.

// Números "al azar" pero siempre iguales para la misma semilla: el dibujo no cambia al recargar.
export function azar(semilla: number) {
  return () => {
    semilla = (semilla * 16807) % 2147483647;
    return semilla / 2147483647;
  };
}
export const n1 = (v: number) => v.toFixed(1);

const r = azar(99);

function radial(id: string, a: string, b: string, c: string, cx = 0.36, cy = 0.28) {
  return `<radialGradient id="fmg-${id}" cx="${cx}" cy="${cy}" r=".85"><stop offset="0" stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></radialGradient>`;
}
export function lineal(id: string, a: string, b: string, horizontal = false) {
  return `<linearGradient id="fmg-${id}" x1="0" y1="0" x2="${horizontal ? 1 : 0}" y2="${horizontal ? 0 : 1}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;
}
const g = (id: string) => `url(#fmg-${id})`;
const en = (x: number, y: number, giro: number, esc: number, que: string) =>
  `<g transform="translate(${x} ${y}) rotate(${giro}) scale(${esc})">${que}</g>`;
const usa = (id: string, x: number, y: number, giro: number, esc: number) =>
  `<use href="#fmi-${id}" transform="translate(${x} ${y}) rotate(${giro}) scale(${esc})"/>`;

const GRADIENTES =
  radial('broc', '#6fa548', '#3f762c', '#1f4719') + lineal('tallo', '#dbe8a8', '#94b765') +
  lineal('cal1', '#ffc46e', '#f59a35') + lineal('cal2', '#f9973a', '#e27519') + lineal('cal3', '#dd6f17', '#bb5510') +
  radial('choc', '#fff09a', '#fdcb2d', '#e29c0c') +
  lineal('que1', '#fff0b0', '#fbd766') + lineal('que2', '#fbd461', '#efb63d') + lineal('que3', '#e9b03a', '#d4942a') +
  lineal('azu1', '#fffdf3', '#f4eed8') + lineal('azu2', '#f3ecd6', '#e2d8b8') + lineal('azu3', '#ddd2b0', '#c8bb94') +
  lineal('hoja', '#a9cc6b', '#5f9138') + lineal('piel', '#d99a4a', '#a9682a', true) +
  radial('soja', '#fbeec4', '#ecd29a', '#cba562') + radial('garb', '#f8dfa2', '#e4ba6c', '#b98a3e') +
  radial('ricota', '#ffffff', '#fbf6e9', '#dcd2ba') + radial('nuez', '#e6bd84', '#bd8748', '#87571f') +
  lineal('jamon', '#f9b9ae', '#e58a82') + radial('tomate', '#f2705a', '#dd3f2f', '#b32620') +
  radial('verde', '#7fb651', '#4a8a35', '#285a20') + radial('albahaca', '#8cc65c', '#4f9a3a', '#2b6a25') +
  radial('hongo', '#fffaf0', '#ecdcc2', '#c3a57e') + radial('palta', '#f6efa0', '#c9d872', '#86a93f', 0.5, 0.45) +
  radial('carozo', '#b97c48', '#8a5229', '#5c3315') + radial('batata', '#ffc886', '#f3a04f', '#dd8130', 0.5, 0.5) +
  radial('yema', '#ffdb6b', '#fbb62c', '#e8951a') + radial('clara', '#ffffff', '#fdfbf4', '#e2dccb') +
  radial('remo', '#d1427a', '#a71f57', '#6f0f38') + radial('pollo', '#f7dcae', '#dfad6b', '#b57a3a') +
  radial('asado', '#eeb163', '#c97b2f', '#8a4a17') + radial('lente', '#c79a5c', '#94683a', '#5f3f20') +
  radial('zana', '#ffae52', '#f38722', '#d1640f') + radial('arve', '#c4e27a', '#86b83f', '#56862a') +
  lineal('morron', '#f1553b', '#b9241c') + lineal('trigo', '#f0cf7e', '#c4913a');

// ---- Piezas ----
function copa(x: number, y: number, radio: number) {
  let o = `<circle cx="${x}" cy="${y}" r="${radio}" fill="${g('broc')}"/>`;
  for (let i = 0; i < Math.round(radio * 5); i++) {
    const a = r() * 6.283, d = Math.sqrt(r()) * radio * 1.02, dx = d * Math.cos(a), dy = d * Math.sin(a);
    const luz = (-dx * 0.6 - dy) / radio + r() * 0.7 - 0.15; // más claro arriba a la izquierda
    const color = luz > 0.75 ? '#8dba5c' : luz > 0.35 ? '#659a42' : luz > -0.1 ? '#477c31' : luz > -0.6 ? '#326326' : '#234c1c';
    o += `<circle cx="${n1(x + dx)}" cy="${n1(y + dy)}" r="${n1(0.75 + r() * 0.75)}" fill="${color}"/>`;
  }
  return o;
}
const broc =
  `<path d="M-3 17Q-3.500 9 -11 3L-7 0Q-2 4 -1 5L-1.500 -2H2L1.500 5Q4 3 8 0L11 3Q4 9 4 17Q0 19 -3 17Z" fill="${g('tallo')}"/><path d="M-1 16Q-1 10 -4 6M2 16Q1.500 10 4 6" stroke="#7fa257" stroke-width=".6" fill="none"/>` +
  copa(-5, -9, 6.5) + copa(6, -9, 6.5) + copa(0, -12, 7) + copa(-10, -2, 6.5) + copa(10, -2, 6.5) + copa(0, -3.5, 7.5);

// Cubo con luz arriba: sirve para calabaza y quesos.
const cubo = (borde: string, brillo: string, t: string, detalle: string) =>
  `<g stroke-linejoin="round"><path d="M-10 -4L0 -9L10 -4V6.500L0 12L-10 6.500Z" fill="${borde}" stroke="${borde}" stroke-width="2.400"/><path d="M-10 -4L0 -9L10 -4L0 1.500Z" fill="${g(t + '1')}" stroke="${brillo}" stroke-width="1.600"/><path d="M-10 -4L0 1.500V12L-10 6.500Z" fill="${g(t + '2')}"/><path d="M10 -4L0 1.500V12L10 6.500Z" fill="${g(t + '3')}"/>${detalle}</g>`;
let fibras = '';
for (let i = 0; i < 9; i++) {
  const x = -8.5 + r() * 7, y = -1 + r() * 7;
  fibras += `M${n1(x)} ${n1(y + (x + 9) * 0.55)}l${n1(0.5 + r() * 1.2)} ${n1(1.5 + r() * 2)}`;
}
const cala = cubo('#c9600f', '#f9b45c', 'cal', `<path d="${fibras}" stroke="#ffb75e" stroke-width=".6" opacity=".8" fill="none"/><path d="M-5 -5l2 1M0 -7l2 1M3 -4l2 .8M-1 -3l2 1" stroke="#ffdc9c" stroke-width=".7" fill="none"/><path d="M-9.500 -3.700L0 1.700L9.500 -3.700" stroke="#ffd08a" stroke-width=".8" fill="none" opacity=".8"/>`);
const queso = cubo('#dca02c', '#fff0b4', 'que', `<ellipse cx="-5.500" cy="3" rx="1.700" ry="2.200" fill="#d39a2b"/><ellipse cx="-5.200" cy="3.500" rx="1.200" ry="1.600" fill="#efbf4d"/><ellipse cx="4.500" cy="5" rx="1.400" ry="1.900" fill="#bf841d"/><ellipse cx="1.500" cy="-4.500" rx="2" ry="1" fill="#eec45a"/>`);
const roque = cubo('#c2b58f', '#fffef8', 'azu', `<g fill="#5b8a8f"><path d="M-8 0q2 0 2.500 2t-1 2.500q-2 0 -1.500 -4.500Z"/><path d="M-4 5q2 .5 1.500 2.500t-2 .5Z"/><path d="M3 4q2 -2 3 -.5t-1.500 3Z"/><path d="M-3 -5q2 -1.500 3 -.5t-1 1.500Z"/><path d="M4 -4.500q1.500 -.8 2.500 0t-1.500 1Z"/></g><g fill="#3f6b74"><circle cx="-6.500" cy="2.500" r=".8"/><circle cx="4.700" cy="5" r=".8"/><circle cx="2" cy="8" r=".9"/><circle cx="-1.500" cy="-5" r=".7"/></g>`);

const choc = `<path d="M0 9Q-3 8 -5.500 1Q-8 -6 -3.500 -8Q0 -9.200 3.500 -8Q8 -6 5.500 1Q3 8 0 9Z" fill="${g('choc')}" stroke="#d99a12" stroke-width=".5"/><path d="M0 9Q-2 8 -3 5.500Q0 4 3 5.500Q2 8 0 9Z" fill="#fbf0c4"/><path d="M-4 -3Q-4 -6.500 0 -6.800" stroke="#fffbe0" stroke-width="1.500" stroke-linecap="round" fill="none" opacity=".9"/>`;
const tiras = (borde: string, base: string, luz: string) =>
  `<g fill="none" stroke-linecap="round"><path d="M-12 5Q-9 -8 1 -8Q11 -8 12 4" stroke="${borde}" stroke-width="4.600"/><path d="M-12 5Q-9 -8 1 -8Q11 -8 12 4" stroke="${base}" stroke-width="3.400"/><path d="M-11 3Q-8 -8.500 1 -8.700Q9 -8.500 11.500 1" stroke="${luz}"/><path d="M-7 6Q-5 -2 1 -2Q6 -2 7.500 5" stroke="${borde}" stroke-width="3.800"/><path d="M-7 6Q-5 -2 1 -2Q6 -2 7.500 5" stroke="${base}" stroke-width="2.700"/></g>`;
const ceb = tiras('#c9a56b', '#f4e3bb', '#fffaf0');
const cebcar = tiras('#7d4413', '#c47a2b', '#f0b765');

const verdura = `<path d="M-1 15Q-2 11 -7 9Q-13 7 -11.500 1Q-15 -4 -9 -8Q-8 -14 -2 -13Q3 -17 7 -12Q13 -10 11 -4Q15 1 10 5Q8 10 2 10L1.500 16Z" fill="${g('verde')}"/><path d="M0 16Q1 2 1 -11M.5 8Q-5 6 -8 2M.7 3Q-5 0 -7 -5M.6 7Q6 5 8 1M1 1Q6 -2 7 -7" fill="none" stroke="#c3dd93" stroke-width="1" stroke-linecap="round"/>`;
let grumos = '';
for (const [x, y, t] of [[-7, 3, 5.5], [6, 4, 6], [-1, 6, 5.5], [-8, -4, 5], [1, -7, 6], [8, -4, 5], [-2, -1, 6], [4, 0, 4.5]])
  grumos += `<circle cx="${x}" cy="${y}" r="${t}" fill="${g('ricota')}"/>`;
const nuez = `<path d="M0 -12Q10 -13 12 -3Q13 9 2 12Q0 10.500 -2 12Q-13 9 -12 -3Q-10 -13 0 -12Z" fill="${g('nuez')}" stroke="#7b4c1a" stroke-width=".7"/><path d="M0 -11V11M-3 -9Q-9 -8 -8 -4Q-4 -4 -4 0Q-10 0 -9 4Q-5 4 -4 8M3 -9Q9 -8 8 -4Q4 -4 4 0Q10 0 9 4Q5 4 4 8" fill="none" stroke="#7b4c1a" stroke-width="1.200" stroke-linecap="round"/><path d="M-6 -9Q-10 -7 -10 -3M5 -10Q9 -9 10 -5" fill="none" stroke="#f7ddb0" stroke-width="1" stroke-linecap="round"/>`;
const jamon = `<path d="M-13 4Q-14 -7 -6 -8Q-2 -13 4 -9Q13 -11 13 -1Q15 7 7 8Q3 13 -3 9Q-12 12 -13 4Z" fill="#fbe6dc" stroke="#e9b8ab" stroke-width=".6"/><path d="M-11 3.500Q-12 -5 -5 -6Q-1 -10.500 4 -7Q11 -8.500 11 -1Q12.500 5.500 6.500 6Q3 10.500 -2.500 7Q-10 9.500 -11 3.500Z" fill="${g('jamon')}"/><path d="M-8 1Q-2 -5 3 -2T9 -2M-7 5Q-1 0 3 3T8 3" fill="none" stroke="#fbd3ca" stroke-width="1.200" stroke-linecap="round"/>`;
const cibou = `<g stroke-linecap="round" fill="none"><path d="M-9 9L4 -12M-4 11L9 -9M-12 3L-3 -11M2 11L12 -2" stroke="#3f7d2c" stroke-width="3.200"/><path d="M-9.500 8L3.300 -12M-4.500 10L8.300 -9M-12.500 2.300L-3.500 -11M1.500 10L11.500 -2.500" stroke="#86bf57" stroke-width="1"/></g><g fill="#d9efb4" stroke="#4d8f36" stroke-width="1.200"><ellipse cx="-7" cy="-1" rx="2.300" ry="1.800"/><ellipse cx="6" cy="4" rx="2.300" ry="1.800"/></g>`;
const zapallito = `<ellipse rx="12.500" ry="11.500" fill="#3f7a2c"/><ellipse rx="11.200" ry="10.200" fill="#a9cf72"/><ellipse rx="10" ry="9" fill="#f3f3cf"/><ellipse rx="6.500" ry="5.700" fill="#e4e9b0"/><g fill="#fffbe6" stroke="#c4cb8a" stroke-width=".5"><ellipse cx="-3.500" cy="-1.500" rx="1.900" ry="1.100" transform="rotate(25 -3.500 -1.500)"/><ellipse cx="3.500" cy="-1.700" rx="1.900" ry="1.100" transform="rotate(-25 3.500 -1.700)"/><ellipse cy="3.500" rx="1.100" ry="1.900"/><ellipse cy="-4" rx="1.100" ry="1.700"/></g><path d="M-10.500 -4Q-8 -9 -2 -9.700" fill="none" stroke="#d9efae" stroke-width="1" stroke-linecap="round"/>`;
const tomate = `<circle r="12.500" fill="#b32620"/><circle r="11.500" fill="${g('tomate')}"/><g fill="#f89b72"><path d="M-1.500 -3Q-3 -9.500 -7 -7.500Q-10 -4 -7.500 -1.500Q-4 -.5 -1.500 -3Z"/><path d="M2 -3Q3 -9.500 7 -7.500Q10 -4 7.500 -1.500Q4 -.5 2 -3Z"/><path d="M-2.500 2Q-9 1 -8.500 4.500Q-6 9 -2.500 8.500Q-.5 5 -2.500 2Z"/><path d="M2.500 2Q9 1 8.500 4.500Q6 9 2.500 8.500Q.5 5 2.500 2Z"/></g><g fill="#ffe9a8"><ellipse cx="-6" cy="-5" rx=".8" ry="1.300"/><ellipse cx="-5.500" cy="-2.800" rx="1.300" ry=".8"/><ellipse cx="6" cy="-5" rx=".8" ry="1.300"/><ellipse cx="5.500" cy="-2.800" rx="1.300" ry=".8"/><ellipse cx="-5" cy="4" rx="1.300" ry=".8"/><ellipse cx="-4" cy="6.500" rx=".8" ry="1.200"/><ellipse cx="5" cy="4" rx="1.300" ry=".8"/><ellipse cx="4" cy="6.500" rx=".8" ry="1.200"/></g>`;
const petalo = `<path d="M0 0Q-9 -4 -7 -12Q-3 -17 1 -18Q8 -13 7 -7Q6 -2 0 0Z" fill="${g('albahaca')}"/><path d="M0 0Q0 -8 1 -16M0 -5l-4 -3M.3 -8l4 -3M.3 -10l-3.500 -2.500" fill="none" stroke="#b7dd8d" stroke-width=".8"/>`;
const albahaca = en(0, 9, -48, 0.95, petalo) + en(0, 9, 48, 0.95, petalo) + en(0, 9, 0, 1.05, petalo);
const hongo = `<path d="M-3.500 1Q-3 7 -5 11Q0 14 5 11Q3 7 3.500 1Z" fill="${g('hongo')}" stroke="#a88a62" stroke-width=".6"/><path d="M-13 2Q-14 -11 0 -12Q14 -11 13 2Q9 5 4 1.500H-4Q-9 5 -13 2Z" fill="#a87c52"/><path d="M-11.500 1.500Q-12 -9 0 -10.300Q12 -9 11.500 1.500Q8.500 3 4.500 0H-4.500Q-8.500 3 -11.500 1.500Z" fill="${g('hongo')}"/><path d="M-9 1Q-6 -4 0 -4Q6 -4 9 1M-6 .5Q-3 -2 0 -2Q3 -2 6 .5" fill="none" stroke="#8d6a45" stroke-width="1.100"/>`;
const palta = `<path d="M0 -14Q6 -13 8 -4Q12 1 10 7Q7 13 0 13Q-7 13 -10 7Q-12 1 -8 -4Q-6 -13 0 -14Z" fill="#3a4a22"/><path d="M0 -12.500Q5 -11.500 6.700 -3.500Q10.500 1.500 8.700 6.500Q6 11.600 0 11.600Q-6 11.600 -8.700 6.500Q-10.500 1.500 -6.700 -3.500Q-5 -11.500 0 -12.500Z" fill="${g('palta')}"/><circle cy="4" r="5" fill="${g('carozo')}"/><ellipse cx="-1.700" cy="2" rx="1.400" ry=".9" fill="#e3b487" opacity=".8"/>`;
const puerro = `<ellipse rx="12" ry="10.500" fill="#7fa94f"/><ellipse rx="11" ry="9.500" fill="#cfe39b"/><g fill="none"><ellipse rx="9" ry="7.600" stroke="#8fb65c" stroke-width="1.100"/><ellipse rx="6.800" ry="5.600" fill="#edf4cd" stroke="#a7c974" stroke-width="1.100"/><ellipse rx="4.300" ry="3.400" fill="#f9fbe6" stroke="#bcd792"/><ellipse rx="1.800" ry="1.300" fill="#fffef4" stroke="#c9dfa5" stroke-width=".8"/></g>`;
const batata = `<ellipse rx="13" ry="10.500" fill="#9c4a4d"/><ellipse rx="11.800" ry="9.400" fill="${g('batata')}"/><ellipse rx="8.500" ry="6.300" fill="none" stroke="#ffd9a6" stroke-width=".8" opacity=".9"/><path d="M-6 -2l2 .5M3 -4l2 .3M5 2l2 -.4M-3 4l2 .3M0 -1l1.500 .4" stroke="#ffe3bd" stroke-width=".9" stroke-linecap="round"/>`;
const huevo = `<path d="M0 -13Q9 -11 10 1Q10 12 0 12.500Q-10 12 -10 1Q-9 -11 0 -13Z" fill="${g('clara')}" stroke="#d5cdb8" stroke-width=".7"/><circle cy="2.500" r="6" fill="${g('yema')}"/><ellipse cx="-2" cy=".3" rx="1.700" ry="1.100" fill="#fff3c0" opacity=".9"/>`;
const apio = `<path d="M-12 -3Q-10 9 0 9.500Q10 9 12 -3Q9.500 -6.500 7 -3Q5.500 3 0 3.300Q-5.500 3 -7 -3Q-9.500 -6.500 -12 -3Z" fill="#7dab49"/><path d="M-10.700 -3Q-9 7.500 0 8Q9 7.500 10.700 -3Q9.300 -4.800 8 -2.500Q6.300 4.500 0 4.800Q-6.300 4.500 -8 -2.500Q-9.300 -4.800 -10.700 -3Z" fill="#d6eaa2"/><g fill="#eef7cf" stroke="#9cc268" stroke-width=".5"><circle cx="-8.700" cy="1" r="1"/><circle cx="-5" cy="5" r="1"/><circle cy="6.500" r="1"/><circle cx="5" cy="5" r="1"/><circle cx="8.700" cy="1" r="1"/></g>`;
const remolacha = `<ellipse rx="12.500" ry="11" fill="#5d0c2f"/><ellipse rx="11.600" ry="10.100" fill="${g('remo')}"/><g fill="none" stroke="#e58bab" stroke-width=".9" opacity=".75"><ellipse rx="8.800" ry="7.500"/><ellipse rx="5.800" ry="4.800"/><ellipse rx="2.700" ry="2.200"/></g><path d="M-9 -5Q-5 -9 0 -9" stroke="#f3b3c9" stroke-width="1.200" stroke-linecap="round" fill="none"/>`;
const pollo = `<path d="M-13 3Q-12 -6 -4 -8Q3 -11 9 -6Q14 -2 12 4Q8 10 1 8Q-8 11 -13 3Z" fill="${g('pollo')}" stroke="#a96f34" stroke-width=".7"/><path d="M-9 2Q-3 -4 6 -4M-7 5Q0 0 9 0M-2 6Q4 3 9 4M-6 -3Q-2 -6 2 -7" fill="none" stroke="#fdf0d3" stroke-width="1.100" stroke-linecap="round"/><path d="M-10 4.500Q-4 0 3 -1.500M0 7Q5 4 10 3" fill="none" stroke="#b98242" stroke-width=".7"/>`;
const lente1 = `<ellipse rx="6" ry="4.800" fill="${g('lente')}" stroke="#5a3a1c" stroke-width=".5"/><ellipse cx="-1.700" cy="-1.600" rx="2" ry="1" fill="#efd2a2" opacity=".7"/>`;
const lenteja = en(-7, -4, -15, 1, lente1) + en(6, -5, 20, 1, lente1) + en(-6, 5, 20, 1, lente1) + en(7, 4, -20, 1, lente1) + en(0, 0, 5, 1.05, lente1);
const garb1 = `<path d="M-6.500 1Q-7 -6 0 -6.500Q3 -9 4 -5.500Q7 -3 6.500 1Q5.500 6.500 0 6.500Q-5.500 6.500 -6.500 1Z" fill="${g('garb')}" stroke="#a8792f" stroke-width=".5"/><path d="M1 -5.500Q-1 0 1 5" fill="none" stroke="#b98a3e" stroke-width=".8"/><ellipse cx="-3" cy="-2.500" rx="1.700" ry="1.100" fill="#fff3d0" opacity=".9"/>`;
const garbanzo = en(-7, -5, 0, 1, garb1) + en(7, -5, 40, 1, garb1) + en(-6, 7, -30, 1, garb1) + en(8, 6, 15, 1, garb1) + en(0, 0, -10, 1, garb1);
const zanahoria = `<ellipse rx="11" ry="9.500" fill="${g('zana')}" stroke="#c25c0c" stroke-width=".8"/><ellipse rx="5" ry="4.200" fill="#ffc36f" stroke="#f0973a" stroke-width=".9"/><path d="M0 -5.500V-8M0 5.500V8M-6 0H-9M6 0H9M-4.500 -4l-2 -1.700M4.500 4l2 1.700M4.500 -4l2 -1.700M-4.500 4l-2 1.700" stroke="#ffc985" stroke-width=".8" stroke-linecap="round"/>`;
const arve1 = `<circle r="5.600" fill="${g('arve')}" stroke="#4c7724" stroke-width=".4"/><ellipse cx="-1.900" cy="-2" rx="1.500" ry="1" fill="#f0fbcf" opacity=".9"/>`;
const arveja = en(-7, -4, 0, 1, arve1) + en(6, -5, 0, 1, arve1) + en(-5, 6, 0, 1, arve1) + en(7, 5, 0, 1, arve1) + en(0, 0, 0, 1.05, arve1);
const morron = `<path d="M-12 7Q-13 -8 1 -9Q13 -8 12 6Q9.500 9 7.500 6Q8 -3 0 -4Q-7 -3 -7.500 7Q-10 10 -12 7Z" fill="${g('morron')}"/><path d="M-10 4Q-10 -6 0 -7Q8 -7 10 0" fill="none" stroke="#ffb09a" stroke-width="1.200" stroke-linecap="round"/>`;
const poroto = `<ellipse rx="8" ry="6.600" fill="${g('soja')}" stroke="#c39a55" stroke-width=".5"/><ellipse cx="2" cy="3" rx="2.400" ry=".9" fill="#8a6433"/><ellipse cx="-3" cy="-3" rx="2.400" ry="1.300" fill="#fffbec" opacity=".85"/>`;
const soja = en(-7, -6, -20, 1, poroto) + en(8, -5, 25, 1, poroto) + en(-9, 8, 15, 1, poroto) + en(8, 9, -15, 1, poroto) + en(0, 2, 50, 1, poroto);

// ---- Fichas: el ingrediente entero, para la columna de arriba a la derecha ----
const horma = `<g stroke-linejoin="round"><path d="M-18 3L13 -12Q19 -6 18 1V12L-18 14Z" fill="#dca02c" stroke="#dca02c" stroke-width="1.500"/><path d="M-18 3L13 -12Q19 -6 18 1Z" fill="${g('que1')}"/><path d="M-18 3L18 1V12L-18 14Z" fill="${g('que2')}"/><path d="M-18 3L18 1" stroke="#fff3c2"/><g fill="#cf9526"><ellipse cx="-8" cy="8" rx="3.200" ry="2.800"/><ellipse cx="4" cy="6" rx="2.200" ry="2"/><ellipse cx="11" cy="9" rx="2.800" ry="2.300"/><ellipse cx="6" cy="-4" rx="3" ry="1.500"/></g><g fill="#eebd4c"><ellipse cx="-7.500" cy="8.700" rx="2.400" ry="2"/><ellipse cx="4.300" cy="6.500" rx="1.600" ry="1.400"/><ellipse cx="11.400" cy="9.500" rx="2.100" ry="1.600"/></g></g>`;
const pepita = `<path d="M0 -3.200Q2.300 0 0 3Q-2.300 0 0 -3.200Z" fill="#fbf0d2" stroke="#d6b67c" stroke-width=".5"/>`;
const tajada = `<path d="M-19 -9Q-19 15 0 16Q19 15 19 -9Q15 -12 11 -8Q9 2 0 2.500Q-9 2 -11 -8Q-15 -12 -19 -9Z" fill="#b8652a"/><path d="M-17.200 -8.500Q-17 13 0 14Q17 13 17.200 -8.500Q15 -10.500 12 -7.500Q10 4 0 4.500Q-10 4 -12 -7.500Q-15 -10.500 -17.200 -8.500Z" fill="${g('cal2')}"/><path d="M-12 -7.500Q-10 4 0 4.500Q10 4 12 -7.500" fill="none" stroke="#ffc877" stroke-width="2.200"/>` + en(-7, -2, 25, 1, pepita) + en(-2.5, 0.8, 75, 1, pepita) + en(3, 0.8, 110, 1, pepita) + en(7.5, -2.5, 150, 1, pepita);
let granos = '';
for (let y = 0; y < 9; y++)
  for (let x = -2; x <= 2; x++) {
    const w = 1 - Math.pow((y - 4.6) / 6.5, 2) * 0.55;
    granos += `<g transform="translate(${n1(x * 4.1 * w)} ${n1(-15 + y * 3.3 + Math.abs(x) * 0.5)}) scale(${(0.34 * w * (1 - Math.abs(x) * 0.08)).toFixed(2)} .24)"><path d="M0 9Q-8 8 -8 0Q-8 -9 0 -9Q8 -9 8 0Q8 8 0 9Z" fill="${g('choc')}" stroke="#c98a10" stroke-width="1.500"/><ellipse cx="-2.500" cy="-4" rx="2.500" ry="2" fill="#fffbe0" opacity=".85"/></g>`;
  }
const mazorca = `<g transform="rotate(28)"><path d="M0 -19Q10 -14 9.500 2Q8 14 0 15Q-8 14 -9.500 2Q-10 -14 0 -19Z" fill="#d99a17"/>${granos}<path d="M-1 18Q-15 14 -12 -5Q-7 6 -1 9Q-3 14 -1 18Z" fill="${g('hoja')}"/><path d="M1 18Q15 14 12 -5Q7 6 1 9Q3 14 1 18Z" fill="${g('hoja')}"/></g>`;
const bulbo = (carne: string, linea: string) => `<path d="M0 -19Q1.500 -13 7 -10Q17 -5 16 5Q14 15 0 15.500Q-14 15 -16 5Q-17 -5 -7 -10Q-1.500 -13 0 -19Z" fill="${g('piel')}"/><path d="M0 -13Q2 -10.500 6 -8.500Q14.500 -4 14 4.500Q12 13 0 13.500Q-12 13 -14 4.500Q-14.500 -4 -6 -8.500Q-2 -10.500 0 -13Z" fill="${carne}"/><g fill="none" stroke="${linea}" stroke-width=".9"><path d="M0 -9.500Q11 -5 10.500 4Q9 10.500 0 11Q-9 10.500 -10.500 4Q-11 -5 0 -9.500Z"/><path d="M0 -6Q7.500 -2.500 7 4Q6 8.300 0 8.500Q-6 8.300 -7 4Q-7.500 -2.500 0 -6Z"/><path d="M0 -2.500Q4 0 3.700 3.700Q3 6 0 6Q-3 6 -3.700 3.700Q-4 0 0 -2.500Z"/></g><path d="M-3 15.500l-1 3M0 15.500v3.500M3 15.500l1 3" stroke="#b08a4e" stroke-width=".8"/>`;
const pata = `<g transform="rotate(35)"><path d="M-2.500 5H2.500L3 16Q6 17 4.500 19.500Q2 21 0 19Q-2 21 -4.500 19.500Q-6 17 -3 16Z" fill="#fbf4e4" stroke="#d8c8a4" stroke-width=".7"/><path d="M0 -19Q12 -18 11.500 -6Q10 5 3.500 9H-3.500Q-10 5 -11.500 -6Q-12 -18 0 -19Z" fill="${g('asado')}"/><path d="M-7 -8Q-7 -14 -1 -15" fill="none" stroke="#ffdba0" stroke-width="2" stroke-linecap="round"/></g>`;
const zanaEntera = `<g transform="rotate(38)"><path d="M0 -8Q-3 -17 -8 -18M0 -8Q0 -18 1 -21M0 -8Q3 -16 8 -17" fill="none" stroke="#5f9a3a" stroke-width="2.600" stroke-linecap="round"/><path d="M-7 -8Q0 -12 7 -8Q8 4 0 20Q-8 4 -7 -8Z" fill="${g('zana')}"/><path d="M-6 -3h4M1 1h4M-4 6h4M0 11h2" stroke="#c9600f" stroke-width=".9" stroke-linecap="round"/></g>`;
const chaucha = `<g transform="rotate(-25)"><path d="M-20 0Q-10 -12 4 -10Q16 -9 20 -1Q12 9 0 9Q-13 9 -20 0Z" fill="#5c9136"/><path d="M-16 0Q-8 -8 3 -7Q13 -6 16 -1Q10 5 0 5.500Q-10 5.500 -16 0Z" fill="#a8cf65"/>${en(-9, -0.5, 0, 0.75, arve1)}${en(-1, -1, 0, 0.9, arve1)}${en(8, -1, 0, 0.8, arve1)}</g>`;
let espiga = `<path d="M0 21V-10" stroke="#b98a36" stroke-width="1.800"/>`;
for (let i = 0; i < 5; i++)
  for (const lado of [-1, 1])
    espiga += `<g transform="translate(${lado * 4} ${8 - i * 5.500}) rotate(${lado * 28})"><ellipse rx="3" ry="5.200" fill="${g('trigo')}" stroke="#a87a2c" stroke-width=".5"/></g>`;
espiga = `<g transform="rotate(18)">${espiga}<ellipse cy="-18" rx="2.800" ry="5" fill="${g('trigo')}" stroke="#a87a2c" stroke-width=".5"/></g>`;

const PIEZAS: Record<string, string> = {
  broc, cala, queso, roque, choc, ceb, cebcar, verdura, ricota: grumos, nuez, jamon, cibou, zapallito, tomate, albahaca,
  hongo, palta, puerro, batata, huevo, apio, remolacha, pollo, lenteja, garbanzo, zanahoria, arveja, morron, soja,
  horma, tajada, mazorca, pata, zanaEntera, chaucha, espiga,
  bulbo: bulbo('#fdf7e6', '#d8c08c'),
  bulboCar: bulbo('#e0a051', '#9a5a1c'),
};
// Mezclas: se arman con las piezas de arriba.
const MEZCLAS: Record<string, string> = {
  vegetales: usa('zapallito', -7, -6, 0, 0.75) + usa('zanahoria', 8, -5, 0, 0.75) + usa('morron', 0, 7, 0, 0.8),
  cuatro: usa('queso', -8, -5, 0, 0.75) + usa('roque', 8, -5, 0, 0.75) + usa('ricota', -7, 8, 0, 0.6) + usa('queso', 7, 8, 0, 0.7),
};

const simbolo = ([id, dibujo]: [string, string]) => `<g id="fmi-${id}">${dibujo}</g>`;
export const SIMBOLOS_INGREDIENTES =
  GRADIENTES + Object.entries(PIEZAS).map(simbolo).join('') + Object.entries(MEZCLAS).map(simbolo).join('');
