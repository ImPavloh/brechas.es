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
