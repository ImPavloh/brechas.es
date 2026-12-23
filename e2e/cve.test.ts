import { beforeAll, expect, test } from 'bun:test'
import { tecnologias } from '../src/data/cve-tecnologias'
import datos from '../src/data/cve.json'
import { $, abrir } from './navegador'

beforeAll(() => abrir('/cve/'))

test('cada tecnología sale con su logo, de más a menos fallos', () => {
  const tarjetas = [...document.querySelectorAll('.tecnologias li')]
  expect(tarjetas.length).toBe(tecnologias.length)
  for (const tarjeta of tarjetas) expect($('svg path', tarjeta).getAttribute('d')).toBeTruthy()
  const fallos = tarjetas.map((t) => Number($('strong', t).textContent!.replaceAll('.', '')))
  expect(fallos).toEqual(fallos.toSorted((a, b) => b - a))
})

test('la gráfica tiene una columna por mes, sin huecos', () => {
  expect(document.querySelectorAll('.columnas rect').length).toBe(datos.mensual.length)
  const meses = datos.mensual.map(({ periodo }) => periodo)
  const [anio, mes] = meses.at(-1)!.split('-').map(Number)
  expect(meses.length).toBe((anio - Number(meses[0].slice(0, 4))) * 12 + mes)
})
