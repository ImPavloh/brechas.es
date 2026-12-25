// Cuenta los fallos de seguridad (CVE) publicados cada mes y los de cada tecnología, y los guarda en
// src/data/cve.json. Uso: bun run cve [carpeta con los archivos del NVD ya descargados]
import {
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  renameSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { leerJson } from '../src/data/cuerpo.ts'
import { descargarNvd, leerNvd, pedir } from './nvd.mjs'
import { tecnologias } from '../src/data/cve-tecnologias.ts'

const destino = 'src/data/cve.json'
const cisa = 'https://www.cisa.gov/sites/default/files/feeds/known_exploited_vulnerabilities.json'
const hoy = new Date().toISOString().slice(0, 10)
const actual = Number(hoy.slice(0, 4))
const primero = 2019
const carpeta = process.argv[2] ?? join(tmpdir(), 'brechas-nvd-' + hoy)
mkdirSync(carpeta, { recursive: true, mode: 0o700 })
if (!process.argv[2]) {
  const info = lstatSync(carpeta)
  if (!info.isDirectory() || (process.getuid && (info.uid !== process.getuid() || info.mode & 0o022)))
    throw new Error('Elige una carpeta privada para la caché del NVD')
}

const mensual = new Map()
const porTecnologia = new Map(tecnologias.map((t) => [t.id, 0]))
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
      porTecnologia.set(t.id, porTecnologia.get(t.id) + 1)
}

const anios = Array.from({ length: actual - 2002 + 1 }, (_, i) => 2002 + i)
const archivoDe = (anio) => join(carpeta, anio + '.gz')
const pendientes = anios.filter((anio) => !existsSync(archivoDe(anio)))
// Solo se reutilizan las descargas completas que coinciden con la suma de comprobación del NVD.
const temporal = pendientes.length ? mkdtempSync(join(carpeta, '.descarga-')) : undefined
const nuevos = new Map()
try {
  const descargas = await Promise.allSettled(
    Array.from({ length: Math.min(4, pendientes.length) }, async () => {
      for (let anio; (anio = pendientes.shift());) {
        const archivo = join(temporal, anio + '.gz')
        nuevos.set(anio, { archivo, meta: await descargarNvd(anio, archivo) })
      }
    }),
  )
  // Si una conexión falla, conservar los demás años verificados para el próximo intento.
  const fallo = descargas.find((r) => r.status === 'rejected')
  for (const anio of anios) {
    const nuevo = nuevos.get(anio)
    if (fallo && !nuevo && !existsSync(archivoDe(anio))) continue
    const dia = await leerNvd(nuevo?.archivo ?? archivoDe(anio), primero, contar, nuevo?.meta)
    if (nuevo) renameSync(nuevo.archivo, archivoDe(anio))
    if (dia > corte) corte = dia
  }
  if (fallo) throw fallo.reason
} finally {
  if (temporal) rmSync(temporal, { recursive: true, force: true })
}

// El último día está a medias: se cuenta hasta el corte del archivo, que se genera de madrugada.
const { vulnerabilities, count } = await leerJson(await pedir(cisa), 16 * 1024 * 1024)
if (!Array.isArray(vulnerabilities) || !count || vulnerabilities.length !== count)
  throw new Error('Catálogo de CISA incompleto')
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
      { fallos: porTecnologia.get(t.id), explotados: explotados.filter(esDe(t)).length },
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
