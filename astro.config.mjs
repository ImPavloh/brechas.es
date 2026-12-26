import { createHash } from 'node:crypto'
import { globSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { estilos } from './scripts/estilos.mjs'
import { traducirRegistro } from './scripts/traducciones.mjs'
import { leerRegistro } from './scripts/registro.mjs'
import { defineConfig, passthroughImageService } from 'astro/config'
import cloudflare from '@astrojs/cloudflare'
import { codigoTema } from './src/data/tema.ts'
import { codigoTransiciones } from './src/data/transiciones.ts'
import { normalizar } from './src/data/busqueda.ts'
import { detallar } from './src/data/detalle.ts'
import { leerDatos } from './src/data/guias.ts'
import { rutaMosaico } from './src/data/mosaico.ts'
import { enCa } from './src/data/idioma.ts'
import { riesgos } from './src/data/registro.ts'

const hash = (codigo) => 'sha256-' + createHash('sha256').update(codigo).digest('base64')
const versionBuild = Date.now().toString(36)

// Una sola lectura de las migraciones o de D1 para las páginas, el índice, los logos y las tarjetas.
let registro
const registroDelBuild = () => (registro ??= leerRegistro())

// Expone el registro en compilación solo para páginas prerenderizadas (fichas, empresas, sitemap, RSS y
// el índice estático del buscador): 0 bytes añadidos al Worker en runtime.
function registroEstaticoPlugin() {
  const id = 'virtual:registro-estatico'
  const resuelto = '\0' + id
  let cache
  return {
    name: 'registro-estatico',
    resolveId(origen) {
      if (origen === id) return resuelto
    },
    load(origen) {
      if (origen !== resuelto) return
      if (!cache) {
        const preparar = (registro) => {
          const {
            brechas: brechasRaw,
            empresas: empresasRaw,
            fuentes: fuentesRaw,
            origenes,
            sanciones,
            certificaciones,
          } = registro
          const sancionPorSlug = new Map(sanciones.map((s) => [s.empresa + '-' + s.fecha, s]))
          const certificacionesPorSlug = Map.groupBy(certificaciones, (c) => c.empresa + '-' + c.fecha)
          const entidades = new Map(empresasRaw.map((e) => [e.id, e]))
          const fuentesPorSlug = new Map()
          for (const f of fuentesRaw) {
            const k = f.empresa + '-' + f.fecha
            let lista = fuentesPorSlug.get(k)
            if (!lista) fuentesPorSlug.set(k, (lista = []))
            lista.push([f.titulo, f.url])
          }
          const brechas = brechasRaw.map((b, i) => {
            const e = entidades.get(b.empresa)
            const s = b.empresa + '-' + b.fecha
            return {
              empresa: b.empresa,
              nombre: e.nombre,
              sector: e.sector,
              ibex35: e.ibex35,
              gran_empresa: e.gran_empresa,
              publica: e.publica,
              participacion_publica: e.participacion_publica,
              fecha: b.fecha,
              fechaMs: Date.parse(b.fecha),
              alta: b.alta,
              riesgo: b.riesgo,
              resumen: b.resumen,
              titulo: b.titulo,
              hechos: b.hechos,
              datos: b.datos,
              datosOriginales: registroDelBuild().brechas[i].datos,
              respuesta: b.respuesta,
              consejo: b.consejo,
              revision: b.revision,
              revisar: b.revisar,
              expuestos: leerDatos(b.expuestos),
              incidente: b.incidente,
              deteccion: b.deteccion,
              aviso: b.aviso ?? b.fecha,
              origen: b.origen,
              proveedor_anonimo: b.proveedor_anonimo,
              privacidad: e.privacidad,
              sancion: sancionPorSlug.get(s) ?? null,
              certificaciones: certificacionesPorSlug.get(s) ?? [],
              slug: s,
              fuentes: fuentesPorSlug.get(s) ?? [],
            }
          })
          const indiceEmpresa = new Map(empresasRaw.map((e, i) => [e.id, i]))
          const registroCliente = {
            e: empresasRaw.map((e) => [
              e.id,
              e.nombre,
              e.ibex35,
              e.gran_empresa,
              e.publica,
              e.participacion_publica,
              e.sector,
            ]),
            b: brechas.map((b) => [
              indiceEmpresa.get(b.empresa),
              b.fecha,
              riesgos.indexOf(b.riesgo),
              b.resumen,
              normalizar(b.datos + ' ' + b.titulo),
              b.revisar ? 1 : 0,
              detallar(b.datosOriginales, b.expuestos),
            ]),
          }
          return { brechas, empresas: empresasRaw, origenes, registroCliente }
        }
        const original = registroDelBuild()
        cache = `const es = ${JSON.stringify(preparar(original))};
          const cat = ${JSON.stringify(preparar(traducirRegistro(original)))};
          export const { brechas, empresas } = es;
          export const registro = (ca) => ca ? cat : es;`
      }
      return cache
    },
  }
}

// Extrae en compilación el resumen (~1,5 KB) que usa la portada para no empaquetar los 77 KB de informes.json en el Worker.
function aepdPortadaPlugin() {
  const id = 'virtual:aepd-portada'
  const resuelto = '\0' + id
  const archivo = resolve('src/data/informes.json')
  return {
    name: 'aepd-portada',
    resolveId(origen) {
      if (origen === id) return resuelto
    },
    load(origen) {
      if (origen !== resuelto) return
      this.addWatchFile(archivo)
      const informes = JSON.parse(readFileSync(archivo, 'utf8'))
      const ultimo = informes[0]
      const unir = (serie, frecuencia) => {
        const unicos = new Map()
        for (const informe of informes)
          for (const [periodo, valor] of Object.entries(informe.evolucion[serie][frecuencia]))
            if (!unicos.has(periodo)) unicos.set(periodo, { periodo, valor })
        return [...unicos.values()].sort((a, b) => a.periodo.localeCompare(b.periodo))
      }
      const notificaciones = {
        mensual: unir('notificaciones', 'mensual'),
        anual: unir('notificaciones', 'anual'),
      }
      const personasMensual = unir('personas', 'mensual')
      const totalAnual = ({ mensual, anual }, year) =>
        anual.find(({ periodo }) => periodo === year)?.valor ??
        mensual
          .filter(({ periodo }) => periodo.startsWith(year))
          .reduce((total, { valor }) => total + valor, 0)
      const year = ultimo.mes.slice(0, 4)
      const previo = String(Number(year) - 1)
      const totalActual = totalAnual(notificaciones, year)
      const totalPrevio = totalAnual(notificaciones, previo)
      const recibidas = ultimo.entrada.Recibidas
      const anterior = notificaciones.mensual.at(-2)
      const datos = {
        mes: ultimo.mes,
        year,
        previo,
        url: ultimo.url,
        formulario: ultimo.entrada['Formulario en la sede electrónica'],
        recibidas,
        anterior: anterior.periodo,
        variacion: recibidas / anterior.valor - 1,
        totalPrevio,
        totalActual,
        veces: totalActual / totalPrevio,
        malintencionado: ultimo.intencion.Malintencionado,
        personasUltimo: personasMensual.at(-1).valor,
        medios: Object.entries(ultimo.medios)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 5)
          .map(([nombre, valor]) => [nombre.replace('Ciberincidente: ', ''), valor]),
        severidad: Object.entries(ultimo.severidad),
        notificaciones,
      }
      return `export const portadaAepd = ${JSON.stringify(datos)};`
    },
  }
}

export default defineConfig({
  site: 'https://brechas.es',
  // No usamos astro:assets en runtime: evita empaquetar el endpoint /_image y ~43 KB muertos en el Worker.
  adapter: cloudflare({ imageService: 'custom' }),
  image: {
    service: passthroughImageService(),
    endpoint: { entrypoint: './src/data/sin-imagen.ts' },
  },
  session: false,
  integrations: [
    // La misma plantilla sirve ambos idiomas, incluidos getStaticPaths y las rutas del Worker.
    {
      name: 'catala',
      hooks: {
        'astro:config:setup': ({ injectRoute }) => {
          for (const fichero of globSync('**/*.astro', { cwd: 'src/pages' })) {
            const archivo = fichero.replaceAll('\\', '/')
            if (archivo === '404.astro' || archivo.split('/').some((parte) => parte.startsWith('_')))
              continue
            const ruta = '/' + archivo.replace(/(?:^|\/)index\.astro$/, '').replace(/\.astro$/, '')
            injectRoute({ pattern: enCa(ruta), entrypoint: './src/pages/' + archivo })
          }
          for (const archivo of ['rss.xml', 'datos/registro.json'])
            injectRoute({ pattern: '/ca/' + archivo, entrypoint: './src/pages/' + archivo + '.ts' })
        },
      },
    },
    {
      name: 'estilos',
      hooks: { 'astro:build:done': (salida) => estilos(salida, hash(codigoTema), versionBuild) },
    },
    {
      name: 'imagenes-del-registro',
      hooks: {
        'astro:server:setup': ({ server }) => {
          for (const ca of [false, true]) {
            const base = ca ? '/ca/2026' : '/2026'
            for (const [ruta, vertical] of [
              [base + '/resumen.png', true],
              ['/og' + base + '.png', false],
            ]) {
              server.middlewares.use(ruta, async (_, res, next) => {
                try {
                  const { laminaAnual } = await import('./scripts/lamina-anual.mjs')
                  const imagen = laminaAnual(registroDelBuild().brechas, ca, vertical)
                  res.setHeader('Content-Type', 'image/png')
                  res.end(imagen)
                } catch (error) {
                  next(error)
                }
              })
            }
          }
          server.middlewares.use(rutaMosaico, async (_, res, next) => {
            try {
              const { mosaico } = await import('./scripts/mosaico.mjs')
              const imagen = await mosaico()
              res.setHeader('Content-Type', 'image/avif')
              res.end(imagen)
            } catch (error) {
              next(error)
            }
          })
        },
      },
    },
    {
      name: 'tarjetas-sociales',
      hooks: {
        'astro:build:done': async ({ dir }) => {
          const { tarjetas } = await import('./scripts/tarjetas.mjs')
          await tarjetas({ dir, registro: registroDelBuild() })
        },
      },
    },
  ],
  build: { inlineStylesheets: 'never' },
  vite: {
    plugins: [aepdPortadaPlugin(), registroEstaticoPlugin()],
    build: { assetsInlineLimit: 0, modulePreload: { polyfill: false } },
    define: {
      'import.meta.env.BRECHAS_BUILD': JSON.stringify(versionBuild),
      'import.meta.env.BRECHAS_TRANSICIONES_HASH': JSON.stringify(hash(codigoTransiciones)),
      'import.meta.env.BRECHAS_TEMA_HASH': JSON.stringify(hash(codigoTema)),
    },
  },
})
