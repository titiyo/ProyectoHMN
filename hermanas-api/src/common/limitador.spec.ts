import { Limitador } from './limitador';

describe('Limitador', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('corta al pasar el máximo, por separado para cada clave', () => {
    const l = new Limitador(2, 1000, 'basta');
    l.intentar('a');
    l.intentar('a');
    expect(() => l.intentar('a')).toThrow('basta');
    expect(() => l.intentar('b')).not.toThrow();
  });

  it('deja pasar de nuevo cuando termina la ventana', () => {
    const l = new Limitador(1, 1000, 'basta');
    l.intentar('a');
    jest.advanceTimersByTime(1001);
    expect(() => l.intentar('a')).not.toThrow();
  });

  it('olvidar reinicia la cuenta', () => {
    const l = new Limitador(1, 1000, 'basta');
    l.intentar('a');
    l.olvidar('a');
    expect(() => l.intentar('a')).not.toThrow();
  });
});
