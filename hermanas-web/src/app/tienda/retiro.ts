// Días y horarios para retirar en el local. Todo sale de la hora que se le pasa ("ahora"),
// así se puede probar con cualquier fecha (ver retiro.spec.ts).

const DIAS = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const CERRADO = ['25/12', '1/1']; // además de los domingos
const CUANTOS = 6; // días que se ofrecen
const MARGEN = 30; // minutos: no se ofrece un horario que está por terminar

// [texto, minuto del día en que termina]
const SEMANA: [string, number][] = [
  ['9:30 a 11:30', 11 * 60 + 30],
  ['11:30 a 13:30', 13 * 60 + 30],
  ['17:30 a 19:00', 19 * 60],
  ['19:00 a 20:30', 20 * 60 + 30],
];
const SABADO: [string, number][] = [
  ['10:00 a 11:30', 11 * 60 + 30],
  ['11:30 a 13:00', 13 * 60],
];

export interface DiaRetiro {
  valor: string; // "sáb 1/11"
  texto: string; // "Hoy, sáb 1/11"
  horarios: string[]; // si es hoy, solo los que todavía no pasaron
}

export function diasDeRetiro(ahora: Date): DiaRetiro[] {
  const lista: DiaRetiro[] = [];
  const minutos = ahora.getHours() * 60 + ahora.getMinutes();
  for (let i = 0; lista.length < CUANTOS; i++) {
    const d = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate() + i);
    const fecha = `${d.getDate()}/${d.getMonth() + 1}`;
    if (d.getDay() === 0 || CERRADO.includes(fecha)) continue;
    const horarios = (d.getDay() === 6 ? SABADO : SEMANA)
      .filter(([, fin]) => i > 0 || fin - minutos >= MARGEN)
      .map(([texto]) => texto);
    if (horarios.length === 0) continue; // hoy ya cerró
    const valor = `${DIAS[d.getDay()]} ${fecha}`;
    lista.push({ valor, texto: (['Hoy, ', 'Mañana, '][i] ?? '') + valor, horarios });
  }
  return lista;
}
