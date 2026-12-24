import { env, exports } from 'cloudflare:workers'
import { esAsistente } from './asistentes'
import { claveIp } from './ip'

const minuto = 60_000
const limites = {
  aviso: { maximo: 5, periodo: minuto },
  correo: { maximo: 30, periodo: minuto },
  // De sobra para consultar, pero no para copiar el registro ficha a ficha.
  mcp: { maximo: 100, periodo: 24 * 60 * minuto },
}

/** Si la IP aún puede usar la ruta. Cada ruta lleva su propia cuenta. */
export function permitir(request: Request, ruta: keyof typeof limites) {
  const { maximo, periodo } = limites[ruta]
  const ip = claveIp(request.headers.get('cf-connecting-ip'))
  return exports.Limite.getByName(ruta + ':' + ip).permitir(maximo, periodo)
}

/**
 * El límite de /mcp que ha pasado la IP, si ha pasado alguno. El del minuto está en cloudflare.config.ts: es
 * aproximado, no cuesta nada y frena las ráfagas. El del día no se aplica a los servidores de Claude y ChatGPT.
 */
export async function limiteBusquedas(request: Request): Promise<'minuto' | 'dia' | undefined> {
  const ip = claveIp(request.headers.get('cf-connecting-ip'))
  if (!(await env.BUSQUEDAS.limit({ key: ip })).success) return 'minuto'
  if (!(await permitir(request, 'mcp')) && !(await esAsistente(ip))) return 'dia'
}

const guiones =
  /^(?:curl|wget|httpie|python|aiohttp|scrapy|go-http-client|libwww-perl|ruby|java|okhttp|sqlmap|nikto|nuclei|ffuf|gobuster)\b/i

/** Se presenta como herramienta de línea de comandos o de escaneo. Los navegadores nunca lo hacen. */
export const esGuion = (request: Request) => guiones.test(request.headers.get('user-agent') ?? '')

/** Deja la petición esperando. Al Worker no le cuesta CPU; a quien automatiza envíos, un minuto por cada uno. */
export const entretener = () => new Promise<void>((listo) => setTimeout(listo, 60_000))
