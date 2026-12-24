import { HttpException, HttpStatus } from '@nestjs/common';

// Límite de intentos por clave (la IP): como mucho "max" dentro de "ventanaMs".
// En memoria: alcanza para un solo servidor (Render gratis) y se limpia solo al reiniciar.
export class Limitador {
  private readonly intentos = new Map<string, number[]>();

  constructor(
    private readonly max: number,
    private readonly ventanaMs: number,
    private readonly mensaje: string,
  ) {}

  // Anota un intento, o corta con 429 si la clave ya llegó al máximo.
  intentar(clave: string) {
    const ahora = Date.now();
    const recientes = this.vigentes(clave, ahora);
    if (recientes.length >= this.max) {
      throw new HttpException(this.mensaje, HttpStatus.TOO_MANY_REQUESTS);
    }
    recientes.push(ahora);
    this.intentos.set(clave, recientes);
    // Sin esto, cada IP que pasó alguna vez quedaría guardada para siempre.
    if (this.intentos.size > 1000) this.limpiar(ahora);
  }

  olvidar(clave: string) {
    this.intentos.delete(clave);
  }

  private vigentes(clave: string, ahora: number) {
    return (this.intentos.get(clave) ?? []).filter((t) => ahora - t < this.ventanaMs);
  }

  private limpiar(ahora: number) {
    for (const clave of this.intentos.keys()) {
      if (this.vigentes(clave, ahora).length === 0) this.intentos.delete(clave);
    }
  }
}
