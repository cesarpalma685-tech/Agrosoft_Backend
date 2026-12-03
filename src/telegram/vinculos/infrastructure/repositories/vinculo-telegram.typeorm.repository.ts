import { Injectable } from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { In, Repository } from "typeorm";

import { VinculoTelegramRepositoryPort } from "../../application/ports/vinculo-telegram.repository.port";
import { VinculoTelegram } from "../../domain/entities/vinculo-telegram.entity";
import { VinculoTelegramOrmEntity } from "../persistence/vinculo-telegram.orm-entity";
import { UsuarioOrmEntity } from "../../../../identidad/usuarios/infraestructure/persistence/usuario.orm-entity";
import { RolNombre } from "../../../../identidad/roles/domain/enums/rol-nombre.enum";

@Injectable()
export class VinculoTelegramTypeormRepository implements VinculoTelegramRepositoryPort {
  constructor(
    @InjectRepository(VinculoTelegramOrmEntity)
    private readonly repository: Repository<VinculoTelegramOrmEntity>,
  ) {}

  async buscarPorUsuario(usuarioId: number): Promise<VinculoTelegram | null> {
    return await this.repository.findOne({ where: { usuarioId } });
  }

  async buscarPorCodigo(codigo: string): Promise<VinculoTelegram | null> {
    return await this.repository.findOne({ where: { codigo } });
  }

  async buscarPorChat(chatId: string): Promise<VinculoTelegram | null> {
    const fila = await this.repository.findOne({
      where: { chatId, usuario: { estado: "activo" } },
      relations: { usuario: true },
    });
    if (!fila) return null;
    const { usuario, ...vinculo } = fila;
    return {
      ...vinculo,
      usuarioNombre: `${usuario.nombre} ${usuario.apellido}`.trim(),
    };
  }

  async guardarCodigo(
    usuarioId: number,
    codigo: string,
    expira: Date,
  ): Promise<void> {
    await this.repository.upsert({ usuarioId, codigo, codigoExpira: expira }, [
      "usuarioId",
    ]);
  }

  async confirmar(
    id: number,
    chatId: string,
    username: string | null,
  ): Promise<void> {
    await this.repository.update(id, {
      chatId,
      username,
      vinculadoEn: new Date(),
      codigo: null,
      codigoExpira: null,
    });
  }

  async quitarChat(chatId: string): Promise<void> {
    await this.repository.update(
      { chatId },
      { chatId: null, vinculadoEn: null },
    );
  }

  async eliminarPorUsuario(usuarioId: number): Promise<void> {
    await this.repository.delete({ usuarioId });
  }

  async chatsDeUsuarios(usuarioIds: number[]): Promise<string[]> {
    if (usuarioIds.length === 0) return [];
    const filas = await this.repository.find({
      where: { usuarioId: In(usuarioIds), usuario: { estado: "activo" } },
      relations: { usuario: true },
    });
    return filas.map((f) => f.chatId).filter((c): c is string => Boolean(c));
  }

  async idsAdministradoresActivos(): Promise<number[]> {
    const filas = await this.repository.manager
      .getRepository(UsuarioOrmEntity)
      .createQueryBuilder("u")
      .innerJoin("u.rol", "r")
      .select("u.id", "id")
      .where("u.estado = :estado", { estado: "activo" })
      .andWhere("r.nombre = :rol", { rol: RolNombre.ADMINISTRADOR })
      .getRawMany<{ id: number }>();
    return filas.map((f) => Number(f.id));
  }
}
