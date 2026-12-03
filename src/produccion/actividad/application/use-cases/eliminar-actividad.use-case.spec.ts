import { BadRequestException, NotFoundException } from "@nestjs/common";
import { EliminarActividadUseCase } from "./eliminar-actividad.use-case";
import { ActividadRepositoryPort } from "../ports/actividad.repository.port";
import { CultivoRepositoryPort } from "../../../cultivo/application/ports/cultivo.repository.port";
import { InsumoRepositoryPort } from "../../../../inventario/insumos/application/ports/insumo.repository.port";
import { ActividadInsumoReservaRepositoryPort } from "../../../../actividades_detalles/actividades_insumos_reversa/application/ports/actividad-insumo-reserva.repository.port";
import { ActividadHistorialRepositoryPort } from "../../../../actividades_detalles/actividades_historial/application/ports/actividad-historial.repository.port";

describe("EliminarActividadUseCase", () => {
  const armar = (
    actividad: Record<string, unknown> | null,
    dependencias = { usosInsumos: 0, servicios: 0, cosechas: 0 },
  ) => {
    const actividades = {
      findById: jest.fn().mockResolvedValue(actividad),
      contarDependencias: jest.fn().mockResolvedValue(dependencias),
      softDelete: jest.fn().mockResolvedValue(undefined),
    } as unknown as ActividadRepositoryPort;
    const cultivos = {
      findById: jest.fn().mockResolvedValue({ id: 30, costoTotal: 100000 }),
      update: jest.fn().mockResolvedValue(null),
    } as unknown as CultivoRepositoryPort;
    const insumos = {
      findById: jest.fn().mockResolvedValue({ id: 40, stockReservado: 3000 }),
      update: jest.fn().mockResolvedValue(null),
    } as unknown as InsumoRepositoryPort;
    const reservas = {
      findByActividadIds: jest.fn().mockResolvedValue([{ actividadId: 5, insumoId: 40, cantidadReservada: 2500 }]),
    } as unknown as ActividadInsumoReservaRepositoryPort;
    const historial = { save: jest.fn().mockResolvedValue(null) } as unknown as ActividadHistorialRepositoryPort;
    const useCase = new EliminarActividadUseCase(actividades, cultivos, insumos, reservas, historial);
    return { useCase, actividades, cultivos, insumos, historial };
  };

  const pendiente = { id: 5, estado: "pendiente", cultivoId: 30, costoManoObra: 27000 };

  it("libera lo reservado, descuenta la mano de obra del cultivo y borra lógicamente", async () => {
    const { useCase, actividades, cultivos, insumos, historial } = armar(pendiente);

    await expect(useCase.execute(5, 1)).resolves.toEqual({ id: 5, eliminada: true });

    expect(insumos.update).toHaveBeenCalledWith(40, { stockReservado: 500 });
    expect(cultivos.update).toHaveBeenCalledWith(30, { costoTotal: 73000 });
    expect(historial.save).toHaveBeenCalledTimes(1);
    expect(actividades.softDelete).toHaveBeenCalledWith(5);
  });

  it("rechaza una actividad que ya se inició", async () => {
    const { useCase, actividades } = armar({ ...pendiente, estado: "en_progreso" });

    await expect(useCase.execute(5, 1)).rejects.toBeInstanceOf(BadRequestException);
    expect(actividades.softDelete).not.toHaveBeenCalled();
  });

  it.each([
    [{ usosInsumos: 1, servicios: 0, cosechas: 0 }],
    [{ usosInsumos: 0, servicios: 1, cosechas: 0 }],
    [{ usosInsumos: 0, servicios: 0, cosechas: 1 }],
  ])("rechaza si ya hay insumos usados, servicios o cosechas (%o)", async (dependencias) => {
    const { useCase, actividades, insumos } = armar(pendiente, dependencias);

    await expect(useCase.execute(5, 1)).rejects.toBeInstanceOf(BadRequestException);
    expect(insumos.update).not.toHaveBeenCalled();
    expect(actividades.softDelete).not.toHaveBeenCalled();
  });

  it("responde 404 si la actividad no existe o ya se eliminó", async () => {
    const { useCase } = armar(null);

    await expect(useCase.execute(99, 1)).rejects.toBeInstanceOf(NotFoundException);
  });
});
