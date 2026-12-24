import { fecha, riesgos, type Distintivos, type Resumen, type Riesgo } from './registro.ts'
import { de, elegir, limites, porRiesgo } from './textos.ts'

const ordenes = ['antiguas', 'mayor-riesgo', 'menor-riesgo'] as const
/** Orden de la lista de brechas. Sin valor, de la más reciente a la más antigua. */
export type Orden = (typeof ordenes)[number]
export const ordenDe = (valor?: string | null) => ordenes.find((orden) => orden === valor)

/** Cada combinación de filtros tiene una única URL: /brechas/2026/riesgo-alto/sector-salud/reiteradas/?q=dni */
export interface Filtros {
  anio?: string
  riesgo?: Riesgo
  /** Clave del sector, como «administracion». */
  sector?: string
  reiteradas?: boolean
  q?: string
  orden?: Orden
}
export const vistas = ['brechas', 'empresas', 'instituciones'] as const
export type Vista = (typeof vistas)[number]
export const esVista = (valor?: string): valor is Vista => vistas.includes(valor as Vista)

/** Los organismos públicos tienen su propia lista. Las empresas públicas, como Renfe, van con las demás. */
export const esInstitucion = ({ publica }: Pick<Distintivos, 'publica'>) => publica === 'organismo'

export const clave = (riesgo: Riesgo) => riesgo.toLowerCase().replace(' ', '-')
/** El sector tal como va en la URL: sin tildes, espacios ni mayúsculas. */
export const claveSector = (sector: string) =>
  sector
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
const esSector = (valor?: string | null) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(valor ?? '')
const riesgoDe = (valor?: string | null) => riesgos.find((r) => clave(r) === valor)
const esAnio = (valor?: string | null) => /^20\d\d$/.test(valor ?? '')

export function ruta(vista: Vista, { anio, riesgo, sector, reiteradas, q, orden }: Filtros = {}) {
  const partes = [
    vista,
    anio,
    riesgo && 'riesgo-' + clave(riesgo),
    sector && 'sector-' + sector,
    reiteradas && 'reiteradas',
  ]
  const query = new URLSearchParams()
  if (q) query.set('q', q)
  if (orden) query.set('orden', orden)
  return '/' + partes.filter(Boolean).join('/') + '/' + (query.size ? '?' + query : '')
}

/** Filtros de una URL. Devuelve null si el camino no existe. */
export function leer(camino: string | undefined, query: URLSearchParams): Filtros | null {
  const filtros: Filtros = {
    q: query.get('q')?.trim().slice(0, 100) || undefined,
    orden: ordenDe(query.get('orden')),
  }
  for (const parte of camino?.split('/').filter(Boolean) ?? []) {
    const riesgo = parte.startsWith('riesgo-') && riesgoDe(parte.slice(7))
    const sector = parte.startsWith('sector-') && parte.slice(7)
    if (esAnio(parte) && !filtros.anio) filtros.anio = parte
    else if (riesgo && !filtros.riesgo) filtros.riesgo = riesgo
    else if (sector && esSector(sector) && !filtros.sector) filtros.sector = sector
    else if (parte === 'reiteradas' && !filtros.reiteradas) filtros.reiteradas = true
    else return null
  }
  // El formulario envía los filtros como parámetros; la página los redirige a su camino.
  if (esAnio(query.get('anio'))) filtros.anio = query.get('anio')!
  filtros.riesgo = riesgoDe(query.get('riesgo')) ?? filtros.riesgo
  if (esSector(query.get('sector'))) filtros.sector = query.get('sector')!
  filtros.reiteradas ||= query.has('reiteradas') || undefined
  return filtros
}

export const esCanonica = (url: URL, vista: Vista, filtros: Filtros) => {
  const destino = ruta(vista, filtros)
  const corte = destino.indexOf('?')
  return (
    url.pathname === (corte < 0 ? destino : destino.slice(0, corte)) &&
    !['anio', 'riesgo', 'sector', 'reiteradas'].some((campo) => url.searchParams.has(campo)) &&
    url.searchParams.get('q') !== ''
  )
}

/** Recibe la lista de la más reciente a la más antigua: con el mismo riesgo se conserva ese orden. */
export function ordenar<T extends { fecha: string; riesgo: Riesgo }>(brechas: T[], orden?: Orden): T[] {
  if (!orden) return brechas
  if (orden === 'antiguas') return [...brechas].reverse()
  const sentido = orden === 'mayor-riesgo' ? 1 : -1
  return [...brechas].sort((a, b) => sentido * (riesgos.indexOf(a.riesgo) - riesgos.indexOf(b.riesgo)))
}

/** Cabecera de la lista de brechas, la misma en las páginas y en el buscador del navegador. */
export function cabecera(filtros: Filtros) {
  const { orden } = filtros
  const segunRiesgo = orden === 'mayor-riesgo' || orden === 'menor-riesgo'
  const enlace = (texto: string, clases: string, siguiente: Orden | undefined, etiqueta: string) =>
    `<a class="orden${clases}" href="${ruta('brechas', { ...filtros, orden: siguiente }).replaceAll('&', '&amp;')}" aria-label="${etiqueta}">${texto} <span class="ic ic-down ic-14" aria-hidden="true"></span></a>`
  const columnaFecha = segunRiesgo
    ? enlace('Fecha', '', undefined, 'Ordenar por fecha, más recientes primero')
    : orden
      ? enlace('Fecha', ' activo asc', undefined, 'Fecha, más antiguas primero. Cambiar orden')
      : enlace('Fecha', ' activo', 'antiguas', 'Fecha, más recientes primero. Cambiar orden')
  const riesgo = !segunRiesgo
    ? enlace('Riesgo', '', 'mayor-riesgo', 'Ordenar por riesgo, de mayor a menor')
    : orden === 'menor-riesgo'
      ? enlace('Riesgo', ' activo asc', 'mayor-riesgo', 'Riesgo, de menor a mayor. Cambiar orden')
      : enlace('Riesgo', ' activo', 'menor-riesgo', 'Riesgo, de mayor a menor. Cambiar orden')
  // El botón abre AyudaRiesgo.astro, que queda fuera de la lista porque el buscador la reescribe.
  return `<div class="head grid">${columnaFecha}<span>Empresa</span><span class="data">Datos afectados</span><span class="col-riesgo">${riesgo}<button type="button" class="ayuda" popovertarget="ayuda-riesgo" aria-label="Qué significa el riesgo">?</button></span></div>`
}

/** Los nombres de los sectores permiten escribirlos con sus tildes y mayúsculas. */
export function describir(
  { anio, riesgo, sector, reiteradas }: Filtros,
  vista: Vista,
  sectores: string[],
) {
  return [
    riesgo && 'de riesgo ' + riesgo.toLowerCase(),
    anio && (riesgo ? 'en ' : 'de ') + anio,
    sector && 'del sector ' + (sectores.find((s) => claveSector(s) === sector) ?? sector),
    reiteradas && (vista === 'brechas' ? 'en entidades con varios casos' : 'en más de una ocasión'),
  ]
    .filter(Boolean)
    .join(' ')
}

export interface Recuento {
  brechas: number
  empresas: number
  instituciones: number
}

/** Cuántas brechas hay en la lista y cuántas empresas e instituciones distintas aparecen en ellas. */
export function contar(brechas: (Pick<Distintivos, 'publica'> & { empresa: string })[]): Recuento {
  const empresas = new Set<string>()
  const instituciones = new Set<string>()
  for (const b of brechas) (esInstitucion(b) ? instituciones : empresas).add(b.empresa)
  return { brechas: brechas.length, empresas: empresas.size, instituciones: instituciones.size }
}

const enumerar = /* @__PURE__ */ new Intl.ListFormat('es')

const cuantas = (n: number, vista: Vista) => n + ' ' + (n === 1 ? singular[vista] : vista)
const singular = { brechas: 'brecha', empresas: 'empresa', instituciones: 'institución' }

/** Párrafo que resume una lista: riesgo, caso más reciente y entidades con más casos. */
export function resumirLista(
  vista: Vista,
  lista: Pick<Resumen, 'empresa' | 'nombre' | 'fecha' | 'riesgo' | 'publica'>[],
) {
  const brechas =
    vista === 'brechas' ? lista : lista.filter((b) => esInstitucion(b) === (vista === 'instituciones'))
  if (!brechas.length) return ''
  let [ultima] = brechas
  const casos = new Map<string, { nombre: string; total: number }>()
  for (const b of brechas) {
    if (b.fecha > ultima.fecha) ultima = b
    const entidad = casos.get(b.empresa)
    if (entidad) entidad.total++
    else casos.set(b.empresa, { nombre: b.nombre, total: 1 })
  }
  const reciente = `${de(ultima.nombre)}, del ${fecha(ultima.fecha)}`
  if (brechas.length === 1)
    return `Esta lista recoge 1 brecha de riesgo ${ultima.riesgo.toLowerCase()}: la ${reciente}.`
  const mayores = [...casos.values()]
    .filter(({ total }) => total > 1)
    .sort((a, b) => b.total - a.total)
    .slice(0, 3)
    .map(({ nombre, total }) => `${nombre} (${total})`)
  return (
    `Esta lista recoge ${brechas.length} brechas: ${porRiesgo(brechas)}. La más reciente es la ${reciente}.` +
    (mayores.length > 1 ? ` Las entidades con más casos son ${enumerar.format(mayores)}.` : '')
  )
}

/**
 * Título, recuento y descripción de una lista, iguales en las páginas y en el buscador del navegador.
 * `pagina` es el título para los buscadores: añade el país, que en la página se da por sabido.
 */
export function textosListado(vista: Vista, filtros: Filtros, sectores: string[], recuento: Recuento) {
  const detalle = describir(filtros, vista, sectores)
  const titulo =
    (vista === 'brechas'
      ? detalle
        ? 'Brechas de seguridad'
        : 'Todas las brechas de seguridad'
      : (vista === 'empresas' ? 'Empresas' : 'Instituciones') + ' con brechas de seguridad') +
    (detalle && ' ' + detalle) +
    (filtros.q ? ` con «${filtros.q}»` : '')
  const entidades = (['empresas', 'instituciones'] as const)
    .filter((tipo) => recuento[tipo])
    .map((tipo) => cuantas(recuento[tipo], tipo))
    .join(' y ')
  const total =
    vista === 'brechas'
      ? cuantas(recuento.brechas, vista) + (entidades && ' en ' + entidades)
      : cuantas(recuento[vista], vista)
  const inicio = `${titulo}: ${total} en España`
  const descripcion = elegir(
    limites.descripcion,
    `${inicio}, con ${vista === 'brechas' ? 'los datos afectados, la fecha y las fuentes de cada caso' : 'el número de casos y la fecha del último aviso de cada una'}.`,
    `${inicio}, con ${vista === 'brechas' ? 'los datos afectados y las fuentes' : 'el número de casos y el último aviso'}.`,
  )
  const enEspana = titulo + ' en España'
  const pagina =
    filtros.q || (filtros.anio && filtros.riesgo) || enEspana.length > limites.titulo ? titulo : enEspana
  return { titulo, pagina, total, descripcion }
}
