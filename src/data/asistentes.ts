import { leerJson } from './cuerpo'

// Claude y ChatGPT consultan /mcp desde sus servidores: detrás de cada una de sus IP hay mucha gente.

// https://platform.claude.com/docs/en/api/ip-addresses (conectores). Son fijas.
const claude = ['160.79.104.0/21', '153.61.216.0/21']
// OpenAI cambia las suyas y pide que se consulten a menudo.
const listaChatgpt = 'https://openai.com/chatgpt-connectors.json'
let chatgpt: string[] = []
let caduca = 0
let actualizando: Promise<string[]> | undefined

function numero(ip: string) {
  if (!/^\d{1,3}(?:\.\d{1,3}){3}$/.test(ip)) return NaN
  const partes = ip.split('.').map(Number)
  if (partes.some((n) => n > 255)) return NaN
  return partes.reduce((total, parte) => total * 256 + parte, 0)
}

// Los rangos que eximen del límite deben ser redes IPv4 válidas y nunca abarcar toda la red.
function red(rango: string) {
  const [base, bits, sobra] = rango.split('/')
  if (sobra !== undefined || !/^(?:[1-9]|[12]\d|3[0-2])$/.test(bits)) return
  const tamano = 2 ** (32 - Number(bits))
  const inicio = numero(base)
  if (inicio % tamano !== 0) return
  return { inicio, fin: inicio + tamano }
}

export function enRangos(ip: string, rangos: string[]) {
  const direccion = numero(ip)
  if (!Number.isFinite(direccion)) return false
  return rangos.some((rango) => {
    const r = red(rango)
    return r && direccion >= r.inicio && direccion < r.fin
  })
}

async function rangosChatgpt() {
  if (Date.now() < caduca) return chatgpt
  return (actualizando ??= descargarRangos().finally(() => {
    actualizando = undefined
  }))
}

async function descargarRangos() {
  try {
    const res = await fetch(listaChatgpt, {
      cf: { cacheEverything: true, cacheTtl: 86_400 },
      redirect: 'manual',
      signal: AbortSignal.timeout(3000),
    } as RequestInit)
    if (!res.ok) throw Error('Rangos no disponibles')
    const { prefixes } = (await leerJson(res, 256 * 1024)) as { prefixes: { ipv4Prefix?: string }[] }
    chatgpt = prefixes.flatMap(({ ipv4Prefix: ip }) => (typeof ip === 'string' && red(ip) ? [ip] : []))
    if (!chatgpt.length) throw Error('No hay redes IPv4 válidas')
    caduca = Date.now() + 86_400_000
  } catch {
    // Sin lista vigente no se conceden excepciones. Reintentar al minuto.
    chatgpt = []
    caduca = Date.now() + 60_000
  }
  return chatgpt
}

/** Si la IP es de los servidores de Claude o de ChatGPT, que solo usan IPv4. */
export async function esAsistente(ip: string) {
  if (!Number.isFinite(numero(ip))) return false
  return enRangos(ip, claude) || enRangos(ip, await rangosChatgpt())
}
