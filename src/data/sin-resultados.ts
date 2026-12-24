import { ruta, type Filtros, type Recuento, type Vista } from './filtros.ts'
import { parecidos } from './parecidos.ts'

const entidades: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#x27;',
}
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => entidades[c])

const filtradaPor = (...filtros: unknown[]) => filtros.some(Boolean)

/**
 * Lo que se muestra cuando una búsqueda no encuentra nada. Lo usan la página, la respuesta parcial y
 * el buscador del navegador. `sinFiltros` es el número de brechas que hay al quitar los filtros.
 */
export function sinResultados(
  vista: Vista,
  { q, anio, riesgo, sector, reiteradas }: Filtros,
  empresas: { id: string; nombre: string }[],
  sinFiltros: number,
  recuento: Recuento,
) {
  // Hay brechas, pero todas son de la otra lista: por ejemplo, un ayuntamiento buscado entre las empresas.
  if (recuento.brechas) {
    const otra = vista === 'empresas' ? 'instituciones' : 'empresas'
    const una = vista === 'empresas' ? 'empresa' : 'institución'
    const n = recuento[otra]
    const enlace = n === 1 ? (otra === 'empresas' ? '1 empresa' : '1 institución') : n + ' ' + otra
    return (
      `<div id="empty"><p class="titular">No tenemos ninguna ${una} ${q ? `con «${esc(q)}»${filtradaPor(anio, riesgo, sector, reiteradas) ? ' y estos filtros' : ''}` : 'con estos filtros'}</p>` +
      `<p class="sugerencia">Sí hay <a href="${esc(ruta(otra, { q, anio, riesgo, sector, reiteradas }))}">${enlace}</a></p>` +
      `<p><a href="${ruta(vista)}">Ver todas las ${vista}</a></p></div>`
    )
  }
  const filtrada = filtradaPor(anio, riesgo, sector, reiteradas)
  const sugeridas = q && !sinFiltros ? parecidos(q, empresas) : []
  const enlaces = sugeridas.map((e) => `<a href="/empresa/${e.id}/">${esc(e.nombre)}</a>`)
  const lista =
    enlaces.length > 1 ? `${enlaces.slice(0, -1).join(', ')} o ${enlaces.at(-1)}` : (enlaces[0] ?? '')
  const titular = q
    ? `No tenemos ninguna brecha documentada con «${esc(q)}»${filtrada ? ' y estos filtros' : ''}`
    : 'No tenemos ninguna brecha documentada con estos filtros'
  return (
    `<div id="empty"><p class="titular">${titular}</p>` +
    (lista ? `<p class="sugerencia">¿Buscabas ${lista}?</p>` : '') +
    (q && filtrada && sinFiltros
      ? `<p class="sugerencia"><a href="${esc(ruta('brechas', { q }))}">Quitar los filtros</a> y ver ${sinFiltros === 1 ? '1 brecha' : sinFiltros + ' brechas'}</p>`
      : '') +
    '<p>Eso no significa que no la haya habido: solo recogemos los casos que hemos podido documentar. ' +
    'Si has recibido un aviso o conoces una fuente, <a href="/avisar/">cuéntanoslo</a>.</p>' +
    `<p><a href="${ruta(vista)}">Ver todo el registro</a></p></div>`
  )
}
