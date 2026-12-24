import { Variedad } from '../variedades/entities/variedad.entity';
import { Presentacion } from '../presentaciones/entities/presentacion.entity';
import { esPorEncargue, precioEfectivo, precioObligatorio } from './precios';
import { slug } from './slug';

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
  it('saca tildes, espacios y símbolos', () => {
    expect(slug('¡Milanesas de Garbanzó!')).toBe('milanesas-de-garbanzo');
  });
});
