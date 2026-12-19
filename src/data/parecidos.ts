interface Entidad {
  id: string
  nombre: string
}

const limpiar = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

/** Cambios para pasar de una palabra a otra. Dos letras cruzadas cuentan como uno. */
function distancia(a: string, b: string, maximo: number) {
  if (Math.abs(a.length - b.length) > maximo) return maximo + 1
  let anterior: number[] = []
  let actual = Array.from({ length: b.length + 1 }, (_, j) => j)
  for (let i = 1; i <= a.length; i++) {
    const previa = anterior
    anterior = actual
    actual = [i]
    for (let j = 1; j <= b.length; j++) {
      const coste = a[i - 1] === b[j - 1] ? 0 : 1
      actual[j] = Math.min(anterior[j] + 1, actual[j - 1] + 1, anterior[j - 1] + coste)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        actual[j] = Math.min(actual[j], previa[j - 2] + 1)
    }
  }
  return actual[b.length]
}

/** Con pocas letras, dos cambios ya dan otra palabra. */
const margen = (palabra: string) => (palabra.length < 4 ? 0 : palabra.length < 7 ? 1 : 2)

/** Empresas con un nombre parecido a lo que se ha buscado, de la más parecida a la menos. */
export function parecidos<E extends Entidad>(busqueda: string, empresas: E[], cantidad = 3): E[] {
  const texto = limpiar(busqueda)
  if (texto.length < 4) return []
  const entidades = empresas.map((empresa) => {
    const nombre = limpiar(empresa.nombre)
    return { empresa, nombre, palabras: nombre.split(' ').filter((p) => p.length > 3) }
  })
  // «Ayuntamiento», «hospital» o «grupo» no identifican a nadie.
  const usos = new Map<string, number>()
  for (const { palabras } of entidades)
    for (const p of new Set(palabras)) usos.set(p, (usos.get(p) ?? 0) + 1)
  const distintiva = (p: string) => (usos.get(p) ?? 0) < 4
  const buscadas = texto.split(' ').filter((p) => p.length > 3 && distintiva(p))

  const candidatas: { empresa: E; aciertos: number; cambios: number; largo: number }[] = []
  for (const { empresa, nombre, palabras } of entidades) {
    const comparar = (a: string, b: string) => {
      const maximo = margen(a)
      const cambios = distancia(a, b, maximo)
      return cambios <= maximo ? cambios : Infinity
    }
    let cambios = Math.min(
      comparar(texto, nombre),
      comparar(texto.replaceAll(' ', ''), nombre.replaceAll(' ', '')),
      comparar(texto, empresa.id),
    )
    // El nombre entero vale más que cualquier número de palabras sueltas.
    let aciertos = cambios < Infinity ? Infinity : 0
    if (!aciertos) {
      cambios = 0
      for (const a of buscadas) {
        const mejor = Math.min(...palabras.filter(distintiva).map((b) => comparar(a, b)))
        if (mejor === Infinity) continue
        aciertos++
        cambios += mejor
      }
    }
    if (aciertos) candidatas.push({ empresa, aciertos, cambios, largo: nombre.length })
  }
  const mejor = Math.max(...candidatas.map((c) => c.aciertos))
  return candidatas
    .filter((c) => c.aciertos === mejor)
    .sort((a, b) => a.cambios - b.cambios || a.largo - b.largo)
    .slice(0, cantidad)
    .map((c) => c.empresa)
}
