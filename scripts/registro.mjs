import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { ejecutarCf } from './cf.mjs'
import { config, conCuenta } from './config.mjs'

const consultas = [
  'SELECT b.*, b.rowid AS alta, e.nombre FROM brechas b JOIN empresas e ON e.id = b.empresa ORDER BY b.fecha DESC, b.rowid DESC',
  'SELECT id, nombre, sector, ibex35, gran_empresa, publica, participacion_publica, privacidad FROM empresas ORDER BY id',
  'SELECT empresa, fecha, titulo, url FROM fuentes ORDER BY empresa, fecha, orden',
  'SELECT id, nombre, descripcion FROM origenes ORDER BY id',
  'SELECT * FROM sanciones ORDER BY fecha DESC, empresa',
  'SELECT * FROM certificaciones ORDER BY empresa, fecha, norma',
  'SELECT original, ca FROM traducciones',
]

/** Aplica en memoria los archivos SQL de una carpeta, en orden. Quien la abre la cierra. */
export function aplicarMigraciones(carpeta) {
  const db = new DatabaseSync(':memory:')
  for (const archivo of readdirSync(carpeta)
    .filter((file) => file.endsWith('.sql'))
    .sort())
    db.exec(readFileSync(carpeta + '/' + archivo, 'utf8'))
  return db
}

function leerMigraciones(carpeta) {
  const db = aplicarMigraciones(carpeta)
  try {
    return consultas.map((sql) => db.prepare(sql).all())
  } finally {
    db.close()
  }
}

function leerD1() {
  const argumentos = ['d1', 'query', config.baseDatos, '--sql=' + consultas.join(';')]
  const salida = ejecutarCf(argumentos, {
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'inherit'],
  })
  const respuestas = JSON.parse(salida)
  if (respuestas.length !== consultas.length || !respuestas.every((r) => r.success && r.results.length))
    throw new Error('D1 no ha devuelto el registro completo')
  return respuestas.map((r) => r.results)
}

let avisado = false

// Las migraciones no están en el repositorio: sin ellas, como en Workers Builds, se lee la D1 de producción.
// Sin ninguna de las dos, o con REGISTRO=muestra, se usa la selección de fichas de `muestra/`.
export function leerRegistro() {
  const muestra = process.env.REGISTRO === 'muestra' || (!existsSync('migrations') && !conCuenta)
  const [brechas, empresas, fuentes, origenes, sanciones, certificaciones, traducciones] = muestra
    ? leerMigraciones('muestra')
    : existsSync('migrations')
      ? leerMigraciones('migrations')
      : leerD1()
  // Estas claves se usan también como rutas al escribir páginas, tarjetas y miniaturas en disco.
  for (const { id } of empresas)
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id)) throw new Error('Identificador de empresa no válido')
  for (const { empresa, fecha } of brechas)
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(empresa) || !/^\d{4}-\d{2}-\d{2}$/.test(fecha))
      throw new Error('Identificador de brecha no válido')

  if (muestra && !avisado) {
    avisado = true
    console.warn(`Registro de muestra: ${brechas.length} fichas de ${empresas.length} entidades`)
  }
  return {
    brechas,
    empresas,
    fuentes,
    origenes,
    sanciones,
    certificaciones,
    traducciones: new Map(traducciones.map(({ original, ca }) => [original, ca])),
    historial: Map.groupBy(brechas, (b) => b.empresa),
  }
}
