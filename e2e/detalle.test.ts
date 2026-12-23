import { expect, test } from 'bun:test'
import { detallar } from '../src/data/detalle'

test('una foto de la persona no cuenta como copia del DNI', () => {
  expect(
    detallar('Nombre y apellidos y la foto de perfil de Moodle. La universidad excluye el DNI.', []),
  ).toBe('nh')
  expect(detallar('DNI, nombre, apellidos, domicilio y fotografía.', ['dni', 'contacto'])).toBe('dnha')
})

test('reconoce la copia del DNI aunque la ficha lo diga de otra forma', () => {
  expect(detallar('Nombre y foto del DNI.', ['dni'])).toBe('dng')
  expect(detallar('DNI y, en algunos casos, el documento escaneado.', ['dni'])).toBe('dg')
  expect(detallar('71.370 personas con el documento de identidad escaneado.', ['dni'])).toBe('dg')
  expect(detallar('DNI o NIE (en algunos casos, la imagen) y foto.', ['dni'])).toBe('dgh')
  expect(detallar('Nombre, DNI y su archivo y fotografía.', ['dni'])).toBe('dngh')
})
