import { leerJson } from './cuerpo'

// Turnstile, la comprobación de Cloudflare que frena los envíos automáticos del formulario de avisos.
export const origenTurnstile = 'https://challenges.cloudflare.com'
export const accionAviso = 'aviso'

// Con un secreto configurado nunca se sustituye por el de pruebas según el nombre de la petición.
export const esLocal = (hostname: string) => hostname === 'localhost' || hostname === '127.0.0.1'
export const claveDePrueba = '1x00000000000000000000AA'
const secretoDePrueba = '1x0000000000000000000000000000000AA'

/** Comprueba en Cloudflare el código que ha obtenido el navegador. No se envía la IP. */
export async function esPersona(codigo: string, hostname: string, secreto?: string) {
  const prueba = esLocal(hostname) && (!secreto || secreto === 'local')
  const secret = prueba ? secretoDePrueba : secreto
  if (!secret || secret === 'local' || (!prueba && secret === secretoDePrueba))
    throw Error('Falta el secreto de Turnstile')
  const res = await fetch(origenTurnstile + '/turnstile/v0/siteverify', {
    method: 'POST',
    redirect: 'manual',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ secret, response: codigo }),
    signal: AbortSignal.timeout(5000),
  })
  if (!res.ok) throw Error('Turnstile no disponible')
  const resultado = (await leerJson(res, 16 * 1024)) as {
    success?: boolean
    hostname?: string
    action?: string
  }
  return (
    resultado.success === true &&
    (prueba || (resultado.hostname === hostname && resultado.action === accionAviso))
  )
}
