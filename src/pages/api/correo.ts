import { env, waitUntil } from 'cloudflare:workers'
import { entretener, esGuion, permitir } from '../../data/abuso'

export const prerender = false

let cache: { activo: boolean; expira: number } | undefined
let consultando: Promise<boolean> | undefined

async function consultar(clave: string) {
  const edge = (caches as unknown as { default: Cache }).default
  try {
    const guardada = await edge.match(clave)
    if (guardada?.ok) {
      const { activo } = (await guardada.json()) as { activo: unknown }
      if (typeof activo === 'boolean') return activo
    }
  } catch {
    // Un fallo de caché no impide consultar el estado en KV.
  }
  const activo = (await env.AVISOS.get('correo-activo', { cacheTtl: 3600 })) === '1'
  waitUntil(
    edge.put(clave, Response.json({ activo }, { headers: { 'Cache-Control': 'public, s-maxage=900' } })),
  )
  return activo
}

export async function GET({ request, url }: { request: Request; url: URL }) {
  // Si falla la cuenta, se responde igual: aquí solo se dice si el correo está activo.
  if (!(await permitir(request, 'correo').catch(() => true))) {
    if (esGuion(request)) await entretener()
    return new Response(null, {
      status: 429,
      headers: { 'Cache-Control': 'no-store', 'Retry-After': '60' },
    })
  }
  const ahora = Date.now()
  if (!cache || ahora >= cache.expira) {
    // Las visitas simultáneas comparten la lectura, cada una con su propio límite y respuesta.
    consultando ??= consultar(url.origin + '/api/correo').finally(() => {
      consultando = undefined
    })
    const activo = await consultando
    // Una vez activado el buzón no vuelve atrás.
    cache = { activo, expira: activo ? Infinity : ahora + 900_000 }
  }
  return Response.json(
    { activo: cache.activo },
    { headers: { 'Cache-Control': 'public, max-age=300, s-maxage=900, stale-while-revalidate=3600' } },
  )
}
