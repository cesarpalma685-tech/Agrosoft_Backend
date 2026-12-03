import * as crypto from "crypto";
import { VerificacionCorreoService, ESTADO_POR_APROBAR, TIPO_VERIFICACION } from "./verificacion-correo.service";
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
});
