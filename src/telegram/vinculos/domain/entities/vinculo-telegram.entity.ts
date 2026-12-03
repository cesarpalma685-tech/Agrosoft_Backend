export class VinculoTelegram {
  id!: number;
  usuarioId!: number;
  usuarioNombre?: string;
  chatId!: string | null;
  username!: string | null;
  codigo!: string | null;
  codigoExpira!: Date | null;
  vinculadoEn!: Date | null;
}
