/** Quita tildes y pasa a minúsculas: «Maíz Dulce» → «maiz dulce». */
export function normalizar(texto: string | null | undefined): string {
  return String(texto ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9 ]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export interface EspecieReconocible {
  id: number;
  nombre: string;
  alias: string;
  categoria?: string | null;
}

function mejorCoincidencia<T extends EspecieReconocible>(
  texto: string,
  lista: T[],
): T | null {
  const t = ` ${normalizar(texto)} `;
  let mejor: { especie: T; largo: number } | null = null;
  for (const e of lista) {
    const palabras = [e.nombre, ...String(e.alias ?? "").split(",")]
      .map(normalizar)
      .filter(Boolean);
    for (const p of palabras) {
      if (t.includes(` ${p} `) && (!mejor || p.length > mejor.largo))
        mejor = { especie: e, largo: p.length };
    }
  }
  return mejor?.especie ?? null;
}

/**
 * Elige con qué datos se calcula el riego de un cultivo, a partir de su nombre y tipo («Café castillo» → Café).
 * Orden: 1) una especie (palabra completa, gana la coincidencia más larga: «fríjol verde» antes que «fríjol»);
 * 2) un grupo de la FAO-56 («Hortalizas» → hortalizas pequeñas); 3) la estimación general.
 * Así todo cultivo recibe cálculo. La misma lógica está en el flujo de riego de n8n.
 */
export function reconocerEspecie<T extends EspecieReconocible>(
  texto: string,
  lista: T[],
): T | null {
  const de = (c: string) =>
    lista.filter((e) => (e.categoria ?? "especie") === c);
  return (
    mejorCoincidencia(texto, de("especie")) ??
    mejorCoincidencia(texto, de("grupo")) ??
    de("general")[0] ??
    null
  );
}
