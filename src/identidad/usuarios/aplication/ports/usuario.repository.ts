import { Usuario } from "../../domain/entities/usuario.entity";

export const USUARIO_REPOSITORY = "USUARIO_REPOSITORY";

export abstract class UsuarioRepository {
  abstract crear(usuario: Usuario): Promise<Usuario>;
  abstract actualizar(usuario: Usuario): Promise<Usuario>;
  abstract eliminar(id: number): Promise<void>;
  abstract buscarPorId(id: number): Promise<Usuario | null>;
  abstract buscarPorCorreo(correo: string): Promise<Usuario | null>;
  // Incluye usuarios eliminados (borrado lógico): la columna es única también para ellos
  abstract buscarPorIdentificacion(identificacion: string): Promise<Usuario | null>;
  abstract listar(): Promise<Usuario[]>;
}
