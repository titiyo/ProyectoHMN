// Genera las imágenes 3D de la tienda (no se usa en el deploy, solo en la compu).
//   node render3d/render.mjs soja-brocoli            una
//   node render3d/render.mjs soja-brocoli otra …     varias (de a una)
//   node render3d/render.mjs --rapido soja-brocoli   solo la imagen quieta, para ir probando
//   node render3d/render.mjs --solomov soja-brocoli  solo el movimiento
// Deja en hermanas-web/public/3d/ <nombre>.webp y <nombre>-mov.mp4 (se cierra y se abre, 60 por segundo).
// Usa Chrome sin ventana y la placa de video; preparar cada escena tarda cerca de medio minuto
// y el movimiento, unos 3 minutos más. "qp" es la calidad del video: más bajo, mejor y más pesado.
//
// Para sumar un producto: 1) una línea en recetas.js, 2) correr esto,
// 3) su nombre en MODELOS de hermanas-web/src/app/tienda/vistas.ts.
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const SALIDA = path.join(AQUI, '../hermanas-web/public/3d');
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const rapido = process.argv.includes('--rapido');
const solomov = process.argv.includes('--solomov');
const nombres = process.argv.slice(2).filter((a) => !a.startsWith('--'));
if (nombres.length === 0) {
  console.log('Decime cuál: node render3d/render.mjs soja-brocoli');
  process.exit(1);
}
fs.mkdirSync(SALIDA, { recursive: true });

let terminar; // se llama cuando la página avisa que terminó (o que falló)
const servidor = http.createServer((pedido, respuesta) => {
  const nombre = path.basename(pedido.url.split('?')[0]);
  if (pedido.method === 'POST') {
    const partes = [];
    pedido.on('data', (p) => partes.push(p));
    pedido.on('end', () => {
      const cuerpo = Buffer.concat(partes);
      if (nombre === 'log') {
        const texto = cuerpo.toString().trim();
        console.log(texto);
        if (/ (FIN|ERROR)/.test(texto)) terminar?.();
      } else if (/^[\w-]+\.(webp|mp4)$/.test(nombre)) fs.writeFileSync(path.join(SALIDA, nombre), cuerpo);
      respuesta.end();
    });
    return;
  }
  const archivo = path.join(AQUI, nombre);
  if (!nombre || !fs.existsSync(archivo)) return respuesta.writeHead(404).end();
  const tipo = { '.html': 'text/html', '.js': 'text/javascript' }[path.extname(archivo)] ?? 'text/plain';
  respuesta.writeHead(200, { 'content-type': tipo }).end(fs.readFileSync(archivo));
});
await new Promise((listo) => servidor.listen(0, '127.0.0.1', listo));

for (const n of nombres) {
  const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'render3d-'));
  const calidad = rapido ? 'q=40&cuadros=1&n=0' : 'q=100&cuadros=73&n=28&qp=29';
  const chrome = spawn(CHROME, [
    '--headless=new', '--no-first-run', `--user-data-dir=${perfil}`, '--use-angle=d3d11', '--force_high_performance_gpu',
    `http://127.0.0.1:${servidor.address().port}/pagina.html?que=${n}&${calidad}${solomov ? '&solomov' : ''}`,
  ]);
  await new Promise((r) => { terminar = r; chrome.once('exit', r); chrome.once('error', (e) => { console.log(e.message); r(); }); });
  const cerrado = new Promise((r) => (chrome.exitCode !== null ? r() : chrome.once('exit', r)));
  chrome.kill();
  await cerrado;
  try { fs.rmSync(perfil, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); } catch { /* queda en temporales */ }
}
servidor.close();
