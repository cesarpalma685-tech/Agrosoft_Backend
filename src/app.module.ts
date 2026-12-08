import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_GUARD } from "@nestjs/core";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AvisosProgramadosModule } from "./avisos_programados/avisos-programados.module";
import { JwtAuthGuard } from "./identidad/usuarios/infraestructure/security/jwt-auth.guard";
import { RolesGuard } from "./identidad/usuarios/infraestructure/security/roles.guard";
import { PermisosGuard } from "./identidad/usuarios/infraestructure/security/permisos.guard";
import { IdentidadModule } from "./identidad/identidad.module";
import { ProduccionModule } from "./produccion/produccion.module";
import { WikiAgronomiaModule } from "./wiki_agronomia/wiki_agronomia.module";
import { IotModule } from "./iot/iot.module";
import { TerritorioModule } from "./territorio/territorio.module";
import { ComercialModule } from "./comercial/comercial.module";
import { InventarioModule } from "./inventario/inventario.module";
import { FormacionModule } from "./formacion/formacion.module";
import { CatalogosModule } from "./catalogos/catalogos.module";
import { ProduccionActividadesModule } from "./actividades_detalles/produccion_actividades.module";
import { RiegoModule } from "./riego/riego.module";
import { TelegramModule } from "./telegram/telegram.module";
import { AsistenteModule } from "./asistente/asistente.module";

@Module({
  imports: [
    ConfigModule.forRoot(),
    TypeOrmModule.forRoot({
      type: "postgres",
      host: process.env.DB_HOST,
      port: parseInt(process.env.DB_PORT ?? "5432"),
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      autoLoadEntities: true,
      synchronize:false,
    }),
    FormacionModule,
    IdentidadModule,
    ProduccionModule,
    WikiAgronomiaModule,
    CatalogosModule,
    IotModule,
    TerritorioModule,
    ComercialModule,
    InventarioModule,
    ProduccionActividadesModule,
    AvisosProgramadosModule,
    RiegoModule,
    TelegramModule,
    AsistenteModule,
  ],
  controllers: [],
  // Orden importante: primero se autentica (JWT) y luego se valida el rol (@Roles).
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: RolesGuard },
    { provide: APP_GUARD, useClass: PermisosGuard },
  ],
})
export class AppModule {}
