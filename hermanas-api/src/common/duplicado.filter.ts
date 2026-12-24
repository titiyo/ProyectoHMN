import { ArgumentsHost, Catch, ExceptionFilter, Logger } from '@nestjs/common';
import { Response } from 'express';
import { QueryFailedError } from 'typeorm';

// Filtro global para los errores que tira la base de datos.
// Traduce los que se pueden explicar a un mensaje entendible; el resto es un 500.
//
// Nombres repetidos (23505):
// Los servicios ya chequean nombres repetidos antes de guardar, pero si llegan dos
// altas iguales al mismo tiempo, las dos pasan el chequeo y la segunda la frena la
// restricción UNIQUE de Postgres. Sin este filtro eso sería un 500 ("error interno");
// con él es un 409 entendible, igual que el chequeo normal.
const CONOCIDOS: Record<string, [number, string, string]> = {
  '23505': [409, 'Conflict', 'Ya existe un registro con ese nombre.'], // unique_violation
  '22003': [400, 'Bad Request', 'Hay un número demasiado grande.'], // no entra en la columna
  '22021': [400, 'Bad Request', 'El texto tiene caracteres que no se pueden guardar.'],
  '40P01': [409, 'Conflict', 'Se cruzó con otro cambio al mismo tiempo; probá de nuevo.'], // deadlock
};

@Catch(QueryFailedError)
export class DuplicadoFilter implements ExceptionFilter {
  private readonly logger = new Logger('BaseDeDatos');

  catch(error: QueryFailedError & { code?: string }, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const conocido = CONOCIDOS[error.code ?? ''];
    if (conocido) {
      const [statusCode, nombre, message] = conocido;
      res.status(statusCode).json({ statusCode, error: nombre, message });
      return;
    }
    // Cualquier otro error de la base: se registra y se responde 500 como siempre,
    // sin mostrarle al cliente el detalle de SQL.
    this.logger.error(error.message);
    res.status(500).json({ statusCode: 500, message: 'Internal server error' });
  }
}
