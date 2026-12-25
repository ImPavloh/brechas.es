import { glob, readFile, writeFile } from 'node:fs/promises'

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

  // Una página por plantilla, en lugar de volver a leer todas las fichas y todos los historiales.
  const vistas = new Set()
  for await (const archivo of glob('**/index.html', { cwd: dir })) {
    const ruta = '/' + archivo.slice(0, -'index.html'.length)
    const clave = ruta.replace(/^\/(brecha|empresa|guias)\/.*$/, '/$1/*')
    const bloque = `${clave}\n`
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
    if (ruta === '/mis-empresas/')
      hints.push(`</datos/registro.json?v=${versionBuild}>; rel=preload; as=fetch; crossorigin`)
    const vistos = new Set()
    for (const [, src] of html.matchAll(/<script type="module" src="(\/_astro\/[\w.-]+\.js)"/g))
      await dependencias(src, dir, vistos, hints)
    if (hints.length) headers = headers.replace(bloque, `${bloque}  Link: ${hints.join(', ')}\n`)
  }
  await writeFile(path, headers)
}
