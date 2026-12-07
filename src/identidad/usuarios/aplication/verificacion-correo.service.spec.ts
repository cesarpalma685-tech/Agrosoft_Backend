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
import { AvisoSolicitudAccesoService } from "./aviso-solicitud-acceso.service";

const avisosFalsos = () => ({ encargadoPorAprobar: jest.fn().mockResolvedValue(undefined) }) as unknown as AvisoSolicitudAccesoService & { encargadoPorAprobar: jest.Mock };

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
      usuarios, {} as CrearUsuarioUseCase, codigos, {} as RolRepository, {} as EmailSenderPort, avisosFalsos(),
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
    const avisos = avisosFalsos();
    const servicio = new VerificacionCorreoService(usuarios, {} as CrearUsuarioUseCase, codigos, roles, {} as EmailSenderPort, avisos);
    const respuesta = await servicio.verificar("luis@agrosoft.co", "AB3K9Z");
    return { respuesta, actualizar, avisos, usuario };
  };

  it("el Aprendiz queda activo al verificar el correo, sin aprobación ni aviso al administrador", async () => {
    const { respuesta, actualizar, avisos } = await verificarConRol(RolNombre.APRENDIZ);
    expect(respuesta.mensaje).toBe("Correo verificado. Ya puedes iniciar sesión con tu cuenta.");
    expect(actualizar).toHaveBeenCalledWith(expect.objectContaining({ estado: ESTADO_ACTIVO }));
    expect(avisos.encargadoPorAprobar).not.toHaveBeenCalled();
  });

  it("el Encargado técnico sigue por aprobar y se avisa a los administradores", async () => {
    const { respuesta, actualizar, avisos, usuario } = await verificarConRol(RolNombre.ENCARGADO_TECNICO);
    expect(respuesta.mensaje).toBe("Correo verificado. Un administrador revisará tu solicitud antes de activar el acceso.");
    expect(actualizar).toHaveBeenCalledWith(expect.objectContaining({ estado: ESTADO_POR_APROBAR }));
    expect(avisos.encargadoPorAprobar).toHaveBeenCalledWith(usuario);
  });
});
