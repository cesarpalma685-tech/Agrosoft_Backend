import { Module } from "@nestjs/common";
import { TipoCultivoWikiModule } from "./tipo-cultivo-wiki/tipo-cultivo-wiki.module";
import { WikiTipoEpaModule } from "./wiki-tipo-epa/wiki-tipo-epa.module";
import { AgrovisionController } from "./agrovision/agrovision.controller";

@Module({
  imports: [TipoCultivoWikiModule, WikiTipoEpaModule],
  controllers: [AgrovisionController],
})
export class WikiAgronomiaModule {}