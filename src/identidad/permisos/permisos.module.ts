import { Module } from "@nestjs/common";
import { TypeOrmModule } from "@nestjs/typeorm";

import { PermisoOrmEntity } from "./infraestructure/persistence/permiso.orm-entity";
import { PermisoTypeOrmRepository } from "./infraestructure/repositories/permiso-typeorm.repository";

import { PermisoRepository } from "./aplication/ports/permisos.repository";
import { PermisosSeeder } from "./infraestructure/seeders/permisos.seeder";
import { AdministrarPermisosUseCase } from "./aplication/use-cases/administrar-permisos.usecase";
import { RolModule } from "../roles/roles.module";
import { RolOrmEntity } from "../roles/infraestructure/persistence/rol.orm-entity";
import { RolPermisoOrmEntity } from "../rol-permisos/infraestructure/persistence/rol_permisos.orm-entity";

import { PermisosController } from "./infraestructure/controllers/permisos.controller";

import { CrearPermisoUseCase } from "./aplication/use-cases/crear-permiso.usecase";
import { ActualizarPermisoUseCase } from "./aplication/use-cases/actualizar-permiso.usecase";
import { EliminarPermisoUseCase } from "./aplication/use-cases/eliminar-permiso.usecase";

@Module({
  imports: [TypeOrmModule.forFeature([PermisoOrmEntity, RolOrmEntity, RolPermisoOrmEntity]), RolModule],

  controllers: [PermisosController],

  providers: [
    CrearPermisoUseCase,
    ActualizarPermisoUseCase,
    EliminarPermisoUseCase,
    PermisosSeeder,
    AdministrarPermisosUseCase,
    {
      provide: PermisoRepository,
      useClass: PermisoTypeOrmRepository,
    },
  ],

  exports: [PermisoRepository],
})
export class PermisoModule {}
