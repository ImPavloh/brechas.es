import { cabecera, type Filtros } from './filtros'
import { esc } from './html'
import {
  fecha,
  miniatura,
  original,
  riesgos,
  slug,
  type Distintivos,
  type Empresa,
  type Resumen,
} from './registro'

type Caso = Omit<Resumen, 'titulo' | 'datos' | 'revisar'> & { revisar: string | null | boolean }

const iconoUse = (name: string, size: number) =>
  `<svg aria-hidden="true" width="${size}" height="${size}"><use href="#i-${name}"></use></svg>`

const logoHtml = (id: string, inmediata: boolean) => {
  const loading = inmediata ? 'eager' : 'lazy'
  const src = import.meta.env.PROD ? miniatura(id) : original(id)
  return `<img src="${esc(src)}" width="28" height="28" decoding="async" loading="${loading}" fetchpriority="low" alt="">`
}

function leyendaHtml(empresas: (Distintivos & { revisar?: string | null | boolean })[]) {
  let pendiente = false
  let ibex = false
  let publica = false
  let factura = false
  let participada = false
  for (const e of empresas) {
    if (!pendiente && e.revisar) pendiente = true
    if (!ibex && e.ibex35) ibex = true
    if (!publica && e.publica) publica = true
    if (!factura && e.gran_empresa) factura = true
    if (!participada && e.participacion_publica) participada = true
    if (pendiente && ibex && publica && factura && participada) break
  }
  const items: [string, string][] = []
  if (pendiente) items.push(['pendiente', 'Alcance por confirmar'])
  if (ibex) items.push(['ibex', 'IBEX 35'])
  if (publica) items.push(['publica', 'Sector público'])
  if (factura) items.push(['factura', 'Factura +1.000 M€'])
  if (participada) items.push(['participada', 'Participación pública'])
  if (!items.length) return ''
  return `<ul class="leyenda-lista" aria-hidden="true">${items
    .map(([clase, texto]) => `<li>${iconoUse(clase, 15)}${texto}</li>`)
    .join('')}</ul>`
}

function etiquetasIconosHtml(empresa: Distintivos & { nombre: string }, porConfirmar: boolean) {
  const { nombre, ibex35, gran_empresa, publica, participacion_publica } = empresa
  const partes: string[] = []
  if (porConfirmar)
    partes.push(
      `<span class="icono pendiente" role="img" aria-label="Alcance por confirmar">${iconoUse('pendiente', 17)}</span>`,
    )
  if (ibex35) {
    if (ibex35 === nombre)
      partes.push(
        `<span class="icono ibex-propia" role="img" aria-label="IBEX 35">${iconoUse('ibex', 17)}</span>`,
      )
    else {
      const d = esc(`Pertenece al grupo ${ibex35}, que forma parte del IBEX 35`)
      partes.push(
        `<span class="icono" role="img" aria-label="${d}" data-d="${d}">${iconoUse('ibex', 17)}</span>`,
      )
    }
  }
  if (publica) {
    const fija = publica === 'empresa' ? 'publica-empresa' : 'publica-organismo'
    const label = publica === 'empresa' ? 'Empresa pública' : 'Organismo público'
    partes.push(
      `<span class="icono ${fija}" role="img" aria-label="${label}">${iconoUse('publica', 17)}</span>`,
    )
  }
  if (gran_empresa)
    partes.push(
      `<span class="icono factura" role="img" aria-label="Factura +1.000 M€">${iconoUse('factura', 17)}</span>`,
    )
  if (participacion_publica) {
    const d = esc('Participación pública: ' + participacion_publica)
    partes.push(
      `<span class="icono" role="img" aria-label="${d}" data-d="${d}">${iconoUse('participada', 17)}</span>`,
    )
  }
  return partes.length ? `<span class="etiquetas">${partes.join('')}</span>` : ''
}

// Solo se reutilizan las filas de datos inmutables, nunca la consulta ni los filtros.
// Al cambiar el índice (en el Worker o el navegador) se liberan sus entradas.
const diferidas = new WeakMap<Caso | Empresa, string>()

function fila(dato: Caso | Empresa, inmediata: boolean) {
  if (!inmediata) {
    const guardada = diferidas.get(dato)
    if (guardada) return guardada
  }
  const caso = 'empresa' in dato
  const logo = logoHtml(caso ? dato.empresa : dato.id, inmediata)
  const etiquetas = etiquetasIconosHtml(dato, caso && !!dato.revisar)
  const nombre = `<strong>${logo}<span class="nombre">${esc(dato.nombre)}${etiquetas ? ' ' + etiquetas : ''}</span></strong>`
  const dia = caso ? dato.fecha : dato.ultima
  const tiempo = `<time datetime="${esc(dia)}">${fecha(dia, true)}</time>`
  const html = caso
    ? `<a class="row grid" href="/brecha/${esc(slug(dato))}/">${tiempo}${nombre}<span class="data">${esc(dato.resumen)}</span><span class="risk level${riesgos.indexOf(dato.riesgo)}">${esc(dato.riesgo)}</span></a>`
    : `<a class="row grid" href="/empresa/${esc(dato.id)}/">${nombre}<span>${Number(dato.brechas)}</span>${tiempo}</a>`
  if (!inmediata) diferidas.set(dato, html)
  return html
}

export function filasBrechas(brechas: Caso[], filtros: Filtros = {}, inmediatas = 6) {
  const filas = brechas.map((b, i) => fila(b, i < inmediatas)).join('')
  return `<div id="brechas">${leyendaHtml(brechas)}${cabecera(filtros)}${filas}</div>`
}

export function filasEmpresas(empresas: Empresa[], vista: 'empresas' | 'instituciones') {
  const filas = empresas.map((e, i) => fila(e, i < 6)).join('')
  const entidad = vista === 'empresas' ? 'Empresa' : 'Institución'
  return `<div id="empresas">${leyendaHtml(empresas)}<div class="head grid"><span>${entidad}</span><span>Brechas</span><span>Último aviso</span></div>${filas}</div>`
}
