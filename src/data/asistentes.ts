// Claude y ChatGPT consultan /mcp desde sus servidores: detrás de cada una de sus IP hay mucha gente.

// https://platform.claude.com/docs/en/api/ip-addresses (conectores). Son fijas.
const claude = ['160.79.104.0/21', '153.61.216.0/21']
// OpenAI cambia las suyas y pide que se consulten a menudo.
const listaChatgpt = 'https://openai.com/chatgpt-connectors.json'
let chatgpt: string[] = []
let caduca = 0

const numero = (ip: string) => ip.split('.').reduce((total, parte) => total * 256 + Number(parte), 0)

/** Si la IPv4 está en alguno de los rangos, escritos como 192.0.2.0/24. */
export const enRangos = (ip: string, rangos: string[]) =>
  rangos.some((rango) => {
    const [base, bits] = rango.split('/')
    const tamano = 2 ** (32 - Number(bits))
    return Math.floor(numero(ip) / tamano) === Math.floor(numero(base) / tamano)
  })

async function rangosChatgpt() {
  if (Date.now() < caduca) return chatgpt
  try {
    const res = await fetch(listaChatgpt, {
      cf: { cacheEverything: true, cacheTtl: 86_400 },
      signal: AbortSignal.timeout(3000),
    } as RequestInit)
    const { prefixes } = (await res.json()) as { prefixes: { ipv4Prefix?: string }[] }
    chatgpt = prefixes.flatMap((p) => p.ipv4Prefix ?? [])
    caduca = Date.now() + 86_400_000
  } catch {
    // Si OpenAI no responde, vale la última lista leída.
  }
  return chatgpt
}

/** Si la IP es de los servidores de Claude o de ChatGPT, que solo usan IPv4. */
export async function esAsistente(ip: string) {
  if (!/^\d+(?:\.\d+){3}$/.test(ip)) return false
  return enRangos(ip, claude) || enRangos(ip, await rangosChatgpt())
}
