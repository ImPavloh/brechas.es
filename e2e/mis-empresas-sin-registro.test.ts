import { expect, test } from 'bun:test'
import { $, abrir, escribir, hasta } from './navegador'

test('si el registro no carga, no dice que una empresa no tiene brechas', async () => {
  await abrir('/mis-empresas/', (codigo) =>
    codigo.replace('/datos/registro.json', '/datos/no-existe.json'),
  )
  await hasta(() => $('#estado').textContent)
  escribir($<HTMLInputElement>('#empresa'), 'iberdrola')
  expect($('#estado').textContent).toStartWith('No hemos podido cargar el registro')
})
