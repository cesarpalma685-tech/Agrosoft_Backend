import { ConflictException } from "@nestjs/common";
import { CrearUsuarioUseCase } from "./crear-usuario.usecase";
import { UsuarioRepository } from "../ports/usuario.repository";
import { RolRepository } from "../../../roles/aplication/ports/rol.repository";
import { RolNombre } from "../../../roles/domain/enums/rol-nombre.enum";
import { ProgramaFormacionNombre } from "../../../../formacion/programas-formacion/domain/enums/programa-formacion-nombre.enum";

describe("CrearUsuarioUseCase", () => {
  const datos = {
    nombre: "Sofía",
    apellido: "Vargas",
    identificacion: "100000000",
    correo: "sofia@agrosoft.co",
    password: "Agrosoft2026",
    rol: RolNombre.APRENDIZ,
    programaFormacion: ProgramaFormacionNombre.ADSO,
    idFicha: 2854791,
  };

  const crearCasoDeUso = (identificacionExistente: boolean) => {
    const repository = {
      buscarPorCorreo: jest.fn().mockResolvedValue(null),
      buscarPorIdentificacion: jest.fn().mockResolvedValue(identificacionExistente ? { id: 2 } : null),
      crear: jest.fn().mockImplementation(async (u) => u),
    } as unknown as UsuarioRepository;
    const roles = { buscarPorNombre: jest.fn().mockResolvedValue({ id: 2, nombre: RolNombre.APRENDIZ }) } as unknown as RolRepository;
    return { casoDeUso: new CrearUsuarioUseCase(repository, roles), repository };
  };

  it("rechaza con 409 una identificación ya registrada en lugar de fallar en la base", async () => {
    const { casoDeUso, repository } = crearCasoDeUso(true);

    await expect(casoDeUso.ejecutar(datos)).rejects.toThrow(new ConflictException("Ya existe un usuario con esa identificación"));
    expect(repository.crear).not.toHaveBeenCalled();
  });

  it("crea el usuario cuando la identificación está libre", async () => {
    const { casoDeUso, repository } = crearCasoDeUso(false);

    await casoDeUso.ejecutar(datos);

    expect(repository.buscarPorIdentificacion).toHaveBeenCalledWith("100000000");
    expect(repository.crear).toHaveBeenCalledTimes(1);
  });
});
