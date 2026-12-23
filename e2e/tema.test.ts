import { beforeAll, expect, test } from 'bun:test'
import { codigoTema } from '../src/data/tema'
import { $, abrir } from './navegador'

const tema = () => document.documentElement.dataset.tema
const sistema = () => (matchMedia('(prefers-color-scheme: dark)').matches ? 'oscuro' : 'claro')

// happy-dom no ejecuta los scripts del HTML.
beforeAll(async () => {
  localStorage.removeItem('tema')
  await abrir('/criterios/')
  new Function(codigoTema)()
})

test('sigue el tema del sistema, guarda el contrario y lo olvida al volver', () => {
  const inicial = sistema()
  const otro = inicial === 'claro' ? 'oscuro' : 'claro'
  expect(tema()).toBe(inicial)

  $('#tema').click()
  expect(tema()).toBe(otro)
  expect(localStorage.getItem('tema')).toBe(otro)
  expect($('#tema').getAttribute('aria-checked')).toBe(String(otro === 'oscuro'))

  $('#tema').click()
  expect(tema()).toBe(inicial)
  expect(localStorage.getItem('tema')).toBeNull()
})
