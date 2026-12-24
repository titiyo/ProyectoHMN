import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

// IP real de quien hace el pedido, para los límites por IP.
// En Render hay varios intermediarios adelante (Cloudflare y el propio Render), así que
// request.ip puede ser la de un intermediario: todos los clientes compartirían el límite.
// Cloudflare manda la verdadera en "cf-connecting-ip" y pisa la que invente el cliente.
// Fuera de Render ese header lo podría inventar cualquiera, por eso ahí no se mira.
export function ipCliente(request: Request): string {
  const cf = request.headers['cf-connecting-ip'];
  if (process.env.RENDER && typeof cf === 'string' && cf !== '') return cf;
  return request.ip ?? 'desconocida';
}

// Uso en un controller: metodo(@IpCliente() ip: string)
export const IpCliente = createParamDecorator((_: unknown, ctx: ExecutionContext) =>
  ipCliente(ctx.switchToHttp().getRequest<Request>()),
);
