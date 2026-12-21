// Copia de las páginas visitadas para abrirlas sin conexión o cuando un operador bloquea la IP
const paginas = 'paginas'
const archivos = 'archivos'
const espera = 4000
const dia = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeZone: 'Europe/Madrid' })

const privada = (url) => /^\/(api\/|mcp\/?$|avisar\/)/.test(url.pathname)

const clave = (url) =>
  url.search && /^\/(brechas|empresas)\//.test(url.pathname) ? null : url.origin + url.pathname

async function recortar(nombre, maximo) {
  const cache = await caches.open(nombre)
  const claves = await cache.keys()
  await Promise.all(claves.slice(0, -maximo).map((c) => cache.delete(c)))
}

async function guardar(id, respuesta) {
  const cache = await caches.open(paginas)
  if (respuesta.status === 404 || respuesta.status === 410) return cache.delete(id)
  if (respuesta.status !== 200 || respuesta.redirected) return
  if (!respuesta.headers.get('Content-Type')?.startsWith('text/html')) return
  // Safari no mueve al final una entrada sobrescrita
  await cache.delete(id)
  await cache.put(id, respuesta)
  await recortar(paginas, 60)
}

async function conAviso(copia) {
  const fecha = copia.headers.get('Date')
  const aviso =
    '<p class="note" role="status">No hemos podido cargar la versión actual de esta página. Estás viendo ' +
    `la copia que guardó tu navegador${fecha ? ' el ' + dia.format(new Date(fecha)) : ''}.</p>`
  const html = (await copia.text())
    .replace('<title>', '<title>Copia guardada · ')
    .replace(/<main\b[^>]*>/, (main) => main + aviso)
  const cabeceras = new Headers(copia.headers)
  cabeceras.delete('Content-Length')
  cabeceras.delete('Content-Encoding')
  return new Response(html, { headers: cabeceras })
}

const sinConexion = () =>
  new Response(
    '<!doctype html><html lang="es"><meta charset="utf-8"><meta name="viewport" content="width=device-width">' +
      '<title>Sin conexión · brechas.es</title><h1>Sin conexión</h1>' +
      '<p>No hemos podido conectar con brechas.es y esta página no está guardada en tu dispositivo.</p></html>',
    { status: 503, headers: { 'Content-Type': 'text/html; charset=utf-8' } },
  )

async function deLaRed(evento) {
  return (await evento.preloadResponse) ?? fetch(evento.request)
}

async function pagina(evento) {
  const url = new URL(evento.request.url)
  const id = clave(url)
  const red = deLaRed(evento)
  if (id && !url.search) evento.waitUntil(red.then((r) => guardar(id, r.clone())).catch(() => {}))
  const copia = id && (await caches.match(id, { cacheName: paginas }))
  if (!copia) return red.catch(sinConexion)
  let reloj
  const tarde = new Promise((resolver) => (reloj = setTimeout(resolver, espera)))
  const respuesta = await Promise.race([red, tarde]).catch(() => null)
  clearTimeout(reloj)
  if (respuesta && respuesta.status < 500) return respuesta
  return conAviso(copia)
}

async function archivo(evento) {
  const { request } = evento
  const copia = await caches.match(request, { cacheName: archivos })
  if (copia) return copia
  const indice = new URL(request.url).pathname === '/datos/registro.json'
  let respuesta
  try {
    respuesta = await fetch(request)
  } catch (error) {
    // Una página guardada puede pedir el índice de otra versión
    const otro = indice && (await caches.match(request, { cacheName: archivos, ignoreSearch: true }))
    if (otro) return otro
    throw error
  }
  if (respuesta.ok) {
    const guardada = respuesta.clone()
    evento.waitUntil(
      caches.open(archivos).then(async (cache) => {
        if (indice)
          for (const anterior of await cache.keys())
            if (new URL(anterior.url).pathname === '/datos/registro.json') await cache.delete(anterior)
        await cache.put(request, guardada)
        await recortar(archivos, 200)
      }),
    )
  }
  return respuesta
}

// La página donde se instala se cargó antes que el service worker
async function guardarAbiertas() {
  for (const { url } of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) {
    const direccion = new URL(url)
    if (direccion.search || privada(direccion)) continue
    const respuesta = await fetch(url, { cache: 'force-cache' }).catch(() => null)
    if (!respuesta?.ok) continue
    const html = await respuesta.clone().text()
    await guardar(clave(direccion), respuesta)
    const cache = await caches.open(archivos)
    for (const archivo of new Set(html.match(/\/_astro\/[\w.-]+/g)))
      if (!(await cache.match(archivo))) await cache.add(archivo).catch(() => {})
  }
}

self.addEventListener('install', (evento) => {
  self.skipWaiting()
  evento.waitUntil(guardarAbiertas())
})
self.addEventListener('activate', (evento) =>
  evento.waitUntil(Promise.all([self.clients.claim(), self.registration.navigationPreload?.enable()])),
)
self.addEventListener('fetch', (evento) => {
  const { request } = evento
  const url = new URL(request.url)
  if (request.method !== 'GET' || url.origin !== self.location.origin) return
  if (request.mode === 'navigate')
    evento.respondWith(privada(url) ? deLaRed(evento).catch(sinConexion) : pagina(evento))
  else if (url.pathname.startsWith('/_astro/') || url.pathname === '/datos/registro.json')
    evento.respondWith(archivo(evento))
})
