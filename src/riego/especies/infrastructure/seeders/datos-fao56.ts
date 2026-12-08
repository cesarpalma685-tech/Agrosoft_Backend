import { EspecieRiegoOrmEntity } from "../persistence/especie-riego.orm-entity";

/**
 * Especies iniciales con datos de la guía FAO-56 (Allen, Pereira, Raes y Smith, 1998/2006):
 * - Kc inicial, medio y final: Cuadro 12. Cuando el cuadro da un rango, se usa el punto medio (se anota).
 * - Duración de etapas: Cuadro 11 (se anota la región de la fila elegida; se prefieren trópico y altitud).
 * - Raíz: Cuadro 22, valor menor del rango («los valores menores de Zr pueden usarse para programar el riego»).
 * - p: Cuadro 22 (válido para ETc ≈ 5 mm/día; n8n lo ajusta con p = p + 0,04 (5 − ETc)).
 * Se excluyen el arroz (inundado: el balance de suelo no aplica) y las especies sin etapas en el Cuadro 11
 * que no son perennes (fresa). El administrador puede agregar más especies con su fuente.
 */
type DatosEspecie = Omit<
  EspecieRiegoOrmEntity,
  | "id"
  | "createdAt"
  | "updatedAt"
  | "deletedAt"
  | "fuente"
  | "fuenteUrl"
  | "notas"
  | "nombreCientifico"
> & { nombreCientifico: string | null; etapas?: string; notas?: string };

export const FAO56_URL = "https://www.fao.org/3/X0490S/x0490s00.htm";

const ciclo = (
  nombre: string,
  nombreCientifico: string,
  alias: string,
  kc: [number, number, number],
  dias: [number, number, number, number],
  etapas: string,
  raizMaxM: number,
  fraccionAgotamiento: number,
  notas?: string,
): DatosEspecie => ({
  nombre,
  nombreCientifico,
  alias,
  categoria: "especie",
  perenne: false,
  kcInicial: kc[0],
  kcMedio: kc[1],
  kcFinal: kc[2],
  diasInicial: dias[0],
  diasDesarrollo: dias[1],
  diasMedia: dias[2],
  diasFinal: dias[3],
  raizMaxM,
  fraccionAgotamiento,
  etapas,
  notas,
});

const perenne = (
  nombre: string,
  nombreCientifico: string,
  alias: string,
  kc: [number, number, number],
  raizMaxM: number,
  fraccionAgotamiento: number,
  notas?: string,
): DatosEspecie => ({
  nombre,
  nombreCientifico,
  alias,
  categoria: "especie",
  perenne: true,
  kcInicial: kc[0],
  kcMedio: kc[1],
  kcFinal: kc[2],
  diasInicial: null,
  diasDesarrollo: null,
  diasMedia: null,
  diasFinal: null,
  raizMaxM,
  fraccionAgotamiento,
  notas,
});

const LISTA: DatosEspecie[] = [
  ciclo(
    "Tomate",
    "Solanum lycopersicum",
    "tomate, tomate chonto, tomate cherry",
    [0.6, 1.15, 0.8],
    [30, 40, 40, 25],
    "región árida, siembra en enero",
    0.7,
    0.4,
    "Kc final: punto medio del rango 0,70–0,90.",
  ),
  ciclo(
    "Pimentón",
    "Capsicum annuum",
    "pimenton, pimiento, aji dulce",
    [0.6, 1.05, 0.9],
    [30, 35, 40, 20],
    "Europa y Mediterráneo",
    0.5,
    0.3,
    "Etapa inicial: el cuadro da 25/30 días; se usa 30 (total 125 días).",
  ),
  ciclo(
    "Lechuga",
    "Lactuca sativa",
    "lechuga",
    [0.7, 1.0, 0.95],
    [20, 30, 15, 10],
    "Mediterráneo, siembra en abril",
    0.3,
    0.3,
  ),
  ciclo(
    "Repollo",
    "Brassica oleracea var. capitata",
    "repollo, col",
    [0.7, 1.05, 0.95],
    [40, 60, 50, 15],
    "desierto de California",
    0.5,
    0.45,
  ),
  ciclo(
    "Zanahoria",
    "Daucus carota",
    "zanahoria",
    [0.7, 1.05, 0.95],
    [30, 40, 60, 20],
    "Mediterráneo",
    0.5,
    0.35,
  ),
  ciclo(
    "Cebolla de bulbo",
    "Allium cepa",
    "cebolla cabezona, cebolla de bulbo, cebolla roja, cebolla blanca",
    [0.7, 1.05, 0.75],
    [15, 25, 70, 40],
    "Mediterráneo",
    0.3,
    0.3,
    "No aplica a la cebolla larga o junca (Allium fistulosum), que no está en la FAO-56.",
  ),
  ciclo(
    "Papa",
    "Solanum tuberosum",
    "papa, patata",
    [0.5, 1.15, 0.75],
    [30, 35, 50, 30],
    "Europa",
    0.4,
    0.35,
  ),
  ciclo(
    "Yuca",
    "Manihot esculenta",
    "yuca, mandioca",
    [0.3, 0.8, 0.3],
    [20, 40, 90, 60],
    "trópico, época de lluvias (primer año)",
    0.5,
    0.35,
    "Datos del primer año del cultivo.",
  ),
  ciclo(
    "Batata",
    "Ipomoea batatas",
    "batata, camote",
    [0.5, 1.15, 0.65],
    [15, 30, 50, 30],
    "trópico, época de lluvias",
    1.0,
    0.65,
  ),
  ciclo(
    "Habichuela",
    "Phaseolus vulgaris (verde)",
    "habichuela, frijol verde, judia verde, vainita",
    [0.5, 1.05, 0.9],
    [20, 30, 30, 10],
    "California y Mediterráneo",
    0.5,
    0.45,
  ),
  ciclo(
    "Fríjol",
    "Phaseolus vulgaris (grano seco)",
    "frijol, frijoles, frijol seco, poroto",
    [0.4, 1.15, 0.35],
    [20, 30, 40, 20],
    "continental",
    0.6,
    0.45,
  ),
  ciclo(
    "Maíz",
    "Zea mays (grano)",
    "maiz, maiz grano, maiz amarillo, maiz blanco",
    [0.3, 1.2, 0.6],
    [30, 50, 60, 40],
    "África oriental, zonas altas",
    1.0,
    0.55,
    "Kc final 0,60 (cosecha con grano húmedo); el cuadro da 0,35 si se seca en la planta.",
  ),
  ciclo(
    "Maíz dulce",
    "Zea mays (dulce)",
    "maiz dulce, choclo, mazorca",
    [0.3, 1.15, 1.05],
    [20, 20, 30, 10],
    "Filipinas",
    0.8,
    0.5,
  ),
  ciclo(
    "Caña de azúcar",
    "Saccharum officinarum",
    "cana, cana de azucar, cana panelera",
    [0.4, 1.25, 0.75],
    [30, 50, 180, 60],
    "trópico, soca",
    1.2,
    0.65,
    "Etapas de la soca (rebrote); la plantilla dura más.",
  ),
  ciclo(
    "Plátano y banano",
    "Musa spp.",
    "platano, banano, guineo, banana",
    [0.5, 1.1, 1.0],
    [120, 90, 120, 60],
    "Mediterráneo, primer año",
    0.5,
    0.35,
    "Datos del primer año; en el segundo año la FAO da Kc 1,00 / 1,20 / 1,10.",
  ),
  ciclo(
    "Piña",
    "Ananas comosus",
    "pina",
    [0.5, 0.3, 0.3],
    [60, 120, 600, 10],
    "Hawái",
    0.3,
    0.5,
    "Kc con suelo descubierto.",
  ),
  ciclo(
    "Pepino",
    "Cucumis sativus",
    "pepino, pepino cohombro, cohombro",
    [0.6, 1.0, 0.75],
    [20, 30, 40, 15],
    "región árida",
    0.7,
    0.5,
  ),
  ciclo(
    "Calabacín",
    "Cucurbita pepo",
    "calabacin, zucchini, zuquini",
    [0.5, 0.95, 0.75],
    [25, 35, 25, 15],
    "Mediterráneo y región árida",
    0.6,
    0.5,
  ),
  ciclo(
    "Sandía",
    "Citrullus lanatus",
    "sandia, patilla",
    [0.4, 1.0, 0.75],
    [20, 30, 30, 30],
    "Italia",
    0.8,
    0.4,
  ),
  ciclo(
    "Sorgo",
    "Sorghum bicolor (grano)",
    "sorgo",
    [0.3, 1.05, 0.55],
    [20, 35, 40, 30],
    "EE. UU., Pakistán y Mediterráneo",
    1.0,
    0.55,
    "Kc medio: punto medio del rango 1,00–1,10.",
  ),
  ciclo(
    "Soya",
    "Glycine max",
    "soya, soja",
    [0.4, 1.15, 0.5],
    [15, 15, 40, 15],
    "trópico",
    0.6,
    0.5,
  ),
  ciclo(
    "Arveja",
    "Pisum sativum (fresca)",
    "arveja, guisante",
    [0.5, 1.15, 1.1],
    [15, 25, 35, 15],
    "Europa",
    0.6,
    0.35,
  ),
  ciclo(
    "Brócoli",
    "Brassica oleracea var. italica",
    "brocoli",
    [0.7, 1.05, 0.95],
    [35, 45, 40, 15],
    "desierto de California",
    0.4,
    0.45,
  ),
  ciclo(
    "Coliflor",
    "Brassica oleracea var. botrytis",
    "coliflor",
    [0.7, 1.05, 0.95],
    [35, 50, 40, 15],
    "desierto de California",
    0.4,
    0.45,
  ),
  ciclo(
    "Espinaca",
    "Spinacia oleracea",
    "espinaca",
    [0.7, 1.0, 0.95],
    [20, 30, 40, 10],
    "región árida",
    0.3,
    0.2,
  ),
  perenne(
    "Café",
    "Coffea arabica",
    "cafe, cafeto",
    [0.9, 0.95, 0.95],
    0.9,
    0.4,
    "Kc con suelo descubierto (con arvenses la FAO da 1,05 / 1,10 / 1,10).",
  ),
  perenne("Cacao", "Theobroma cacao", "cacao", [1.0, 1.05, 1.05], 0.7, 0.3),
  perenne(
    "Aguacate",
    "Persea americana",
    "aguacate, palta",
    [0.6, 0.85, 0.75],
    0.5,
    0.7,
  ),
  perenne(
    "Cítricos",
    "Citrus spp.",
    "citricos, citrico, naranja, naranjo, limon, limonero, mandarina, toronja, lima",
    [0.65, 0.6, 0.65],
    1.1,
    0.5,
    "Kc sin cobertura del suelo y 50 % de copa.",
  ),
];

/**
 * Grupos de cultivos de la FAO-56 (Cuadro 12, fila de cada grupo) para cultivos sin especie.
 * El cuadro solo da Kc por grupo: se usa el Kc de la etapa media todo el ciclo (estimación conservadora,
 * no subestima el agua), y la raíz y p de la estimación general.
 */
const RAIZ_GENERAL = 0.5;
const P_GENERAL = 0.5;
const grupo = (
  nombre: string,
  alias: string,
  kc: [number, number, number],
  filaFao: string,
): DatosEspecie => ({
  nombre,
  nombreCientifico: null,
  alias,
  categoria: "grupo",
  perenne: true,
  kcInicial: kc[0],
  kcMedio: kc[1],
  kcFinal: kc[2],
  diasInicial: null,
  diasDesarrollo: null,
  diasMedia: null,
  diasFinal: null,
  raizMaxM: RAIZ_GENERAL,
  fraccionAgotamiento: P_GENERAL,
  etapas: filaFao,
  notas:
    "Cálculo aproximado para cultivos sin especie. La FAO-56 indica que suele haber gran similitud en los coeficientes " +
    "entre los miembros de un mismo grupo de cultivos. Se usa el Kc de la etapa media todo el ciclo; raíz 0,5 m y p 0,50 generales.",
});

const GRUPOS: DatosEspecie[] = [
  grupo(
    "Grupo: hortalizas pequeñas",
    "hortaliza, hortalizas, verdura, verduras, hortaliza de hoja, hortalizas de hoja",
    [0.7, 1.05, 0.95],
    "a. Small Vegetables",
  ),
  grupo(
    "Grupo: solanáceas",
    "solanacea, solanaceas",
    [0.6, 1.15, 0.8],
    "b. Vegetables – Solanum Family",
  ),
  grupo(
    "Grupo: cucurbitáceas",
    "cucurbitacea, cucurbitaceas, ahuyama, zapallo, calabaza, melon",
    [0.5, 1.0, 0.8],
    "c. Vegetables – Cucumber Family",
  ),
  grupo(
    "Grupo: raíces y tubérculos",
    "tuberculo, tuberculos, raiz, raices, arracacha, name",
    [0.5, 1.1, 0.95],
    "d. Roots and Tubers",
  ),
  grupo(
    "Grupo: leguminosas",
    "leguminosa, leguminosas, legumbre, legumbres, garbanzo, lenteja, haba",
    [0.4, 1.15, 0.55],
    "e. Legumes",
  ),
  grupo(
    "Grupo: hortalizas perennes",
    "esparrago, alcachofa",
    [0.5, 1.0, 0.8],
    "f. Perennial Vegetables",
  ),
  grupo(
    "Grupo: oleaginosas",
    "oleaginosa, oleaginosas, mani, girasol, ajonjoli",
    [0.35, 1.15, 0.35],
    "h. Oil Crops",
  ),
  grupo(
    "Grupo: cereales",
    "cereal, cereales, trigo, cebada, avena",
    [0.3, 1.15, 0.4],
    "i. Cereals",
  ),
];

/**
 * Estimación general para cualquier cultivo que no sea una especie ni un grupo conocido (frutales, aromáticas…):
 * Kc = 1 (consume como el cultivo de referencia, ETc = ET0), p = 0,50 («valor usado comúnmente para muchos
 * cultivos», FAO-56) y raíz 0,5 m. Es aproximada: lo ideal es asignar o crear la especie.
 */
const GENERAL: DatosEspecie = {
  nombre: "Estimación general",
  nombreCientifico: null,
  alias: "",
  categoria: "general",
  perenne: true,
  kcInicial: 1,
  kcMedio: 1,
  kcFinal: 1,
  diasInicial: null,
  diasDesarrollo: null,
  diasMedia: null,
  diasFinal: null,
  raizMaxM: RAIZ_GENERAL,
  fraccionAgotamiento: P_GENERAL,
  notas:
    "Para cultivos sin especie ni grupo conocido. Kc = 1 es el del cultivo de referencia (ETc = ET0); " +
    "p = 0,50 es el valor que la FAO-56 indica como usado comúnmente para muchos cultivos; raíz 0,5 m es un valor intermedio.",
};

const fuenteDe = (e: DatosEspecie): string => {
  if (e.categoria === "grupo")
    return `FAO-56 (Allen et al.): Kc del grupo «${e.etapas}» del Cuadro 12; raíz y p generales.`;
  if (e.categoria === "general")
    return "FAO-56 (Allen et al.): Kc del cultivo de referencia (1,0) y p = 0,50 (capítulo 8); raíz 0,5 m.";
  return (
    "FAO-56 (Allen et al.): Kc del Cuadro 12; " +
    (e.perenne
      ? "cultivo perenne, sin etapas en el Cuadro 11"
      : `etapas del Cuadro 11 (${e.etapas})`) +
    "; raíz y p del Cuadro 22."
  );
};

export const ESPECIES_FAO56: Partial<EspecieRiegoOrmEntity>[] = [
  ...LISTA,
  ...GRUPOS,
  GENERAL,
].map((d) => {
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { etapas, notas, ...e } = d;
  return {
    ...e,
    fuente: fuenteDe(d),
    fuenteUrl: FAO56_URL,
    notas: notas ?? null,
  };
});
