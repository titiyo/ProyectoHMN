import test from 'node:test';
import assert from 'node:assert/strict';
import { calcularCosto, costoPorMedida, margen, precioSugerido } from './calculo.ts';
import type { Insumo } from './calculo.ts';

const insumo = (id: number, precio: number | null, mas: Partial<Insumo> = {}): Insumo => ({
  id, nombre: `i${id}`, medida: 'g', compra: 1000, precio, desperdicio: 0, ...mas,
});
const mapa = (...l: Insumo[]) => new Map(l.map((i) => [i.id, i]));

test('100 g de algo de $ 8000 el kilo cuestan $ 800', () => {
  const c = calcularCosto([{ insumoId: 1, desde: 100, hasta: null }], [], mapa(insumo(1, 8000)));
  assert.equal(c.medio, 800);
  assert.equal(c.completo, true);
});

test('entre 100 y 150 g da un rango y su promedio', () => {
  const c = calcularCosto([{ insumoId: 1, desde: 100, hasta: 150 }], [], mapa(insumo(1, 8000)));
  assert.deepEqual([c.min, c.medio, c.max], [800, 1000, 1200]);
});

test('lo que se tira encarece lo que se usa', () => {
  assert.equal(costoPorMedida(insumo(1, 800, { desperdicio: 20 })), 1);
});

test('la variedad cambia, saca y agrega sobre lo que llevan todas', () => {
  const base = [1, 2, 3].map((insumoId) => ({ insumoId, desde: 100, hasta: null }));
  const propia = [
    { insumoId: 1, desde: 150, hasta: null }, // usa más
    { insumoId: 2, desde: 0, hasta: null }, // no lleva
    { insumoId: 4, desde: 10, hasta: null }, // agrega
  ];
  const c = calcularCosto(base, propia, mapa(insumo(1, 1000), insumo(2, 1000), insumo(3, 1000), insumo(4, 1000)));
  assert.deepEqual(c.renglones.map((r) => [r.insumo.id, r.medio, r.propio]), [[1, 150, true], [3, 100, false], [4, 10, true]]);
});

test('sin precio o sin receta, el costo no está completo', () => {
  assert.equal(calcularCosto([{ insumoId: 1, desde: 1, hasta: null }], [], mapa(insumo(1, null))).completo, false);
  assert.equal(calcularCosto([], [], mapa()).completo, false);
});

test('simular una suba solo toca ese ingrediente', () => {
  const base = [1, 2].map((insumoId) => ({ insumoId, desde: 100, hasta: null }));
  assert.equal(calcularCosto(base, [], mapa(insumo(1, 1000), insumo(2, 1000)), { 1: 50 }).medio, 250);
});

test('margen y precio sugerido', () => {
  assert.equal(margen(2000, 1500), 25);
  assert.equal(margen(1000, 1500), -50);
  assert.equal(precioSugerido(1000, 50), 2000);
  assert.equal(precioSugerido(1010, 50), 2100);
  assert.equal(precioSugerido(700, 30), 1000); // 700/0.7 da 1000,0000000000001
});
