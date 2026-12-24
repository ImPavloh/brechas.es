import { beforeAll, expect, test } from 'bun:test'
import type { Window } from 'happy-dom'
import { $, abrir, delServidor } from './navegador'

beforeAll(() => abrir('/criterios/'))

test('el menú se cierra al girar una tableta y al salir de la página', () => {
  const { happyDOM } = window as unknown as Window
  const { innerWidth, innerHeight } = window
  let cerrado = 0
  // happy-dom no tiene popover
  $('#menu').hidePopover = () => void cerrado++
  try {
    happyDOM.setViewport({ width: 820, height: 1180 })
    expect(cerrado).toBe(0)
    happyDOM.setViewport({ width: 1180, height: 820 })
    expect(cerrado).toBe(1)
    window.dispatchEvent(new Event('pagehide'))
    expect(cerrado).toBe(2)
  } finally {
    happyDOM.setViewport({ width: innerWidth, height: innerHeight })
  }
})

test('la ficha de una institución marca Instituciones en el menú', async () => {
  const marcada = async (id: string) =>
    $('#menu a[aria-current]', await delServidor(`/empresa/${id}/`)).getAttribute('href')
  expect(await marcada('elejido')).toBe('/instituciones/')
  expect(await marcada('iberdrola')).toBe('/empresas/')
})
