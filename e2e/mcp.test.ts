import { describe, expect, test } from 'bun:test'
import { enRangos } from '../src/data/asistentes'

// Con una IP propia, las búsquedas no gastan el límite de otros tests.
const ip = '2001:db8:' + crypto.randomUUID().slice(9, 18).replace('-', ':') + '::1'

interface Resultado {
  isError?: boolean
  structuredContent: { notices: { company: string; whatHappened?: string }[]; total: number }
}

async function buscar(argumentos: Record<string, unknown>) {
  const res = await Bun.fetch(process.env.E2E_URL + '/mcp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'CF-Connecting-IP': ip },
    body: JSON.stringify({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: { name: 'search_breaches', arguments: argumentos },
    }),
  })
  return ((await res.json()) as { result: Resultado }).result
}

/** Empresas de las fichas que devuelve la herramienta. */
const empresas = async (argumentos: Record<string, unknown>) =>
  (await buscar(argumentos)).structuredContent.notices.map((ficha) => ficha.company)

describe('búsqueda de /mcp', () => {
  test('encuentra los datos afectados con las palabras en cualquier orden', async () => {
    expect(await empresas({ company: 'forus', affectedData: 'DNI IBAN' })).toEqual(['Forus'])
    expect(await empresas({ company: 'forus', affectedData: 'IBAN DNI' })).toEqual(['Forus'])
  })

  test('encuentra una empresa aunque falten palabras de su nombre', async () => {
    expect(await empresas({ company: 'ayuntamiento ejido' })).toEqual(['Ayuntamiento de El Ejido'])
    expect(await empresas({ company: 'ejido ayuntamiento' })).toEqual(['Ayuntamiento de El Ejido'])
  })

  test('encuentra una entidad por su identificador, como la web', async () => {
    expect(await empresas({ company: 'culturajove' })).toEqual(['Cultura Jove'])
  })

  test('descarta las fichas en las que falta alguna palabra', async () => {
    expect(await empresas({ company: 'forus', affectedData: 'DNI pasaporte' })).toEqual([])
    expect(await empresas({ company: 'ayuntamiento forus' })).toEqual([])
  })
})

describe('/mcp sirve para consultar, no para copiar el registro', () => {
  const conTexto = async (argumentos: Record<string, unknown>) =>
    (await buscar(argumentos)).structuredContent.notices.map((ficha) => 'whatHappened' in ficha)

  test('el texto completo solo sale al preguntar por una entidad', async () => {
    expect(await conTexto({ company: 'forus' })).toEqual([true])
    expect(await conTexto({ limit: 2 })).toEqual([false, false])
    expect(await conTexto({ affectedData: 'DNI', limit: 2 })).toEqual([false, false])
    expect(await conTexto({ company: 'a', limit: 2 })).toEqual([false, false])
  })

  test('un nombre que está dentro de otros se resuelve al escribirlo entero', async () => {
    const { notices, total } = (await buscar({ company: 'ayuntamiento', limit: 1 })).structuredContent
    expect(notices[0].whatHappened).toBeUndefined()
    expect(total).toBeGreaterThan(3)
    expect(await conTexto({ company: notices[0].company, limit: 1 })).toEqual([true])
  })

  test('no se puede pasar página ni pedir más de diez', async () => {
    expect((await buscar({ offset: 5 })).isError).toBe(true)
    expect((await buscar({ limit: 11 })).isError).toBe(true)
  })

  test('reconoce los rangos de IP de los asistentes', () => {
    expect(enRangos('160.79.111.255', ['160.79.104.0/21'])).toBe(true)
    expect(enRangos('160.79.112.0', ['160.79.104.0/21'])).toBe(false)
    expect(enRangos('223.255.0.7', ['192.0.2.1/32', '223.255.0.0/29'])).toBe(true)
  })
})
