import { Variedad } from '../variedades/entities/variedad.entity';
import { Presentacion } from '../presentaciones/entities/presentacion.entity';
import { esPorEncargue, precioEfectivo, precioObligatorio } from './precios';
import { slug, slugsUnicos } from './slug';

const docena = { id: 2, nombre: 'docena', precio: 9000 } as Presentacion;
const sinPrecio = { id: 3, nombre: 'caja', precio: null } as Presentacion;
const variedad = (datos: object) =>
  ({ nombre: 'Brócoli', precios: [], porEncargue: null, categoria: { porEncargue: true }, ...datos }) as unknown as Variedad;

describe('precios', () => {
  it('el precio propio de la variedad pisa el de la presentación', () => {
    expect(precioEfectivo(variedad({ precios: [{ presentacionId: 2, precio: 9500 }] }), docena)).toBe(9500);
    expect(precioEfectivo(variedad({}), docena)).toBe(9000);
  });

  it('sin precio cargado no deja vender', () => {
    expect(() => precioObligatorio(variedad({}), sinPrecio)).toThrow('no tiene precio');
  });

  it('por encargue: hereda de la categoría salvo que la variedad diga otra cosa', () => {
    expect(esPorEncargue(variedad({}))).toBe(true);
    expect(esPorEncargue(variedad({ porEncargue: false }))).toBe(false);
  });
});

describe('slug', () => {
  it('a dos productos que quedarían con la misma dirección les suma el id', () => {
    const items = [{ id: 1, nombre: 'Pollo' }, { id: 2, nombre: '¡Pollo!' }, { id: 3, nombre: 'Verdura' }, { id: 4, nombre: '???' }];
    expect(slugsUnicos(items)).toEqual(['pollo-1', 'pollo-2', 'verdura', 'producto-4']);
  });

  it('saca tildes, espacios y símbolos', () => {
    expect(slug('¡Milanesas de Garbanzó!')).toBe('milanesas-de-garbanzo');
  });
});
