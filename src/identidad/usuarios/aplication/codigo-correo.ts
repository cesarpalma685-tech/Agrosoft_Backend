import * as crypto from "crypto";

// Sin 0/O ni 1/I para que no se confundan al leer el correo (mismo alfabeto que la verificación del registro)
const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Código corto de 6 caracteres que se envía por correo. */
export const generarCodigoCorreo = () =>
  Array.from({ length: 6 }, () => ALFABETO[crypto.randomInt(ALFABETO.length)]).join("");

/** En la base solo se guarda el hash, ligado al usuario: quien lea la tabla no puede usar el código. */
export const hashCodigoCorreo = (usuarioId: number, codigo: string) =>
  crypto.createHash("sha256").update(`${usuarioId}:${codigo.trim().toUpperCase()}`).digest("hex");
