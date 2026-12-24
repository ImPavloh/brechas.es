import type { APIRoute } from 'astro'
import { brechas } from 'virtual:registro-estatico'
import { ultimasAltas } from '../data/altas'
import { fecha } from '../data/registro'

export const prerender = true

const entidades: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }
const escapar = (s: string) => s.replace(/[&<>"]/g, (c) => entidades[c])
const rfc822 = (iso: string) => new Date(iso + 'T00:00:00Z').toUTCString()

export const GET: APIRoute = ({ site }) => {
  const items = ultimasAltas(brechas)
  const actualizado = items.reduce((ultima, b) => (b.revision > ultima ? b.revision : ultima), '')
  const origin = site!.origin
  const home = origin + '/'
  const rssUrl = origin + '/rss.xml'
  const xmlItems = items.map((b) => {
    // pubDate es el día en que se añadió: el texto aclara de cuándo es el aviso y si falta confirmar el alcance.
    const contexto = `Aviso del ${fecha(b.fecha)}.${b.revisar ? ' Alcance por confirmar.' : ''}`
    const link = `${origin}/brecha/${b.slug}/`
    const titulo = escapar(b.titulo)
    const descripcion = escapar(`${b.nombre} · riesgo ${b.riesgo.toLowerCase()}. ${b.resumen}`)
    return `    <item>
      <title>${titulo}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${rfc822(b.publicada)}</pubDate>
      <category>${escapar(b.sector)}</category>
      <category>Riesgo ${b.riesgo.toLowerCase()}</category>
      <description>${descripcion}. ${contexto}</description>
    </item>`
  })
  const xml =
    `<?xml version="1.0" encoding="UTF-8"?>\n` +
    `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n` +
    `  <channel>\n` +
    `    <title>brechas.es · Registro de brechas de seguridad</title>\n` +
    `    <link>${home}</link>\n` +
    `    <description>Brechas de seguridad y exposición de datos personales en España, según se añaden al registro.</description>\n` +
    `    <language>es-ES</language>\n` +
    `    <atom:link href="${rssUrl}" rel="self" type="application/rss+xml" />\n` +
    (actualizado ? `    <lastBuildDate>${rfc822(actualizado)}</lastBuildDate>\n` : '') +
    xmlItems.join('\n') +
    `\n  </channel>\n</rss>`
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } })
}
