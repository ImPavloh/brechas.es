import { expect, test } from 'bun:test'
import { descartar, detallar, estaSinConfirmar, estaSinDetallar } from '../src/data/detalle'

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

test('lo que queda fuera no cuenta como expuesto', () => {
  expect(detallar('Nombre y correo. Quedan fuera la dirección y el teléfono.', ['contacto'])).toBe('ne')
  expect(detallar('Datos de la tarjeta bancaria usada en la compra.', ['tarjeta'])).toBe('t')
})

test('recoge los datos delicados que descarta la entidad', () => {
  expect(
    descartar('Nombre. La tienda excluye el DNI, las contraseñas y los datos bancarios.', 'n'),
  ).toBe('dci')
  expect(descartar('Nombre. Quedaron fuera los datos de salud y las tarjetas.', 'n')).toBe('ts')
})

test('no da por descartado lo que es dudoso', () => {
  expect(descartar('Correo. La empresa no descarta que haya contraseñas.', 'e')).toBe('')
  expect(
    descartar('Correo. Descarta tarjetas y no le consta que haya documentos de identidad.', 'e'),
  ).toBe('t')
  expect(
    descartar('Correo. Descarta las contraseñas. A la prensa le confirmó contraseñas cifradas.', 'e'),
  ).toBe('')
  expect(descartar('IBAN de algunos clientes. Excluye los datos bancarios de los demás.', 'i')).toBe('')
})

test('distingue lo que está sin confirmar de lo que no se ha detallado', () => {
  expect(estaSinConfirmar('No hay datos afectados confirmados. La investigación sigue abierta.')).toBe(
    true,
  )
  expect(estaSinConfirmar('Datos de clientes, sin detallar.')).toBe(false)
  expect(estaSinDetallar('Datos de clientes, sin detallar.')).toBe(true)
  expect(estaSinDetallar('Los datos personales que figuran en las denuncias de tráfico.')).toBe(false)
})
