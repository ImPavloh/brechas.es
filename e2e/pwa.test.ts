import { beforeAll, expect, test } from 'bun:test'
import { codigoSw } from '../src/data/sw'
import { $, abrir } from './navegador'

beforeAll(() => abrir('/criterios/'))

test('el botón de instalar aparece cuando el navegador lo permite y abre su diálogo una vez', () => {
  const boton = $('#instalar')
  expect(boton.hidden).toBe(true)
  let avisos = 0
  const evento = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
    prompt: async () => void avisos++,
  })
  window.dispatchEvent(evento)
  expect(boton.hidden).toBe(false)
  boton.click()
  expect(avisos).toBe(1)
  expect(boton.hidden).toBe(true)
  expect($('#instalar-ayuda').hidden).toBe(true)
})

test('sin red, el service worker enseña la página sin conexión con sus estilos', async () => {
  const base = process.env.E2E_URL!
  const oyentes: Record<string, (e: unknown) => void> = {}
  const guardados = new Map<string, Response>()
  const ruta = (r: string | { url: string }) => new URL(typeof r === 'string' ? r : r.url, base).pathname
  const pedir = (r: string | { url: string }) => Bun.fetch(new URL(ruta(r), base))
  let red = true
  const cache = {
    put: async (r: string, res: Response) => void guardados.set(ruta(r), res),
    addAll: (lista: string[]) =>
      Promise.all(
        lista.map(async (r) => {
          const res = await pedir(r)
          expect(res.status).toBe(200)
          guardados.set(r, res)
        }),
      ),
  }
  new Function('addEventListener', 'skipWaiting', 'caches', 'fetch', codigoSw('prueba'))(
    (tipo: string, f: (e: unknown) => void) => (oyentes[tipo] = f),
    () => {},
    { open: async () => cache, match: async (r: string) => guardados.get(ruta(r)) },
    (r: string) => (red ? pedir(r) : Promise.reject(new TypeError('Sin red'))),
  )
  let instalado: Promise<unknown> | undefined
  oyentes.install({ waitUntil: (p: Promise<unknown>) => (instalado = p) })
  await instalado
  const archivos = [...guardados.keys()]
  expect(archivos).toContain('/sin-conexion/')
  expect(archivos).toContain('/ca/sense-connexio/')
  expect(
    archivos.every((ruta) => /^(?:\/_astro\/|\/sin-conexion\/$|\/ca\/sense-connexio\/$)/.test(ruta)),
  ).toBe(true)
  expect(archivos.some((a) => a.endsWith('.css'))).toBe(true)
  expect(archivos.some((a) => a.endsWith('.woff2'))).toBe(true)

  const responder = (url: string, mode: string) => {
    let respuesta: Promise<Response> | undefined
    oyentes.fetch({
      request: { method: 'GET', mode, url: base + url },
      preloadResponse: Promise.resolve(undefined),
      respondWith: (p: Promise<Response>) => (respuesta = p),
    })
    return respuesta
  }
  expect(await (await responder('/brechas/', 'navigate'))!.text()).not.toContain('<h1>Sin conexión')
  // El resto de peticiones no pasa por el service worker.
  expect(responder('/datos/registro.json', 'cors')).toBeUndefined()
  red = false
  expect(await (await responder('/brechas/', 'navigate'))!.text()).toContain('<h1>Sin conexión')
  expect(await (await responder('/ca/bretxes/', 'navigate'))!.text()).toContain('<h1>Sense connexió')
  expect(
    (await responder(
      archivos.find((a) => a.endsWith('.css'))!,
      'no-cors',
    ))!.status,
  ).toBe(200)
})
