import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CostosController } from './costos.controller';
import { CostosService } from './costos.service';
import { Insumo } from './entities/insumo.entity';
import { RenglonReceta } from './entities/renglon-receta.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Insumo, RenglonReceta])],
  controllers: [CostosController],
  providers: [CostosService],
})
export class CostosModule {}
