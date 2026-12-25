// Exporta solo los textos nuevos del registro local y convierte la revisión en una
// migración de datos. No conecta con servicios de traducción ni modifica la D1.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { leerRegistro } from './registro.mjs'
import { comprobarTraduccion, originales } from './traducciones.mjs'

if (!existsSync('migrations') || process.env.REGISTRO === 'muestra')
  throw new Error('Se necesitan las migraciones locales del registro completo')
const registro = leerRegistro()
const textos = originales(registro)
const pendientes = [...textos].filter((es) => !registro.traducciones.has(es))
const archivo = 'migrations/pendientes-ca.json'

if (process.argv[2] === '--importar') {
  if (!existsSync(archivo))
    throw new Error(`No existe ${archivo}. Ejecuta bun run catala para generar los textos pendientes.`)
  const filas = JSON.parse(readFileSync(archivo, 'utf8'))
  if (!Array.isArray(filas)) throw new Error('Se esperaba una lista de traducciones')
  const cambios = new Map()
  const vistos = new Set()
  for (const { es, ca } of filas) {
    if (!textos.has(es) || vistos.has(es)) throw new Error('Original desconocido o repetido: ' + es)
    vistos.add(es)
    comprobarTraduccion(es, ca)
    if (registro.traducciones.get(es) !== ca) cambios.set(es, ca)
  }
  if (pendientes.some((es) => !cambios.has(es))) throw new Error('Aún faltan traducciones')
  if (!cambios.size) throw new Error('No hay traducciones nuevas')
  const ultima = Math.max(
    ...readdirSync('migrations')
      .filter((f) => /^\d+_.*\.sql$/.test(f))
      .map(parseFloat),
  )
  const salida = 'migrations/' + String(ultima + 1).padStart(4, '0') + '_catala.sql'
  const valor = (texto) => "'" + texto.replaceAll("'", "''") + "'"
  // Agrupa las filas sin alcanzar el límite por sentencia de D1, también con caracteres multibyte.
  const sql = []
  let lote = []
  let bytes = 0
  function guardar() {
    sql.push(
      'INSERT INTO traducciones (original, ca) VALUES\n' +
        lote.join(',\n') +
        '\nON CONFLICT(original) DO UPDATE SET ca = excluded.ca;',
    )
    lote = []
    bytes = 0
  }
  for (const [es, ca] of cambios) {
    const fila = `(${valor(es)}, ${valor(ca)})`
    const longitud = Buffer.byteLength(fila) + 2
    if (longitud > 64_000) throw new Error('Texto demasiado largo: ' + es.slice(0, 60))
    if (bytes + longitud > 64_000) guardar()
    lote.push(fila)
    bytes += longitud
  }
  guardar()
  writeFileSync(salida, sql.join('\n') + '\n', { flag: 'wx' })
  console.log(`${salida}: ${cambios.size} traducciones. Comprueba el resultado con bun run verificar.`)
} else if (pendientes.length) {
  const previas = new Map(
    existsSync(archivo) ? JSON.parse(readFileSync(archivo, 'utf8')).map(({ es, ca }) => [es, ca]) : [],
  )
  const filas = pendientes.map((es) => ({ es, ca: previas.get(es) ?? '' }))
  writeFileSync(archivo, JSON.stringify(filas, null, 2) + '\n')
  console.log(
    `${archivo}: rellena los ${filas.length} textos en catalán y ejecuta bun run catala --importar.`,
  )
} else console.log('Todas las traducciones del registro están al día.')
