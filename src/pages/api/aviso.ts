import type { APIRoute } from 'astro'
import { env } from 'cloudflare:workers'
import { entretener, esGuion, permitir } from '../../data/abuso'

export const prerender = false

const response = (status: number) =>
  new Response(null, { status, headers: { 'Cache-Control': 'no-store' } })
export const ALL: APIRoute = async ({ request, url }) => {
  if (request.method !== 'POST') return response(405)
  // El formulario solo funciona en un navegador. A los scripts se les responde lo mismo que si se hubiera
  // guardado, pero tarde y sin guardar nada.
  if (esGuion(request)) {
    await entretener()
    return response(201)
  }
  if (request.headers.get('origin') !== url.origin) return response(403)
  if (request.headers.get('content-type') !== 'application/octet-stream') return response(415)
  // 384 bytes of wrapped key + 12 of IV + 16 of tag + 20–9000 of UTF-8.
  const size = Number(request.headers.get('content-length'))
  if (!Number.isInteger(size) || size < 432 || size > 9412) return response(413)
  try {
    if (!(await permitir(request, 'aviso'))) return response(429)
    const data = await request.arrayBuffer()
    if (data.byteLength !== size) return response(400)
    await env.AVISOS.put('aviso-' + crypto.randomUUID(), new Uint8Array(data).toBase64(), {
      expirationTtl: 30 * 86400,
    })
    return response(201)
  } catch {
    return response(503)
  }
}
