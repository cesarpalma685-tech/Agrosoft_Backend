import { IsEmail, IsNotEmpty, IsString, Length, MinLength } from "class-validator";

export class SolicitarRecuperacionDto {
  @IsEmail({}, { message: "El correo electrónico no es válido" })
  @IsNotEmpty({ message: "El correo es obligatorio" })
  email!: string;
}

export class RestablecerPasswordDto {
  @IsString()
  @IsNotEmpty({ message: "El token es obligatorio" })
  token!: string;

  @IsString()
  @MinLength(8, { message: "La nueva contraseña debe tener al menos 8 caracteres" })
  passwordNueva!: string;
}

// Agrosoft Escritorio: correo + código de 6 caracteres del mismo correo de recuperación
export class RestablecerConCodigoDto {
  @IsEmail({}, { message: "El correo electrónico no es válido" })
  @IsNotEmpty({ message: "El correo es obligatorio" })
  email!: string;

  @IsString()
  @Length(6, 6, { message: "El código tiene 6 caracteres" })
  codigo!: string;

  @IsString()
  @MinLength(8, { message: "La nueva contraseña debe tener al menos 8 caracteres" })
  passwordNueva!: string;
}
