import { expect, test } from 'bun:test'
import { altasCanal, ultimasAltas } from '../src/data/altas'

const pedir = async (ruta: string) => fetch(new URL(ruta, process.env.E2E_URL))

test('una ficha antigua recién revisada no desplaza a las nuevas ni cambia de día', () => {
  const brechas = [
    { id: 'antigua', alta: 1, revision: '2026-12-24' },
    { id: 'anterior', alta: 2, revision: '2026-12-20' },
    { id: 'revisada', alta: 3, revision: '2026-12-24' },
    { id: 'nueva', alta: 4, revision: '2026-12-22' },
  ]
  expect(ultimasAltas(brechas, 3).map((b) => [b.id, b.publicada])).toEqual([
    ['nueva', '2026-12-22'],
    ['revisada', '2026-12-22'],
    ['anterior', '2026-12-20'],
  ])
})

test('el canal da las fichas de la más nueva a la más antigua, sin repetir y con su página', async () => {
  const xml = await (await pedir('/rss.xml')).text()
  const enlaces = [...xml.matchAll(/<guid isPermaLink="true">(.*?)<\/guid>/g)].map(([, url]) => url)
  expect(enlaces.length).toBeGreaterThan(0)
  expect(enlaces.length).toBeLessThanOrEqual(altasCanal)
  expect(new Set(enlaces).size).toBe(enlaces.length)
  const dias = [...xml.matchAll(/<pubDate>(.*?)<\/pubDate>/g)].map(([, dia]) => Date.parse(dia))
  expect(dias).toEqual(dias.toSorted((a, b) => b - a))
  expect((await pedir(new URL(enlaces[0]).pathname)).status).toBe(200)
})

test('el menú enlaza el RSS y el canal de Telegram', async () => {
  const html = await (await pedir('/')).text()
  const menu = html.slice(html.indexOf('id="menu"'), html.indexOf('</header>'))
  expect(menu).toContain('href="/rss.xml"')
  expect(menu).toContain('href="https://t.me/brechas_es"')
})
