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

// Distancia de edición con transposiciones. Solo interesa la banda de uno o dos cambios
// alrededor de la diagonal. Las comparaciones son síncronas y reutilizan las tres filas.
function comparador(largo: number) {
  let previa = new Uint32Array(largo + 3)
  let anterior = new Uint32Array(largo + 3)
  let actual = new Uint32Array(largo + 3)
  return (a: string, b: string) => {
    if (a === b) return 0
    const maximo = a.length < 4 ? 0 : a.length < 7 ? 1 : 2
    if (!maximo || Math.abs(a.length - b.length) > maximo) return Infinity
    for (let j = 0; j <= maximo; j++) anterior[j] = j
    for (let i = 1; i <= a.length; i++) {
      const inicio = Math.max(1, i - maximo)
      const fin = Math.min(b.length, i + maximo)
      actual[inicio - 1] = inicio === 1 ? i : maximo + 1
      anterior[i + maximo] = maximo + 1
      let menor = maximo + 1
      for (let j = inicio; j <= fin; j++) {
        const coste = a[i - 1] === b[j - 1] ? 0 : 1
        let cambios = Math.min(anterior[j] + 1, actual[j - 1] + 1, anterior[j - 1] + coste)
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
          cambios = Math.min(cambios, previa[j - 2] + 1)
        actual[j] = cambios
        menor = Math.min(menor, cambios)
      }
      if (menor > maximo) return Infinity
      const libre = previa
      previa = anterior
      anterior = actual
      actual = libre
    }
    return anterior[b.length] <= maximo ? anterior[b.length] : Infinity
  }
}

// La lista cambia con el registro. Las búsquedas y sus resultados no se guardan.
const indices = new WeakMap<Entidad[], ReturnType<typeof preparar>>()

function preparar(empresas: Entidad[]) {
  const usos = new Map<string, number>()
  const entidades = empresas.map((empresa) => {
    const nombre = limpiar(empresa.nombre)
    const palabras = nombre.split(' ').filter((p) => p.length > 3)
    for (const p of new Set(palabras)) usos.set(p, (usos.get(p) ?? 0) + 1)
    return { nombre, compacto: nombre.replaceAll(' ', ''), palabras }
  })
  // «Ayuntamiento», «hospital» o «grupo» no identifican a nadie.
  const distintiva = (p: string) => (usos.get(p) ?? 0) < 4
  for (const e of entidades) e.palabras = e.palabras.filter(distintiva)
  return { entidades, distintiva }
}

/** Empresas con un nombre parecido a lo que se ha buscado, de la más parecida a la menos. */
export function parecidos<E extends Entidad>(busqueda: string, empresas: E[], cantidad = 3): E[] {
  const texto = limpiar(busqueda)
  if (texto.length < 4) return []
  let indice = indices.get(empresas)
  if (!indice) indices.set(empresas, (indice = preparar(empresas)))
  const { entidades, distintiva } = indice
  const comparar = comparador(texto.length)
  const unido = texto.replaceAll(' ', '')
  const buscadas = texto.split(' ').filter((p) => p.length > 3 && distintiva(p))

  const candidatas: { empresa: E; aciertos: number; cambios: number; largo: number }[] = []
  for (let i = 0; i < entidades.length; i++) {
    const { nombre, compacto, palabras } = entidades[i]
    const empresa = empresas[i]
    let cambios = Math.min(
      comparar(texto, nombre),
      unido === texto && compacto === nombre ? Infinity : comparar(unido, compacto),
      empresa.id === nombre ? Infinity : comparar(texto, empresa.id),
    )
    // El nombre entero vale más que cualquier número de palabras sueltas.
    let aciertos = cambios < Infinity ? Infinity : 0
    if (!aciertos) {
      cambios = 0
      for (const a of buscadas) {
        let mejor = Infinity
        for (const b of palabras) mejor = Math.min(mejor, comparar(a, b))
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
