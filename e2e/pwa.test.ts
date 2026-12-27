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

test('en Firefox desactiva la precarga, que no deja ver la página sin conexión', async () => {
  const activar = async (userAgent: string) => {
    let precarga = ''
    let activado: Promise<unknown> | undefined
    const navigationPreload = {
      enable: async () => void (precarga = 'activada'),
      disable: async () => void (precarga = 'desactivada'),
    }
    const nombres = ['addEventListener', 'navigator', 'registration', 'caches', 'clients']
    new Function(...nombres, codigoSw('prueba'))(
      (tipo: string, f: (e: unknown) => void) =>
        tipo === 'activate' && f({ waitUntil: (p: Promise<unknown>) => (activado = p) }),
      { userAgent },
      { navigationPreload },
      { keys: async () => [] },
      { claim: async () => {} },
    )
    await activado
    return precarga
  }
  expect(await activar('Mozilla/5.0 (X11; Linux x86_64; rv:162.0) Firefox/162.0')).toBe('desactivada')
  expect(await activar('Mozilla/5.0 (X11; Linux x86_64) Chrome/160.0.0.0')).toBe('activada')
})

test('sin red o si no responde, el service worker enseña la página sin conexión con sus estilos', async () => {
  const base = process.env.E2E_URL!
  const oyentes: Record<string, (e: unknown) => void> = {}
  const guardados = new Map<string, Response>()
  const ruta = (r: string | { url: string }) => new URL(typeof r === 'string' ? r : r.url, base).pathname
  const pedir = (r: string | { url: string }) => Bun.fetch(new URL(ruta(r), base))
  let red = 'bien'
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
  let plazo: number | undefined
  let cancelada = false
  const nombres = ['addEventListener', 'skipWaiting', 'caches', 'fetch', 'setTimeout', 'clearTimeout']
  new Function(...nombres, codigoSw('prueba'))(
    (tipo: string, f: (e: unknown) => void) => (oyentes[tipo] = f),
    () => {},
    { open: async () => cache, match: async (r: string) => guardados.get(ruta(r))?.clone() },
    (r: string, opciones?: RequestInit) => {
      if (red === 'bien') return pedir(r)
      opciones?.signal?.addEventListener('abort', () => (cancelada = true))
      return red === 'cortada' ? Promise.reject(new TypeError('Sin red')) : new Promise(() => {})
    },
    (f: () => void, ms: number) => {
      plazo = ms
      if (red === 'colgada') queueMicrotask(f)
      return 1
    },
    () => (plazo = undefined),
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

  const responder = (
    url: string,
    mode: string,
    preloadResponse: Promise<Response | undefined> = Promise.resolve(undefined),
  ) => {
    let respuesta: Promise<Response> | undefined
    oyentes.fetch({
      request: { method: 'GET', mode, url: base + url },
      preloadResponse,
      respondWith: (p: Promise<Response>) => (respuesta = p),
    })
    return respuesta
  }
  expect(await (await responder('/brechas/', 'navigate'))!.text()).not.toContain('<h1>Sin conexión')
  expect(plazo).toBeUndefined()
  // El resto de peticiones no pasa por el service worker.
  expect(responder('/datos/registro.json', 'cors')).toBeUndefined()
  for (red of ['cortada', 'colgada']) {
    const pagina = responder('/brechas/', 'navigate')
    expect(plazo).toBe(10000)
    expect(await (await pagina)!.text()).toContain('<h1>Sin conexión')
    expect(cancelada).toBe(red === 'colgada')
    expect(plazo).toBeUndefined()
    expect(await (await responder('/ca/bretxes/', 'navigate'))!.text()).toContain('<h1>Sense connexió')
    expect(
      (await responder(
        archivos.find((a) => a.endsWith('.css'))!,
        'no-cors',
      ))!.status,
    ).toBe(200)
  }
  red = 'colgada'
  const pendiente = new Promise<Response>(() => {})
  expect(await (await responder('/brechas/', 'navigate', pendiente))!.text()).toContain(
    '<h1>Sin conexión',
  )
  const lista = Promise.resolve(new Response('Precarga'))
  red = 'cortada'
  expect(await (await responder('/brechas/', 'navigate', lista))!.text()).toBe('Precarga')
})
