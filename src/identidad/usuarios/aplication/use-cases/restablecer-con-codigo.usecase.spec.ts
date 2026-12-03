import * as bcrypt from "bcryptjs";
import { BadRequestException } from "@nestjs/common";
import { RestablecerConCodigoUseCase } from "./restablecer-con-codigo.usecase";
import { TIPO_RECUPERACION, TIPO_RECUPERACION_CODIGO } from "./solicitar-recuperacion.usecase";
import { hashCodigoCorreo } from "../codigo-correo";
import { Usuario } from "../../domain/entities/usuario.entity";
import { UsuarioRepository } from "../ports/usuario.repository";
import { EmailCodeRepository } from "../../../mail-codes/aplication/ports/mail-codes.repository";
import { EmailCode } from "../../../mail-codes/domain/entities/mail-codes.entity";

describe("RestablecerConCodigoUseCase", () => {
  const preparar = (opciones: { intentos?: number; vencido?: boolean; usado?: boolean } = {}) => {
    const usuario = new Usuario(7, "Sofía", "Vargas", "1075", "sofia@agrosoft.co", "hash-anterior", 1, null, null, "activo", null, null, new Date());
    const codigo = new EmailCode(
      1, 7, TIPO_RECUPERACION_CODIGO, hashCodigoCorreo(7, "AB3K9Z"),
      new Date(Date.now() + (opciones.vencido ? -1 : 1) * 60_000), opciones.usado ? new Date() : undefined, undefined, opciones.intentos ?? 0,
    );
    const enlace = new EmailCode(2, 7, TIPO_RECUPERACION, "hash-del-token", new Date(Date.now() + 60_000));
    const usuarios = {
      buscarPorCorreo: jest.fn().mockResolvedValue(usuario),
      actualizar: jest.fn().mockImplementation(async (u: Usuario) => u),
    } as unknown as UsuarioRepository;
    const codigos = {
      buscarUltimo: jest.fn().mockImplementation(async (_id: number, tipo: string) => (tipo === TIPO_RECUPERACION_CODIGO ? codigo : enlace)),
      actualizar: jest.fn().mockImplementation(async (c: EmailCode) => c),
    } as unknown as EmailCodeRepository;
    return { casoDeUso: new RestablecerConCodigoUseCase(usuarios, codigos), usuario, codigo, enlace, usuarios };
  };

  it("con el código correcto cambia la contraseña y anula el código y el enlace", async () => {
    const { casoDeUso, usuario, codigo, enlace } = preparar();

    await expect(casoDeUso.ejecutar(" Sofia@Agrosoft.co ", "ab3k9z", "NuevaClave1")).resolves.toEqual({ mensaje: "Contraseña restablecida correctamente" });

    expect(await bcrypt.compare("NuevaClave1", usuario.passwordHash)).toBe(true);
    expect(usuario.passwordActualizadoAt).toBeInstanceOf(Date);
    expect(codigo.usedAt).toBeInstanceOf(Date);
    expect(enlace.usedAt).toBeInstanceOf(Date);
  });

  it("con un código incorrecto descuenta un intento y no cambia la contraseña", async () => {
    const { casoDeUso, usuario, codigo } = preparar({ intentos: 1 });

    await expect(casoDeUso.ejecutar("sofia@agrosoft.co", "ZZZZZZ", "NuevaClave1")).rejects.toThrow(
      new BadRequestException(["Código incorrecto. Te quedan 3 intento(s)."]),
    );
    expect(codigo.intentos).toBe(2);
    expect(usuario.passwordHash).toBe("hash-anterior");
  });

  it.each([
    [{ vencido: true }, "El código no es válido o ya venció. Solicita uno nuevo."],
    [{ usado: true }, "El código no es válido o ya venció. Solicita uno nuevo."],
    [{ intentos: 5 }, "Demasiados intentos fallidos. Solicita un código nuevo."],
  ])("rechaza el código %o", async (opciones, mensaje) => {
    const { casoDeUso, usuario } = preparar(opciones);

    await expect(casoDeUso.ejecutar("sofia@agrosoft.co", "AB3K9Z", "NuevaClave1")).rejects.toThrow(new BadRequestException([mensaje]));
    expect(usuario.passwordHash).toBe("hash-anterior");
  });

  it("no revela si el correo no está registrado", async () => {
    const { casoDeUso, usuarios } = preparar();
    (usuarios.buscarPorCorreo as jest.Mock).mockResolvedValue(null);

    await expect(casoDeUso.ejecutar("nadie@agrosoft.co", "AB3K9Z", "NuevaClave1")).rejects.toThrow(
      new BadRequestException(["El código no es válido o ya venció. Solicita uno nuevo."]),
    );
  });
});
