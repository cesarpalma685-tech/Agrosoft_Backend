import { MigrationInterface, QueryRunner } from "typeorm";

/**
 * Especies con datos de riego FAO-56 (riego por especie).
 * - Crea especies_riego (especies, grupos FAO-56 y estimación general), agrega cultivos.especie_riego_id
 *   y balance_hidrico_diario.base_calculo.
 * - Es idempotente: se puede correr aunque ya existan (por ejemplo, si se crearon con synchronize).
 * - Los datos iniciales (29 especies, 8 grupos y la estimación general) los siembra EspeciesRiegoSeeder al arrancar la app.
 * Correr con: npm run migration:run
 */
export class EspeciesRiego1796774400000 implements MigrationInterface {
  name = "EspeciesRiego1796774400000";

  public async up(q: QueryRunner): Promise<void> {
    await q.query(`
      CREATE TABLE IF NOT EXISTS "especies_riego" (
        "id" SERIAL NOT NULL,
        "nombre" character varying(80) NOT NULL,
        "nombre_cientifico" character varying(120),
        "alias" text NOT NULL DEFAULT '',
        "categoria" character varying(10) NOT NULL DEFAULT 'especie',
        "perenne" boolean NOT NULL DEFAULT false,
        "kc_inicial" numeric(4,2) NOT NULL,
        "kc_medio" numeric(4,2) NOT NULL,
        "kc_final" numeric(4,2) NOT NULL,
        "dias_inicial" integer,
        "dias_desarrollo" integer,
        "dias_media" integer,
        "dias_final" integer,
        "raiz_max_m" numeric(4,2) NOT NULL,
        "fraccion_agotamiento" numeric(4,2) NOT NULL,
        "fuente" text NOT NULL,
        "fuente_url" character varying(300) NOT NULL,
        "notas" text,
        "created_at" TIMESTAMP NOT NULL DEFAULT now(),
        "updated_at" TIMESTAMP NOT NULL DEFAULT now(),
        "deleted_at" TIMESTAMP,
        CONSTRAINT "UQ_a3c2537a8a2379572928c21b4ae" UNIQUE ("nombre"),
        CONSTRAINT "PK_c08f6c7a2ca81ffc23aac73b24a" PRIMARY KEY ("id")
      )`);

    // Por si la tabla ya existía de una versión anterior de esta migración
    await q.query(
      `ALTER TABLE "especies_riego" ADD COLUMN IF NOT EXISTS "categoria" character varying(10) NOT NULL DEFAULT 'especie'`,
    );
    await q.query(
      `ALTER TABLE "balance_hidrico_diario" ADD COLUMN IF NOT EXISTS "base_calculo" character varying(120)`,
    );
    await q.query(
      `ALTER TABLE "cultivos" ADD COLUMN IF NOT EXISTS "especie_riego_id" integer`,
    );
    await q.query(`
      DO $$ BEGIN
        IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'FK_2c684616b75f452ffd56bce1d26') THEN
          ALTER TABLE "cultivos" ADD CONSTRAINT "FK_2c684616b75f452ffd56bce1d26"
            FOREIGN KEY ("especie_riego_id") REFERENCES "especies_riego"("id") ON DELETE SET NULL ON UPDATE NO ACTION;
        END IF;
      END $$`);
  }

  public async down(q: QueryRunner): Promise<void> {
    await q.query(
      `ALTER TABLE "cultivos" DROP CONSTRAINT IF EXISTS "FK_2c684616b75f452ffd56bce1d26"`,
    );
    await q.query(
      `ALTER TABLE "cultivos" DROP COLUMN IF EXISTS "especie_riego_id"`,
    );
    await q.query(
      `ALTER TABLE "balance_hidrico_diario" DROP COLUMN IF EXISTS "base_calculo"`,
    );
    await q.query(`DROP TABLE IF EXISTS "especies_riego"`);
  }
}
