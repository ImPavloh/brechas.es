import { listado } from './consultas'
import { idioma } from './idioma'
import { pestanas } from './filas'
import type { Filtros, Vista } from './filtros'
import { esc } from './html'
import { conMarca } from './textos'

/** Respuesta HTML ligera para filtros y búsqueda en vivo (sin Layout, CSS inline ni JSON-LD). */
export async function renderParcial(vista: Vista, filtros: Filtros, url: URL, site: URL) {
  const { ca, t, lang } = idioma(url)
  const { recuento, titulo, pagina, total, descripcion, noindex, resultados } = await listado(
    vista,
    filtros,
    ca,
  )
  const path = url.pathname.endsWith('/') ? url.pathname : url.pathname + '/'
  const canonical = site.origin + path

  const head = noindex
    ? `<title>${esc(conMarca(pagina))}</title><meta name="description" content="${esc(descripcion)}"><meta name="robots" content="noindex">`
    : `<title>${esc(conMarca(pagina))}</title><meta name="description" content="${esc(descripcion)}"><link rel="canonical" href="${esc(canonical)}"><meta name="robots" content="max-image-preview:large">`

  const vistas = `<nav id="vistas" aria-label="${t('Vista del registro', 'Vista del registre')}">${pestanas(vista, filtros, recuento, ca)}</nav>`

  const html = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8">${head}</head><body><h1 id="titulo">${esc(titulo)}</h1>${vistas}<div id="resultados">${resultados}</div><p class="sr" aria-live="polite" id="total">${esc(total)}</p></body></html>`

  return new Response(html, { headers: { 'Content-Type': 'text/html; charset=utf-8' } })
}
