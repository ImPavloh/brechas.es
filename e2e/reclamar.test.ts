import { expect, test } from 'bun:test'
import { delServidor } from './navegador'

test('la ficha enlaza a la AEPD y a las tres autoridades autonómicas para reclamar', async () => {
  const pagina = await delServidor('/brecha/diputacioncadiz-2026-11-23/')
  const enlaces = [...pagina.querySelectorAll('#preguntar a')].map(
    (a) => new URL(a.getAttribute('href')!).host,
  )
  for (const web of ['sedeaepd.gob.es', 'www.apdcat.cat', 'www.ctpdandalucia.es', 'www.avpd.eus'])
    expect(enlaces).toContain(web)
})
