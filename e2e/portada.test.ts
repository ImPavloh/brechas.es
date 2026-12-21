import { beforeAll, expect, spyOn, test } from 'bun:test'
import { $, abrir } from './navegador'

beforeAll(() => abrir('/'))

test('el buscador abre el listado con los filtros en la URL canónica', () => {
  const ir = spyOn(location, 'assign').mockImplementation(() => {})
  const anio = $<HTMLSelectElement>('#year').options[1].value
  $<HTMLInputElement>('#buscar').value = '  Iberdrola '
  $<HTMLSelectElement>('#year').value = anio
  $<HTMLSelectElement>('#risk').value = 'alto'
  $<HTMLFormElement>('#buscador').requestSubmit()
  expect(ir).toHaveBeenCalledWith(`/brechas/${anio}/riesgo-alto/?q=Iberdrola`)
  ir.mockRestore()
})

test('«Cómo se producen» avisa de que una notificación puede indicar varias vías', () => {
  const grafica = [...document.querySelectorAll('.contexto .grafica')].find(
    (figura) => $('h3', figura).textContent === 'Cómo se producen',
  )!
  // Debajo de las barras, para que queden a la altura de las de «Gravedad para las personas».
  expect($('.barras + .aclaracion', grafica).textContent).toContain(
    'Una misma notificación puede indicar varias vías',
  )
})
