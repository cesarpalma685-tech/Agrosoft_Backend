import { BadRequestException, ForbiddenException, NotFoundException } from "@nestjs/common";
import { PERMISO_REGISTRAR, RegistrarDesdeBotUseCase } from "./registrar-desde-bot.use-case";
import { DatosAccionesBotPort } from "../ports/datos-acciones-bot.port";
import { VinculoTelegramRepositoryPort } from "../../../telegram/vinculos/application/ports/vinculo-telegram.repository.port";
import { CrearUnidadProductivaUseCase } from "../../../territorio/unidades_productivas/application/use-cases/unidad-productiva.use-cases";
import { CrearCultivoUseCase } from "../../../produccion/cultivo/application/use-cases/crear-cultivo.use-case";

describe("RegistrarDesdeBotUseCase", () => {
  const crear = (opciones: { permisos?: string[] | null; vinculado?: boolean } = {}) => {
    const permisos = opciones.permisos === undefined ? [PERMISO_REGISTRAR] : opciones.permisos;
    const vinculos = {
      buscarPorChat: jest.fn().mockResolvedValue(opciones.vinculado === false ? null : { usuarioId: 9 }),
    } as unknown as VinculoTelegramRepositoryPort;
    const datos = {
      permisos: jest.fn().mockResolvedValue(permisos === null ? null : new Set(permisos)),
      lote: jest.fn().mockImplementation(async (id: number) => (id === 2 ? { id: 2, nombre: "Lote 2" } : null)),
      sublote: jest.fn().mockImplementation(async (id: number) =>
        id === 5 ? { id: 5, nombre: "Sublote A", loteId: 2 } : id === 6 ? { id: 6, nombre: "Sublote B", loteId: 3 } : null,
      ),
      usuarioActivo: jest.fn().mockImplementation(async (id: number) => (id === 4 ? { id: 4, nombre: "Ana" } : null)),
    } as unknown as DatosAccionesBotPort;
    const crearUnidad = {
      execute: jest.fn().mockImplementation(async (d) => ({ id: 11, ...d })),
    } as unknown as CrearUnidadProductivaUseCase;
    const crearCultivo = {
      execute: jest.fn().mockImplementation(async (d) => ({ id: 21, estado: "activo", ...d })),
    } as unknown as CrearCultivoUseCase;
    return { vinculos, datos, crearUnidad, crearCultivo, useCase: new RegistrarDesdeBotUseCase(vinculos, datos, crearUnidad, crearCultivo) };
  };

  const cultivoBase = { nombreCultivo: " Tomate chonto ", tipoCultivo: "Hortaliza", loteId: 2, fechaSiembra: "2026-12-09" };

  describe("quién pide", () => {
    it("desde Telegram usa el usuario vinculado al chat", async () => {
      const { useCase, vinculos, datos } = crear();
      await useCase.unidadProductiva({ chatId: "123", nombre: "Huerta" });
      expect(vinculos.buscarPorChat).toHaveBeenCalledWith("123");
      expect(datos.permisos).toHaveBeenCalledWith(9);
    });

    it("desde la app usa el usuarioId", async () => {
      const { useCase, vinculos, datos } = crear();
      await useCase.unidadProductiva({ usuarioId: 3, nombre: "Huerta" });
      expect(vinculos.buscarPorChat).not.toHaveBeenCalled();
      expect(datos.permisos).toHaveBeenCalledWith(3);
    });

    it("exige uno solo de usuarioId o chatId", async () => {
      const { useCase } = crear();
      await expect(useCase.unidadProductiva({ nombre: "Huerta" })).rejects.toBeInstanceOf(BadRequestException);
      await expect(useCase.unidadProductiva({ usuarioId: 3, chatId: "1", nombre: "Huerta" })).rejects.toBeInstanceOf(BadRequestException);
    });

    it("rechaza un Telegram sin vincular", async () => {
      const { useCase, crearUnidad } = crear({ vinculado: false });
      await expect(useCase.unidadProductiva({ chatId: "123", nombre: "Huerta" })).rejects.toBeInstanceOf(ForbiddenException);
      expect(crearUnidad.execute).not.toHaveBeenCalled();
    });

    it("rechaza una cuenta inactiva o sin permiso territorio.crear", async () => {
      for (const permisos of [null, ["territorio.ver"]]) {
        const { useCase, crearCultivo } = crear({ permisos });
        await expect(useCase.cultivo({ usuarioId: 3, ...cultivoBase })).rejects.toBeInstanceOf(ForbiddenException);
        expect(crearCultivo.execute).not.toHaveBeenCalled();
      }
    });
  });

  describe("unidad productiva", () => {
    it("la crea activa por defecto con el caso de uso de la app", async () => {
      const { useCase, crearUnidad } = crear();
      const r = await useCase.unidadProductiva({ usuarioId: 3, nombre: "Huerta norte", descripcion: "Frente a la casa" });
      expect(crearUnidad.execute).toHaveBeenCalledWith({ nombre: "Huerta norte", descripcion: "Frente a la casa", responsable_id: null, estado: "activa" });
      expect(r).toMatchObject({ id: 11, nombre: "Huerta norte", estado: "activa" });
    });

    it("valida que el responsable exista y esté activo", async () => {
      const { useCase, crearUnidad } = crear();
      await expect(useCase.unidadProductiva({ usuarioId: 3, nombre: "Huerta", responsableId: 99 })).rejects.toBeInstanceOf(NotFoundException);
      expect(crearUnidad.execute).not.toHaveBeenCalled();
      await useCase.unidadProductiva({ usuarioId: 3, nombre: "Huerta", responsableId: 4 });
      expect(crearUnidad.execute).toHaveBeenCalledWith(expect.objectContaining({ responsable_id: 4 }));
    });
  });

  describe("cultivo", () => {
    it("lo crea en el lote indicado con el caso de uso de la app", async () => {
      const { useCase, crearCultivo } = crear();
      const r = await useCase.cultivo({ usuarioId: 3, ...cultivoBase, subloteId: 5, encargadoId: 4 });
      expect(crearCultivo.execute).toHaveBeenCalledWith(
        expect.objectContaining({ nombreCultivo: "Tomate chonto", tipoCultivo: "Hortaliza", loteId: 2, subloteId: 5, encargadoId: 4, fechaSiembra: "2026-12-09" }),
      );
      expect(r).toMatchObject({ id: 21, lote: "Lote 2", estado: "activo" });
    });

    it("avisa claro si el lote no existe", async () => {
      const { useCase, crearCultivo } = crear();
      await expect(useCase.cultivo({ usuarioId: 3, ...cultivoBase, loteId: 77 })).rejects.toThrow("El lote indicado no existe");
      expect(crearCultivo.execute).not.toHaveBeenCalled();
    });

    it("rechaza un sublote de otro lote o inexistente", async () => {
      const { useCase } = crear();
      await expect(useCase.cultivo({ usuarioId: 3, ...cultivoBase, subloteId: 6 })).rejects.toBeInstanceOf(BadRequestException);
      await expect(useCase.cultivo({ usuarioId: 3, ...cultivoBase, subloteId: 8 })).rejects.toBeInstanceOf(NotFoundException);
    });

    it("rechaza un encargado inexistente y una finalización antes de la siembra", async () => {
      const { useCase } = crear();
      await expect(useCase.cultivo({ usuarioId: 3, ...cultivoBase, encargadoId: 99 })).rejects.toBeInstanceOf(NotFoundException);
      await expect(useCase.cultivo({ usuarioId: 3, ...cultivoBase, fechaFinalizacion: "2026-01-01" })).rejects.toBeInstanceOf(BadRequestException);
    });
  });
});
