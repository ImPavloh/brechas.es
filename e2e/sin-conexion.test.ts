import { expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { assets, raiz } from './navegador'

const codigo = readFileSync(join(raiz, 'public/sw.js'), 'utf8')
const origen = 'https://brechas.es'
const url = (clave: string | { url: string }) =>
  new URL(typeof clave === 'string' ? clave : clave.url, origen).href

function serviceWorker(red: (url: string) => Promise<Response>, abiertas: string[] = []) {
  const almacen = new Map<string, Map<string, Response>>()
  const cache = (nombre: string) => almacen.get(nombre) ?? almacen.set(nombre, new Map()).get(nombre)!
  const caches = {
    open: async (nombre: string) => ({
      keys: async () => [...cache(nombre).keys()].map((u) => ({ url: u })),
      match: async (clave: string) => cache(nombre).get(url(clave))?.clone(),
      delete: async (clave: string) => cache(nombre).delete(url(clave)),
      // Como Safari, sobrescribir no mueve la entrada al final
      put: async (clave: string, r: Response) => void cache(nombre).set(url(clave), r),
      add: async (clave: string) => void cache(nombre).set(url(clave), await red(url(clave))),
    }),
    match: async (
      clave: string,
      { cacheName, ignoreSearch }: { cacheName: string; ignoreSearch?: boolean },
    ) => {
      const quitar = (u: string) => (ignoreSearch ? u.split('?')[0] : u)
      const encontrada = [...cache(cacheName).keys()].find((u) => quitar(u) === quitar(url(clave)))
      return encontrada && cache(cacheName).get(encontrada)!.clone()
    },
  }
  const oyentes: Record<string, (evento: object) => void> = {}
  const self = {
    location: new URL(origen + '/sw.js'),
    addEventListener: (tipo: string, oyente: (evento: object) => void) => (oyentes[tipo] = oyente),
    skipWaiting: () => {},
    clients: { matchAll: async () => abiertas.map((ruta) => ({ url: origen + ruta })) },
  }
  const reloj = (fn: () => void) => setTimeout(fn, 5)
  new Function('self', 'caches', 'fetch', 'setTimeout', codigo)(
    self,
    caches,
    (p: string) => red(url(p)),
    reloj,
  )

  async function lanzar(tipo: string, evento: object = {}) {
    const tareas: Promise<unknown>[] = []
    let respuesta: Promise<Response> | undefined
    oyentes[tipo]({
      ...evento,
      respondWith: (r: typeof respuesta) => (respuesta = r),
      waitUntil: (p: Promise<unknown>) => tareas.push(p),
    })
    const r = await respuesta
    // Con la red colgada hay tareas que no terminan
    await Promise.race([Promise.all(tareas), new Promise((fin) => setTimeout(fin, 50))])
    return r
  }
  return {
    pedir: (ruta: string, mode = 'navigate') =>
      lanzar('fetch', { request: { url: origen + ruta, method: 'GET', mode } }),
    instalar: () => lanzar('install'),
    guardadas: (nombre: string) => [...cache(nombre).keys()].map((u) => u.replace(origen, '')),
  }
}

const html = (texto: string, cabeceras = {}) =>
  new Response(texto, { headers: { 'Content-Type': 'text/html; charset=utf-8', ...cabeceras } })
const caida = () => Promise.reject(new TypeError('Failed to fetch'))
const sinAviso = async (r?: Response) => (await r!.text()).replace(/<p class="note".*?<\/p>/, '')

test('sirve la copia si la red falla, no responde o da un error', async () => {
  let red = async () => html('Ficha de Renfe')
  const sw = serviceWorker(() => red())
  await sw.pedir('/brecha/renfe-2026-09-25/')
  for (const otra of [
    caida,
    () => new Promise<Response>(() => {}),
    async () => new Response('', { status: 502 }),
  ]) {
    red = otra
    expect(await sinAviso(await sw.pedir('/brecha/renfe-2026-09-25/'))).toBe('Ficha de Renfe')
  }
  expect(await sinAviso(await sw.pedir('/brecha/renfe-2026-09-25/?utm_source=x'))).toBe('Ficha de Renfe')
})

test('avisa de que es una copia y de qué día', async () => {
  const criterios = readFileSync(join(assets, 'criterios/index.html'), 'utf8')
  let red = async () => html(criterios, { Date: 'Mon, 21 Dec 2026 10:00:00 GMT' })
  const sw = serviceWorker(() => red())
  await sw.pedir('/criterios/')
  red = caida
  const copia = await (await sw.pedir('/criterios/'))!.text()
  expect(copia).toContain('<title>Copia guardada · Criterios')
  expect(copia).toMatch(
    /<main[^>]*><p class="note" role="status">.*guardó tu navegador el 21 de diciembre de 2026\./,
  )
})

test('borra la copia de una página que ya no existe', async () => {
  let red = async () => html('Ficha retirada')
  const sw = serviceWorker(() => red())
  await sw.pedir('/brecha/retirada-2020-01-01/')
  red = async () => new Response('', { status: 404 })
  await sw.pedir('/brecha/retirada-2020-01-01/')
  red = caida
  expect((await sw.pedir('/brecha/retirada-2020-01-01/'))!.status).toBe(503)
})

test('no guarda la API, el MCP, el formulario de avisos ni las búsquedas', async () => {
  const sw = serviceWorker(async () => html('De la red'))
  for (const ruta of ['/api/brechas', '/mcp']) expect(await sw.pedir(ruta, 'cors')).toBeUndefined()
  for (const ruta of ['/avisar/', '/brechas/?q=12345678Z'])
    expect(await (await sw.pedir(ruta))!.text()).toBe('De la red')
  expect(sw.guardadas('paginas')).toEqual([])
  expect((await serviceWorker(caida).pedir('/avisar/'))!.status).toBe(503)
})

test('al instalarse guarda la página por la que se ha entrado y sus archivos', async () => {
  const sw = serviceWorker(
    async (u) =>
      u.includes('/_astro/') ? new Response('') : html('<link href="/_astro/Layout.abc.css">'),
    ['/brecha/renfe-2026-09-25/', '/avisar/'],
  )
  await sw.instalar()
  expect(sw.guardadas('paginas')).toEqual(['/brecha/renfe-2026-09-25/'])
  expect(sw.guardadas('archivos')).toEqual(['/_astro/Layout.abc.css'])
})

test('guarda solo el último índice del buscador y lo usa sin red', async () => {
  let red = async () => new Response('{"v":1}')
  const sw = serviceWorker(() => red())
  await sw.pedir('/datos/registro.json?v=a', 'cors')
  red = async () => new Response('{"v":2}')
  await sw.pedir('/datos/registro.json?v=b', 'cors')
  expect(sw.guardadas('archivos')).toEqual(['/datos/registro.json?v=b'])
  red = caida
  expect(await (await sw.pedir('/datos/registro.json?v=a', 'cors'))!.text()).toBe('{"v":2}')
})

test('guarda las 60 páginas visitadas más recientes', async () => {
  const sw = serviceWorker(async () => html(''))
  await sw.pedir('/')
  for (let i = 0; i < 30; i++) await sw.pedir(`/brecha/caso-${i}/`)
  await sw.pedir('/')
  for (let i = 30; i < 64; i++) await sw.pedir(`/brecha/caso-${i}/`)
  const guardadas = sw.guardadas('paginas')
  expect(guardadas.length).toBe(60)
  expect(guardadas[0]).toBe('/brecha/caso-5/')
  expect(guardadas).toContain('/')
})
