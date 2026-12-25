import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream, lstatSync } from 'node:fs'
import { pipeline } from 'node:stream/promises'
import { createGunzip } from 'node:zlib'
import { leerCuerpo } from '../src/data/cuerpo.ts'

const nvd = 'https://nvd.nist.gov/feeds/json/cve/2.0/nvdcve-2.0-'
const maxGzip = 128 * 1024 * 1024
const maxJson = 2 * 1024 * 1024 * 1024

export async function pedir(url, espera = 30_000) {
  const res = await fetch(url, { redirect: 'error', signal: AbortSignal.timeout(espera) })
  if (!res.ok) throw new Error(`${url} responde ${res.status}`)
  return res
}

// El NVD publica los tamaños y el SHA-256 del JSON descomprimido en un archivo aparte.
export async function descargarNvd(anio, destino) {
  const bytes = await leerCuerpo(await pedir(nvd + anio + '.meta'), 4096)
  if (!bytes) throw new Error('Metadatos del NVD demasiado grandes')
  const meta = new TextDecoder().decode(bytes)
  const gzip = Number(/^gzSize:(\d+)$/m.exec(meta)?.[1])
  const json = Number(/^size:(\d+)$/m.exec(meta)?.[1])
  const sha256 = /^sha256:([a-f0-9]{64})$/im.exec(meta)?.[1].toLowerCase()
  if (!(gzip > 0 && gzip <= maxGzip && json > 0 && json <= maxJson && sha256))
    throw new Error('Metadatos del NVD no válidos para ' + anio)
  const url = nvd + anio + '.json.gz'
  try {
    await guardar(url, destino, gzip)
  } catch (error) {
    // Reintentar una sola vez si se ha cortado la conexión durante la descarga.
    if (
      !['UND_ERR_RES_CONTENT_LENGTH_MISMATCH', 'UND_ERR_SOCKET', 'ECONNRESET'].includes(
        error.cause?.code,
      )
    )
      throw error
    await guardar(url, destino, gzip, true)
  }
  return { json, sha256 }
}

async function guardar(url, destino, gzip, reintento = false) {
  const respuesta = await pedir(url, 300_000)
  let recibidos = 0
  await pipeline(
    respuesta.body,
    async function* (trozos) {
      for await (const trozo of trozos) {
        recibidos += trozo.byteLength
        if (recibidos > gzip) throw new Error('Descarga del NVD demasiado grande')
        yield trozo
      }
    },
    createWriteStream(destino, { flags: reintento ? 'w' : 'wx', mode: 0o600 }),
  )
  if (recibidos !== gzip) throw new Error('Descarga incompleta del NVD')
}

// Se lee por fichas en bloques, sin crear una promesa por cada línea.
// El separador del NVD solo aparece entre registros. Dentro de una cadena puede haber U+2028.
export async function leerNvd(archivo, primero, contar, meta) {
  const fichero = lstatSync(archivo)
  if (!fichero.isFile() || fichero.size > maxGzip) throw new Error('Archivo del NVD no válido')
  const hash = meta && createHash('sha256')
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let bytes = 0
  let resto = ''
  let fecha = ''
  let total
  let leidos = 0
  let terminado = false
  const maxFicha = 32 * 1024 * 1024
  function procesar(bloque) {
    if (!fecha) {
      const inicio = /\n {2}"vulnerabilities"\s*:\s*\[ \{/.exec(bloque)
      if (!inicio) {
        if (bloque.length > 4096) throw new Error('Falta la cabecera del NVD')
        return bloque
      }
      const cabecera = bloque.slice(0, inicio.index)
      fecha = /"timestamp"\s*:\s*"(\d{4}-\d\d-\d\d)/.exec(cabecera)?.[1]
      total = Number(/"totalResults"\s*:\s*(\d+)/.exec(cabecera)?.[1])
      if (!fecha || !Number.isSafeInteger(total)) throw new Error('Cabecera del NVD no válida')
      bloque = bloque.slice(inicio.index + inicio[0].length)
    }
    let desde = 0
    for (const fin of bloque.matchAll(/\n {2}\}(, \{| \])/g)) {
      const ficha = bloque.slice(desde, fin.index)
      if (ficha.length > maxFicha) throw new Error('Ficha del NVD demasiado grande')
      const publicado = /\n {6}"published"\s*:\s*"(\d{4})-/.exec(ficha)
      if (!publicado) throw new Error('Ficha del NVD sin fecha')
      if (Number(publicado[1]) >= primero) contar('{' + ficha + '}')
      leidos++
      desde = fin.index + fin[0].length
      if (fin[1] === ' ]') {
        terminado = true
        break
      }
    }
    if (bloque.length - desde > maxFicha) throw new Error('Ficha del NVD demasiado grande')
    return bloque.slice(desde)
  }

  await pipeline(createReadStream(archivo), createGunzip({ chunkSize: 128 * 1024 }), async (trozos) => {
    for await (const trozo of trozos) {
      bytes += trozo.byteLength
      if (bytes > (meta?.json ?? maxJson)) throw new Error('JSON del NVD demasiado grande')
      hash?.update(trozo)
      resto = procesar(resto + decoder.decode(trozo, { stream: true }))
    }
  })
  if (meta && (bytes !== meta.json || hash.digest('hex') !== meta.sha256))
    throw new Error('El archivo no coincide con los metadatos del NVD')
  if (!terminado || leidos !== total || (resto + decoder.decode()).trim() !== '}')
    throw new Error('Archivo del NVD incompleto')
  return fecha
}
