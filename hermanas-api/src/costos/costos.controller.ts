import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import {
  validarAlgunCambio,
  validarCampos,
  validarEntero,
  validarPrecio,
  validarTexto,
} from '../common/validaciones';
import { CostosService, DatosInsumo, DatosRenglon } from './costos.service';
import { MEDIDAS } from './entities/insumo.entity';

const MAX_CANTIDAD = 10_000_000; // 10 toneladas en gramos: más que eso es un error de tipeo

function validarCantidad(valor: unknown, campo: string): number {
  if (typeof valor !== 'number' || !Number.isFinite(valor) || valor < 0 || valor > MAX_CANTIDAD) {
    throw new BadRequestException(`${campo} debe ser un número entre 0 y ${MAX_CANTIDAD}`);
  }
  return valor;
}

function validarPorcentaje(valor: unknown, campo: string): number {
  const n = validarEntero(valor, campo);
  // Con 100 se dividiría por cero (todo desperdicio, o ganancia sin costo).
  if (n > 95) throw new BadRequestException(`${campo} no puede ser más de 95`);
  return n;
}

function validarLista(valor: unknown, campo: string, max: number): any[] {
  if (!Array.isArray(valor) || valor.length > max) {
    throw new BadRequestException(`${campo} debe ser una lista de hasta ${max}`);
  }
  return valor;
}

// Costos y recetas. Sin @Public(): solo se ve con la sesión del panel.
@Controller('costos')
export class CostosController {
  constructor(private readonly costos: CostosService) {}

  private limpiarInsumo(dto: any, esAlta: boolean): DatosInsumo {
    validarCampos(dto, ['nombre', 'medida', 'compra', 'precio', 'desperdicio']);
    const limpio: DatosInsumo = {};
    if (esAlta || dto.nombre !== undefined) limpio.nombre = validarTexto(dto.nombre, 'nombre', 60);
    if (dto.medida !== undefined) {
      if (!MEDIDAS.includes(dto.medida)) {
        throw new BadRequestException(`medida debe ser una de: ${MEDIDAS.join(', ')}`);
      }
      limpio.medida = dto.medida;
    }
    if (dto.compra !== undefined) {
      limpio.compra = validarCantidad(dto.compra, 'La cantidad que comprás');
      if (limpio.compra === 0) throw new BadRequestException('La cantidad que comprás debe ser mayor a 0');
    }
    if (dto.precio !== undefined) limpio.precio = validarPrecio(dto.precio, 'precio');
    if (dto.desperdicio !== undefined) {
      limpio.desperdicio = validarPorcentaje(dto.desperdicio, 'Lo que se tira');
    }
    return limpio;
  }

  private limpiarReceta(body: any): DatosRenglon[] {
    validarCampos(body, ['renglones']);
    const lista = validarLista(body.renglones, 'renglones', 60).map((r) => {
      validarCampos(r, ['insumoId', 'desde', 'hasta']);
      const desde = validarCantidad(r.desde, 'La cantidad');
      const hasta = r.hasta === null || r.hasta === undefined ? null : validarCantidad(r.hasta, 'La cantidad');
      if (hasta !== null && hasta < desde) {
        throw new BadRequestException('En "entre X y Y", el segundo número tiene que ser el más grande.');
      }
      return { insumoId: validarEntero(r.insumoId, 'insumoId'), desde, hasta: hasta === desde ? null : hasta };
    });
    if (new Set(lista.map((r) => r.insumoId)).size !== lista.length) {
      throw new BadRequestException('Hay un ingrediente repetido en la receta.');
    }
    return lista;
  }

  @Get()
  todo() {
    return this.costos.todo();
  }

  // Uno o varios: { "insumos": [{ "nombre": "Queso cremoso", "compra": 1000, "precio": 8000 }] }
  @Post('insumos')
  crear(@Body() body: any) {
    validarCampos(body, ['insumos']);
    const lista = validarLista(body.insumos, 'insumos', 100);
    if (lista.length === 0) throw new BadRequestException('No mandaste ningún ingrediente.');
    return this.costos.crearInsumos(lista.map((d) => this.limpiarInsumo(d, true)));
  }

  @Patch('insumos/:id')
  editar(@Param('id', ParseIntPipe) id: number, @Body() dto: any) {
    const limpio = this.limpiarInsumo(dto, false);
    validarAlgunCambio(limpio);
    return this.costos.editarInsumo(id, limpio);
  }

  @Delete('insumos/:id')
  borrar(@Param('id', ParseIntPipe) id: number) {
    return this.costos.borrarInsumo(id);
  }

  @Put('recetas/categoria/:id')
  recetaCategoria(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    return this.costos.guardarReceta('categoria', id, this.limpiarReceta(body));
  }

  @Put('recetas/variedad/:id')
  recetaVariedad(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    return this.costos.guardarReceta('variedad', id, this.limpiarReceta(body));
  }

  @Put('margen')
  margen(@Body() body: any) {
    validarCampos(body, ['margen']);
    return this.costos.guardarMargen(validarPorcentaje(body.margen, 'La ganancia que querés'));
  }
}
