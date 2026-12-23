/**
 * Service worker. Solo guarda la página sin conexión, con su CSS y sus fuentes: el registro se pide siempre
 * a la red, para no enseñar fichas antiguas ni dejar en el dispositivo un rastro de las visitadas.
 * Cada compilación cambia el nombre de la caché y así se renueva.
 */
export const codigoSw = (version: string) => `const cache = 'sin-conexion-${version}'
const pagina = '/sin-conexion/'

addEventListener('install', (e) => {
  skipWaiting()
  e.waitUntil(
    (async () => {
      const respuesta = await fetch(pagina, { cache: 'reload' })
      if (!respuesta.ok) throw new Error('Sin página sin conexión')
      const html = await respuesta.clone().text()
      const archivos = new Set(html.match(/\\/_astro\\/[^"]+\\.(?:css|woff2)/g))
      const guardada = await caches.open(cache)
      await Promise.all([guardada.put(pagina, respuesta), guardada.addAll([...archivos])])
    })(),
  )
})

addEventListener('activate', (e) => {
  e.waitUntil(
    (async () => {
      for (const clave of await caches.keys())
        if (clave.startsWith('sin-conexion-') && clave !== cache) await caches.delete(clave)
      // La página se pide a la vez que arranca el service worker, para no retrasarla.
      await registration.navigationPreload?.enable()
      await clients.claim()
    })(),
  )
})

const guardado = async (clave, error) => {
  const respuesta = await caches.match(clave, { ignoreVary: true })
  if (respuesta) return respuesta
  throw error
}

addEventListener('fetch', (e) => {
  const { request } = e
  if (request.method !== 'GET') return
  if (request.mode === 'navigate')
    e.respondWith(
      (async () => (await e.preloadResponse) || fetch(request))().catch((error) => guardado(pagina, error)),
    )
  else if (/^\\/_astro\\/.+\\.(css|woff2)$/.test(new URL(request.url).pathname))
    e.respondWith(fetch(request).catch((error) => guardado(request, error)))
})
`
