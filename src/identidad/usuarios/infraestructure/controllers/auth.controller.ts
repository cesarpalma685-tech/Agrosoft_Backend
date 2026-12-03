import { Controller, Post, Body, HttpCode } from "@nestjs/common";
import { Public } from "../security/public.decorator";
import { SolicitarRecuperacionUseCase } from "../../aplication/use-cases/solicitar-recuperacion.usecase";
import { RestablecerPasswordUseCase } from "../../aplication/use-cases/restablecer-password.usecase";
import { RestablecerConCodigoDto, RestablecerPasswordDto, SolicitarRecuperacionDto } from "../../aplication/dto/recuperar-password.dto";
import { RestablecerConCodigoUseCase } from "../../aplication/use-cases/restablecer-con-codigo.usecase";
import { LoginUseCase } from "../../aplication/use-cases/login.usecase";
import { LoginDto } from "../../aplication/dto/login.dto";
import { CreateUsuarioDto } from '../../aplication/dto/create-usuario.dto';
import { VerificacionCorreoService } from "../../aplication/verificacion-correo.service";
import { ReenviarCodigoDto, VerificarCorreoDto } from "../../aplication/dto/verificar-correo.dto";

@Public()
@Controller("auth")
export class AuthController {
  constructor(
    private readonly loginUseCase: LoginUseCase,
    private readonly verificacion: VerificacionCorreoService,
    private readonly solicitarRecuperacionUseCase: SolicitarRecuperacionUseCase,
    private readonly restablecerPasswordUseCase: RestablecerPasswordUseCase,
    private readonly restablecerConCodigoUseCase: RestablecerConCodigoUseCase,
  ) {}

  @Post("login")
  async login(@Body() dto: LoginDto) {
    return this.loginUseCase.execute(dto.email, dto.password);
  }

  @Post("forgot-password")
  @HttpCode(200)
  async forgotPassword(@Body() dto: SolicitarRecuperacionDto) {
    return this.solicitarRecuperacionUseCase.ejecutar(dto.email);
  }

  @Post("reset-password")
  @HttpCode(200)
  async resetPassword(@Body() dto: RestablecerPasswordDto) {
    return this.restablecerPasswordUseCase.ejecutar(dto.token, dto.passwordNueva);
  }

  // Agrosoft Escritorio: restablecer con el código de 6 caracteres del correo (la web usa reset-password con el enlace)
  @Post("reset-password-codigo")
  @HttpCode(200)
  async resetPasswordCodigo(@Body() dto: RestablecerConCodigoDto) {
    return this.restablecerConCodigoUseCase.ejecutar(dto.email, dto.codigo, dto.passwordNueva);
  }

  // Registro público: crea la cuenta pendiente y envía el código de 6 caracteres al correo
  @Post("register")
  async register(@Body() dto: CreateUsuarioDto) {
    return this.verificacion.registrar(dto);
  }

  @Post("verificar-correo")
  @HttpCode(200)
  async verificarCorreo(@Body() dto: VerificarCorreoDto) {
    return this.verificacion.verificar(dto.correo, dto.codigo);
  }

  @Post("reenviar-codigo")
  @HttpCode(200)
  async reenviarCodigo(@Body() dto: ReenviarCodigoDto) {
    return this.verificacion.reenviar(dto.correo);
  }
}
