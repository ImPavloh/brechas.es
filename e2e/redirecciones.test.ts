import { expect, test } from 'bun:test'
import { enCa } from '../src/data/idioma'
import { assets } from './navegador'

const pedir = (ruta: string) => fetch(new URL(ruta, process.env.E2E_URL), { redirect: 'manual' })

// Cloudflare rechaza el despliegue entero si se repite una, y ni la compilación ni la vista previa avisan.
test('no hay redirecciones repetidas', async () => {
  const lineas = (await Bun.file(assets + '/_redirects').text()).split('\n')
  const origenes = lineas
    .filter((linea) => linea && !linea.startsWith('#'))
    .map((l) => l.split(/\s+/)[0])
  expect(origenes.length).toBeGreaterThan(0)
  expect(origenes).toEqual([...new Set(origenes)])
})

test('una ficha unida a otra redirige en un solo salto', async () => {
  for (const enlace of [(ruta: string) => ruta, enCa])
    for (const ruta of ['/brecha/renfe-2026-10-03', '/brecha/renfe-2026-10-03/']) {
      const res = await pedir(enlace(ruta))
      expect(res.status).toBe(301)
      expect(new URL(res.headers.get('location')!, process.env.E2E_URL).pathname).toBe(
        enlace('/brecha/renfe-2026-09-25/'),
      )
    }
})
