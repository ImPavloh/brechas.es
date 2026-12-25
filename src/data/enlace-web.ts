/**
 * Comprueba el enlace de una fuente, que puede venir de un aviso. `new URL` da por buenos
 * «javascript:» y «https://banco.es@otra.com», que en la ficha engañarían a quien los pulse.
 */
export function enlaceWeb(url: string) {
  const { protocol, username, password } = new URL(url)
  if (!/^https?:$/.test(protocol) || username || password) throw Error('Enlace no permitido: ' + url)
}

/** El listado remoto de la AEPD solo puede señalar documentos de la propia agencia. */
export const origenAepd = 'https://www.aepd.es'
export function documentoAepd(ruta: string) {
  const url = URL.parse(ruta, origenAepd)
  if (
    !url ||
    url.origin !== origenAepd ||
    url.username ||
    url.password ||
    !/^\/documento\/[\w.-]+\.pdf$/.test(url.pathname)
  )
    return
  return url.href
}
