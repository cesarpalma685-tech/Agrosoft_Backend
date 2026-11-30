import { SetMetadata } from "@nestjs/common";

export const IS_PUBLIC_KEY = "isPublic";

/** Marca un endpoint (o un controlador) como accesible sin token. Todo lo demás exige sesión. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
