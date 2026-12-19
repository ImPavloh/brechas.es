/** Empresas que ha marcado quien visita la web. Solo se guardan en su navegador. */
const clave = 'mis-empresas'

export function leerMias(): string[] {
  try {
    const lista: unknown = JSON.parse(localStorage.getItem(clave) ?? '[]')
    return Array.isArray(lista) ? lista.filter((id) => typeof id === 'string') : []
  } catch {
    return []
  }
}

/** Devuelve false si el navegador no permite guardar nada. */
export function guardarMias(ids: string[]) {
  try {
    if (ids.length) localStorage.setItem(clave, JSON.stringify(ids))
    else localStorage.removeItem(clave)
    return true
  } catch {
    return false
  }
}
