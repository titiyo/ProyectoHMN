import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { DuplicadoFilter } from './common/duplicado.filter';
import { NextFunction, Request, Response } from 'express';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Render pone un proxy adelante. La IP real del cliente sale de common/ip-cliente.ts.
  const express = app.getHttpAdapter().getInstance();
  express.set('trust proxy', 1);
  express.disable('x-powered-by'); // no contar con qué está hecha

  // Cabeceras de seguridad. Las de la web están en netlify.toml.
  app.use((_req: Request, res: Response, next: NextFunction) => {
    res.setHeader('X-Content-Type-Options', 'nosniff'); // no adivinar el tipo de archivo
    res.setHeader('X-Frame-Options', 'DENY'); // no mostrarla dentro de otra página
    res.setHeader('Strict-Transport-Security', 'max-age=31536000'); // siempre por https
    res.setHeader('Referrer-Policy', 'no-referrer');
    next();
  });

  // CORS: qué sitios pueden llamar a la API desde el navegador.
  // FRONT_URL = lista separada por comas, ej:
  //   https://hermanas.netlify.app,https://hermanas.dpdns.org
  // Sin FRONT_URL (desarrollo) se permite cualquiera.
  const origenes = process.env.FRONT_URL?.split(',')
    .map((o) => o.trim().replace(/\/$/, '')) // sin barra final: el navegador no la manda
    .filter(Boolean);
  app.enableCors({ origin: origenes?.length ? origenes : true });

  // Nombres repetidos que llegan a la base al mismo tiempo → 409 en vez de 500.
  app.useGlobalFilters(new DuplicadoFilter());

  // Render asigna el puerto en la variable PORT.
  await app.listen(process.env.PORT ?? 3000);
}
void bootstrap();
