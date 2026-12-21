import { beforeAll, expect, spyOn, test } from 'bun:test'
import { $, abrir, escribir, hasta } from './navegador'

const mensaje = 'La empresa Ejemplo avisó ayer a sus clientes de un acceso indebido.'
let texto: HTMLTextAreaElement
let enviar: HTMLButtonElement

beforeAll(async () => {
  await abrir('/avisar/')
  texto = $('#texto')
  enviar = $('#aviso button[type="submit"]')
})

test('no deja enviar hasta el mínimo de caracteres', () => {
  expect(enviar.disabled).toBe(true)
  escribir(texto, 'Hola')
  expect($('#minimo').textContent).toBe('Faltan 16 caracteres')
  expect(enviar.disabled).toBe(true)
  escribir(texto, mensaje)
  expect(enviar.disabled).toBe(false)
})

test('envía el aviso cifrado y muestra el recibo', async () => {
  // Sin llegar a la API local: guardaría el aviso y gastaría el límite de envíos.
  const envio = spyOn(window, 'fetch').mockResolvedValue(new Response(null, { status: 201 }))
  $<HTMLFormElement>('#aviso').requestSubmit()
  await hasta(() => !$('#recibo').hidden)
  const [url, opciones] = envio.mock.calls[0]
  envio.mockRestore()
  expect(url).toBe('/api/aviso')
  expect(opciones?.method).toBe('POST')
  const cuerpo = new TextDecoder().decode(await (opciones!.body as Blob).arrayBuffer())
  expect(cuerpo).not.toContain('Ejemplo')
  expect(texto.value).toBe('')
})
