import { expect, test } from 'bun:test'
import { frasePlazo } from '../src/data/plazos'

test('dice que el aviso llegó el mismo día del incidente en lugar de «Pasaron 0 días»', () => {
  const dia = '2026-01-10'
  const frase = 'El aviso llegó el mismo día del incidente.'
  expect(frasePlazo({ incidente: dia, deteccion: null, aviso: dia })).toBe(frase)
  expect(frasePlazo({ incidente: dia, deteccion: dia, aviso: dia })).toBe(frase)
})

test('dice que el aviso llegó el mismo día de la detección en lugar de «0 desde que se detectó»', () => {
  expect(frasePlazo({ incidente: '2026-01-05', deteccion: '2026-01-10', aviso: '2026-01-10' })).toBe(
    'Pasaron 5 días desde el incidente hasta el aviso, que llegó el mismo día en que se detectó.',
  )
})

test('mantiene los días desde el incidente y desde la detección cuando no coinciden con el aviso', () => {
  expect(frasePlazo({ incidente: '2026-01-05', deteccion: '2026-01-18', aviso: '2026-01-20' })).toBe(
    'Pasaron 15 días desde el incidente hasta el aviso y 2 desde que se detectó.',
  )
})
