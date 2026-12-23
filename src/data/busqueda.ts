// La búsqueda del registro, igual en el Worker y en el navegador.

/** Minúsculas y sin tildes. Con texto ASCII evita NFD y la regex Unicode, que es lo más habitual. */
export function normalizar(s: string) {
  for (let i = 0; i < s.length; i++) {
    if (s.charCodeAt(i) > 127)
      return s.normalize('NFD').replace(/\p{M}/gu, '').replace(/[‘’]/g, "'").toLowerCase().trim()
  }
  return s.toLowerCase().trim()
}

/** Las palabras de la búsqueda, normalizadas y sin puntuación a los lados. */
export const palabras = (q?: string) =>
  q
    ? normalizar(q)
        .split(/\s+/)
        .filter(Boolean)
        .map((p) => p.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '') || p)
    : []

/** El texto, ya normalizado, tiene todas las palabras, en cualquier orden: «dni iberdrola» e «iberdrola dni». */
export const contiene = (texto: string, buscadas: string[]) => buscadas.every((p) => texto.includes(p))
