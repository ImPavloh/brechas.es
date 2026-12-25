import { glob, readFile, writeFile } from 'node:fs/promises'

import { enCa, seccionesCa, idioma, sinIdioma } from '../src/data/idioma.ts'

// Solo se leen módulos locales emitidos por Vite. Sigue las importaciones estáticas, nunca import().
async function dependencias(src, dir, vistos, hints) {
  if (vistos.has(src)) return
  vistos.add(src)
  const js = await readFile(new URL(src.slice(1), dir), 'utf8')
  for (const [, dep] of js.matchAll(/\bimport\s*(?:\{[^}]*\}\s*from\s*)?["']\.\/([\w.-]+\.js)["']/g)) {
    const ruta = '/_astro/' + dep
    if (vistos.has(ruta)) continue
    hints.push(`<${ruta}>; rel=modulepreload`)
    await dependencias(ruta, dir, vistos, hints)
  }
}

// La única excepción inline en las páginas estáticas es el tema. No autorizar automáticamente
// un script por el mero hecho de encontrarlo en el HTML generado.
export async function estilos({ dir }, hashTema, versionBuild) {
  const path = new URL('_headers', dir)
  let headers = await readFile(path, 'utf8')
  const directiva = "script-src 'self'"
  if (!headers.includes(directiva)) throw new Error('Falta script-src en _headers')
  headers = headers.replace(directiva, `${directiva} '${hashTema}'`)

  // Las dos versiones de la misma página tienen idénticas políticas de caché y seguridad.
  const traducibles = new Set([...Object.keys(seccionesCa), 'rss.xml', 'site.webmanifest', 'datos'])
  for (const [bloque, ruta] of headers.matchAll(/^(\/\S+)(?:\n {2}[^\n]+)+/gm)) {
    if (traducibles.has(ruta.split('/')[1])) headers += '\n' + enCa(ruta) + bloque.slice(ruta.length)
  }
  headers += '\n'

  // Una página por plantilla, en lugar de volver a leer todas las fichas y todos los historiales.
  const vistas = new Set()
  for await (const archivo of glob('**/index.html', { cwd: dir })) {
    const ruta = '/' + archivo.replaceAll('\\', '/').slice(0, -'index.html'.length)
    const clave = ruta.replace(
      /^\/(brecha|empresa|guias|ca\/bretxa|ca\/empresa|ca\/guies)\/.*$/,
      '/$1/*',
    )
    const bloque = `\n${clave}\n`
    if (vistas.has(clave) || !headers.includes(bloque)) continue
    vistas.add(clave)
    const html = await readFile(new URL(archivo, dir), 'utf8')
    const hints = []
    for (const [, href] of html.matchAll(
      /<link rel="preload" href="(\/_astro\/[\w.-]+\.woff2)" as="font"/g,
    ))
      hints.push(`<${href}>; rel=preload; as=font; type="font/woff2"; crossorigin`)
    for (const [, href] of html.matchAll(/<link rel="stylesheet" href="(\/_astro\/[\w.-]+\.css)"/g))
      hints.push(`<${href}>; rel=preload; as=style`)
    // Esta página siempre necesita el índice. En los buscadores se espera a la primera interacción.
    if (sinIdioma(ruta) === '/mis-empresas/')
      hints.push(
        `<${idioma({ pathname: ruta }).enlace('/datos/registro.json')}?v=${versionBuild}>; rel=preload; as=fetch; crossorigin`,
      )
    const vistos = new Set()
    for (const [, src] of html.matchAll(/<script type="module" src="(\/_astro\/[\w.-]+\.js)"/g))
      await dependencias(src, dir, vistos, hints)
    if (hints.length) headers = headers.replace(bloque, `${bloque}  Link: ${hints.join(', ')}\n`)
  }
  await writeFile(path, headers)

  // Genera las mismas redirecciones de fichas fusionadas y barras finales en catalán.
  const archivo = new URL('_redirects', dir)
  const reglas = await readFile(archivo, 'utf8')
  // Cloudflare resuelve las rutas exactas de ambos idiomas antes de evaluar los patrones.
  const fijas = []
  const patrones = []
  for (const linea of reglas.trimEnd().split(/\r?\n/)) {
    const [desde, hasta, codigo] = linea.split(/\s+/)
    const grupo = /^\/\S*[:*]/.test(desde) ? patrones : fijas
    grupo.push(linea)
    if (traducibles.has(desde.split('/')[1]) && hasta?.startsWith('/'))
      grupo.push([enCa(desde), enCa(hasta), codigo].join(' '))
  }
  await writeFile(archivo, [...fijas, ...patrones].join('\n') + '\n')
}
