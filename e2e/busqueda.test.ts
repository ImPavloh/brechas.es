import { expect, test } from 'bun:test'
import { contiene, normalizar, palabras } from '../src/data/busqueda'

test('ignora la puntuación alrededor de cada palabra', () => {
  expect(palabras('DNI, teléfono')).toEqual(['dni', 'telefono'])
  expect(palabras('dni,teléfono;correo')).toEqual(['dni', 'telefono', 'correo'])
  expect(palabras('BBVA - DNI , correo')).toEqual(['bbva', 'dni', 'correo'])
  expect(palabras('(dni)')).toEqual(['dni'])
  expect(palabras('"Banco Santander"')).toEqual(['banco', 'santander'])
})

test('conserva la puntuación de dentro y las búsquedas que solo tienen símbolos', () => {
  expect(palabras('Red.es c&a')).toEqual(['red.es', 'c&a'])
  expect(palabras('%')).toEqual(['%'])
  expect(palabras(',')).toEqual([','])
})

test('encuentra un nombre con apóstrofo tipográfico escrito con el del teclado', () => {
  expect(contiene(normalizar('That’s English!'), palabras("that's english"))).toBe(true)
  expect(contiene(normalizar('That’s English!'), palabras('that’s english!'))).toBe(true)
})
