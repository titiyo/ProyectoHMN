import { diasDeRetiro } from './retiro';

describe('diasDeRetiro', () => {
  it('a la mañana ofrece hoy con todos los horarios', () => {
    const [hoy] = diasDeRetiro(new Date(2026, 11, 21, 9, 0)); // lunes
    expect(hoy.texto).toBe('Hoy, lun 21/12');
    expect(hoy.horarios.length).toBe(4);
  });

  it('hoy no ofrece horarios que pasaron o están por terminar', () => {
    const [hoy] = diasDeRetiro(new Date(2026, 11, 21, 13, 10));
    expect(hoy.horarios).toEqual(['17:30 a 19:00', '19:00 a 20:30']);
  });

  it('con el local cerrado, arranca en el próximo día abierto', () => {
    expect(diasDeRetiro(new Date(2026, 11, 21, 20, 15))[0].texto).toBe('Mañana, mar 22/12');
    expect(diasDeRetiro(new Date(2026, 11, 26, 14, 0))[0].texto).toBe('lun 28/12'); // sábado a la tarde
  });

  it('saltea domingos, Navidad y Año Nuevo, y siempre da 6 días', () => {
    const dias = diasDeRetiro(new Date(2026, 11, 24, 21, 0));
    expect(dias.map((d) => d.valor)).toEqual(['sáb 26/12', 'lun 28/12', 'mar 29/12', 'mié 30/12', 'jue 31/12', 'sáb 2/1']);
    expect(dias[0].horarios).toEqual(['10:00 a 11:30', '11:30 a 13:00']);
  });
});
