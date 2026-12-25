import { completarBrecha, leerDetalles, leerIndice, type Entrada, type Indice } from './almacen'
import { contiene, normalizar, palabras } from './busqueda'
import { filasBrechas, filasEmpresas } from './filas'
import { sinResultados } from './sin-resultados'
import {
  claveSector,
  contar,
  esInstitucion,
  ordenar,
  ruta,
  textosListado,
  type Filtros,
  type Vista,
} from './filtros'
import { graves, riesgos, type Brecha, type Empresa, type Resumen } from './registro'

export async function totales() {
  return (await leerIndice()).totales
}

export async function ultimas(cantidad: number): Promise<Resumen[]> {
  return (await leerIndice()).brechas.slice(0, cantidad)
}

/** Las de mayor riesgo del último mes. Con el mismo riesgo, primero la más reciente. */
export async function masGraves(): Promise<Resumen[]> {
  const desde = new Date(Date.now() - graves.dias * 864e5).toISOString().slice(0, 10)
  const { brechas } = await leerIndice()
  const [primero, segundo] = graves.riesgos
  const mayores: Entrada[] = []
  const siguientes: Entrada[] = []
  // brechas está ordenado por fecha DESC: en cuanto baja de «desde», no hay más recientes.
  for (const b of brechas) {
    if (b.fecha < desde) break
    if (b.riesgo === primero) {
      mayores.push(b)
      if (mayores.length === graves.cantidad) return mayores
    } else if (b.riesgo === segundo && mayores.length + siguientes.length < graves.cantidad) {
      siguientes.push(b)
    }
  }
  return mayores.concat(siguientes).slice(0, graves.cantidad)
}

export async function recientesPorRevision(cantidad: number): Promise<Entrada[]> {
  return (await leerIndice()).porRevision().slice(0, cantidad)
}

export async function anios() {
  return (await leerIndice()).anios()
}

/** Nombres de los sectores del registro, por orden alfabético. */
export async function sectores() {
  return (await leerIndice()).sectores()
}

/** Los enlaces a las listas de cada año, riesgo y sector, con lo que hay en ellas. Sin las vacías. */
const gruposPorIndice = new WeakMap<Indice, Map<Vista, ReturnType<typeof agrupar>>>()

export async function facetas(vista: Vista) {
  const idx = await leerIndice()
  let vistas = gruposPorIndice.get(idx)
  if (!vistas) gruposPorIndice.set(idx, (vistas = new Map()))
  let grupos = vistas.get(vista)
  if (!grupos) vistas.set(vista, (grupos = agrupar(idx, vista)))
  return grupos
}

function agrupar(idx: Indice, vista: Vista) {
  const porRiesgo = Map.groupBy(idx.brechas, (b) => b.riesgo)
  const repetidas = idx.reiteradas()
  const enlace = (texto: string, filtros: Filtros, brechas: Entrada[] = []) => ({
    texto,
    href: ruta(vista, filtros),
    total: contar(brechas)[vista],
  })
  const grupos = {
    Año: idx.anios().map((anio) => enlace(anio, { anio }, idx.porAnio().get(anio))),
    Riesgo: riesgos.map((riesgo) => enlace(riesgo, { riesgo }, porRiesgo.get(riesgo))),
    Sector: idx.sectores().map((s) => enlace(s, { sector: claveSector(s) }, idx.porSector().get(s))),
    Historial: [
      enlace(
        'Con más de una brecha',
        { reiteradas: true },
        idx.brechas.filter((b) => repetidas.has(b.empresa)),
      ),
    ],
  }
  return Object.entries(grupos).map(
    ([titulo, enlaces]) => [titulo, enlaces.filter(({ total }) => total)] as const,
  )
}

/** Una URL con un sector que no existe debe dar 404. */
export async function existeSector(clave?: string) {
  return !clave || (await sectores()).some((s) => claveSector(s) === clave)
}

// Los textos normalizados solo se calculan una vez por ficha: cada pulsación del buscador los recorre.
const textos = new WeakMap<Entrada, string>()
function textoDe(b: Entrada) {
  let texto = textos.get(b)
  if (texto === undefined) {
    texto = normalizar([b.nombre, b.empresa, b.resumen, b.datos, b.titulo].join(' '))
    textos.set(b, texto)
  }
  return texto
}

export async function filtrar({
  anio,
  riesgo,
  sector: clave,
  reiteradas,
  q,
  orden,
}: Filtros): Promise<Entrada[]> {
  const idx = await leerIndice()
  const buscadas = palabras(q)
  const sector = clave && idx.sectores().find((s) => claveSector(s) === clave)
  if (clave && !sector) return []
  const origen = anio ? (idx.porAnio().get(anio) ?? []) : idx.brechas
  if (!riesgo && !sector && !reiteradas && !buscadas.length) return ordenar(origen, orden)

  const repetidas = reiteradas ? idx.reiteradas() : undefined
  const resultado = origen.filter(
    (b) =>
      (!riesgo || b.riesgo === riesgo) &&
      (!sector || idx.entidades.get(b.empresa)!.sector === sector) &&
      (!repetidas || repetidas.has(b.empresa)) &&
      (!buscadas.length || contiene(textoDe(b), buscadas)),
  )
  return ordenar(resultado, orden)
}

/** Empresas con su recuento completo, también cuando la lista está filtrada. */
export async function empresas(): Promise<Empresa[]> {
  return (await leerIndice()).empresasOrdenadas()
}

// Las respuestas completas y parciales comparten las mismas filas y recuentos.
export async function listado(vista: Vista, filtros: Filtros) {
  const [brechas, listaSectores] = await Promise.all([filtrar(filtros), sectores()])
  const recuento = contar(brechas)
  const textos = textosListado(vista, filtros, listaSectores, recuento)
  let entidades: Empresa[] = []
  let resultados: string
  if (!recuento[vista]) {
    const todas = await empresas()
    const sinFiltros =
      filtros.q && (filtros.anio || filtros.riesgo || filtros.sector || filtros.reiteradas)
        ? (await filtrar({ q: filtros.q })).length
        : brechas.length
    resultados = sinResultados(vista, filtros, todas, sinFiltros, recuento)
  } else if (vista === 'brechas') {
    resultados = filasBrechas(brechas, filtros)
  } else {
    const ids = new Set(brechas.map((b) => b.empresa))
    entidades = (await empresas()).filter(
      (e) => ids.has(e.id) && esInstitucion(e) === (vista === 'instituciones'),
    )
    resultados = filasEmpresas(entidades, vista)
  }
  return {
    ...textos,
    brechas,
    empresas: entidades,
    recuento,
    sectores: listaSectores,
    resultados,
    noindex: !!filtros.q || !recuento[vista],
  }
}

export async function ficha(id: string) {
  const idx = await leerIndice()
  const entrada = idx.porSlug.get(id)
  if (!entrada) return null
  const detalles = await leerDetalles()
  const brecha = completarBrecha(entrada, detalles.porSlug.get(id)!)
  return { brecha, total: idx.porEmpresa.get(entrada.empresa)!.length }
}

export async function historial(id: string) {
  const idx = await leerIndice()
  const empresa = idx.entidades.get(id)
  const entradas = idx.porEmpresa.get(id)
  if (!empresa || !entradas?.length) return null
  const detalles = await leerDetalles()
  const casos: Brecha[] = entradas.map((e) => completarBrecha(e, detalles.porSlug.get(e.slug)!))
  // Los casos del mismo sector, del más cercano en el tiempo al más lejano.
  const ref = entradas[0].fechaMs
  const casosSector = (idx.porSector().get(empresa.sector) ?? []).toSorted(
    (a, b) => Math.abs(a.fechaMs - ref) - Math.abs(b.fechaMs - ref) || (a.empresa < b.empresa ? -1 : 1),
  )
  return { ...empresa, casos, casosSector }
}

export async function indice() {
  return leerIndice()
}
