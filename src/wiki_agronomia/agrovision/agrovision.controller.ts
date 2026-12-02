import { BadGatewayException, Controller, Get, NotFoundException, Param, Query } from "@nestjs/common";
import { Permiso } from "../../identidad/usuarios/infraestructure/security/permiso.decorator";

const BASE = "https://agrovision.sbs/api/public/v1";

async function consultar(ruta: string) {
  let res: Response;
  try {
    res = await fetch(`${BASE}${ruta}`, { signal: AbortSignal.timeout(8000) });
  } catch {
    throw new BadGatewayException("No se pudo conectar con AgroVision");
  }
  if (res.status === 404) throw new NotFoundException("La ficha no existe en AgroVision");
  if (!res.ok) throw new BadGatewayException(`AgroVision respondió con error ${res.status}`);
  return res.json();
}

@Controller("agrovision")
export class AgrovisionController {
  @Permiso("wiki.ver")
  @Get("catalogo")
  listar(@Query("tipo") tipo?: string, @Query("q") q?: string) {
    const params = new URLSearchParams();
    if (tipo) params.set("tipo", tipo);
    if (q) params.set("q", q);
    return consultar(`/catalog?${params}`);
  }

  @Permiso("wiki.ver")
  @Get("catalogo/:id")
  obtener(@Param("id") id: string) {
    return consultar(`/catalog/${encodeURIComponent(id)}`);
  }
}