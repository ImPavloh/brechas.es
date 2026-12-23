// Cuenta los fallos de seguridad (CVE) publicados cada mes y los de cada tecnología, y los guarda en
// src/data/cve.json. Uso: bun run cve [carpeta con los archivos del NVD ya descargados]
import { createReadStream, createWriteStream, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import { createGunzip } from 'node:zlib'
import { tecnologias } from '../src/data/cve-tecnologias.ts'

const destino = 'src/data/cve.json'
const nvd = 'https://nvd.nist.gov/feeds/json/cve/2.0/nvdcve-2.0-'
const cisa = 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json'
const hoy = new Date().toISOString().slice(0, 10)
const actual = Number(hoy.slice(0, 4))
const primero = 2019
const carpeta = process.argv[2] ?? join(tmpdir(), 'brechas-nvd-' + hoy)
mkdirSync(carpeta, { recursive: true })

async function pedir(url) {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${url} responde ${res.status}`)
  return res
}

const mensual = new Map()
const porTecnologia = new Map(tecnologias.map((t) => [t.id, new Set()]))
const vistos = new Set()
let corte = ''

/** Lo afectado, como «marca producto», según quien informó del fallo y según la clasificación del NVD. */
function afectados(cve) {
  const pares = new Set()
  const anadir = (marca, producto) =>
    pares.add(`${marca} ${producto}`.toLowerCase().replaceAll('_', ' '))
  for (const { affectedData } of cve.affected ?? [])
    for (const { vendor, product } of affectedData ?? []) anadir(vendor, product)
  for (const { nodes } of cve.configurations ?? [])
    for (const { cpeMatch } of nodes)
      for (const { vulnerable, criteria } of cpeMatch) {
        // Sin «vulnerable», el producto solo es donde se ejecuta el que tiene el fallo.
        if (!vulnerable) continue
        const partes = criteria.split(/(?<!\\):/)
        anadir(partes[3], partes[4])
        if (partes[10] === 'wordpress') anadir('wordpress', 'plugin')
      }
  return [...pares]
}

function contar(texto) {
  const { cve } = JSON.parse(texto)
  if (cve.vulnStatus === 'Rejected' || vistos.has(cve.id)) return
  vistos.add(cve.id)
  const mes = cve.published.slice(0, 7)
  mensual.set(mes, (mensual.get(mes) ?? 0) + 1)
  if (Number(mes.slice(0, 4)) !== actual) return
  const lista = afectados(cve)
  for (const t of tecnologias)
    if (t.origen?.includes(cve.sourceIdentifier) || lista.some((par) => t.patron.test(par)))
      porTecnologia.get(t.id).add(cve.id)
}

// node:readline no sirve: también corta por U+2028, que aparece dentro de algunos textos.
async function* lineasDe(archivo) {
  let resto = ''
  for await (const trozo of createReadStream(archivo).pipe(createGunzip()).setEncoding('utf8')) {
    const lineas = (resto + trozo).split(/\r?\n/)
    resto = lineas.pop()
    yield* lineas
  }
  yield resto
}

/** Los archivos pesan hasta 700 MB: se leen por líneas y solo se guarda en memoria un fallo cada vez. */
async function leer(archivo) {
  let registro
  let interesa = false
  for await (const linea of lineasDe(archivo)) {
    if (!registro) {
      if (linea.startsWith('  "timestamp"')) {
        const dia = linea.match(/\d{4}-\d\d-\d\d/)[0]
        if (dia > corte) corte = dia
      } else if (linea.startsWith('  "vulnerabilities"')) registro = ['{']
      continue
    }
    if (linea === '  }, {' || linea.startsWith('  } ]')) {
      if (interesa) contar(registro.join('\n') + '}')
      registro = ['{']
      interesa = false
      continue
    }
    if (linea.startsWith('      "published"')) interesa = Number(linea.match(/"(\d{4})-/)[1]) >= primero
    registro.push(linea)
  }
}

const anios = Array.from({ length: actual - 2002 + 1 }, (_, i) => 2002 + i)
const archivoDe = (anio) => join(carpeta, anio + '.gz')
const pendientes = anios.filter((anio) => !existsSync(archivoDe(anio)))
await Promise.all(
  Array.from({ length: 4 }, async () => {
    for (let anio; (anio = pendientes.shift());)
      await pipeline(
        Readable.fromWeb((await pedir(`${nvd}${anio}.json.gz`)).body),
        createWriteStream(archivoDe(anio)),
      )
  }),
)
for (const anio of anios) await leer(archivoDe(anio))

// El último día está a medias: se cuenta hasta el corte del archivo, que se genera de madrugada.
const { vulnerabilities } = await (await pedir(cisa)).json()
const explotados = vulnerabilities.filter((v) => v.dateAdded.startsWith(String(actual)))
const esDe = (t) => (v) => t.patron.test(`${v.vendorProject} ${v.product}`.toLowerCase())
const recientes = vulnerabilities
  .toSorted((a, b) => (a.dateAdded < b.dateAdded ? 1 : a.dateAdded > b.dateAdded ? -1 : 0))
  .flatMap((v) => {
    const tecnologia = tecnologias.find((t) => esDe(t)(v))
    return tecnologia
      ? [{ id: v.cveID, tecnologia: tecnologia.id, producto: v.product, fecha: v.dateAdded }]
      : []
  })
  .slice(0, 8)

const datos = {
  corte,
  mensual: [...mensual]
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([periodo, valor]) => ({ periodo, valor })),
  explotados: explotados.length,
  tecnologias: Object.fromEntries(
    tecnologias.map((t) => [
      t.id,
      { fallos: porTecnologia.get(t.id).size, explotados: explotados.filter(esDe(t)).length },
    ]),
  ),
  recientes,
}
writeFileSync(destino, JSON.stringify(datos, null, 2) + '\n')
const suma = datos.mensual
  .filter((m) => m.periodo.startsWith(String(actual)))
  .reduce((n, m) => n + m.valor, 0)
console.log(`${suma} fallos publicados en ${actual} hasta el ${corte}, ${datos.explotados} explotados`)
console.table(datos.tecnologias)
