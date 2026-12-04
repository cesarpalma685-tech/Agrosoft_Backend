import * as crypto from "crypto";
import { VerificacionCorreoService, ESTADO_ACTIVO, ESTADO_POR_APROBAR, TIPO_VERIFICACION } from "./verificacion-correo.service";
import { Rol } from "../../roles/domain/entities/rol.entity";
import { RolNombre } from "../../roles/domain/enums/rol-nombre.enum";
import { Usuario } from "../domain/entities/usuario.entity";
import { UsuarioRepository } from "./ports/usuario.repository";
import { EmailCodeRepository } from "../../mail-codes/aplication/ports/mail-codes.repository";
import { CrearUsuarioUseCase } from "./use-cases/crear-usuario.usecase";
import { RolRepository } from "../../roles/aplication/ports/rol.repository";
import { EmailSenderPort } from "./ports/email-sender.port";

describe("VerificacionCorreoService.verificar", () => {
  it("con el código correcto deja la cuenta por aprobar (no activa) y guarda la fecha de verificación", async () => {
    const usuario = new Usuario(7, "Sofía", "Vargas", "1075", "sofia@agrosoft.co", "hash", 1, null, null, "pendiente", null, null, new Date());
    const actualizar = jest.fn().mockImplementation(async (u: Usuario) => u);
    const usuarios = { buscarPorCorreo: jest.fn().mockResolvedValue(usuario), actualizar } as unknown as UsuarioRepository;
    const code = crypto.createHash("sha256").update("7:AB3K9Z").digest("hex");
    const codigos = {
      buscarUltimo: jest.fn().mockResolvedValue({ code, usedAt: null, intentos: 0, expiresAt: new Date(Date.now() + 60_000), tipo: TIPO_VERIFICACION }),
      actualizar: jest.fn(),
    } as unknown as EmailCodeRepository;
    const servicio = new VerificacionCorreoService(
      usuarios, {} as CrearUsuarioUseCase, codigos, {} as RolRepository, {} as EmailSenderPort,
    );

    const respuesta = await servicio.verificar("sofia@agrosoft.co", "ab3k9z");

    expect(respuesta.mensaje).toBe("Correo verificado. Un administrador revisará tu solicitud antes de activar el acceso.");
    expect(actualizar).toHaveBeenCalledWith(expect.objectContaining({ estado: ESTADO_POR_APROBAR }));
    expect(usuario.emailVerifiedAt).toBeInstanceOf(Date);
  });

  const verificarConRol = async (rolNombre: RolNombre) => {
    const usuario = new Usuario(8, "Luis", "Rojas", "1076", "luis@agrosoft.co", "hash", null, null, null, "pendiente", null, null, new Date(), 2);
    const actualizar = jest.fn().mockImplementation(async (u: Usuario) => u);
    const usuarios = { buscarPorCorreo: jest.fn().mockResolvedValue(usuario), actualizar } as unknown as UsuarioRepository;
    const code = crypto.createHash("sha256").update("8:AB3K9Z").digest("hex");
    const codigos = {
      buscarUltimo: jest.fn().mockResolvedValue({ code, usedAt: null, intentos: 0, expiresAt: new Date(Date.now() + 60_000), tipo: TIPO_VERIFICACION }),
      actualizar: jest.fn(),
    } as unknown as EmailCodeRepository;
    const roles = { buscarPorId: jest.fn().mockResolvedValue(new Rol(2, rolNombre, "", true, "activo")) } as unknown as RolRepository;
    const servicio = new VerificacionCorreoService(usuarios, {} as CrearUsuarioUseCase, codigos, roles, {} as EmailSenderPort);
    const respuesta = await servicio.verificar("luis@agrosoft.co", "AB3K9Z");
    return { respuesta, actualizar };
  };

  it("el Aprendiz queda activo al verificar el correo, sin aprobación del administrador", async () => {
    const { respuesta, actualizar } = await verificarConRol(RolNombre.APRENDIZ);
    expect(respuesta.mensaje).toBe("Correo verificado. Ya puedes iniciar sesión con tu cuenta.");
    expect(actualizar).toHaveBeenCalledWith(expect.objectContaining({ estado: ESTADO_ACTIVO }));
  });

  it("el Encargado técnico sigue por aprobar al verificar el correo", async () => {
    const { respuesta, actualizar } = await verificarConRol(RolNombre.ENCARGADO_TECNICO);
    expect(respuesta.mensaje).toBe("Correo verificado. Un administrador revisará tu solicitud antes de activar el acceso.");
    expect(actualizar).toHaveBeenCalledWith(expect.objectContaining({ estado: ESTADO_POR_APROBAR }));
  });
});
