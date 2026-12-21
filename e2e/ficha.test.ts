import { beforeAll, expect, test } from 'bun:test'
import { $, abrir, hasta } from './navegador'

beforeAll(() => abrir('/empresa/iberdrola/'))

test('copia la solicitud de acceso a los datos', async () => {
  const boton = $('[data-copiar="solicitud"]')
  expect(boton.hidden).toBe(false)
  boton.click()
  await hasta(() => boton.textContent === 'Texto copiado')
  expect(await navigator.clipboard.readText()).toBe($('#solicitud').textContent!)
})

test('marca la empresa como tuya', () => {
  const boton = $('[data-mia="iberdrola"]')
  boton.click()
  expect(boton.getAttribute('aria-pressed')).toBe('true')
  expect(localStorage.getItem('mis-empresas')).toBe('["iberdrola"]')
  expect($('#ver-mias').hidden).toBe(false)
  boton.click()
  expect(boton.getAttribute('aria-pressed')).toBe('false')
  expect(localStorage.getItem('mis-empresas')).toBeNull()
})
