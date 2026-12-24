import { Request } from 'express';
import { ipCliente } from './ip-cliente';

const pedido = { ip: '10.0.0.1', headers: { 'cf-connecting-ip': '200.1.2.3' } } as unknown as Request;

describe('ipCliente', () => {
  const antes = process.env.RENDER;
  afterEach(() => {
    if (antes === undefined) delete process.env.RENDER;
    else process.env.RENDER = antes;
  });

  it('en Render usa la IP que informa Cloudflare', () => {
    process.env.RENDER = 'true';
    expect(ipCliente(pedido)).toBe('200.1.2.3');
  });

  it('fuera de Render ignora ese header, porque se puede inventar', () => {
    delete process.env.RENDER;
    expect(ipCliente(pedido)).toBe('10.0.0.1');
  });
});
