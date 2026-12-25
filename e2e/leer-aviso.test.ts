import { expect, test } from 'bun:test'
import { agrupar, citar } from '../scripts/leer-aviso.mjs'
import { documentoAepd, enlaceWeb } from '../src/data/enlace-web'

test('un aviso no puede hacerse pasar por otro ni manejar el terminal', () => {
  const lineas = citar('Hola\r\naviso-falso · 2026\rotra\u2028más\u001b[2J\uFE0F\u{E0100}').split('\n')
  expect(lineas.every((linea: string) => linea.startsWith('│ '))).toBe(true)
  expect(lineas).toEqual(['│ Hola', '│ aviso-falso · 2026', '│ otramás[2J'])
})

test('junta los avisos repetidos', () => {
  const grupos = agrupar([{ texto: 'uno' }, { texto: 'dos' }, { texto: 'uno\n' }])
  expect(grupos.map((g: { repetidos: unknown[] }) => g.repetidos.length)).toEqual([1, 0])
})

test('las fuentes solo pueden enlazar páginas web', () => {
  expect(() => enlaceWeb('https://www.aepd.es/')).not.toThrow()
  for (const url of ['javascript:alert(1)', 'data:text/html,x', 'https://banco.es@malo.test/', 'nada'])
    expect(() => enlaceWeb(url)).toThrow()
})

test('el importador solo acepta informes del directorio de documentos de la AEPD', () => {
  const ruta = '/documento/informe-brechas-2026-03.pdf'
  const url = 'https://www.aepd.es' + ruta
  expect(documentoAepd(ruta)).toBe(url)
  expect(documentoAepd(url)).toBe(url)
  for (const otro of [
    'https://otro.test' + ruta,
    'http://www.aepd.es' + ruta,
    'https://usuario@www.aepd.es' + ruta,
    '/otro/informe.pdf',
    '/documento/informe.html',
  ])
    expect(documentoAepd(otro)).toBeUndefined()
})
