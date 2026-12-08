import { reconocerEspecie } from "./reconocer-especie";
import { ESPECIES_FAO56 } from "../infrastructure/seeders/datos-fao56";

const lista = ESPECIES_FAO56.map((e, i) => ({
  id: i + 1,
  nombre: e.nombre!,
  alias: e.alias!,
  categoria: e.categoria!,
}));
const nombre = (texto: string) =>
  reconocerEspecie(texto, lista)?.nombre ?? null;

describe("reconocerEspecie", () => {
  it("reconoce la especie por nombre o alias sin importar tildes ni mayúsculas", () => {
    expect(nombre("Café castillo")).toBe("Café");
    expect(nombre("MAIZ amarillo lote 2")).toBe("Maíz");
    expect(nombre("Plátano hartón")).toBe("Plátano y banano");
    expect(nombre("Tomate chonto")).toBe("Tomate");
  });

  it("prefiere la coincidencia más larga", () => {
    expect(nombre("Fríjol verde")).toBe("Habichuela");
    expect(nombre("Fríjol cargamanto")).toBe("Fríjol");
    expect(nombre("Maíz dulce")).toBe("Maíz dulce");
  });

  it("la especie gana sobre el grupo aunque el tipo sea un grupo", () => {
    expect(nombre("Maíz Actividades Hortalizas")).toBe("Maíz");
  });

  it("si no hay especie usa el grupo FAO-56, y si no, la estimación general: ningún cultivo queda sin cálculo", () => {
    expect(nombre("Cilantro Hortalizas")).toBe("Grupo: hortalizas pequeñas");
    expect(nombre("Lenteja")).toBe("Grupo: leguminosas");
    expect(nombre("Cebolla larga")).toBe("Estimación general");
    expect(nombre("Canasta de prueba")).toBe("Estimación general");
    expect(nombre("")).toBe("Estimación general");
  });
});

describe("datos FAO-56", () => {
  it("cada fila tiene valores válidos y su fuente", () => {
    for (const e of ESPECIES_FAO56) {
      for (const kc of [e.kcInicial, e.kcMedio, e.kcFinal])
        expect(kc).toBeGreaterThan(0);
      expect(e.raizMaxM).toBeGreaterThan(0);
      expect(e.fraccionAgotamiento).toBeGreaterThan(0);
      expect(e.fraccionAgotamiento).toBeLessThan(1);
      expect(e.fuente).toContain("FAO-56");
      if (!e.perenne)
        for (const d of [
          e.diasInicial,
          e.diasDesarrollo,
          e.diasMedia,
          e.diasFinal,
        ])
          expect(d).toBeGreaterThan(0);
    }
    expect(new Set(ESPECIES_FAO56.map((e) => e.nombre)).size).toBe(
      ESPECIES_FAO56.length,
    );
  });

  it("trae 29 especies, 8 grupos y una estimación general", () => {
    const cuenta = (c: string) =>
      ESPECIES_FAO56.filter((e) => e.categoria === c).length;
    expect(cuenta("especie")).toBe(29);
    expect(cuenta("grupo")).toBe(8);
    expect(cuenta("general")).toBe(1);
  });
});
