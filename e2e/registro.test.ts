import { beforeAll, expect, test } from 'bun:test'
import { $, abrir, delServidor, escribir, hasta } from './navegador'

const fichas = (raiz: ParentNode = document) =>
  [...raiz.querySelectorAll('#resultados a.row')].map((a) => a.getAttribute('href'))

// El listado se filtra en el navegador y ha de dar lo mismo que la página del Worker.
async function comoElServidor() {
  const servidor = await delServidor(location.pathname + location.search)
  expect($('#titulo').textContent).toBe($('#titulo', servidor).textContent)
  expect(fichas()).toEqual(fichas(servidor))
}

beforeAll(() => abrir('/brechas/'))

test('la búsqueda filtra sin recargar y deja la URL', async () => {
  const todas = fichas().length
  escribir($<HTMLInputElement>('#buscar'), 'iberdrola')
  await hasta(() => location.search === '?q=iberdrola')
  expect(fichas().length).toBeGreaterThan(0)
  expect(fichas().length).toBeLessThan(todas)
  await comoElServidor()
})

test('la búsqueda encuentra las palabras en cualquier orden', async () => {
  escribir($<HTMLInputElement>('#buscar'), 'iberdrola dni')
  await hasta(() => location.search === '?q=iberdrola+dni')
  const enOrden = fichas()
  expect(enOrden.length).toBeGreaterThan(0)
  escribir($<HTMLInputElement>('#buscar'), 'dni  iberdrola')
  await hasta(() => location.search === '?q=dni++iberdrola')
  expect(fichas()).toEqual(enOrden)
  await comoElServidor()
})

test('los filtros llevan a su URL canónica', async () => {
  $('#borrar').click()
  await hasta(() => !location.search)
  // Los de la primera ficha, para que haya resultados.
  const anio = $('#resultados a.row time').getAttribute('datetime')!.slice(0, 4)
  const nivel = Number($('#resultados a.row .risk').className.match(/level(\d)/)![1])
  const riesgo = $<HTMLSelectElement>('#risk').options[nivel + 1].value
  $<HTMLSelectElement>('#year').value = anio
  $<HTMLSelectElement>('#risk').value = riesgo
  $('#filtros').dispatchEvent(new Event('change', { bubbles: true }))
  await hasta(() => location.pathname === `/brechas/${anio}/riesgo-${riesgo}/`)
  expect(fichas().length).toBeGreaterThan(0)
  await comoElServidor()
})

test('sin resultados propone la empresa parecida', async () => {
  $('#limpiar').click()
  escribir($<HTMLInputElement>('#buscar'), 'iberdola')
  const sugerencia = await hasta(() => document.querySelector('#empty .sugerencia a'))
  expect(sugerencia.getAttribute('href')).toBe('/empresa/iberdrola/')
  expect(location.pathname + location.search).toBe('/brechas/?q=iberdola')
})
